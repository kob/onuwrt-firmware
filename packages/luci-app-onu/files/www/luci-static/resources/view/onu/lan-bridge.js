'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * VLAN 绑定（对应原厂 8080 web 的「VLAN 绑定」页）
 *
 *   真源 = 原厂数据模型 InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.N
 *          X_CT-COM_Mode (0/1) + X_CT-COM_VLAN ("userVlan/wanVlan[,userVlan/wanVlan]")
 *   执行 = 原厂 lancc：按模型自动创建/删除 ethX.<userVlan> 子接口（802.1Q）并加入 br0；
 *          br0 同时是 netifd 的 LAN 接口（lan.device=br0），故模型与 netifd 两边天然打通。
 *   本页只写模型（cfg_cmd set + 回读校验），不写 /etc/config/network 的 config device
 *   （netifd 抢管 lancc 子口会把 ethX 一起踢出 br0，历史事故，勿碰）。
 *
 *   WAN 连接 → LAN 端口 的绑定（原厂 WAN 页勾选）写的是
 *   WANConnectionDevice.N.X_CT-COM_LanInterface，见「WAN 连接」页。
 */

var getLanVlanBind = rpc.declare({ object: 'luci.onu', method: 'getLanVlanBind' });
var setLanVlanBind = rpc.declare({
	object: 'luci.onu', method: 'setLanVlanBind',
	params: ['action', 'port', 'usrvlan', 'wanvlan']
});
var getWanConns = rpc.declare({ object: 'luci.onu', method: 'getWanConns' });

var PORT_LABEL = { 1: 'ETH0 (LAN1)', 2: 'ETH1 (LAN2)', 3: 'ETH2 (LAN3)', 4: 'ETH3 (LAN4)' };

function out(node, text, isErr) {
	if (!node) return;
	node.innerHTML = '';
	node.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [String(text || '')]));
}

function inp(id, val, ph, w) {
	return E('input', {
		'id': id, 'type': 'text', 'value': val == null ? '' : String(val),
		'placeholder': ph || '', 'class': 'cbi-input-text',
		'style': 'width:' + (w || 90) + 'px'
	});
}

function selEl(id, opts, cur, w) {
	var s = E('select', { 'id': id, 'class': 'cbi-input-select', 'style': 'width:' + (w || 220) + 'px' });
	(opts || []).forEach(function (o) {
		var a = { 'value': String(o[0]) };
		if (String(o[0]) === String(cur)) a.selected = 'selected';
		s.appendChild(E('option', a, [o[1]]));
	});
	return s;
}

