'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * 语音 VoIP —— /etc/config/voip 与 /etc/config/xpon 语音节
 *
 * 事实源（真机取证 2026-09-17）：
 *   /etc/config/voip 是 MD 平台 sipclient 的**原生配置面** —— /userfs/bin/sipclient 用
 *   libuci 直接读写它（uci_load / uci_set / uci_set_option_value / uci_save），节名
 *   VoIPSysParam_Common / VoIPBasic_Entry%d / VoIPSysParam_Entry%d / VoIPCodecs_PVC%d_Entry%d。
 *   所以它不是缓存，改了就会被语音进程读到。
 *   账号另镜像到 /etc/config/xpon 的 voice_auth / voice_auth_line2 聚合层（legacy 约定，
 *   与 onu.lua:action_voice_save 同名写入）。
 *
 * 可写面 = 11 个 SDK 白名单节 + 两路账号 + Codec 表（与 onu-ctl voice_check_kv 严格对称）。
 *   ⚠ VoIPSysParam_Entry{n} **不在**可写面：那一节里混着语音进程自己拥有的**运行时状态**
 *     （SC_ACCT_INFO_REG_STATUS / SC_LINE_INFO_STATUS / SC_LINE_HOOK_STATE / SC_ACCT_STATS_*），
 *     前端只读展示（区块⑥）。写它会被 sipclient 覆盖回去，还可能干扰它的状态机。
 *
 * 与 legacy voice.htm（510 行 / 104 lua 块）的关系：
 *   布局照搬（两路 FXS 账号 13 字段 / SDK 公共 5 节 / 每线路 3 节 × 2 / Codec 表 / 运行状态），
 *   但写路径从 form-post 改成 rpcd：voice.htm 是生成 /tmp/onu_voice_save.sh 后台执行，
 *   本页是 setVoice(kv blob) → onu-ctl voice_set → uci commit voip/xpon。
 *
 * 保存语义：**只提交改动过的字段**（render 后建快照，保存时 diff）。
 *   SDK 键有 90+ 个，逐字段留空表示"不改"不现实；diff 能保证没碰过的键不被写一遍。
 *   密码字段不回显（getVoice 只给 password_set），空 = 保持原值。
 */

var getVoice = rpc.declare({ object: 'luci.onu', method: 'getVoice' });
var setVoice = rpc.declare({ object: 'luci.onu', method: 'setVoice', params: ['kv', 'apply'] });
var voiceApply = rpc.declare({ object: 'luci.onu', method: 'voiceApply', params: ['noif'] });

/* 与插件 methods.getVoice 的 sections / ctl voice_sdk_list 逐字一致（11 个可写节） */
var SDK_PUBLIC = [
	'VoIPSysParam_Common', 'VoIPBasic_Common', 'VoIPAdvanced_Common',
	'VoIPMedia_Common', 'VoIPDigitMap_Entry'
];
var SDK_LINE = [
	['VoIPCallCtrl_Entry0', 'VoIPAdvanced_Entry0', 'VoIPMedia_Entry0'],
	['VoIPCallCtrl_Entry1', 'VoIPAdvanced_Entry1', 'VoIPMedia_Entry1']
];

var SEC_LABEL = {
	'VoIPSysParam_Common':  '系统参数 VoIPSysParam_Common',
	'VoIPBasic_Common':     '基本参数 VoIPBasic_Common',
	'VoIPAdvanced_Common':  '高级参数 VoIPAdvanced_Common',
	'VoIPMedia_Common':     '媒体参数 VoIPMedia_Common',
	'VoIPDigitMap_Entry':   '拨号规则 VoIPDigitMap_Entry',
	'VoIPCallCtrl_Entry0':  '呼叫控制 VoIPCallCtrl_Entry0',
	'VoIPAdvanced_Entry0':  '高级 VoIPAdvanced_Entry0',
	'VoIPMedia_Entry0':     '媒体 VoIPMedia_Entry0',
	'VoIPCallCtrl_Entry1':  '呼叫控制 VoIPCallCtrl_Entry1',
	'VoIPAdvanced_Entry1':  '高级 VoIPAdvanced_Entry1',
	'VoIPMedia_Entry1':     '媒体 VoIPMedia_Entry1'
};

var TRANSPORTS = ['udp', 'tcp', 'tls'];

