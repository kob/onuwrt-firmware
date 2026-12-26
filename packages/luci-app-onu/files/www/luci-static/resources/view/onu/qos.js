'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * QoS 设置（原厂数据模型）
 * 真源 = InternetGatewayDevice.X_CT-COM_UplinkQoS / X_CT-COM_DownlinkQoS
 * 与设备原厂 Web（8080）QoS 页面同一份配置；写经 onu-ctl qosv_*（cfg_cmd via glrun），
 * 模型变更由原厂 adaptmgr 下发硬件。
 */

var getQos = rpc.declare({ object: 'luci.onu', method: 'getQos' });
var setQosBasic = rpc.declare({ object: 'luci.onu', method: 'setQosBasic', params: [ 'dir', 'enable' ] });
var setQosQueues = rpc.declare({ object: 'luci.onu', method: 'setQosQueues', params: [ 'dir', 'plan', 'bandwidth', 'p8021', 'dscp', 'queues' ] });
var addQosApp = rpc.declare({ object: 'luci.onu', method: 'addQosApp', params: [ 'name', 'queue' ] });
var delQosApp = rpc.declare({ object: 'luci.onu', method: 'delQosApp', params: [ 'index' ] });
var addQosClass = rpc.declare({ object: 'luci.onu', method: 'addQosClass', params: [ 'dir', 'spec' ] });
var delQosClass = rpc.declare({ object: 'luci.onu', method: 'delQosClass', params: [ 'dir', 'index' ] });

var APP_NAMES = [ 'TR069', 'VOIP', 'IPTV', 'INTERNET', 'OTHER', 'VR' ];
var PLANS = [ [ 'priority', '优先级 (PQ)' ], [ 'weight', '权重 (WRR)' ], [ 'car', '速率 (CAR)' ] ];
var CTYPES = [ '', 'SMAC', '8021P', 'SIP', 'DIP', 'SPORT', 'DPORT', 'TOS', 'DSCP', 'WANInterface', 'LANInterface', 'TC', 'FL' ];
var PROTOS = [ '', 'TCP', 'UDP', 'ICMP', 'RTP' ];
var QUEUE_IDS = [ '1', '2', '3', '4', '5', '6', '7', '8' ];

function dirName(d) { return d === 'up' ? '上行' : '下行'; }

function planName(p) {
	return ({ priority: 'PQ', weight: 'WRR', car: 'CAR' })[p] || p || '?';
}

function options(pairs, cur) {
	return pairs.map(function(p) {
		if (typeof p === 'string')
			return E('option', { value: p, selected: (String(cur) === String(p)) ? '' : null }, [ p || '（不指定）' ]);
		return E('option', { value: p[0], selected: (String(cur) === String(p[0])) ? '' : null }, [ p[1] ]);
	});
}

function num(id, val, min, max, width) {
	return E('input', {
		type: 'number', id: id, value: val, min: min, max: max,
		'class': 'cbi-input-text',
		style: 'flex:0 0 ' + (width || 70) + 'px;width:' + (width || 70) + 'px'
	});
}

function chk(id, val) {
	return E('input', { type: 'checkbox', id: id, checked: val ? '' : null });
}

function sel(id, pairs, cur) {
	return E('select', { 'class': 'cbi-input-select', id: id }, options(pairs, cur));
}

function lbl(id, text, ctl) {
	return E('label', { for: id, style: 'margin-right:10px' }, [ ctl, ' ' + text ]);
}

function note(text) { return E('div', { 'class': 'onu-note' }, [ text ]); }

function msg(self, text, isErr) {
	var box = document.getElementById('qos-msg');
	if (!box) return;
	box.innerHTML = '';
	box.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [ String(text) ]));
}

function act(self, label, p) {
	msg(self, label + '…', false);
	return Promise.resolve(p).then(function(r) {
		if (r && r.error) { msg(self, '错误: ' + r.error, true); return; }
		if (r && r.ok === false) { msg(self, label + '失败: ' + (r.output || '未知'), true); return; }
		msg(self, label + '成功' + (r && r.output ? '：' + r.output : ''), false);
		return self.load();
	}).catch(function(e) { msg(self, '异常: ' + e, true); });
}

