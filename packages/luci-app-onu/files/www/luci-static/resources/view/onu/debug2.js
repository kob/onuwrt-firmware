'use strict';

'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * 调试诊断（debug2）—— 全插件散落的原始输出 / 日志收拢到本页（只读）
 *
 * 顶部标签（ui.tabs.initTabGroup，同「状态总览」「原厂参数」页）：
 *   诊断原文（各 RPC 原始返回） | PON 协议命令（按当前模式） | 日志与内核
 * 右上按钮：刷新 / 下载调试包（纯前端 Blob，把三栏内容合成一个 txt 下载，不落设备盘）
 *
 * 数据源全部为现有只读 RPC（runCommand 走白名单）：
 *   getStatus / vlanList / uplinkStatus / portStatus
 *   getAuth / getIdent / getWan / getPonMode
 *   getOmci / getOam（按 PON 模式取协议概要）
 *   getBosa / getRi（5855F：/fhdata 与 /vendorroot 真实路径，见 factory 页）
 *   getIptv / getIptvBridge / getIptvCfg
 *   getLogs(500) / getAuthLog / runCommand(dmesg)
 *   runCommand（白名单内 PON 诊断命令；原厂二进制由后端解析 /userfs/bin 真实路径）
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

/* 从 getPonMode 结果推断模式家族（xgpon 必须先于 gpon） */
function ponModeFamily(r) {
	var s = String(((r && r.fields) || {}).mode || '').toLowerCase();
	if (!s) s = String((r && r.raw) || '').toLowerCase();
	if (s.indexOf('xepon') >= 0 || s.indexOf('epon') >= 0) return 'xepon';
	if (s.indexOf('xgpon') >= 0) return 'xgpon';
	if (s.indexOf('gpon') >= 0) return 'gpon';
	return 'unknown';
}

var PON_METHOD_BY_MODE = { xepon: 'getOam', xgpon: 'getOmci', gpon: 'getOmci' };

/* PON 协议诊断命令（5855F 栈实有二进制；ponmgr / ritool 本镜像不存在，不再列出） */
var PON_CMDS = [
	/* ---------- 共用 ---------- */
	{ label: 'PON 配置模式（/fhconf/poninfo）', cmd: 'cat /fhconf/poninfo' },
	{ label: '驱动 sys_xpon_mode', cmd: 'cat /proc/tc3162/sys_xpon_mode' },

	/* ---------- XEPON 专用：OAM（oamcfgCmd 在 /userfs/bin） ---------- */
	{ label: 'OAM 认证状态',        cmd: 'oamcfgCmd get authStatus', modes: ['xepon'] },
	{ label: 'LOID（运行态 loid0）', cmd: 'oamcfgCmd get loid0',      modes: ['xepon'] },
	{ label: 'LOID 密码',           cmd: 'oamcfgCmd get loidPasswd0', modes: ['xepon'] },
	{ label: 'ONU 本地 OUI',        cmd: 'oamcfgCmd get localOui',    modes: ['xepon'] },
	{ label: 'CTC OUI',             cmd: 'oamcfgCmd get ctcOui',      modes: ['xepon'] },
	{ label: 'ONU Vendor ID',       cmd: 'oamcfgCmd get onuVenID',    modes: ['xepon'] },
	{ label: 'EPON 注册 MAC',       cmd: 'ip link show oam',          modes: ['xepon'] },
	{ label: 'fhoam 进程 pid',      cmd: 'pidof fhoam',               modes: ['xepon'] },

	/* ---------- XGPON / GPON 专用：OMCI（omcicfgCmd 在 /userfs/bin） ---------- */
	{ label: 'ONU SN（omcicfgCmd）', cmd: 'omcicfgCmd get sn',          modes: ['xgpon', 'gpon'] },
	{ label: 'LOID',                 cmd: 'omcicfgCmd get loid',        modes: ['xgpon', 'gpon'] },
	{ label: 'LOID 密码',            cmd: 'omcicfgCmd get loidPasswd',  modes: ['xgpon', 'gpon'] },
	{ label: 'Equipment ID',         cmd: 'omcicfgCmd get equipmentId', modes: ['xgpon', 'gpon'] },
	{ label: 'ONU Version',          cmd: 'omcicfgCmd get onuVersion',  modes: ['xgpon', 'gpon'] }
];

function fmtBosa(r) {
	if (!r) return '（无返回）';
	var out = [];
	if (r.error) out.push('---- error ----\n' + String(r.error));
	if (r.log) out.push('---- 操作日志（/tmp/onu_bosa.log 尾部） ----\n' + String(r.log));
	if (r.info) out.push('---- 当前状态（info） ----\n' + JSON.stringify(r.info, null, 1));
	if (r.backup) out.push('---- 备份（/fhbak/bosa_backups） ----\n' + String(r.backup));
	return out.join('\n\n');
}

