'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * 调试诊断（z53 建页，2026-11-06 页面重构）
 *
 *   全插件散落的调试信息收拢到本页：各页只留人话提示，原始输出 / 日志一律这里看、
 *   一键整包下载到本地（纯前端 Blob 下载，不落设备盘）。
 *
 *   [2026-11-06] 本次重构：
 *     - 原「PON 协议诊断」页（pon.js）并入本页：按当前 PON 模式过滤的只读命令区，
 *       配置逐条搬自 pon.js（methodByMode / cmds 原样保留），输出并入整包下载。
 *     - 原「安全与账号」页退役，去掉 getSecurity 采集源。
 *     - 日志标题纠偏：getLogs 实际是 onu-ctl logs 读 /tmp/msgmgr.log +
 *       /tmp/appmgr.log 尾部，不是 logread。
 *
 *   数据源全部复用现有只读 RPC：
 *     getStatus / vlanList / uplinkStatus / portStatus —— 状态与 VLAN
 *     getAuth / getIdent / getWan / getPonMode —— 配置原文（raw）
 *     getBosa / getRi / getIptv / getIptvBridge / getIptvCfg —— 各模块输出
 *     getOmci / getOam —— 按模式取 PON 协议概要
 *     getLogs(500)（启动 / 编排链日志 + noomci）/ getAuthLog（认证重登日志）
 *     runCommand（白名单内：dmesg + PON 诊断命令）
 *
 * ⚠ 取数时序：render() 里 getElementById 拿不到本页 DOM —— 先发 RPC，再在 .then() 碰 DOM。
 * ⚠ PON 诊断命令必须命中后端 CMDPAT 白名单，否则返回「命令不在白名单内（已拒绝）」。
 */
var getStatus     = rpc.declare({ object: 'luci.onu', method: 'getStatus' });
var vlanList      = rpc.declare({ object: 'luci.onu', method: 'vlanList' });
var uplinkStatus  = rpc.declare({ object: 'luci.onu', method: 'uplinkStatus' });
var portStatus    = rpc.declare({ object: 'luci.onu', method: 'portStatus' });
var getAuth       = rpc.declare({ object: 'luci.onu', method: 'getAuth',     params: ['arg'] });
var getIdent      = rpc.declare({ object: 'luci.onu', method: 'getIdent',    params: ['arg'] });
var getWan        = rpc.declare({ object: 'luci.onu', method: 'getWan',      params: ['arg'] });
var getPonMode    = rpc.declare({ object: 'luci.onu', method: 'getPonMode',  params: ['arg'] });
var getOmci       = rpc.declare({ object: 'luci.onu', method: 'getOmci' });
var getOam        = rpc.declare({ object: 'luci.onu', method: 'getOam' });
var getBosa       = rpc.declare({ object: 'luci.onu', method: 'getBosa' });
var getRi         = rpc.declare({ object: 'luci.onu', method: 'getRi' });
var getIptv       = rpc.declare({ object: 'luci.onu', method: 'getIptv' });
var getIptvBridge = rpc.declare({ object: 'luci.onu', method: 'getIptvBridge' });
var getIptvCfg    = rpc.declare({ object: 'luci.onu', method: 'getIptvCfg' });
var getLogs       = rpc.declare({ object: 'luci.onu', method: 'getLogs', params: ['lines'] });
var getAuthLog    = rpc.declare({ object: 'luci.onu', method: 'getAuthLog' });
var runCommand    = rpc.declare({ object: 'luci.onu', method: 'runCommand', params: ['cmd'] });

/* 从 getPonMode 结果推断模式家族（口径同 common.commandPage）
   ⚠ 顺序关键: xgpon 必须先于 gpon，否则 xgpon1 会被 *gpon* 误吞 */
function ponModeFamily(r) {
	var s = String(((r && r.fields) || {}).mode || '').toLowerCase();
	if (!s) s = String((r && r.raw) || '').toLowerCase();
	if (s.indexOf('xepon') >= 0 || s.indexOf('epon') >= 0) return 'xepon';
	if (s.indexOf('xgpon') >= 0) return 'xgpon';
	if (s.indexOf('gpon') >= 0) return 'gpon';
	return 'unknown';
}

/* 原 pon.js 的概要方法映射，逐条保留 */
var PON_METHOD_BY_MODE = { xepon: 'getOam', xgpon: 'getOmci', gpon: 'getOmci' };