return view.extend({
	render: function () {
		var self = this;
		this.wanConns = [];
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['VLAN 绑定']),
			common.section('说明',
				E('div', { 'class': 'onu-note' }, [
					'按 LAN 端口配置 802.1Q 子接口：',
					E('b', {}, ['userVlan']), ' 作为端口子接口 VID，',
					E('b', {}, ['wanVlan']), ' 作为该 VLAN 对应的 WAN 业务 VLAN（与原厂 8080 vlanbind 语义一致）。',
					E('br'),
					'保存即写入原厂模型，由 lancc 自动建/删 ',
					E('code', {}, ['ethX.<userVlan>']), ' 子接口并挂 br0；br0 同时是 netifd 的 lan 接口，两边同时生效。',
					E('br'),
					'本页不写 /etc/config/network 的 device 段（避免 netifd 抢管 lancc 子口，把 ethX 一起踢出 br0）。'
				]),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:8px' }, [
					common.button('刷新', null, function () { self.load(); })
				]),
				E('div', { 'id': 'lb-out', 'style': 'margin-top:8px' }, [])
			),

			common.section('新增绑定',
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, [
					E('span', { 'class': 'onu-fk' }, ['LAN 端口']),
					selEl('lb-port', [[1, PORT_LABEL[1]], [2, PORT_LABEL[2]], [3, PORT_LABEL[3]], [4, PORT_LABEL[4]]], 1, 150),
					E('span', { 'class': 'onu-fk' }, ['userVlan (1-4094)']),
					inp('lb-uv', '', '例如 100'),
					E('span', { 'class': 'onu-fk' }, ['对应 WAN']),
					E('span', { 'id': 'lb-wan-slot' }, [E('span', { 'class': 'onu-note' }, ['读取中…'])]),
					common.button('添加绑定', 'primary', function () { self.add(); })
				]),
				E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
					'wanVlan 取自所选 WAN 连接的 VLANID；选「不指定」时记为 -1（只建二层子接口，不关联业务 VLAN）。',
					E('br'),
					'一个端口只保留一条绑定：原厂 lancc 每口只维护一个 ethX.<userVlan> 子接口，新增会覆盖旧绑定。'
				])
			),

			E('div', { 'id': 'lb-body' }, [common.card('读取中', '正在读取原厂 LAN 端口模型 …')])
		]);
		this.load();
		return v;
	},

	/* WAN 连接下拉：只列有 VLANID 的连接（INTERNET/OTHER/TR069…） */
	loadWan: function () {
		var self = this;
		return getWanConns().then(function (r) {
			var list = (r && r.conns) || [];
			self.wanConns = list.filter(function (c) { return String(c.vlan || '') !== ''; });
			var slot = document.getElementById('lb-wan-slot');
			if (!slot) return;
			slot.innerHTML = '';
			var opts = [[-1, '不指定 (wanVlan = -1)']];
			self.wanConns.forEach(function (c) {
				var svc = c.service || '?';
				opts.push([c.vlan, 'VLAN ' + c.vlan + ' — ' + svc + (c.name ? ' (' + c.name + ')' : '')]);
			});
			slot.appendChild(selEl('lb-wanvlan', opts, opts.length > 1 ? opts[1][0] : -1, 280));
		}).catch(function (e) {
			var slot2 = document.getElementById('lb-wan-slot');
			if (slot2) out(slot2, 'WAN 连接读取失败: ' + e, true);
		});
	},

	load: function () {
		var self = this;
		return Promise.all([getLanVlanBind(), self.loadWan()]).then(function (res) {
			var r = res[0];
			var box = document.getElementById('lb-body');
			if (!box) return;
			box.innerHTML = '';
			if (r && r.error) {
				box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
				return;
			}
			var ports = (r && r.ports) || [];
			if (!ports.length) {
				box.appendChild(E('div', { 'class': 'onu-note' }, ['未读到 LAN 端口模型（cfg_cmd 不可用或模型为空）。']));
				return;
			}
			box.appendChild(self.table(ports));
			box.appendChild(self.runtime(r));
		}).catch(function (e) {
			var box2 = document.getElementById('lb-body');
			if (!box2) return;
			box2.innerHTML = '';
			box2.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	table: function (ports) {
		var self = this;
		var tbody = E('tbody', {});

		ports.forEach(function (p) {
			var ents = p.entries || [];
			var label = PORT_LABEL[p.port] || ('port' + p.port);
			if (!ents.length) {
				tbody.appendChild(E('tr', {}, [
					E('td', {}, [label]),
					E('td', {}, [p.ifname || '']),
					E('td', {}, [E('span', { 'class': 'onu-badge onu-warn' }, ['未绑定'])]),
					E('td', {}, [String(p.mode || '-')]),
					E('td', {}, ['-']),
					E('td', {}, ['-']),
					E('td', {}, [E('span', { 'class': 'onu-note' }, ['-'])])
				]));
				return;
			}
			ents.forEach(function (e) {
				tbody.appendChild(E('tr', {}, [
					E('td', {}, [label]),
					E('td', {}, [p.ifname || '']),
					E('td', {}, [E('span', { 'class': 'onu-badge onu-ok' }, ['已绑定'])]),
					E('td', {}, [String(p.mode || '-')]),
					E('td', {}, [String(e.usrvlan)]),
					E('td', {}, [String(e.wanvlan)]),
					E('td', {}, [common.button('删除', 'danger', function () {
						if (!confirm('删除 ' + (p.ifname || '') + ' 的绑定 ' + e.raw + ' ？')) return;
						self.del(p.port, e.usrvlan, e.wanvlan);
					})])
				]));
			});
		});

		return common.section('LAN 端口 VLAN 绑定（原厂模型）',
			E('table', {}, [
				E('thead', {}, [E('tr', {}, [
					E('th', {}, ['端口']), E('th', {}, ['模型对象']), E('th', {}, ['状态']),
					E('th', {}, ['Mode']), E('th', {}, ['userVlan']), E('th', {}, ['wanVlan']), E('th', {}, ['操作'])
				])]),
				tbody
			])
		);
	},

	runtime: function (r) {
		var mem = (r && r.members) || [];
		var sub = (r && r.subifs) || [];
		return common.section('运行时（netifd / 内核）',
			common.fields({
				'br0 成员': mem.length ? mem.join('  ') : '（读不到）',
				'LAN 子接口': sub.length ? sub.join('  ') : '无',
				'说明': 'br0 即 netifd 的 lan 接口设备；lancc 应用后成员即时可见，netifd reload 不会清掉 lancc 子口。'
			})
		);
	},

	add: function () {
		var self = this;
		var port = (document.getElementById('lb-port') || {}).value;
		var uv = ((document.getElementById('lb-uv') || {}).value || '').trim();
		var wvSel = document.getElementById('lb-wanvlan');
		var wv = wvSel ? wvSel.value : '-1';
		var box = document.getElementById('lb-out');
		if (!/^[0-9]+$/.test(uv) || +uv < 1 || +uv > 4094) {
			out(box, 'userVlan 必须是 1..4094 的数字', true);
			return;
		}
		setLanVlanBind('add', String(port), uv, String(wv)).then(function (rr) {
			out(box, (rr && (rr.output || rr.error)) || JSON.stringify(rr), !!(rr && rr.error));
			self.load();
		}).catch(function (e) { out(box, String(e), true); });
	},

	del: function (port, uv, wv) {
		var self = this;
		setLanVlanBind('del', String(port), String(uv), String(wv)).then(function (rr) {
			out(document.getElementById('lb-out'), (rr && (rr.output || rr.error)) || JSON.stringify(rr), !!(rr && rr.error));
			self.load();
		}).catch(function (e) { out(document.getElementById('lb-out'), String(e), true); });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
