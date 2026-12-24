'use strict';
'require view';
'require poll';
'require rpc';
'require view/onu/common as common';

/*
 * 状态总览 —— 渲染 luci.onu.getStatus 的返回（来自 onu_ponlib.collect_status）
 *
 * 返回结构（2026-09-17 实测定型；z85 复核 rpcd 仍原样委托 collect_status，未变）:
 *   {
 *     ok: true,
 *     summary_groups: [ { id:'reg', name:'注册与链路…' }, ... ],
 *     summary: [ { label, value, level:'ok'|'warn'|'info'|nil, wide:bool,
 *                  group:'reg'|'optical'|'traffic', bars?:[{pct,cls}] } ],
 *     sections: [ { title, body } ],      // details=1 才有内容
 *     gem_vlan: { note, rows:[…] }
 *   }
 *
 * ⚠️ summary 是**数组不是字典**，level 可能为 nil —— 不要假设 k/v。
 *
 * [2026-11-06] 提速重构：
 *   - 轮询只拉 details=0（原为 details=1，每 15s 触发 ponlib 约 39 处 shell 调用、
 *     gponmapcmd 三类映射和十几个详细区块），间隔 15s -> 30s。
 *   - 详细区块（sections）改为「查看详细状态」按钮按需拉 details=1。
 *   - 启动 / 编排链日志（getLogs，原每轮拖 40 行）改为「查看启动日志」按需拉取，
 *     与 noomci 状态一起归到「状态诊断」区；原「编排链控制」页退役。
 */

var callStatus = rpc.declare({
	object: 'luci.onu', method: 'getStatus', params: ['details']
});
var callLogs = rpc.declare({
	object: 'luci.onu', method: 'getLogs', params: ['lines']
});