/* 原 pon.js 的命令表，逐条保留（共用 / XEPON-OAM / XGPON-OMCI） */
var PON_CMDS = [
	/* ---------- 共用 ---------- */
	{ label: 'PON 配置模式(poninfo)', cmd: "sed -n \"/config key 'pon_mode'/,+1p\" /fhconf/poninfo" },
	{ label: '驱动 sys_xpon_mode', cmd: 'cat /proc/tc3162/sys_xpon_mode' },

	/* ---------- XEPON 专用：OAM ---------- */
	{ label: 'PON 管理进程 (fhoam/fhomci)', cmd: '/usr/bin/onu-pon-procs', modes: ['xepon'] },
	{ label: 'OAM 认证状态',       cmd: 'oamcfgCmd get authStatus', modes: ['xepon'] },
	{ label: 'LOID（TF 存值）',    cmd: 'oamcfgCmd get loid0', modes: ['xepon'] },
	{ label: 'LOID 密码（TF）',    cmd: 'oamcfgCmd get loidPasswd0', modes: ['xepon'] },
	{ label: 'ONU 本地 OUI',       cmd: 'oamcfgCmd get localOui', modes: ['xepon'] },
	{ label: 'CTC OUI',            cmd: 'oamcfgCmd get ctcOui', modes: ['xepon'] },
	{ label: 'ONU Vendor ID',      cmd: 'oamcfgCmd get onuVenID', modes: ['xepon'] },
	{ label: 'RI 区摘要（ritool dump）', cmd: 'ritool dump', modes: ['xepon'] },
	{ label: 'EPON 注册 MAC',      cmd: 'ip link show oam', modes: ['xepon'] },

	/* ---------- XGPON 专用：OMCI ---------- */
	{ label: 'ONU SN（omcicfgCmd）', cmd: 'omcicfgCmd get sn', modes: ['xgpon', 'gpon'] },
	{ label: 'ONU SN（运行态）',     cmd: 'ponmgr gpon get info', modes: ['xgpon', 'gpon'] },
	{ label: 'LOID',                 cmd: 'omcicfgCmd get loid', modes: ['xgpon', 'gpon'] },
	{ label: 'LOID 密码',            cmd: 'omcicfgCmd get loidPasswd', modes: ['xgpon', 'gpon'] },
	{ label: 'Equipment ID',         cmd: 'omcicfgCmd get equipmentId', modes: ['xgpon', 'gpon'] },
	{ label: 'ONU Version',          cmd: 'omcicfgCmd get onuVersion', modes: ['xgpon', 'gpon'] },
	{ label: '注册 ID (regid)',      cmd: 'ponmgr xgpon get info', modes: ['xgpon', 'gpon'] },
	{ label: 'FEC',                  cmd: 'ponmgr gpon get fec_status', modes: ['xgpon', 'gpon'] }
];

