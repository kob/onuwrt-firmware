'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * LAN 桥管理（5855F 自管 L2 桥归属）
 *
 *   真源 = /etc/config/lanbridge（lanbridge.<dev>.bridge = none | br0）
 *   执行 = 运行期 brctl delif/addif（onu-ctl lanbridge_set <ethN> <in|out>）+ 持久化配置
 *   不写 netifd 的 config device / 网桥成员（netifd 抢管 lancc 子口会把 ethX 一起踢出 br0）。
 *   原厂 lancc 开机按模型默认把 eth0..eth3 全部加入 br0；移出的口由 /etc/init.d/onu-lanbridge
 *   在 lancc 建桥完成（/var/laninit_done）后再移出，重启后保持。
 *   eth0（LAN1）是当前管理口（br0 192.168.1.1），禁止移出；移出的口由用户自行在 netifd 配为上行 WAN。
 */

var getLanBridge = rpc.declare({ object: 'luci.onu', method: 'getLanBridge' });
var setLanBridge = rpc.declare({ object: 'luci.onu', method: 'setLanBridge', params: ['dev', 'mode'] });

var PORT_LABEL = { 1: 'LAN1 (ETH0)', 2: 'LAN2 (ETH1)', 3: 'LAN3 (ETH2)', 4: 'LAN4 (ETH3)' };

function out(node, text, isErr) {
	if (!node) return;
	node.innerHTML = '';
	node.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [String(text || '')]));
}

return view.extend({
	render: function () {
		var self = this;
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['LAN 桥管理']),
			common.section('说明',
				E('div', { 'class': 'onu-note' }, [
					'管理 br0 的成员端口归属：可把 ',
					E('code', {}, ['eth1/eth2/eth3']), '（LAN2/LAN3/LAN4）从 br0 移出或加回，',
					'移出的端口不再属于 LAN 桥，由你在 netifd 侧自行配置为上行 WAN 等用途（本页不代配 WAN）。',
					E('br'),
					'移出后该口用 ',
					E('code', {}, ['brctl delif br0 ethX']), '（连同其 ethX.* VLAN 子接口）实现；',
					'持久化到 ',
					E('code', {}, ['/etc/config/lanbridge']), '，开机由 onu-lanbridge 在 lancc 建桥完成后恢复。',
					E('br'),
					'本页不写 /etc/config/network 的 config device / 网桥成员（netifd 抢管 lancc 子口会把 ethX 一起踢出 br0）。',
					E('br'),
					E('b', {}, ['LAN1 (ETH0) 是当前管理口，禁止移出。']),
					' 若你把本机管理地址改到别的口，请先确认新管理口可达再拆 eth0。'
				]),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:8px' }, [
					common.button('刷新', null, function () { self.load(); })
				]),
				E('div', { 'id': 'lanbr-out', 'style': 'margin-top:8px' }, [])
			),
			E('div', { 'id': 'lanbr-body' }, [common.card('读取中', '正在读取 br0 成员与端口归属 …')])
		]);
		this.load();
		return v;
	},

	load: function () {
		var self = this;
		return getLanBridge().then(function (r) {
			var box = document.getElementById('lanbr-body');
			if (!box) return;
			box.innerHTML = '';
			if (r && r.error) {
				box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
				return;
			}
			var br = (r && r.br0) || {};
			var ports = (r && r.ports) || [];
			if (!ports.length) {
				box.appendChild(E('div', { 'class': 'onu-note' }, ['未读到 LAN 端口信息（onu-ctl lanbridge_get 无输出）。']));
				return;
			}
			box.appendChild(self.table(ports));
			box.appendChild(common.section('运行时（br0 成员）',
				common.fields({
					'br0': br.exists ? '存在' : '不存在',
					'当前成员': (br.members && br.members.length) ? br.members.join('  ') : '（无/读不到）',
					'说明': '成员即 /sys/class/net/br0/brif。移出端口后应立即从上方消失；netifd reload 不会重新把 LAN 口加回，开机由 onu-lanbridge 恢复。'
				})
			));
		}).catch(function (e) {
			var box2 = document.getElementById('lanbr-body');
			if (!box2) return;
			box2.innerHTML = '';
			box2.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	table: function (ports) {
		var self = this;
		var tbody = E('tbody', {});
		ports.forEach(function (p) {
			var label = PORT_LABEL[p.port] || ('LAN' + p.port);
			var state = !p.exists ? '不存在' : (p.operstate + ' / carrier=' + p.carrier);
			var badge = p.in_br0
				? E('span', { 'class': 'onu-badge onu-ok' }, ['br0 成员'])
				: E('span', { 'class': 'onu-badge onu-warn' }, ['已移出']);
			var subs = (p.subifs || []).map(function (s) {
				return s.ifname + (s.in_br0 ? '(在 br0)' : '(不在 br0)');
			}).join('  ') || '-';
			var ops = [];
			if (p.dev === 'eth0') {
				ops.push(E('span', { 'class': 'onu-note' }, ['管理口，禁止移出']));
			} else if (!p.exists) {
				ops.push(E('span', { 'class': 'onu-note' }, ['-']));
			} else if (p.in_br0) {
				ops.push(common.button('移出 br0', 'danger', function () {
					if (!confirm('确认把 ' + p.dev + ' (' + label + ') 从 br0 移出？\n\n移出后该端口不再属于 LAN 桥，需在 netifd 自行配置为上行 WAN 等；重启后本设置保留。')) return;
					self.apply(p.dev, 'out');
				}));
			} else {
				ops.push(common.button('加入 br0', 'primary', function () {
					self.apply(p.dev, 'in');
				}));
			}
			tbody.appendChild(E('tr', {}, [
				E('td', {}, [label]),
				E('td', {}, [E('code', {}, [p.dev || ''])]),
				E('td', {}, [state]),
				E('td', {}, [p.mac || '-']),
				E('td', {}, [badge]),
				E('td', {}, [p.cfg || '-']),
				E('td', {}, [subs]),
				E('td', {}, ops)
			]));
		});
		return common.section('LAN 端口与 br0 归属',
			E('div', { 'style': 'overflow-x:auto' }, [
				E('table', {}, [
					E('thead', {}, [E('tr', {}, [
						E('th', {}, ['端口']), E('th', {}, ['设备']), E('th', {}, ['链路']),
						E('th', {}, ['MAC']), E('th', {}, ['br0 归属']), E('th', {}, ['配置']),
						E('th', {}, ['子接口']), E('th', {}, ['操作'])
					])]),
					tbody
				])
			])
		);
	},

	apply: function (dev, mode) {
		var self = this;
		return setLanBridge(dev, mode).then(function (rr) {
			var ok = !(rr && rr.error) && !(rr && rr.ok === false);
			out(document.getElementById('lanbr-out'),
				(rr && (rr.output || rr.error)) || JSON.stringify(rr), !ok);
			self.load();
		}).catch(function (e) {
			out(document.getElementById('lanbr-out'), String(e), true);
		});
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
