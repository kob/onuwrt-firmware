'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * IPTV 设置 —— 对齐原厂 Web「应用 - IGMP 配置」页
 * 字段真源：InternetGatewayDevice.Services.X_CT-COM_IPTV.*
 *   启用 IGMP Snooping        -> SnoopingEnable
 *   启用 IGMP Proxy           -> ProxyEnable
 *   启用 MLD Snooping         -> X_FH_MldSnoopingEnable
 *   启用 MLD Proxy            -> X_FH_MldProxyEnable
 *   组播 VLAN（按 WAN 连接）  -> <conn>.X_CT-COM_MulticastVlan
 * 原厂模型由 cfg_cmd 读写 /fhconf/usrconfig_conf；LAN 端口绑定在其它页面完成。
 * 写入模型后由 onumcast（读取同一模型）下发原厂 igmp 控制面/硬件表。
 */

var callGetIgmp = rpc.declare({ object: 'luci.onu', method: 'getIgmpCfg' });
var callSetIgmp = rpc.declare({ object: 'luci.onu', method: 'setIgmpCfg',
	params: [ 'snooping', 'proxy', 'mld_snooping', 'mld_proxy' ] });
var callApply = rpc.declare({ object: 'luci.onu', method: 'iptvApply' });
var callConns = rpc.declare({ object: 'luci.onu', method: 'getWanConns' });
var callSetConn = rpc.declare({ object: 'luci.onu', method: 'setWanConn', params: [ 'conn', 'key', 'value' ] });

var WAN_CONNS = [];

function fv(v) {
	return (v === undefined || v === null) ? '' : String(v);
}

function g(id) {
	var e = document.getElementById(id);
	return e ? String(e.value).trim() : '';
}

function gc(id) {
	var e = document.getElementById(id);
	return (e && e.checked) ? '1' : '0';
}

function setv(id, v) {
	var e = document.getElementById(id);
	if (e) e.value = fv(v);
}

function setc(id, on) {
	var e = document.getElementById(id);
	if (e) e.checked = !!on;
}

function badge(text, ok) {
	return E('span', { 'class': 'onu-badge ' + (ok ? 'onu-ok' : 'onu-warn') }, [ text || '' ]);
}

function wanLabel(c) {
	return (c.name || c.uri) + ' · ' + (c.service || '-') + ' · VLAN ' + (c.vlan || '-');
}

function wanMcast(c) {
	return fv(c.mcast_vlan);
}

function pickWan(conns) {
	if (!conns.length) return '';
	var i, c;
	for (i = 0; i < conns.length; i++) {
		c = conns[i];
		if (String(c.service || '').indexOf('OTHER') !== -1) {
			var m = parseInt(wanMcast(c), 10);
			if (m >= 1) return c.uri;
		}
	}
	for (i = 0; i < conns.length; i++) {
		c = conns[i];
		var m2 = parseInt(wanMcast(c), 10);
		if (m2 >= 1) return c.uri;
	}
	return conns[0].uri;
}

function findWan(uri) {
	for (var i = 0; i < WAN_CONNS.length; i++)
		if (WAN_CONNS[i].uri === uri) return WAN_CONNS[i];
	return null;
}

function chk(id, label, checked) {
	return E('label', { 'style': 'display:block;margin:6px 0;white-space:nowrap' }, [
		E('input', { 'id': id, 'type': 'checkbox', 'style': 'vertical-align:-1px;margin-right:6px',
			checked: checked ? '' : null }), label
	]);
}

function fld(label, node) {
	return E('div', { 'class': 'onu-field' }, [
		E('div', { 'class': 'onu-fk' }, [ label ]),
		E('div', { 'class': 'onu-fv' }, [ node ])
	]);
}