/* 每个调试源：标题 + 取数函数 + 从返回值里抽文本 */
var SOURCES = [
	{ key: 'status',    title: '状态原文（getStatus）',        fn: function () { return getStatus(); },
	  pick: function (r) { return (r && (r.raw !== undefined ? r.raw : r.output)) || JSON.stringify(r, null, 2); } },
	{ key: 'vlanlist',  title: 'pon-vlan 列表（vlan_list）',   fn: function () { return vlanList(); },
	  pick: function (r) { return (r && r.output) || JSON.stringify(r, null, 2); } },
	{ key: 'uplink',    title: 'PON 上行口（uplink_status）',  fn: function () { return uplinkStatus(); },
	  pick: function (r) { return (r && r.output) || JSON.stringify(r, null, 2); } },
	{ key: 'port',      title: '端口状态（port_status）',      fn: function () { return portStatus(); },
	  pick: function (r) { return (r && r.output) || JSON.stringify(r, null, 2); } },
	{ key: 'auth',      title: '认证（auth_get）',             fn: function () { return getAuth(''); },
	  pick: function (r) { return (r && (r.raw !== undefined ? r.raw : r.output)) || JSON.stringify(r, null, 2); } },
	{ key: 'ident',     title: '身份（ident_get）',            fn: function () { return getIdent(''); },
	  pick: function (r) { return (r && (r.raw !== undefined ? r.raw : r.output)) || JSON.stringify(r, null, 2); } },
	{ key: 'wan',       title: 'WAN（wan_get）',               fn: function () { return getWan(''); },
	  pick: function (r) { return (r && (r.raw !== undefined ? r.raw : r.output)) || JSON.stringify(r, null, 2); } },
	{ key: 'ponmode',   title: 'PON 模式（ponmode_get）',      fn: function () { return getPonMode(''); },
	  pick: function (r) { return (r && (r.raw !== undefined ? r.raw : r.output)) || JSON.stringify(r, null, 2); } },
	{ key: 'ponsummary', title: 'PON 协议概要（getOmci / getOam）',
	  fn: function () {
		return getPonMode('').then(function (r) {
			var meth = PON_METHOD_BY_MODE[ponModeFamily(r)];
			if (!meth) return { info: 'PON 模式未知，未采集协议概要' };
			return (meth === 'getOam' ? getOam : getOmci)();
		});
	  },
	  pick: function (r) {
		if (!r) return '';
		if (r.raw !== undefined) return r.raw;
		if (r.fields) return JSON.stringify(r.fields, null, 2);
		return JSON.stringify(r, null, 2);
	  } },
	{ key: 'bosa',      title: 'BOSA（getBosa 组合诊断）',      fn: function () { return getBosa(); },
	  pick: function (r) { return fmtDiag(r, DIAG_KEYS.bosa); } },
	{ key: 'ri',        title: 'RI（getRi 组合诊断）',          fn: function () { return getRi(); },
	  pick: function (r) { return fmtDiag(r, DIAG_KEYS.ri); } },
	{ key: 'iptv',      title: 'IPTV 业务（iptv_list）',       fn: function () { return getIptv(); },
	  pick: function (r) { return (r && (r.output !== undefined ? r.output : r.raw)) || JSON.stringify(r, null, 2); } },
	{ key: 'iptvbr',    title: 'IPTV 桥（iptv_bridge show）',  fn: function () { return getIptvBridge(); },
	  pick: function (r) { return (r && r.raw) || JSON.stringify(r, null, 2); } },
	{ key: 'iptvcfg',   title: 'IPTV 全局参数（iptv_cfg_get）', fn: function () { return getIptvCfg(); },
	  pick: function (r) { return (r && r.raw) || JSON.stringify(r, null, 2); } },
	{ key: 'logs',      title: '启动 / 编排链日志（msgmgr + appmgr 尾部 500 行）', fn: function () { return getLogs(500); },
	  pick: function (r) { return (r && r.logs) || ''; } },
	{ key: 'authlog',   title: '认证重登日志（/tmp/onu_auth_relog.log）', fn: function () { return getAuthLog(); },
	  pick: function (r) { return (r && r.log) || ''; } },
	{ key: 'dmesg',     title: '内核日志（dmesg）',            fn: function () { return runCommand('dmesg'); },
	  pick: function (r) { return (r && r.output) || (r && r.error) || ''; } }
];

/* ★623: getBosa / getRi 是组合诊断（status/ls/md5/log，RI 另带 mtd7），没有 output 字段。
   旧 pick 只取 r.log ⇒ 日志未生成时把 status/ls/md5 全丢了，只剩 cat 的报错被当成正文。
   这里按固定键序摊平，空值也标出来。 */
var DIAG_KEYS = {
	bosa: ['status', 'ls', 'md5', 'log'],
	ri:   ['status', 'ls', 'md5', 'mtd7', 'log']
};
function fmtDiag(r, keys) {
	if (!r) return '（无返回）';
	var lines = [];
	for (var i = 0; i < keys.length; i++) {
		var k = keys[i];
		var v = (r[k] === undefined || r[k] === null || r[k] === '') ? '（空）' : String(r[k]);
		lines.push('---- ' + k + ' ----\n' + v);
	}
	return lines.join('\n\n');
}