/* level -> 卡片边框色 */
function levelClass(lv) {
	switch (lv) {
		case 'ok':   return 'onu-ok';
		case 'warn': return 'onu-warn';
		case 'err':  return 'onu-err';
		case 'info': return 'onu-info'; /* [2026-09-27 z49] info 卡数值大字淡蓝 */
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

	if (!groups.length) {
		/* 没有分组信息就平铺 */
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
	if (!rows.length) {
		return common.section('GEM / VLAN 分析',
			E('div', { 'class': 'onu-note' }, [String(gv.note || '无数据')]));
	}
	/* rows 的列名不确定 —— 取第一行的键作为表头 */
	var keys = Object.keys(rows[0]);
	var head = E('tr', {}, keys.map(function (k) { return E('th', {}, [k]); }));
	var body = rows.map(function (r) {
		return E('tr', {}, keys.map(function (k) {
			return E('td', {}, [String(r[k] === undefined ? '' : r[k])]);
		}));
	});
	return common.section('GEM / VLAN 分析',
		E('table', { 'class': 'table' }, [head].concat(body)),
		gv.note ? E('div', { 'class': 'onu-note' }, [String(gv.note)]) : '');
}

return view.extend({
	render: function () {
		var self = this;
		this._detailOpen = false;
		this._bootOpen = false;

		var btnDetail = common.button('查看详细状态', null, function () { self.toggleDetails(); });
		var btnBoot = common.button('查看启动日志', null, function () { self.toggleBoot(); });
		this._btnDetail = btnDetail;
		this._btnBoot = btnBoot;

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['PON 原厂链 — 状态总览']),
			E('div', { 'class': 'onu-note' }, [
				'每 30 秒自动刷新摘要（details=0）。详细状态与启动日志按需加载，不随轮询重复采集。',
				'「PON 链路状态」由本应用自持数据源提供（EPON/GPON 自适应）；PON 协议诊断命令见「调试诊断」页。'
			]),
			E('div', { 'style': 'margin:8px 0;display:flex;gap:8px;flex-wrap:wrap' }, [
				btnDetail, btnBoot
			]),
			E('div', { 'id': 'onu-top' }, [common.card('加载中', '…')]),
			E('div', { 'id': 'onu-body' }, []),
			E('div', { 'id': 'onu-detail' }, []),
			E('div', { 'id': 'onu-boot' }, [])
		]);

		var fetchLight = function () {
			return callStatus(0).then(function (st) { self.paint(st); })
				.catch(function (e) { console.error('[onu-status]', e); });
		};

		fetchLight();
		poll.add(fetchLight, 30);

		return v;
	},

	/* 轻量刷新：只重画摘要 + GEM/VLAN，不碰按需区 */
	paint: function (st) {
		st = st || {};
		var top = document.getElementById('onu-top');
		var body = document.getElementById('onu-body');
		if (!top || !body) return;

		top.innerHTML = '';
		body.innerHTML = '';

		/* ponlib 不可用 -> 降级提示（原文归「调试诊断」页） */
		if (st.ok === false || st.fallback) {
			top.appendChild(common.card('ponlib 不可用', '降级',
				'onu_ponlib.lua 加载失败 —— 原始输出见「调试诊断」页', 'warn'));
			return;
		}

		/* 分组卡片 */
		var secs = renderSummary(st);
		for (var i = 0; i < secs.length; i++) top.appendChild(secs[i]);

		/* GEM / VLAN（details=0 也随主流程返回） */
		body.appendChild(renderGemVlan(st.gem_vlan));
	},

	/* 状态诊断 · 详细区块：点击才拉 details=1 */
	toggleDetails: function () {
		var box = document.getElementById('onu-detail');
		if (!box) return;
		var self = this;

		if (this._detailOpen) {
			this._detailOpen = false;
			box.innerHTML = '';
			this._btnDetail.textContent = '查看详细状态';
			return;
		}

		this._btnDetail.disabled = true;
		this._btnDetail.textContent = '读取中…';
		callStatus(1).then(function (st) {
			self._btnDetail.disabled = false;
			self._btnDetail.textContent = '收起详细状态';
			self._detailOpen = true;
			box.innerHTML = '';

			st = st || {};
			if (st.ok === false || st.fallback) {
				box.appendChild(common.section('状态诊断 · 详细区块',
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
			if (!kids.length) kids.push(E('div', { 'class': 'onu-note' },
				['本次未返回详细区块。']));
			/* section() 收的是可变参数，不能把 kids 当单个 child（数组）传进去 */
			box.appendChild(common.section.apply(null,
				['状态诊断 · 详细区块'].concat(kids)));
		}).catch(function (e) {
			self._btnDetail.disabled = false;
			self._btnDetail.textContent = '查看详细状态';
			console.error('[onu-status-details]', e);
		});
	},

	/* 状态诊断 · 启动日志：点击才拉 getLogs（原「编排链控制」页归集于此） */
	toggleBoot: function () {
		var box = document.getElementById('onu-boot');
		if (!box) return;
		var self = this;

		if (this._bootOpen) {
			this._bootOpen = false;
			box.innerHTML = '';
			this._btnBoot.textContent = '查看启动日志';
			return;
		}

		this._btnBoot.disabled = true;
		this._btnBoot.textContent = '读取中…';
		callLogs(200).then(function (r) {
			self._btnBoot.disabled = false;
			self._btnBoot.textContent = '收起启动日志';
			self._bootOpen = true;
			r = r || {};
			var noomci = String(r.noomci || '未知');
			box.innerHTML = '';
			box.appendChild(common.section('状态诊断 · 启动 / 编排链日志',
				E('div', { 'class': 'onu-note' }, [
					'来源：onu-ctl logs → /tmp/msgmgr.log + /tmp/appmgr.log 尾部 200 行（非 logread）。'
				]),
				E('div', { 'class': 'onu-note' }, [
					'noomci: ' + noomci + (noomci === 'on' ? '（OMCI 已禁用）' : '（OMCI 启用）')
				]),
				common.dump(r.logs || '')));
		}).catch(function (e) {
			self._btnBoot.disabled = false;
			self._btnBoot.textContent = '查看启动日志';
			console.error('[onu-status-boot]', e);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