function condText(c) {
	var s = c.type;
	if (c.min !== '' || c.max !== '') s += ' ' + (c.min || '?') + '~' + (c.max || '?');
	if (c.proto) s += ' [' + c.proto + ']';
	return s;
}

function val(id, dflt) {
	var e = document.getElementById(id);
	return e ? String(e.value).trim() : (dflt || '');
}

function on(id) {
	var e = document.getElementById(id);
	return (e && e.checked) ? 1 : 0;
}

function renderQueues(dir, t) {
	var up = (dir === 'up');
	var rows = [ E('tr', {}, [
		E('th', {}, [ '队列' ]), E('th', {}, [ '使能' ]), E('th', {}, [ '优先级 (1 最高)' ]),
		E('th', {}, [ '权重 (0-100)' ]), up ? E('th', {}, [ 'Car 限速 kbps (-1 不限)' ]) : E('th', {}, [ 'Car' ])
	]) ];
	(t.queues || []).forEach(function(q) {
		rows.push(E('tr', {}, [
			E('td', {}, [ '队列 ' + q.idx ]),
			E('td', {}, [ chk('q-' + dir + '-q' + q.idx + '-en', q.enable) ]),
			E('td', {}, [ num('q-' + dir + '-q' + q.idx + '-pri', q.priority || 1, 1, 8) ]),
			E('td', {}, [ num('q-' + dir + '-q' + q.idx + '-wei', q.weight || 0, 0, 100) ]),
			E('td', {}, [ up ? num('q-' + dir + '-q' + q.idx + '-car', (q.car === null || q.car === undefined) ? -1 : q.car, -1, 10000000, 100)
				: E('span', { 'class': 'onu-note' }, [ '—' ]) ])
		]));
	});
	if (!(t.queues || []).length) rows.push(E('tr', {}, [ E('td', { colspan: 5 }, [ '（模型中没有队列条目）' ]) ]));
	return E('table', {}, rows);
}

function renderApps(apps, self) {
	var rows = [ E('tr', {}, [ E('th', {}, [ '序号' ]), E('th', {}, [ '业务名称' ]), E('th', {}, [ '分类队列' ]), E('th', {}, [ '操作' ]) ]) ];
	(apps || []).forEach(function(a) {
		rows.push(E('tr', {}, [
			E('td', {}, [ String(a.idx) ]),
			E('td', {}, [ String(a.name) ]),
			E('td', {}, [ 'Q' + a.queue ]),
			E('td', {}, [ common.button('删除', 'danger', function() {
				act(self, '删除业务映射', delQosApp(String(a.idx)));
			}) ])
		]));
	});
	if (!(apps || []).length) rows.push(E('tr', {}, [ E('td', { colspan: 4 }, [ '（暂无业务映射）' ]) ]));
	return E('table', {}, rows);
}

function classRow(dir, c, self) {
	var conds = (c.conds || []).map(condText).join('；') || '—';
	return E('tr', {}, [
		E('td', {}, [ String(c.idx) ]),
		E('td', {}, [ 'Q' + c.queue ]),
		dir === 'up' ? E('td', {}, [ c.qenable ? '启用' : '停用' ]) : '',
		E('td', {}, [ String(c.dscp) ]),
		E('td', {}, [ String(c.p8021) ]),
		E('td', {}, [ c.rate ? (c.rate + ' kbps') : '—' ]),
		E('td', {}, [ conds ]),
		E('td', {}, [ common.button('删除', 'danger', function() {
			act(self, '删除分类规则', delQosClass(dir, String(c.idx)));
		}) ])
	]);
}

function renderClasses(dir, t, self) {
	var up = (dir === 'up');
	var rows = [ E('tr', {}, [
		E('th', {}, [ '序号' ]), E('th', {}, [ '队列' ]), up ? E('th', {}, [ '队列优先级使能' ]) : '',
		E('th', {}, [ 'DSCP 标记' ]), E('th', {}, [ '8021P 标记' ]), E('th', {}, [ '速率限制' ]),
		E('th', {}, [ '匹配条件' ]), E('th', {}, [ '操作' ])
	]) ];
	(t.classes || []).forEach(function(c) { rows.push(classRow(dir, c, self)); });
	if (!(t.classes || []).length) rows.push(E('tr', {}, [ E('td', { colspan: up ? 8 : 7 }, [ '（暂无分类规则）' ]) ]));
	return E('table', {}, rows);
}