function fmtRi(r) {
	if (!r) return '（无返回）';
	var out = [];
	if (r.error) out.push('---- error ----\n' + String(r.error));
	if (r.log) out.push('---- 操作日志（/tmp/onu_ri.log 尾部） ----\n' + String(r.log));
	if (r.info) out.push('---- 当前状态（info） ----\n' + JSON.stringify(r.info, null, 1));
	return out.join('\n\n');
}

function j(r) { return JSON.stringify(r, null, 2); }

/* 诊断原文（标签1） */
var SOURCES = [
	{ key: 'status',    title: '状态总览结构化输出（getStatus）', fn: function () { return getStatus(); }, pick: j },
	{ key: 'vlanlist',  title: 'pon-vlan 列表（vlanList）',       fn: function () { return vlanList(); },     pick: j },
	{ key: 'uplink',    title: 'PON 上行口（uplinkStatus）',      fn: function () { return uplinkStatus(); }, pick: j },
	{ key: 'port',      title: '端口状态（portStatus）',          fn: function () { return portStatus(); },   pick: j },
	{ key: 'auth',      title: '认证（getAuth）',                 fn: function () { return getAuth(''); },    pick: j },
	{ key: 'ident',     title: '身份（getIdent）',                fn: function () { return getIdent(''); },   pick: j },
	{ key: 'wan',       title: 'WAN（getWan）',                   fn: function () { return getWan(''); },     pick: j },
	{ key: 'ponmode',   title: 'PON 模式（getPonMode）',          fn: function () { return getPonMode(''); }, pick: j },
	{ key: 'ponsummary', title: 'PON 协议概要（getOmci / getOam）',
	  fn: function () {
		return getPonMode('').then(function (r) {
			var meth = PON_METHOD_BY_MODE[ponModeFamily(r)];
			if (!meth) return { info: 'PON 模式未知，未采集协议概要' };
			return (meth === 'getOam' ? getOam : getOmci)();
		});
	  }, pick: j },
	{ key: 'bosa',      title: 'BOSA 标定（getBosa）',            fn: function () { return getBosa(); }, pick: fmtBosa },
	{ key: 'ri',        title: 'RI 身份（getRi）',                fn: function () { return getRi(); },   pick: fmtRi },
	{ key: 'iptv',      title: 'IPTV 业务（getIptv）',            fn: function () { return getIptv(); }, pick: j },
	{ key: 'iptvbr',    title: 'IPTV 桥（getIptvBridge）',        fn: function () { return getIptvBridge(); }, pick: j },
	{ key: 'iptvcfg',   title: 'IPTV 全局参数（getIptvCfg）',     fn: function () { return getIptvCfg(); },    pick: j }
];

/* 日志与内核（标签3） */
var LOGS = [
	{ key: 'logs',    title: '启动 / 编排链日志（msgmgr + appmgr 尾部 500 行）', fn: function () { return getLogs(500); },
	  pick: function (r) { return r ? (String(r.logs || '') + '\n[noomci] ' + String(r.noomci === undefined ? '' : r.noomci)) : ''; } },
	{ key: 'authlog', title: '认证重登日志（/tmp/onu_auth_relog.log）', fn: function () { return getAuthLog(); },
	  pick: function (r) { return (r && r.log) || ''; } },
	{ key: 'dmesg',   title: '内核日志（dmesg）', fn: function () { return runCommand('dmesg'); },
	  pick: function (r) { return (r && (r.output !== undefined ? r.output : r.error)) || ''; } }
];

