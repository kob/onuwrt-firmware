'use strict';
'require view';
'require poll';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * 状态总览 —— 多标签页（设备总览 / PON 链路 / WAN / 局域网 / 无线 / 语音 / USB）
 *
 * 数据源：
 *   luci.onu.getStatusTab(tab) -> { ok, tab, sections=[{kind:'kv'|'table'|'note', ...}], pon? }
 *     - overview : 设备总览（设备基本信息 / PON 信息 / 网关注册信息 / 业务信息 / 以太网口）
 *     - wan      : IPv4 / IPv6 连接信息（netifd 实时优先，回退原厂模型）
 *     - lan      : 以太网接口状态 + 动态 IP 分配（Hosts）
 *     - wifi     : 无线状态（本机无 Wi-Fi 模块时给出说明）
 *     - voice    : 语音服务概况 + 语音线路
 *     - usb      : USB 状态 + 设备列表
 *     - pon      : 返回 pon = onu_ponlib.collect_status(false)，
 *                  本页用与旧 status.js 相同的摘要卡片 / GEM-VLAN 渲染
 *   luci.onu.getStatus(details) / getLogs(lines)：PON 标签的「查看详细状态」「查看启动日志」
 *
 * 标签切换机制同 LuCI 官方 status/routes 页：ui.tabs.initTabGroup(panes)，
 * 点击标签会派发 cbi-tab-active 事件（detail.tab），据此懒加载对应标签页并做 30s 轮询。
 */

var callStatus = rpc.declare({
	object: 'luci.onu', method: 'getStatus', params: ['details']
});
var callLogs = rpc.declare({
	object: 'luci.onu', method: 'getLogs', params: ['lines']
});
var callTab = rpc.declare({
	object: 'luci.onu', method: 'getStatusTab', params: ['tab']
});

var TABS = [
	{ id: 'overview', title: '设备总览' },
	{ id: 'pon',      title: 'PON 链路' },
	{ id: 'wan',      title: 'WAN 信息' },
	{ id: 'lan',      title: '局域网' },
	{ id: 'wifi',     title: '无线信息' },
	{ id: 'voice',    title: '语音信息' },
	{ id: 'usb',      title: 'USB 信息' }
];

function show(v) {
	if (v === null || v === undefined || v === '') return '—';
	return String(v);
}

/* level -> 卡片边框色（与旧 status.js 一致） */
function levelClass(lv) {
	switch (lv) {
		case 'ok':   return 'onu-ok';
		case 'warn': return 'onu-warn';
		case 'err':  return 'onu-err';
		case 'info': return 'onu-info';
		default:     return '';
	}
}

function summaryCard(item) {
	var kids = [
		E('div', { 'class': 'onu-label' }, [String(item.label || '')]),
		E('div', { 'class': 'onu-val' }, [String(item.value === undefined ? '' : item.value)])
	];

	if (item.bars && item.bars.length) {
		for (var i = 0; i < item.bars.length; i++) {
			var b = item.bars[i];
			kids.push(E('div', { 'class': 'onu-bar' }, [
				E('i', {
					'class': String(b.cls || ''),
					'style': 'width:' + (Number(b.pct) || 0) + '%'
				}, [])
			]));
		}
	}

	var st = 'onu-card';
	if (item.wide) st += ' onu-wide';
	var lc = levelClass(item.level);
	if (lc) st += ' ' + lc;

	return E('div', { 'class': st }, kids);
}

function renderSummary(st) {
	var out = [];
	var groups = st.summary_groups || [];
	var items = st.summary || [];

	if (!Array.isArray(groups) || !groups.length) {
		var flat = [];
		for (var i = 0; i < items.length; i++) flat.push(summaryCard(items[i]));
		return [E('div', { 'class': 'onu-summary' }, flat)];
	}

	for (var g = 0; g < groups.length; g++) {
		var gid = groups[g].id;
		var mine = [];
		for (var j = 0; j < items.length; j++) {
			if (items[j].group === gid) mine.push(summaryCard(items[j]));
		}
		if (!mine.length) continue;
		out.push(common.section(String(groups[g].name || gid),
			E('div', { 'class': 'onu-summary' }, mine)));
	}
	return out;
}

function renderGemVlan(gv) {
	gv = gv || {};
	var rows = gv.rows || [];
	if (!Array.isArray(rows) || !rows.length) {
		return common.section('GEM / VLAN 分析',
			E('div', { 'class': 'onu-note' }, [String(gv.note || '无数据')]));
	}
	var keys = Object.keys(rows[0]);
	var head = E('tr', {}, keys.map(function (k) { return E('th', {}, [k]); }));
	var body = rows.map(function (r) {
		return E('tr', {}, keys.map(function (k) {
			return E('td', {}, [show(r[k])]);
		}));
	});
	return common.section('GEM / VLAN 分析',
		E('div', { 'style': 'overflow-x:auto' }, [
			E('table', { 'class': 'table' }, [head].concat(body))
		]),
		gv.note ? E('div', { 'class': 'onu-note' }, [String(gv.note)]) : '');
}