function renderClassForm(dir) {
	var up = (dir === 'up');
	var kids = [];
	kids.push(lbl('q-' + dir + '-c-queue', '队列', sel('q-' + dir + '-c-queue', QUEUE_IDS.map(function(q) { return [ q, 'Q' + q ]; }), '1')));
	if (up) kids.push(lbl('q-' + dir + '-c-qen', '队列优先级使能', chk('q-' + dir + '-c-qen', true)));
	kids.push(lbl('q-' + dir + '-c-dscp', 'DSCP 标记', num('q-' + dir + '-c-dscp', 0, 0, 63)));
	kids.push(lbl('q-' + dir + '-c-p8021', '8021P 标记', num('q-' + dir + '-c-p8021', 0, 0, 7)));
	kids.push(lbl('q-' + dir + '-c-rate', '速率限制 kbps', num('q-' + dir + '-c-rate', 0, 0, 1000000, 90)));

	var condRows = [];
	for (var i = 1; i <= 3; i++) {
		condRows.push(E('tr', {}, [
			E('td', {}, [ '条件 ' + i ]),
			E('td', {}, [ sel('q-' + dir + '-c-t' + i, CTYPES, '') ]),
			E('td', {}, [ E('input', { type: 'text', 'class': 'cbi-input-text', id: 'q-' + dir + '-c-min' + i, placeholder: '最小值 / URI', style: 'width:160px' }) ]),
			E('td', {}, [ E('input', { type: 'text', 'class': 'cbi-input-text', id: 'q-' + dir + '-c-max' + i, placeholder: '最大值 (URI 型留空)', style: 'width:160px' }) ]),
			E('td', {}, [ sel('q-' + dir + '-c-proto' + i, PROTOS, '') ])
		]));
	}
	return E('div', {}, [
		E('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0' }, kids),
		E('table', {}, [ E('tr', {}, [
			E('th', {}, [ '' ]), E('th', {}, [ '类型' ]), E('th', {}, [ 'Min' ]), E('th', {}, [ 'Max' ]), E('th', {}, [ '协议' ])
		]) ].concat(condRows)),
		note('条件类型：SMAC/DIP/SIP 为 MAC/IP，SPORT/DPORT 为端口，TOS/DSCP 为 TOS 值，WANInterface/LANInterface 在 Min 填接口 URI（URI 型 Max 留空），TC/FL 见原厂定义。条件最少填 1 条、最多 3 条。')
	]);
}