var ALL = SOURCES.concat(LOGS);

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

		this.srcBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);
		this.logBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);
		this.ponBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);

		var wrapper = E('div', {}, [
			E('div', { 'class': 'cbi-section', 'data-tab': 'sources', 'data-tab-title': '诊断原文' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			]),
			E('div', { 'class': 'cbi-section', 'data-tab': 'pon', 'data-tab-title': 'PON 协议命令' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			]),
			E('div', { 'class': 'cbi-section', 'data-tab': 'logs', 'data-tab-title': '日志与内核' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			])
		]);

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['调试诊断']),
			E('div', { 'class': 'onu-note' }, [
				'全插件散落的原始输出 / 日志集中在本页（只读）；PON 协议诊断命令按当前 PON 模式列出，经 runCommand 白名单执行。',
				'「下载调试包」把三栏内容合成一个 txt 下载到本地（不落设备盘）。'
			]),
			E('div', { 'style': 'margin:8px 0;display:flex;gap:8px;flex-wrap:wrap' }, [
				common.button('刷新', null, function () { self.collect(); self.paintPon(); }),
				common.button('下载调试包', 'primary', function () { self.dlAll(); })
			]),
			E('div', { 'id': 'dbg-msg', 'class': 'onu-note', 'style': 'min-height:1.2em' }, []),
			wrapper
		]);

		var panes = {};
		Array.prototype.forEach.call(wrapper.childNodes, function (pn) {
			panes[pn.getAttribute('data-tab')] = pn;
		});
		panes.sources.innerHTML = ''; panes.sources.appendChild(this.srcBox);
		panes.pon.innerHTML = '';     panes.pon.appendChild(this.ponBox);
		panes.logs.innerHTML = '';    panes.logs.appendChild(this.logBox);

		ui.tabs.initTabGroup(wrapper.childNodes);

		this.collect();
		this.paintPon();
		return v;
	},

	renderDetailList: function (box, list, texts) {
		box.innerHTML = '';
		for (var i = 0; i < list.length; i++) {
			var s = list[i];
			var txt = texts[s.key] === undefined ? '（未采集）' : texts[s.key];
			var lines = txt ? txt.split('\n').length : 0;
			box.appendChild(E('details', { 'style': 'margin-top:8px' }, [
				E('summary', {}, [s.title + '（' + (lines ? (lines + ' 行') : '空') + '）']),
				common.dump(txt || '（空）')
			]));
		}
	},

	/* 采集全部源（并发）；.then 里碰 DOM */
	collect: function () {
		var self = this;
		this._texts = {};
		var msg = document.getElementById('dbg-msg');
		if (msg) msg.textContent = '正在采集调试信息 …';
		var jobs = ALL.map(function (s) {
			return s.fn().then(function (r) {
				self._texts[s.key] = s.pick(r);
			}, function (e) {
				self._texts[s.key] = '（采集失败：' + String(e) + '）';
			});
		});
		return Promise.all(jobs).then(function () {
			if (self.srcBox) self.renderDetailList(self.srcBox, SOURCES, self._texts);
			if (self.logBox) self.renderDetailList(self.logBox, LOGS, self._texts);
			if (msg) msg.textContent = '采集完成（' + new Date().toLocaleTimeString() + '）；可切换标签查看或点「下载调试包」。';
		});
	},

	/* PON 协议诊断（按模式过滤）：先取模式，.then 里画命令行 */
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
		var box = this.ponBox;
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
		box.appendChild(E('div', { 'class': 'onu-note' }, [
			'当前模式家族：' + String(m) + '；只列出适用命令（只读），经 runCommand 白名单执行。'
		]));
		box.appendChild(rows.length ? E('div', { 'class': 'onu-fields' }, rows)
		                            : E('div', { 'class': 'onu-note' }, ['当前模式下没有适用的诊断命令。']));
		this.ponOut = E('div', { 'id': 'dbg-pon-out', 'style': 'margin-top:8px' });
		box.appendChild(this.ponOut);
	},

	runPonCmd: function (c) {
		var out = this.ponOut;
		var self = this;
		if (!out) return;
		out.innerHTML = '';
		out.appendChild(E('div', { 'class': 'onu-note' }, ['执行: ' + c.cmd]));
		var tag = '########## ' + c.label + ' :: ' + c.cmd + ' ##########';
		out.appendChild(E('div', { 'class': 'onu-note' }, ['执行中…']));
		runCommand(c.cmd).then(function (r) {
			var txt = (r && r.error) ? String(r.error) : ((r && r.output) || '');
			out.innerHTML = '';
			if (r && r.error) out.appendChild(E('div', { 'class': 'onu-errbox' }, [txt]));
			else out.appendChild(common.dump(txt || '（无输出）'));
			self._ponOut.push(tag + '\n' + (txt || '（无输出）'));
		}).catch(function (e) {
			var txt = String(e);
			out.innerHTML = '';
			out.appendChild(E('div', { 'class': 'onu-errbox' }, [txt]));
			self._ponOut.push(tag + '\n' + txt);
		});
	},

	/* 整包下载：纯前端 Blob */
	dlAll: function () {
		var self = this;
		var lines = [
			'ONU / ONUWrt 调试包（debug2）',
			'生成时间: ' + new Date().toString(),
			'源数量: ' + ALL.length,
			'====================================================='
		];
		var appendList = function (list) {
			for (var i = 0; i < list.length; i++) {
				var s = list[i];
				lines.push('');
				lines.push('########## [' + s.key + '] ' + s.title + ' ##########');
				lines.push(self._texts[s.key] !== undefined ? self._texts[s.key] : '（未采集）');
			}
		};
		appendList(SOURCES);
		appendList(LOGS);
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
		var msg = document.getElementById('dbg-msg');
		if (msg) msg.textContent = '已触发下载：' + a.download + '（若浏览器拦截，请允许本站下载）。';
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