/* ---- 通用 section 渲染：kind = kv | table | note ---- */

function renderKV(sec) {
	var items = sec.items || [];
	var rows = [];
	for (var i = 0; i < items.length; i++) {
		var it = items[i] || {};
		rows.push(E('div', { 'class': 'onu-field' }, [
			E('span', { 'class': 'onu-fk' }, [String(it.k || '')]),
			E('span', { 'class': 'onu-fv' }, [show(it.v)])
		]));
	}
	if (!rows.length) rows.push(E('div', { 'class': 'onu-note' }, ['（无数据）']));
	return E('div', { 'class': 'onu-fields' }, rows);
}

function renderTable(sec) {
	var head = Array.isArray(sec.head) ? sec.head : [];
	var rows = Array.isArray(sec.rows) ? sec.rows : [];
	var trs = [];
	if (head.length) {
		trs.push(E('tr', {}, head.map(function (h) { return E('th', {}, [String(h)]); })));
	}
	if (!rows.length) {
		trs.push(E('tr', {}, [E('td', { 'colspan': Math.max(head.length, 1) },
			[E('em', {}, ['（无数据）'])])]));
	} else {
		for (var i = 0; i < rows.length; i++) {
			var r = rows[i] || [];
			trs.push(E('tr', {}, r.map(function (c) { return E('td', {}, [show(c)]); })));
		}
	}
	return E('div', { 'style': 'overflow-x:auto' }, [
		E('table', { 'class': 'table' }, trs)
	]);
}

function renderSection(sec) {
	if (!sec) return '';
	if (sec.kind === 'kv') {
		return common.section(String(sec.title || ''), renderKV(sec));
	}
	if (sec.kind === 'table') {
		return common.section(String(sec.title || ''), renderTable(sec));
	}
	if (sec.kind === 'note') {
		return common.section(String(sec.title || ''), E('div', { 'class': 'onu-note' }, [String(sec.text || '')]));
	}
	return '';
}