function renderDir(dir, t, self, apps) {
	var up = (dir === 'up');
	var kids = [];

	kids.push(E('div', { style: 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:8px' }, [
		lbl('q-' + dir + '-en', dirName(dir) + ' QoS 开关', chk('q-' + dir + '-en', t.enable)),
		common.button('保存开关', 'primary', function() {
			act(self, dirName(dir) + ' QoS 开关保存', setQosBasic(dir, String(on('q-' + dir + '-en'))));
		})
	]));

	var planSel = sel('q-' + dir + '-plan', PLANS, t.plan || 'priority');
	planSel.addEventListener('change', function() { syncPlanCols(dir); });
	kids.push(E('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0' }, [
		lbl('q-' + dir + '-bw', '总带宽 kbps', num('q-' + dir + '-bw', t.bandwidth || 0, 0, 10000000, 110)),
		lbl('q-' + dir + '-plan', '调度方案', planSel),
		lbl('q-' + dir + '-p8021', '使能 802.1P 标记', chk('q-' + dir + '-p8021', t.p8021)),
		lbl('q-' + dir + '-dscp', '使能 DSCP 标记', chk('q-' + dir + '-dscp', t.dscp)),
		common.button('保存队列配置', 'primary', function() { saveQueues(self, dir); })
	]));

	kids.push(E('h4', { style: 'margin:12px 0 4px' }, [ '队列（PriorityQueue）' ]));
	kids.push(renderQueues(dir, t));
	if (!(t.queues || []).length) kids.push(note('模型中队列条目数为 0，无法保存队列配置；请先在原厂页面或数据模型补全队列条目。'));

	if (up) {
		kids.push(E('h4', { style: 'margin:12px 0 4px' }, [ '业务映射（App → 队列）' ]));
		kids.push(renderApps(apps, self));
		kids.push(E('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0' }, [
			lbl('q-app-name', '业务', sel('q-app-name', APP_NAMES.map(function(n) { return [ n, n ]; }), 'INTERNET')),
			lbl('q-app-q', '队列', sel('q-app-q', QUEUE_IDS.map(function(q) { return [ q, 'Q' + q ]; }), '1')),
			common.button('添加业务映射', 'primary', function() {
				act(self, '添加业务映射', addQosApp(val('q-app-name'), val('q-app-q')));
			})
		]));
	}

	kids.push(E('h4', { style: 'margin:12px 0 4px' }, [ '分类规则（Classification）' ]));
	kids.push(renderClasses(dir, t, self));
	kids.push(E('details', { style: 'margin-top:8px' }, [
		E('summary', {}, [ '添加分类规则' ]),
		E('div', { style: 'padding:10px 12px' }, [
			renderClassForm(dir),
			E('div', { style: 'margin-top:8px' }, [ common.button('添加分类规则', 'primary', function() { saveClass(self, dir); }) ])
		])
	]));

	return E('div', { 'class': 'onu-sec' }, [ E('h3', {}, [ dirName(dir) + ' QoS（' + (up ? 'X_CT-COM_UplinkQoS' : 'X_CT-COM_DownlinkQoS') + '）' ]) ].concat(kids));
}

function syncPlanCols(dir) {
	var pl = val('q-' + dir + '-plan', 'priority');
	for (var i = 1; i <= 8; i++) {
		var p = document.getElementById('q-' + dir + '-q' + i + '-pri');
		var w = document.getElementById('q-' + dir + '-q' + i + '-wei');
		var c = document.getElementById('q-' + dir + '-q' + i + '-car');
		if (p) p.disabled = (pl !== 'priority');
		if (w) w.disabled = (pl !== 'weight');
		if (c) c.disabled = (pl !== 'car');
	}
}

function saveQueues(self, dir) {
	var t = self.q[dir] || {};
	var items = (t.queues || []).map(function(q) {
		var car = (dir === 'up') ? val('q-' + dir + '-q' + q.idx + '-car', '-1') : '-1';
		return [ q.idx, on('q-' + dir + '-q' + q.idx + '-en'), val('q-' + dir + '-q' + q.idx + '-pri', '1'), val('q-' + dir + '-q' + q.idx + '-wei', '0'), car ].join(',');
	});
	if (!items.length) { msg(self, '模型中没有队列条目，无法保存', true); return; }
	act(self, dirName(dir) + ' 队列配置保存', setQosQueues(dir, val('q-' + dir + '-plan', 'priority'), val('q-' + dir + '-bw', '0'), String(on('q-' + dir + '-p8021')), String(on('q-' + dir + '-dscp')), items.join(';')));
}

function saveClass(self, dir) {
	var up = (dir === 'up');
	var conds = [];
	for (var i = 1; i <= 3; i++) {
		var ty = val('q-' + dir + '-c-t' + i);
		if (!ty) continue;
		var mn = val('q-' + dir + '-c-min' + i);
		var mx = val('q-' + dir + '-c-max' + i);
		var pr = val('q-' + dir + '-c-proto' + i);
		if (mn === '') { msg(self, '第 ' + i + ' 个条件的 Min 不能为空', true); return; }
		if (mx === '' && ty !== 'WANInterface' && ty !== 'LANInterface') { msg(self, '第 ' + i + ' 个条件的 Max 不能为空', true); return; }
		conds.push([ ty, mn, mx || mn, pr ]);
	}
	if (!conds.length) { msg(self, '至少填写 1 个匹配条件', true); return; }
	var spec = [
		val('q-' + dir + '-c-queue', '1'),
		up ? String(on('q-' + dir + '-c-qen')) : '0',
		val('q-' + dir + '-c-dscp', '0'),
		val('q-' + dir + '-c-p8021', '0'),
		val('q-' + dir + '-c-rate', '0'),
		String(conds.length)
	].concat([].concat.apply([], conds)).join('|');
	act(self, dirName(dir) + ' 添加分类规则', addQosClass(dir, spec));
}