function stamp() {
	var d = new Date();
	var p = function (n) { return (n < 10 ? '0' : '') + n; };
	return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

return view.extend({
	render: function () {
		var self = this;
		this._texts = {};
		this._ponOut = [];
		this._ponMode = 'unknown';
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['调试诊断']),
			E('div', { 'class': 'onu-note' }, [
				'全插件的调试信息收拢在本页（各业务页只留结果提示）；PON 协议诊断已并入本页。',
				'点「下载调试包」把全部原文 + 已执行的 PON 诊断命令输出打包成一个 txt 下载到本地；',
				'点「刷新」重新采集。'
			]),
			E('div', { 'style': 'margin:8px 0;display:flex;gap:8px;flex-wrap:wrap' }, [
				common.button('下载调试包', 'primary', function () { self.dlAll(); }),
				common.button('刷新', null, function () { self.collect(); })
			]),
			E('div', { 'id': 'dbg-out' }, []),
			E('div', { 'id': 'dbg-pon' }, []),
			E('div', { 'id': 'dbg-body', 'style': 'margin-top:10px' }, [
				common.card('读取中', '正在采集调试信息 …')
			])
		]);
		this.collect();
		this.paintPon();
		return v;
	},

	/* 采集全部源：先发 RPC，.then 里碰 DOM（LuCI2 时序铁律） */
	collect: function () {
		var self = this;
		this._texts = {};
		this._ponOut = [];
		var jobs = SOURCES.map(function (s) {
			return s.fn().then(function (r) {
				self._texts[s.key] = s.pick(r);
			}, function (e) {
				self._texts[s.key] = '（采集失败：' + String(e) + '）';
			});
		});
		return Promise.all(jobs).then(function () {
			var body = document.getElementById('dbg-body');
			if (!body) return;
			body.innerHTML = '';
			for (var i = 0; i < SOURCES.length; i++) {
				var s = SOURCES[i];
				var txt = self._texts[s.key] || '';
				var head = s.title + '（' + (txt.length ? (txt.split('\n').length + ' 行') : '空') + '）';
				body.appendChild(E('details', { 'style': 'margin-top:8px' }, [
					E('summary', {}, [head]),
					common.dump(txt)
				]));
			}
			var out = document.getElementById('dbg-out');
			if (out) {
				out.innerHTML = '';
				out.appendChild(E('div', { 'class': 'onu-note' }, ['采集完成，可点「下载调试包」。']));
			}
		});
	},

	/* PON 协议诊断区（原 pon.js）：先取模式，.then 里再画命令行 */
	paintPon: function () {
		var self = this;
		return getPonMode('').then(function (r) {
			self._ponMode = ponModeFamily(r);
			self.renderPonRows(self._ponMode);
		}).catch(function (e) {
			console.error('[onu-debug-pon]', e);
			self._ponMode = 'unknown';
			self.renderPonRows('unknown');
		});
	},

	renderPonRows: function (m) {
		var box = document.getElementById('dbg-pon');
		if (!box) return;
		var self = this;
		box.innerHTML = '';
		var rows = [];
		PON_CMDS.forEach(function (c) {
			if (c.modes && m && c.modes.indexOf(m) < 0) return;
			rows.push(E('div', { 'class': 'onu-field' }, [
				E('span', { 'class': 'onu-fk' }, [c.label]),
				E('span', { 'class': 'onu-fv' }, [c.cmd]),
				common.button('执行', null, function () { self.runPonCmd(c); })
			]));
		});
		box.appendChild(common.section('PON 协议诊断',
			E('div', { 'class': 'onu-note' }, [
				'当前模式家族：' + String(m) + '；只列出适用命令，经 runCommand 白名单执行。'
			]),
			rows.length ? E('div', { 'class': 'onu-fields' }, rows)
			            : E('div', { 'class': 'onu-note' }, ['当前模式下没有适用的诊断命令。']),
			E('div', { 'id': 'dbg-pon-out' }, [])));
	},

	runPonCmd: function (c) {
		var out = document.getElementById('dbg-pon-out');
		var self = this;
		if (!out) return;
		out.innerHTML = '';
		out.appendChild(E('div', { 'class': 'onu-note' }, ['执行: ' + c.cmd]));
		var tag = '########## ' + c.label + ' :: ' + c.cmd + ' ##########';
		runCommand(c.cmd).then(function (r) {
			var txt = (r && r.error) ? String(r.error) : ((r && r.output) || '');
			out.innerHTML = '';
			if (r && r.error) out.appendChild(E('div', { 'class': 'onu-errbox' }, [txt]));
			else out.appendChild(common.dump(txt));
			self._ponOut.push(tag + '\n' + txt);
		}).catch(function (e) {
			var txt = String(e);
			out.innerHTML = '';
			out.appendChild(E('div', { 'class': 'onu-errbox' }, [txt]));
			self._ponOut.push(tag + '\n' + txt);
		});
	},

	/* 整包下载：纯前端 Blob，不落设备盘 */
	dlAll: function () {
		var lines = [
			'ONU / ONUWrt 调试包',
			'生成时间: ' + new Date().toString(),
			'源数量: ' + SOURCES.length,
			'====================================================='
		];
		for (var i = 0; i < SOURCES.length; i++) {
			var s = SOURCES[i];
			lines.push('');
			lines.push('########## [' + s.key + '] ' + s.title + ' ##########');
			lines.push(this._texts[s.key] !== undefined ? this._texts[s.key] : '（未采集）');
		}
		if (this._ponOut && this._ponOut.length) {
			lines.push('');
			lines.push('########## [poncmds] PON 协议诊断命令输出 ##########');
			for (var j = 0; j < this._ponOut.length; j++) lines.push(this._ponOut[j]);
		}
		var blob = new Blob([lines.join('\n')], { 'type': 'text/plain;charset=utf-8' });
		var a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'onu-debug-' + stamp() + '.txt';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
		var out = document.getElementById('dbg-out');
		if (out) {
			out.innerHTML = '';
			out.appendChild(E('div', { 'class': 'onu-note' },
				['已触发下载：' + a.download + '（若浏览器拦截，请允许本站下载）。']));
		}
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