return view.extend({
	load: function () {
		return Promise.all([
			callGetIgmp().catch(function () { return { fields: {} }; }),
			callConns().catch(function () { return { conns: [] }; })
		]).then(function (r) {
			return {
				fields: (r[0] && r[0].fields) || {},
				raw: (r[0] && r[0].raw) || '',
				conns: (r[1] && r[1].conns) || []
			};
		});
	},

	render: function (data) {
		var self = this;
		var f = (data && data.fields) || {};
		var conns = ((data && data.conns) || []).filter(function (c) {
			return /(^|,)(INTERNET|OTHER)(,|$)/.test(String(c.service || ''));
		});
		WAN_CONNS = conns;

		var sel = pickWan(conns);
		var selConn = findWan(sel);
		var wanSel = E('select', {
			'id': 'igmp-wan', 'class': 'cbi-input-select', 'style': 'width:100%',
			'change': function () {
				var c = findWan(g('igmp-wan'));
				setv('igmp-vlan', c ? wanMcast(c) : '');
			}
		}, conns.map(function (c) {
			return E('option', { 'value': c.uri, 'selected': (c.uri === sel) ? '' : null }, [ wanLabel(c) ]);
		}));
		var vlanInp = E('input', {
			'id': 'igmp-vlan', 'class': 'cbi-input-text', 'type': 'text',
			'placeholder': '-1 ~ 4094（-1 表示不启用）', 'style': 'width:180px',
			'value': selConn ? wanMcast(selConn) : ''
		});

		var out = E('div', { 'id': 'igmp-out' }, []);

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, [ 'IPTV 组播' ]),
			E('div', { 'class': 'onu-note' }, [
				'与原厂「应用 - IGMP 配置」页一致：读取并写入原厂数据模型（/fhconf/usrconfig_conf），',
				'保存后由 onumcast 下发组播控制面。LAN 端口绑定在「VLAN 绑定」页面，本页不再处理。'
			]),

			common.section('IPTV 组播',
				E('h4', { 'style': 'margin:0 0 6px' }, [ 'IPv4' ]),
				chk('igmp-snoop', '启用 IGMP Snooping', String(f.SnoopingEnable) === '1'),
				chk('igmp-proxy', '启用 IGMP Proxy', String(f.ProxyEnable) === '1'),
				E('h4', { 'style': 'margin:12px 0 6px' }, [ 'IPv6' ]),
				chk('igmp-mlds', '启用 MLD Snooping', String(f.X_FH_MldSnoopingEnable) === '1'),
				chk('igmp-mldp', '启用 MLD Proxy', String(f.X_FH_MldProxyEnable) === '1'),
				E('h4', { 'style': 'margin:12px 0 6px' }, [ '组播 VLAN' ]),
				conns.length ? E('div', { 'class': 'onu-fields' }, [
					fld('网络连接', wanSel),
					fld('组播 VLAN', vlanInp)
				]) : E('div', { 'class': 'onu-note' }, [ '未发现业务为 INTERNET / OTHER 的 WAN 连接。' ]),
				E('div', { 'class': 'onu-note', 'style': 'margin-top:8px' }, [
					'组播 VLAN 写入所选 WAN 连接的 X_CT-COM_MulticastVlan 字段（原厂取值范围 -1 ~ 4094）。'
				])
			),

			E('div', { 'style': 'margin-top:10px;display:flex;gap:8px;flex-wrap:wrap' }, [
				common.button('保存并应用', 'primary', function () { self.save(); }),
				common.button('重新读取', null, function () { window.location.reload(); })
			]),
			out
		]);

		return v;
	},

	save: function () {
		var self = this;
		var out = document.getElementById('igmp-out');
		function show(node) {
			if (!out) return;
			out.innerHTML = '';
			out.appendChild(node);
		}
		function err(msg) {
			show(E('div', { 'class': 'onu-errbox' }, [ String(msg) ]));
		}

		var s = gc('igmp-snoop'), p = gc('igmp-proxy');
		var ms = gc('igmp-mlds'), mp = gc('igmp-mldp');
		var uri = g('igmp-wan');
		var mv = g('igmp-vlan');
		var conn = findWan(uri);
		var oldMv = conn ? wanMcast(conn) : '';

		if (conn) {
			if (mv === '' || !/^-?\d+$/.test(mv)) { err('组播 VLAN 必须为整数（-1 ~ 4094）'); return; }
			var n = parseInt(mv, 10);
			if (n < -1 || n > 4094) { err('组播 VLAN 范围 -1 ~ 4094'); return; }
		}

		show(E('div', { 'class': 'onu-note' }, [ '正在保存到原厂数据模型并应用 …' ]));

		var logs = [];
		var chain = Promise.resolve();

		chain = chain.then(function () {
			return callSetIgmp(s, p, ms, mp).then(function (r) {
				if (!r || r.ok !== true) throw new Error('保存 IGMP 配置失败: ' + ((r && (r.error || r.output)) || '未知错误'));
				logs.push((r && r.output) || 'IGMP 配置已保存');
			});
		});

		if (conn && mv !== oldMv) {
			chain = chain.then(function () {
				return callSetConn(conn.uri, 'X_CT-COM_MulticastVlan', mv).then(function (r) {
					if (!r || r.ok !== true) throw new Error('保存组播 VLAN 失败: ' + ((r && (r.error || r.output)) || '未知错误'));
					logs.push((r && r.output) || '组播 VLAN 已保存');
				});
			});
		}

		chain = chain.then(function () {
			return callApply().then(function (r) {
				if (!r || r.ok !== true) throw new Error('应用失败: ' + ((r && (r.error || r.output)) || '未知错误'));
				logs.push((r && r.output) || '已应用');
			});
		});

		chain.then(function () {
			show(E('div', {}, [
				E('div', { 'class': 'onu-note' }, [ '已保存到原厂模型并下发组播控制面。' ]),
				common.dump(logs.join('\n'))
			]));
		}).catch(function (e) {
			err(e.message || e);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