function paint(self, el) {
	var q = self.q || {};
	var up = q.up || {};
	var dn = q.down || {};
	var kids = [];

	kids.push(E('div', { 'class': 'onu-summary' }, [
		common.card('上行 QoS', up.enable ? '已开启' : '已关闭', '总带宽 ' + (up.bandwidth || 0) + ' kbps / 方案 ' + planName(up.plan), up.enable ? 'ok' : 'warn'),
		common.card('下行 QoS', dn.enable ? '已开启' : '已关闭', '总带宽 ' + (dn.bandwidth || 0) + ' kbps / 方案 ' + planName(dn.plan), dn.enable ? 'ok' : 'warn'),
		common.card('业务映射 / 分类规则', (q.apps || []).length + ' / ' + (up.classes || []).length + ' + ' + (dn.classes || []).length, '上行 App / 上行分类 + 下行分类', null),
		common.card('adaptmgr', q.adaptmgr ? '运行中' : '未运行', '模型变更需 adaptmgr 下发硬件', q.adaptmgr ? 'ok' : 'warn')
	]));

	kids.push(note('优先级基准（原厂）：TR069 > VOIP > IPTV > INTERNET ↔ OTHER。这里直接改原厂 TR-069 数据模型（与 8080 原厂 QoS 页面同一份配置），适配层 adaptmgr 监听到模型变化后经 qosmgr / qosrule / qdmamgr 下发硬件。'));

	kids.push(renderDir('up', up, self, q.apps));
	kids.push(renderDir('down', dn, self));

	if ((q.wans || []).length) {
		var wrows = [ E('tr', {}, [ E('th', {}, [ 'WAN URI' ]), E('th', {}, [ '名称' ]), E('th', {}, [ '使能' ]) ]) ];
		q.wans.forEach(function(w) {
			wrows.push(E('tr', {}, [ E('td', {}, [ w.uri ]), E('td', {}, [ w.name ]), E('td', {}, [ w.enable ? '启用' : '停用' ]) ]));
		});
		kids.push(E('details', { style: 'margin-top:12px' }, [
			E('summary', {}, [ 'WAN 连接列表（WANInterface 条件可选）' ]),
			E('div', { style: 'padding:10px 12px' }, [ E('table', {}, wrows) ])
		]));
	}

	if (self.lastRaw) {
		kids.push(E('details', { style: 'margin-top:12px' }, [
			E('summary', {}, [ '原始输出（qosv_get）' ]),
			common.dump(self.lastRaw)
		]));
	}

	el.innerHTML = '';
	kids.forEach(function(k) { el.appendChild(k); });
	syncPlanCols('up');
	syncPlanCols('down');
}

return view.extend({
	load: function() {
		var self = this;
		return getQos().then(function(res) {
			if (res && res.error) throw new Error(res.error);
			self.q = (res && res.qos) || {};
			self.lastRaw = (res && res.raw) || '';
			var el = document.getElementById('qos-root');
			if (el) paint(self, el);
		}).catch(function(e) {
			console.error('[qos]', e);
			var el = document.getElementById('qos-root');
			if (el) { el.innerHTML = ''; el.appendChild(E('div', { 'class': 'onu-errbox' }, [ '读取 QoS 配置失败: ' + e ])); }
		});
	},

	render: function() {
		var self = this;
		var root = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, [ 'QoS 设置' ]),
			E('div', { id: 'qos-msg' }, []),
			E('div', { style: 'margin:6px 0 10px' }, [ common.button('刷新', null, function() { self.load(); }) ]),
			E('div', { id: 'qos-root' }, [ note('加载中…') ])
		]);
		setTimeout(function() { self.load(); }, 0);
		return root;
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