/* 账号字段（顺序照 legacy voice.htm；password 走 data-secret） */
var LINE_FIELDS = [
	{ k: 'registrar',         l: '注册服务器',      ph: 'SIP 服务器地址',        w: 160 },
	{ k: 'proxy',             l: '代理服务器',      ph: '留空=同注册服务器',      w: 160 },
	{ k: 'domain',            l: '域',              ph: 'SIP 域',               w: 160 },
	{ k: 'outbound_proxy',    l: '出站代理',        ph: '留空=不用',             w: 160 },
	{ k: 'uri',               l: 'SIP URI',        ph: '号码/URI',              w: 160 },
	{ k: 'register_username', l: '注册用户名',      ph: '',                     w: 160 },
	{ k: 'username',          l: '用户名',          ph: '留空=注册用户名',        w: 160 },
	{ k: 'auth_username',     l: '认证用户名',      ph: '',                     w: 160 },
	{ k: 'display_name',      l: '显示名',          ph: '留空=URI',              w: 160 },
	{ k: 'transport',         l: '传输',            sel: TRANSPORTS,            w: 110 },
	{ k: 'port',              l: '端口',            ph: '1-65535, 默认 5060',    w: 110 },
	{ k: 'expires',           l: '注册有效期',      ph: '60-86400, 默认 3600',   w: 130 }
];

function inp(kv, ph, w, extra) {
	var a = { 'class': 'cbi-input-text', 'placeholder': ph || '',
		'style': 'width:' + (w || 130) + 'px' };
	if (kv) a['data-kv'] = kv;
	if (kv) a['id'] = 'v-' + kv.replace(/\./g, '-');
	if (extra) for (var x in extra) a[x] = extra[x];
	return E('input', a);
}

function sel(kv, opts, cur, w) {
	var o = E('select', { 'class': 'cbi-input-select', 'style': 'width:' + (w || 130) + 'px',
		'id': 'v-' + kv.replace(/\./g, '-'), 'data-kv': kv });
	for (var i = 0; i < opts.length; i++) {
		/* 不给 null 属性：只在该项被选中时才带 selected */
		var a = { 'value': opts[i] };
		if (opts[i] === cur) a.selected = 'selected';
		o.appendChild(E('option', a, [opts[i]]));
	}
	return o;
}

/*
 * 复选框。von/voff 是该字段"勾选/未勾选"对应的**原厂字面值** —— 不能一律用 1/0：
 *   账号开关 voip.VoIPBasic_Entry{n}.Enable = Yes/No（真机实测）
 *   编码器 voip.VoIPCodecs_PVC{n}_Entry{m}.Enable = Yes/No（真机实测）
 * 前端按字段语义传 von/voff，快照与 diff 都用同一套字面值，避免"没改也提交"。
 */
function chkv(kv, label, on, von, voff) {
	var a = { 'type': 'checkbox', 'data-kv': kv, 'data-von': von, 'data-voff': voff,
		'id': 'v-' + kv.replace(/\./g, '-'),
		'style': 'vertical-align:-1px;margin-right:4px' };
	if (on) a.checked = 'checked';
	return E('label', { 'style': 'margin-right:14px;white-space:nowrap' },
		[E('input', a), label]);
}

function chk(kv, label, on) { return chkv(kv, label, on, '1', '0'); }

/* 复选框当前值 -> 该字段的字面值 */
function cv(e) {
	return e.checked ? (e.getAttribute('data-von') || '1') : (e.getAttribute('data-voff') || '0');
}

/* 判断原厂 Yes/No 型开关是否为"开" */
function isOn(v) { return v === 'Yes' || v === '1' || v === 'true'; }

function fld(label, node) {
	return E('div', { 'class': 'onu-field' }, [
		E('span', { 'class': 'onu-fk' }, [label]), node
	]);
}

function badge(text, state) {
	return E('span', {
		'class': 'onu-badge' + (state ? ' onu-' + state : '')
	}, [text]);
}

function g(id) {
	var e = document.getElementById(id);
	return e ? String(e.value).trim() : '';
}

/* 值里的换行会破坏 setVoice 的 k=v blob（一行一个键值对）—— 去掉并计数 */
function flat(v, box) {
	if (v.indexOf('\n') < 0 && v.indexOf('\r') < 0) return v;
	box._nl = (box._nl || 0) + 1;
	return v.replace(/[\r\n]+/g, ' ');
}