return view.extend({
	render: function () {
		var self = this;
		this._panes = {};
		this._active = null;
		this._ponDom = null;
		this._detailOpen = false;
		this._bootOpen = false;

		var wrapper = E('div', { 'class': 'onu-tabs' }, TABS.map(function (t) {
			var pane = E('div', {
				'data-tab': t.id,
				'data-tab-title': t.title
			}, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			]);
			self._panes[t.id] = pane;
			pane.addEventListener('cbi-tab-active', function (ev) {
				var id = (ev && ev.detail && ev.detail.tab) || t.id;
				self._active = id;
				self.loadTab(id);
			});
			return pane;
		}));

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['设备状态']),
			E('div', { 'class': 'onu-note' }, [
				'聚合原厂状态信息：设备总览 / PON 链路 / WAN / 局域网 / 无线 / 语音 / USB。',
				'点击顶部标签切换视图，每 30 秒自动刷新当前标签页的数据。'
			]),
			wrapper
		]);

		ui.tabs.initTabGroup(wrapper.childNodes);

		poll.add(function () {
			if (!self._active) return;
			return self.loadTab(self._active);
		}, 30);

		return v;
	},

	/* 切换标签或轮询时加载数据 */
	loadTab: function (id) {
		var self = this;
		var pane = this._panes[id];
		if (!pane) return Promise.resolve();
		if (id === 'pon') return this.loadPon();

		return callTab(id).then(function (res) {
			res = res || {};
			if (res.ok === false) {
				pane.innerHTML = '';
				pane.appendChild(E('div', { 'class': 'onu-errbox' }, [String(res.error || '读取失败')]));
				return;
			}
			var secs = Array.isArray(res.sections) ? res.sections : [];
			pane.innerHTML = '';
			if (!secs.length) {
				pane.appendChild(E('div', { 'class': 'onu-note' }, ['（无数据）']));
				return;
			}
			for (var i = 0; i < secs.length; i++) {
				var el = renderSection(secs[i]);
				if (el) pane.appendChild(el);
			}
		}).catch(function (e) {
			console.error('[onu-status-tab] ' + id, e);
			pane.innerHTML = '';
			pane.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	/* ---- PON 链路标签（沿用旧 status.js 的摘要 / 详细状态 / 启动日志） ---- */
	ensurePonDom: function (pane) {
		if (this._ponDom) return this._ponDom;

		var self = this;
		var btnDetail = common.button('查看详细状态', null, function () { self.toggleDetails(); });
		var btnBoot = common.button('查看启动日志', null, function () { self.toggleBoot(); });
		var top = E('div', {});
		var body = E('div', {});
		var detail = E('div', {});
		var boot = E('div', {});

		pane.innerHTML = '';
		pane.appendChild(E('div', { 'style': 'margin:8px 0;display:flex;gap:8px;flex-wrap:wrap' }, [
			btnDetail, btnBoot
		]));
		pane.appendChild(top);
		pane.appendChild(body);
		pane.appendChild(detail);
		pane.appendChild(boot);

		this._ponDom = {
			top: top, body: body, detail: detail, boot: boot,
			btnDetail: btnDetail, btnBoot: btnBoot
		};
		return this._ponDom;
	},

	loadPon: function () {
		var self = this;
		var pane = this._panes.pon;
		if (!pane) return Promise.resolve();
		var dom = this.ensurePonDom(pane);

		return callTab('pon').then(function (res) {
			self.paintPon((res && res.pon) || {});
		}).catch(function (e) {
			console.error('[onu-status-pon]', e);
			dom.top.innerHTML = '';
			dom.top.appendChild(common.card('PON 状态', '读取失败', String(e), 'warn'));
		});
	},

	paintPon: function (st) {
		var dom = this._ponDom;
		if (!dom) return;
		st = st || {};

		dom.top.innerHTML = '';
		dom.body.innerHTML = '';

		if (st.ok === false || st.fallback) {
			dom.top.appendChild(common.card('ponlib 不可用', '降级',
				'onu_ponlib.lua 加载失败 —— 原始输出见「调试诊断」页', 'warn'));
			return;
		}

		if (!Array.isArray(st.summary) || !st.summary.length) {
			dom.top.appendChild(common.card('PON 状态', '无数据',
				'onu_ponlib 未返回摘要数据', 'warn'));
			return;
		}

		var secs = renderSummary(st);
		for (var i = 0; i < secs.length; i++) dom.top.appendChild(secs[i]);

		dom.body.appendChild(renderGemVlan(st.gem_vlan));
	},

	/* PON · 详细区块：点击才拉 details=1 */
	toggleDetails: function () {
		var dom = this._ponDom;
		if (!dom) return;
		var self = this;

		if (this._detailOpen) {
			this._detailOpen = false;
			dom.detail.innerHTML = '';
			dom.btnDetail.textContent = '查看详细状态';
			return;
		}

		dom.btnDetail.disabled = true;
		dom.btnDetail.textContent = '读取中…';
		callStatus(1).then(function (st) {
			dom.btnDetail.disabled = false;
			dom.btnDetail.textContent = '收起详细状态';
			self._detailOpen = true;
			dom.detail.innerHTML = '';

			st = st || {};
			if (st.ok === false || st.fallback) {
				dom.detail.appendChild(common.section('状态诊断 · 详细区块',
					E('div', { 'class': 'onu-note' }, ['ponlib 不可用，无详细区块。'])));
				return;
			}

			var list = st.sections || [];
			var kids = [];
			for (var j = 0; j < list.length; j++) {
				if (!list[j]) continue;
				kids.push(common.section(
					String(list[j].title || ('区块 ' + (j + 1))),
					common.dump(list[j].body)));
			}
			if (!kids.length) kids.push(E('div', { 'class': 'onu-note' }, ['本次未返回详细区块。']));
			dom.detail.appendChild(common.section.apply(null,
				['状态诊断 · 详细区块'].concat(kids)));
		}).catch(function (e) {
			dom.btnDetail.disabled = false;
			dom.btnDetail.textContent = '查看详细状态';
			console.error('[onu-status-details]', e);
		});
	},

	/* PON · 启动日志：点击才拉 getLogs */
	toggleBoot: function () {
		var dom = this._ponDom;
		if (!dom) return;
		var self = this;

		if (this._bootOpen) {
			this._bootOpen = false;
			dom.boot.innerHTML = '';
			dom.btnBoot.textContent = '查看启动日志';
			return;
		}

		dom.btnBoot.disabled = true;
		dom.btnBoot.textContent = '读取中…';
		callLogs(200).then(function (r) {
			dom.btnBoot.disabled = false;
			dom.btnBoot.textContent = '收起启动日志';
			self._bootOpen = true;
			r = r || {};
			var noomci = String(r.noomci || '未知');
			dom.boot.innerHTML = '';
			dom.boot.appendChild(common.section('状态诊断 · 启动 / 编排链日志',
				E('div', { 'class': 'onu-note' }, [
					'来源：onu-ctl logs → /tmp/msgmgr.log + /tmp/appmgr.log 尾部 200 行（非 logread）。'
				]),
				E('div', { 'class': 'onu-note' }, [
					'noomci: ' + noomci + (noomci === 'on' ? '（OMCI 已禁用）' : '（OMCI 启用）')
				]),
				common.dump(r.logs || '')));
		}).catch(function (e) {
			dom.btnBoot.disabled = false;
			dom.btnBoot.textContent = '查看启动日志';
			console.error('[onu-status-boot]', e);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