return view.extend({
	render: function () {
		var self = this;
		this._snap = {};
		this._data = null;

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['语音 VoIP']),
			E('div', { 'class': 'onu-note' }, [
				'配置面 = /etc/config/voip（语音进程用 libuci 直接读写它）+ /etc/config/xpon 的 ',
				'voice_auth / voice_auth_line2 聚合层。保存时只提交**改动过**的字段；',
				'空密码 = 保持原值。运行时状态（注册状态/线路状态/通话统计）由语音进程拥有，本页只读。'
			]),
			E('div', { 'id': 'vo-head' }, [common.card('加载中', '…')]),
			E('div', { 'id': 'vo-body' }, [])
		]);
		this.fetch();
		return v;
	},

	/* ================= 读取 + 渲染 ================= */

	fetch: function () {
		var self = this;
		return getVoice().then(function (r) {
			var head = document.getElementById('vo-head');
			var body = document.getElementById('vo-body');
			if (!head || !body) return;
			head.innerHTML = '';
			body.innerHTML = '';

			if (r && r.error) {
				head.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
				return;
			}
			if (!r || !r.meta) {
				head.appendChild(E('div', { 'class': 'onu-errbox' },
					['getVoice 返回为空 —— 检查 onu-ctl 是否可执行。']));
				return;
			}
			self._data = r;

			head.appendChild(self.renderStatus(r));
			body.appendChild(self.renderRuntime(r));
			body.appendChild(self.renderAccounts(r));
			body.appendChild(self.renderSdk(r));
			body.appendChild(self.renderCodec(r));
			body.appendChild(self.renderActions());

			self.snapshot();
		}).catch(function (e) {
			console.error('[onu-voice]', e);
			var head = document.getElementById('vo-head');
			if (head) {
				head.innerHTML = '';
				head.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
			}
		});
	},

	/* ① 运行状态 */
	renderStatus: function (r) {
		var m = r.meta || {};
		var cards = [];
		/* ⚠️ meta.daemon 只表示"进程在跑"（voice_daemon 只认 pidof）；
		 *    meta.daemon_bin 是"二进制存在"（voice_bin）。两者必须分开看 ——
		 *    真机上 /userfs/bin/sipclient 存在但没跑（语音栈是断的），
		 *    混为一谈会把状态判成绿色。 */
		var daemon = m.daemon || '';
		var dbin   = m.daemon_bin || '';
		cards.push(common.card('语音进程',
			daemon || '未运行',
			daemon ? ('pid ' + (m.daemon_pid || '?'))
			       : (dbin ? ('二进制在 ' + dbin + '，但没被拉起') : '无 cvp_sip / cvp_megaco / sipclient'),
			daemon ? 'ok' : 'err'));

		var pots = String(m.pots === undefined ? '' : m.pots);
		cards.push(common.card('电话口 (Pots.Num)', pots === '' ? '?' : pots,
			'机型 ' + (m.model || '?') + '　FXS ' + (m.fxsnum || '-'),
			(pots === '' || pots === '0') ? 'err' : 'ok'));

		var keys = parseInt(m.voip_keys || '0', 10);
		cards.push(common.card('/etc/config/voip',
			(m.voip_cfg === '1' ? keys + ' 键' : '不存在'),
			(m.voip_cfg === '1' ? '语音配置真值' : '未部署 voip 配置'),
			m.voip_cfg === '1' ? (keys > 0 ? 'ok' : 'warn') : 'err'));

		var svc = (m.voice_svc === '1')
			? ('VID ' + (m.voice_svc_vlan || '?') + ' / pbit ' + (m.voice_svc_pbit || '0'))
			: '无 xpon.voice 节';
		cards.push(common.card('语音 WAN', svc,
			(m.voice_svc === '1'
				? ('proto=' + (m.voice_svc_proto || '-') + ' mtu=' + (m.voice_svc_mtu || '-') +
				   ' metric=' + (m.voice_svc_metric || '-'))
				: '语音 WAN 未配置（本页只读，改它走业务接口）'),
			m.voice_svc === '1' ? 'ok' : 'warn'));

		var iface = (m.voice_iface === '1') ? '已注册' : '无 network.voice';
		cards.push(common.card('语音接口', iface,
			(m.procd_voice === '1' ? 'procd: onu-voice ' : '') +
			(m.voipconfig === '1' ? 'init: voipconfig' : '') || '无语音服务脚本',
			m.voice_iface === '1' ? 'ok' : 'warn'));

		var kids = [E('div', { 'class': 'onu-summary' }, cards)];

		if (pots === '0') {
			kids.push(E('div', { 'class': 'onu-errbox' }, [
				'⚠ 本机 Pots.Num=0 —— **无电话口**。配置面（/etc/config/voip）可用、可写，',
				'但实际通话不可用（没有 FXS 硬件/驱动节点）。这是机型差异，不是配置错误。'
			]));
		}
		if (m.voip_cfg !== '1') {
			kids.push(E('div', { 'class': 'onu-errbox' }, [
				'⚠ /etc/config/voip 不存在 —— 本页写入会新建它。若平台语音进程是 cvp_sip/cvp_megaco',
				'（pon-min 路线），请确认它读的是同一路径。'
			]));
		}
		return common.section('运行状态', E('div', {}, kids));
	},

	/* ⑥ 运行时只读（语音进程拥有，不可写） */
	renderRuntime: function (r) {
		var rows = [];
		var rt = r.rt || {};
		for (var n = 1; n <= 2; n++) {
			var t = rt[String(n)] || {};
			var reg = t.reg_status || '?';
			var line = t.line_status || '?';
			var hook = t.hook || '';
			var st = /regist/i.test(reg) && !/unregist|fail/i.test(reg) ? 'ok'
				: (/unregist|fail|error/i.test(reg) ? 'warn' : null);
			var bs = [
				badge('注册: ' + reg, st),
				badge('线路: ' + line, null)
			];
			if (hook) bs.push(badge('话机: ' + hook, null));
			if (t.line_status2) bs.push(badge(t.line_status2, null));
			if (t.callerid) bs.push(badge('来电: ' + t.callerid, null));

			var stat = [
				['呼入 收到', t.mt_recved], ['呼入 应答', t.mt_ansed],
				['呼入 接通', t.mt_conned], ['呼入 失败', t.mt_failed],
				['呼出 尝试', t.mo_attempt], ['呼出 应答', t.mo_ansed],
				['呼出 接通', t.mo_conned], ['呼出 失败', t.mo_failed]
			];
			var stxt = [];
			for (var i = 0; i < stat.length; i++) {
				stxt.push(stat[i][0] + ' ' + (stat[i][1] === undefined || stat[i][1] === ''
					? '-' : stat[i][1]));
			}

			rows.push(E('div', { 'class': 'onu-card', 'style': 'flex-basis:100%' }, [
				E('div', { 'class': 'onu-label' }, ['FXS 线路 ' + n]),
				E('div', { 'style': 'margin:4px 0 6px;display:flex;flex-wrap:wrap;align-items:center' }, bs),
				E('div', { 'class': 'onu-sub' }, [stxt.join('　')])
			]));
		}
		return common.section('运行状态（只读 — 语音进程拥有）',
			E('div', { 'class': 'onu-note' }, [
				'来自 voip.VoIPSysParam_Entry{0,1} 的 SC_* 键。这些由语音进程维护，本页不写',
				'（写了会被覆盖回去）。未运行语音进程时全为默认值。'
			]),
			E('div', {}, rows));
	},

	/* ② 两路 FXS 账号 */
	renderAccounts: function (r) {
		var self = this;
		/* ⚠️ lines / rt / codec 的键是**字符串**（插件用 ['1']/['0'] 而非数字键，
		 *    否则 jsonc 会把 0 基表当数组并丢掉 index 0）。所以一律用 lines[String(n)]。 */
		var lines = r.lines || {};
		var cols = [];

		for (var n = 1; n <= 2; n++) {
			var L = lines[String(n)] || {};
			var rows = [
				E('div', { 'class': 'onu-field' }, [
					E('span', { 'class': 'onu-fk' }, ['启用']),
					chk('line.' + n + '.enable', 'SIP 账号启用', L.enable === '1')
				])
			];
			for (var i = 0; i < LINE_FIELDS.length; i++) {
				var f = LINE_FIELDS[i];
				var kv = 'line.' + n + '.' + f.k;
				var cur = (L[f.k] === undefined || L[f.k] === null) ? '' : String(L[f.k]);
				rows.push(fld(f.l, f.sel ? sel(kv, f.sel, cur, f.w) : inp(kv, f.ph, f.w)));
			}
			/* 密码：不回显，只报是否已配 */
			rows.push(fld('密码', inp('line.' + n + '.password',
				L.password_set === '1' ? '已配置，留空保持' : '未配置', 160,
				{ 'type': 'password', 'data-secret': '1', 'autocomplete': 'new-password' })));

			cols.push(E('div', { 'class': 'onu-card', 'style': 'flex-basis:100%' }, [
				E('div', { 'class': 'onu-label' }, [
					'FXS 线路 ' + n + '（voip.VoIPBasic_Entry' + (n - 1) + ' + xpon.' +
					(n === 1 ? 'voice_auth' : 'voice_auth_line2') + '）'
				]),
				E('div', { 'class': 'onu-fields', 'style': 'margin-top:6px' }, rows)
			]));
		}

		return common.section('SIP 账号（两路 FXS）',
			E('div', { 'class': 'onu-note' }, [
				'写入 voip.VoIPBasic_Entry{0,1} 与 voip.VoIPSysParam_Entry{0,1}（注册地址/端口/域），',
				'并镜像到 xpon 的聚合节。显示名留空 = 跟随 SIP URI。'
			]),
			E('div', {}, cols));
	},

	/* ③④ SDK 参数（数据驱动：键来自 getVoice 的 sdk.<节>） */
	renderSdk: function (r) {
		var sdk = r.sdk || {};
		var self = this;
		var groups = [];

		groups.push(self.sdkGroup('SDK 公共参数', SDK_PUBLIC, sdk));
		for (var n = 0; n < 2; n++) {
			groups.push(self.sdkGroup('FXS 线路 ' + (n + 1) + ' SDK 参数', SDK_LINE[n], sdk));
		}

		return common.section('SDK 语音参数',
			E('div', { 'class': 'onu-note' }, [
				'可写节白名单（11 个）。键名原样来自 /etc/config/voip，值限可打印 ASCII、≤255 字符。',
				'DigitMap 里的 * # ( ) | 是合法内容，会原样保留。键按字母序排列（原厂无序）。'
			]),
			E('div', {}, groups));
	},

	sdkGroup: function (title, secs, sdk) {
		var self = this;
		var kids = [];
		for (var i = 0; i < secs.length; i++) {
			var sec = secs[i];
			var obj = sdk[sec] || {};
			var keys = Object.keys(obj);
			keys.sort();
			var rows = [];
			for (var j = 0; j < keys.length; j++) {
				var k = keys[j];
				rows.push(fld(k, inp('sdk.' + sec + '.' + k, '', 170,
					{ 'style': 'width:170px;font-family:ui-monospace,monospace' })));
			}
			if (!rows.length) {
				rows.push(E('div', { 'class': 'onu-note' },
					['（该节无键 — 原厂未下发，保存时按需新建）']));
			}
			kids.push(E('details', { 'style': 'margin:6px 0' }, [
				E('summary', { 'style': 'cursor:pointer;font-weight:600' },
					[(SEC_LABEL[sec] || sec) + '　(' + keys.length + ' 键)']),
				E('div', { 'class': 'onu-fields', 'style': 'margin-top:6px' }, rows)
			]));
		}
		return E('div', { 'class': 'onu-card', 'style': 'flex-basis:100%;margin-bottom:8px' }, [
			E('div', { 'class': 'onu-label' }, [title]),
			E('div', { 'style': 'margin-top:6px' }, kids)
		]);
	},

	/* ⑤ Codec 表（PVC0 / PVC1 × 9 Entry） */
	renderCodec: function (r) {
		var codec = r.codec || {};
		var kids = [];
		for (var p = 0; p <= 1; p++) {
			var C = codec[String(p)] || {};
			var ent = C.entry || {};
			var rows = [];
			rows.push(fld('SIPPacketizationTime',
				inp('codec.' + p + '.ptime', '10-200 (ms)', 130)));
			for (var i = 0; i <= 8; i++) {
				var e = ent[String(i)] || {};
				rows.push(E('div', { 'class': 'onu-field' }, [
					E('span', { 'class': 'onu-fk' }, ['Entry ' + i]),
					inp('codec.' + p + '.entry.' + i + '.codec', 'codec 名',
						110, { 'style': 'width:110px;font-family:ui-monospace,monospace' }),
					chkv('codec.' + p + '.entry.' + i + '.enable', '启用', isOn(e.enable), 'Yes', 'No'),
					E('span', { 'class': 'onu-fk', 'style': 'min-width:auto' }, ['优先级']),
					inp('codec.' + p + '.entry.' + i + '.priority', '0-9', 60)
				]));
			}
			kids.push(E('details', { 'style': 'margin:6px 0' }, [
				E('summary', { 'style': 'cursor:pointer;font-weight:600' },
					['语音编码器 PVC' + p + '（VoIPCodecs_PVC' + p + '）']),
				E('div', { 'class': 'onu-fields', 'style': 'margin-top:6px' }, rows)
			]));
		}
		return common.section('语音编码器 Codec',
			E('div', { 'class': 'onu-note' }, [
				'PVC0 = 线路 1，PVC1 = 线路 2。优先级数字越小越优先；未启用的条目不会协商。'
			]),
			E('div', {}, kids));
	},

	/* 操作按钮 */
	renderActions: function () {
		var self = this;
		return common.section('保存 / 应用',
			E('div', { 'class': 'onu-note' }, [
				'「保存并应用」= 写 uci → commit voip/xpon → 重连 network.voice → 重启语音进程。',
				'voip / xpon 都不在 /etc/config/ucitrack 里，commit 不会触发 netifd reload。'
			]),
			E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap' }, [
				common.button('保存并应用', 'primary', function () { self.save(1); }),
				common.button('仅保存（不生效）', null, function () { self.save(0); }),
				common.button('放弃改动并重载', null, function () { self.fetch(); }),
				common.button('只应用（commit + 重启）', null, function () { self.applyOnly(); })
			]),
			E('div', { 'id': 'vo-out' }, []));
	},

	/* ================= 快照 / diff / 提交 ================= */

	/* 所有带 data-kv 的控件当前值 */
	snapshot: function () {
		this._snap = {};
		var all = document.querySelectorAll('[data-kv]');
		for (var i = 0; i < all.length; i++) {
			var e = all[i];
			var k = e.getAttribute('data-kv');
			if (e.getAttribute('data-secret') === '1') continue;	/* 密码不回显，不进快照 */
			this._snap[k] = (e.type === 'checkbox') ? cv(e) : String(e.value);
		}
	},

	/* 只收集改动过的键（密码：非空才提交） */
	collect: function () {
		var self = this;
		var out = [];
		var box = { _nl: 0 };
		var all = document.querySelectorAll('[data-kv]');
		for (var i = 0; i < all.length; i++) {
			var e = all[i];
			var k = e.getAttribute('data-kv');
			var cur = (e.type === 'checkbox') ? cv(e) : String(e.value).trim();
			if (e.getAttribute('data-secret') === '1') {
				if (cur !== '') out.push(k + '=' + flat(cur, box));	/* 空 = 保持原值 */
				continue;
			}
			if (cur !== (self._snap[k] === undefined ? '' : self._snap[k]))
				out.push(k + '=' + flat(cur, box));
		}
		box.n = out.length;
		box.list = out;
		return box;
	},

	save: function (apply) {
		var self = this;
		var box = this.collect();
		if (!box.list.length) {
			this.out(E('div', { 'class': 'onu-note' },
				['没有任何改动 — 未提交。（只想 commit + 重启请用「只应用」。）']));
			return;
		}
		var warn = box._nl
			? E('div', { 'class': 'onu-note' },
				['提示: ' + box._nl + ' 个字段的值含换行，已替换为空格（k=v blob 一行一个字段）。'])
			: null;
		this.out(E('div', { 'class': 'onu-note' },
			['提交 ' + box.list.length + ' 个字段' + (apply === 1 ? '，并应用…' : '（不生效）…')]),
			warn);

		return setVoice(box.list.join('\n'), apply === 1 ? '1' : '0').then(function (r) {
			if (r && r.error) self.out(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
			else self.out(E('div', { 'class': 'onu-note' },
				['已提交 —— 详细输出见「调试诊断」页。']));
			return self.fetch();
		}).catch(function (e) {
			self.out(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	applyOnly: function () {
		var self = this;
		this.out(E('div', { 'class': 'onu-note' }, ['commit + 重启语音进程 …']));
		return voiceApply('0').then(function (r) {
			if (r && r.error) self.out(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
			else self.out(E('div', { 'class': 'onu-note' },
				['已执行 —— 详细输出见「调试诊断」页。']));
		}).catch(function (e) {
			self.out(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	out: function () {
		var out = document.getElementById('vo-out');
		if (!out) return;
		out.innerHTML = '';
		for (var i = 0; i < arguments.length; i++)
			if (arguments[i]) out.appendChild(arguments[i]);
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
