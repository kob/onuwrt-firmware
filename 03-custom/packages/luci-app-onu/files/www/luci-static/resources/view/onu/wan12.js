'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

// 页面布局：每个 WAN 连接 / 新建表单默认折叠（<details>），点击标题展开显示全部参数。
// 新建支持两种方式：
//   ① 原厂配置 —— 写 InternetGatewayDevice 模型（wan_add），重启/重拨后由原厂栈生效；
//      可从现有连接复制配置预填（VLAN ID 除外，由用户自填）。
//   ② 只建设备 —— 只建 veip<VID> 厂商二层设备（smuxctl，不带点；设备名固定 = veip<VID>，如 1025→veip1025），不写模型、不建网络接口、不动防火墙；
//      网络接口请在「网络 → 接口」自行创建。
// ⚠ 折叠卡片**不能**复用 .onu-card：那是状态卡片样式（flex:1 1 190px + overflow:hidden），
//   做 <details> 时 flex-basis 会被当高度、展开内容被裁成 190px（真机实测 2026-12-20）。
//   这里用独立类 .onu-wan-card，并用 WAN_CSS 中和 flex/overflow。
// 注意: 不要加 expect:{conns:[]} — rpc.js 会把 {conns:[...]} 剥成裸数组,
// 导致 render 里 data.conns 变成 undefined -> "未读取到 WAN 连接"
var callConns = rpc.declare({ object: 'luci.onu', method: 'getWanConns' });
var callSet = rpc.declare({ object: 'luci.onu', method: 'setWanConn', params: [ 'conn', 'key', 'value' ] });
var callAdd = rpc.declare({ object: 'luci.onu', method: 'addWanConn', params: [ 'kind', 'fields' ] });
var callDel = rpc.declare({ object: 'luci.onu', method: 'delWanConn', params: [ 'conn' ] });
var callReboot = rpc.declare({ object: 'luci.onu', method: 'rebootNow', params: [ 'delay' ] });
var callRedial = rpc.declare({ object: 'luci.onu', method: 'wanRedial' });

// 断开/连接拨号: 只停/起原厂 pppoe-start+pppd 会话 (模型 Enable 与 veip VLAN 接口保留)
var callEnable = rpc.declare({ object: 'luci.onu', method: 'setWanConn', params: [ 'conn', 'key', 'value' ] });
var callDialStop = rpc.declare({ object: 'luci.onu', method: 'dialStop', params: [ 'conn' ] });
var callDialStart = rpc.declare({ object: 'luci.onu', method: 'dialStart', params: [ 'conn' ] });
// 「只建设备」模式：建 veip<VID> 二层设备（不带点；netifd 把带点名当 VLAN 子接口会报 NO_DEVICE）
var callDevAdd = rpc.declare({ object: 'luci.onu', method: 'wanDevAdd', params: [ 'vid', 'pbit', 'idx', 'mac' ] });
var callDevDel = rpc.declare({ object: 'luci.onu', method: 'wanDevDel', params: [ 'vid', 'pbit', 'idx' ] });
var callVlanDel = rpc.declare({ object: 'luci.onu', method: 'vlanDel', params: [ 'vid', 'pbit', 'idx', 'section' ] });
var callVlanList = rpc.declare({ object: 'luci.onu', method: 'vlanList' });
// PON 设备急救：误删原厂上网连接后厂商 pwan_net_stop 会把 pon / 所有 veip 口带 down
var callPonRecover = rpc.declare({ object: 'luci.onu', method: 'ponRecover' });

var WAN_CSS = [
	'.onu details.onu-wan-card{display:block;flex:none;flex-basis:auto;',
	'width:auto;height:auto;max-height:none;min-width:0;overflow:visible;',
	'margin:12px 0;padding:0;background:var(--x-card);',
	'border:1px solid var(--x-border);border-left:3px solid var(--x-line);',
	'border-radius:12px;box-shadow:var(--x-sh)}',
	'.onu details.onu-wan-card[open]{height:auto;max-height:none;overflow:visible}',
	'.onu details.onu-wan-card>summary{display:block;cursor:pointer;user-select:none;',
	'padding:11px 14px;font-size:13px;font-weight:600;color:var(--x-strong);',
	'background:var(--x-card2);border-radius:11px 11px 0 0;outline:none}',
	'.onu details.onu-wan-card>summary::marker,.onu details.onu-wan-card>summary::-webkit-details-marker{color:var(--x-accent)}',
	'.onu details.onu-wan-card[open]>summary{border-bottom:1px solid var(--x-border);border-radius:11px 11px 0 0}',
	'.onu details.onu-wan-card>.onu-wan-body{padding:12px 14px 14px;display:block;height:auto;max-height:none;overflow:visible}',
	'.onu details.onu-wan-card .onu-sec-body{display:block;height:auto;max-height:none;overflow:visible}',
	'.onu details.onu-wan-card h4{margin:14px 0 6px;font-size:12px;font-weight:600;color:var(--x-muted)}'
].join('\n');

var ETHS = [ [ 'dev.eth.1', 'LAN1 (eth0)' ], [ 'dev.eth.2', 'LAN2 (eth1)' ],
	[ 'dev.eth.3', 'LAN3 (eth2)' ], [ 'dev.eth.4', 'LAN4 (eth3)' ] ];

var F = function(k, l, t, o) { return { k: k, l: l, t: t || 'text', o: o }; };
var YN = [ [ '1', '启用' ], [ '0', '关闭' ] ];

var GROUPS = [
	{ title: '基础参数', items: [
		F('Name', '连接名称', 'text'),
		F('Enable', '连接启用', 'sel', YN),
		F('ConnectionType', '连接类型', 'sel', [
			[ 'IP_Routed', 'IP_Routed (IPoE 路由)' ],
			[ 'IP_Bridged', 'IP_Bridged (IPoE 桥接)' ],
			[ 'IP_Mix', 'IP_Mix (IPoE 混合)' ],
			[ 'PPPoE_Routed', 'PPPoE_Routed (PPPoE 路由)' ],
			[ 'PPPoE_Bridged', 'PPPoE_Bridged (PPPoE 桥接)' ] ]),
		F('X_CT-COM_ServiceList', '业务类型', 'sel', [
			[ 'INTERNET', '上网 (INTERNET)' ],
			[ 'TR069', '管理 (TR069)' ],
			[ 'VOICE', '语音 (VOICE)' ],
			[ 'OTHER', '其它 (OTHER/IPTV)' ],
			[ 'INTERNET,VOICE', '上网+语音' ],
			[ 'INTERNET,TR069', '上网+管理' ],
			[ 'VOICE,TR069', '语音+管理' ],
			[ 'INTERNET,VOICE,TR069', '上网+语音+管理' ],
			[ 'SPECIAL_SERVICE_1', '特殊业务 1' ],
			[ 'SPECIAL_SERVICE_2', '特殊业务 2' ],
			[ 'SPECIAL_SERVICE_3', '特殊业务 3' ],
			[ 'SPECIAL_SERVICE_4', '特殊业务 4' ] ]),
		F('AddressingType', 'IP 获取方式', 'sel', [
			[ 'PPPoE', 'PPPoE 拨号' ],
			[ 'DHCP', 'DHCP 动态获取' ],
			[ 'Static', '静态 IP' ] ]),
		F('X_CT-COM_IPMode', 'IP 模式', 'sel', [
			[ '1', '仅 IPv4' ], [ '2', '仅 IPv6' ], [ '3', 'IPv4 + IPv6 双栈' ] ]),
		F('NATEnabled', 'NAT', 'sel', YN),
		F('mtu', 'MTU / MRU', 'text')
	] },
	{ title: 'PPPoE 认证（PPPoE 连接有效）', items: [
		F('Username', '拨号账号', 'text'),
		F('Password', '拨号密码', 'pass'),
		F('ConnectionTrigger', '拨号方式', 'sel', [
			[ 'AlwaysOn', '始终在线' ], [ 'OnDemand', '按需拨号' ], [ '', '(默认)' ] ]),
		F('IdleDisconnectTime', '空闲断开(秒)', 'text'),
		F('X_CT-COM_MAXUser', '最大会话数', 'text'),
		F('X_CT-COM_ProxyEnable', '代理拨号', 'sel', YN),
		F('X_CT-COM_PPPoEPassthrough', 'PPPoE 透传', 'sel', [
			[ 'Disabled', '关闭' ], [ 'Enabled', '启用' ] ])
	] },
	{ title: 'VLAN 与组播', items: [
		F('LINK.Enable', 'VLAN 标记', 'sel', YN),
		F('LINK.VLANIDMark', 'VLAN ID', 'text'),
		F('LINK.802-1pMark', '802.1p 优先级', 'text'),
		F('X_CT-COM_MulticastVlan', '组播 VLAN (-1=不启用)', 'text')
	] },
	{ title: 'LAN 端口绑定', items: [
		F('X_CT-COM_LanInterface', '绑定端口', 'ports'),
		F('X_CT-COM_LanInterface-DHCPEnable', '绑定口 DHCP', 'sel', YN),
		F('X_CT-COM_UpstreamWAN', '作为上行 WAN', 'sel', YN)
	] },
	{ title: 'IPv4（静态/动态地址）', items: [
		F('ExternalIPAddress', 'IPv4 地址', 'text'),
		F('SubnetMask', '子网掩码', 'text'),
		F('DefaultGateway', '默认网关', 'text'),
		F('DNSServers', 'DNS（逗号分隔）', 'text')
	] },
	{ title: 'IPv6', items: [
		F('X_CT-COM_IPv6IPAddressOrigin', '地址获取方式', 'sel', [
			[ 'DHCPv6', 'DHCPv6' ], [ 'Static', '静态' ], [ 'AutoConfigured', '自动配置' ], [ '' , '(无)' ] ]),
		F('X_CT-COM_IPv6IPAddress', 'IPv6 地址', 'text'),
		F('X_CT-COM_DefaultIPv6Gateway', 'IPv6 网关', 'text'),
		F('X_CT-COM_IPv6DNSServers', 'IPv6 DNS', 'text'),
		F('X_CT-COM_IPv6PrefixDelegationEnabled', '前缀代理(PD)', 'sel', YN),
		F('X_CT-COM_IPv6PrefixOrigin', '前缀来源', 'sel', [
			[ 'PrefixDelegation', '前缀代理' ], [ 'Static', '静态' ], [ '', '(无)' ] ]),
		F('X_CT-COM_IPv6Prefix', 'IPv6 前缀', 'text')
	] },
	{ title: '高级参数', items: [
		F('X_FH_MSS_Enable', 'MSS 钳制', 'sel', YN),
		F('X_FH_MSS_Value', 'MSS 值', 'text'),
		F('X_CT-COM_PingResponseEnable', '响应 WAN 侧 Ping', 'sel', YN),
		F('X_CT-COM_PingWhiteList', 'Ping 白名单', 'text'),
		F('X_CT-COM_SpeedLimit_UP', '上行限速(kbps)', 'text'),
		F('X_CT-COM_SpeedLimit_DOWN', '下行限速(kbps)', 'text'),
		F('X_CT-COM_CloudCPEEnable', 'CloudCPE', 'sel', YN),
		F('X_CT-COM_Dslite_Enable', 'DS-Lite', 'sel', YN),
		F('X_CT-COM_AftrMode', 'AFTR 模式', 'sel', [
			[ '1', '手工配置' ], [ '2', 'DHCPv6 获取' ], [ '', '(默认)' ] ]),
		F('X_CT-COM_Aftr', 'AFTR 地址', 'text'),
		F('X_CT-COM_NPTv6Enable', 'NPTv6', 'sel', YN),
		F('X_CT-COM_IPForwardList', 'IP 转发例外', 'text')
	] }
];

function valOf(conn, k) {
	if (k === 'mtu') return conn.mtu || '';
	if (k.indexOf('LINK.') === 0) return (conn.link || {})[k.substring(5)] || '';
	var v = (conn.fields || {})[k];
	return (v === undefined || v === null) ? '' : String(v);
}

function badge(text, ok) {
	return E('span', { 'class': 'onu-badge ' + (ok ? 'onu-ok' : 'onu-warn') }, [ text || '' ]);
}

function row(item, conn) {
	var cur = valOf(conn, item.k);
	var input;

	if (item.t === 'sel') {
		var opts = item.o.map(function(o) {
			return E('option', { value: o[0], selected: (String(cur) === String(o[0])) ? '' : null }, [ o[1] ]);
		});
		if (!item.o.some(function(o) { return String(o[0]) === String(cur); }))
			opts.unshift(E('option', { value: cur, selected: '' }, [ cur === '' ? '(未设置)' : cur + '（当前值）' ]));
		input = E('select', { 'class': 'cbi-input-select', 'data-key': item.k, 'data-orig': cur }, opts);
	}
	else if (item.t === 'ports') {
		var checked = String(cur).split(',');
		var boxes = ETHS.map(function(p) {
			return E('label', { style: 'margin-right:12px;white-space:nowrap' }, [
				E('input', { type: 'checkbox', value: p[0],
					checked: checked.indexOf(p[0]) !== -1 ? '' : null,
					change: function(ev) {
						var host = ev.target.closest('[data-key]');
						var sel = [].slice.call(host.querySelectorAll('input[type=checkbox]'))
							.filter(function(c) { return c.checked; })
							.map(function(c) { return c.value; });
						host.setAttribute('data-val', sel.join(','));
					} }), ' ' + p[1] ]);
		});
		input = E('div', { 'data-key': item.k, 'data-orig': cur, 'data-val': cur, style: 'padding:3px 0' }, boxes);
	}
	else {
		input = E('input', { 'class': 'cbi-input-text', type: item.t === 'pass' ? 'password' : 'text',
			value: cur, 'data-key': item.k, 'data-orig': cur, style: 'width:100%' });
	}

	return E('div', { 'class': 'onu-field' }, [
		E('div', { 'class': 'onu-fk' }, [ item.l ]),
		E('div', { 'class': 'onu-fv' }, [ input ])
	]);
}

function collect(node) {
	var out = [];
	[].slice.call(node.querySelectorAll('[data-key]')).forEach(function(el) {
		var k = el.getAttribute('data-key');
		var orig = el.getAttribute('data-orig') || '';
		var cur;
		if (el.getAttribute('data-val') !== null || el.tagName === 'DIV')
			cur = el.getAttribute('data-val') || '';
		else if (el.tagName === 'SELECT' || el.tagName === 'INPUT')
			cur = el.value || '';
		else
			cur = '';
		if (String(cur) !== String(orig)) out.push({ key: k, value: cur });
	});
	return out;
}

function connCard(conn, idx) {
	var body = [];
	var head = E('div', { 'class': 'onu-note' }, [
		E('strong', {}, [ conn.name || '(未命名)' ]),
		' — ',
		conn.kind === 'PPP' ? 'PPPoE' : 'IPoE',
		' · 设备 ', String(conn.dev), ' · 实例 ', String(conn.inst),
		' · 状态 ', badge(conn.conn_status || '未知', /Connected/i.test(conn.conn_status || '')),
		conn.ifname ? ' · 接口 ' + conn.ifname : '',
		conn.ip ? ' · ' + conn.ip : '',
		conn.vlan ? ' · VLAN ' + conn.vlan + (conn.pbit ? '/' + conn.pbit : '') : '',
		conn.service ? ' · 业务 ' + conn.service : ''
	]);

	GROUPS.forEach(function(g) {
		body.push(E('h4', { style: 'margin:14px 0 6px' }, [ g.title ]));
		body.push(E('div', { 'class': 'onu-fields' }, g.items.filter(function(it) {
			// PPP 连接模型没有 DefaultGateway 字段（由 PPPoE 协商获得）
			return !(conn.kind === 'PPP' && it.k === 'DefaultGateway');
		}).map(function(it) { return row(it, conn); })));
	});

	var card = E('details', { 'class': 'onu-wan-card', 'data-conn': conn.uri }, [
		E('summary', {}, [
			'WAN 连接 #' + (idx + 1) + ' — ' + (conn.name || '(未命名)') + ' · ' + (conn.kind === 'PPP' ? 'PPPoE' : 'IPoE')
				+ ' · ' + (conn.conn_status || '未知')
				+ (conn.ifname ? ' · ' + conn.ifname : '')
				+ (conn.ip ? ' · ' + conn.ip : '')
		]),
		E('div', { 'class': 'onu-wan-body' }, [
		head,
		E('div', { 'class': 'onu-sec-body' }, body),
		E('div', { style: 'margin-top:14px' }, [
			common.button('保存本连接', 'primary', function() {
				var cardEl = card;
				var changes = collect(cardEl);
				if (!changes.length) { ui.addNotification(null, E('p', {}, [ '没有修改' ])); return; }
				var seq = Promise.resolve();
				var fails = [];
				changes.forEach(function(c) {
					seq = seq.then(function() {
						return callSet(conn.uri, c.key, c.value).then(function(r) {
							if (!r || r.ok !== true) fails.push(c.key + ': ' + ((r && (r.output || r.error)) || '失败'));
						});
					});
				});
				seq.then(function() {
					if (fails.length) {
						ui.addNotification(null, E('div', { 'class': 'onu-errbox' }, [ '部分字段保存失败：' ].concat(fails.map(function(f) { return E('div', {}, [ f ]); }))), 'error');
					} else {
						ui.addNotification(null, E('p', {}, [ '已保存 ' + changes.length + ' 个字段到原厂模型；重启后生效' ]), 'info');
					}
					window.setTimeout(function() { location.reload(); }, 900);
				});
			}),
			' ',
			(conn.dial ? conn.dial === 'up' : conn.enable === '1')
				? common.button('断开拨号', null, function() {
					if (!confirm('断开连接 ' + (conn.name || conn.uri) + ' 的拨号? (只断 ppp0 会话, 保留 VLAN 接口)')) return;
					callDialStop(conn.uri).then(function(r) {
						var ok = r && r.ok === true;
						ui.addNotification(null, E('p', {}, [ ok
							? '已断开拨号: ppp0 会话已停止 (模型 Enable 与 VLAN 接口保留); 重新拨号请点「连接拨号」'
							: ('断开失败: ' + ((r && (r.output || r.error)) || '未知错误')) ]), ok ? 'info' : 'error');
						if (ok) window.setTimeout(function() { location.reload(); }, 1200);
					});
				})
				: common.button('连接拨号', 'primary', function() {
					callDialStart(conn.uri).then(function(r) {
						var ok = r && r.ok === true;
						ui.addNotification(null, E('p', {}, [ ok
							? ('已发起连接拨号: ' + ((r && r.output) || '约 10-30 秒获取地址'))
							: ('连接拨号失败: ' + ((r && (r.output || r.error)) || '未知错误')) ]), ok ? 'info' : 'error');
						if (ok) window.setTimeout(function() { location.reload(); }, 3500);
					});
				}),
			' ',
			common.button('重拨', null, function() {
				callRedial().then(function(r) {
					ui.addNotification(null, E('p', {}, [ (r && r.output) || '已发起重拨；新配置完全生效建议重启设备' ]), 'info');
				});
			}),
			' ',
			common.button('删除本连接', 'danger', function() {
				if (!confirm('删除连接 ' + (conn.name || conn.uri) + ' ？\n\n'
					+ '【注意】删除「上网(INTERNET)」连接会触发厂商 pwan_net_stop，'
					+ '把 pon 与所有 veip0.* 设备一起带 down（TR069/IPTV/语音全部中断），'
					+ '需要重启设备或到「只建设备」里点「恢复 PON 设备（急救）」才能恢复。\n\n'
					+ '确定删除？')) return;
				callDel(conn.uri).then(function(r) {
					ui.addNotification(null, E('p', {}, [ (r && r.output) || '已删除；重启后生效' ]), (r && r.ok) ? 'info' : 'error');
					window.setTimeout(function() { location.reload(); }, 1200);
				});
			})
		])
		])
	]);
	return card;
}

var NEW_ITEMS = [
	{ k: 'ConnectionType', l: '封装 / 模式', t: 'sel', o: [
		[ 'PPPoE_Routed', 'PPPoE_Routed (路由拨号)' ],
		[ 'PPPoE_Bridged', 'PPPoE_Bridged (桥接拨号)' ],
		[ 'IP_Routed', 'IP_Routed (IPoE 路由)' ],
		[ 'IP_Bridged', 'IP_Bridged (IPoE 桥接)' ],
		[ 'IP_Mix', 'IP_Mix (IPoE 混合)' ] ] },
	{ k: 'X_CT-COM_ServiceList', l: '业务类型', t: 'sel', o: [
		[ 'INTERNET', '上网 INTERNET' ], [ 'OTHER', '其它 OTHER (IPTV/桥接)' ],
		[ 'TR069', '管理 TR069' ], [ 'VOICE', '语音 VOICE' ] ] },
	{ k: 'AddressingType', l: 'IP 获取方式', t: 'sel', o: [
		[ 'PPPoE', 'PPPoE' ], [ 'DHCP', 'DHCP' ], [ 'Static', '静态 IP' ] ] },
	{ k: 'X_CT-COM_IPMode', l: 'IP 模式', t: 'sel', o: [
		[ '3', 'IPv4 + IPv6 双栈' ], [ '1', '仅 IPv4' ], [ '2', '仅 IPv6' ] ] },
	{ k: 'NATEnabled', l: 'NAT', t: 'sel', o: YN },
	{ k: 'mtu', l: 'MTU / MRU', t: 'text', ph: '1492 (PPP) / 1500 (IP)' },
	{ k: 'Username', l: '拨号账号', t: 'text' },
	{ k: 'Password', l: '拨号密码', t: 'pass' },
	{ k: 'ConnectionTrigger', l: '拨号方式', t: 'sel', o: [
		[ 'AlwaysOn', '始终在线' ], [ 'OnDemand', '按需拨号' ], [ '', '(默认)' ] ] },
	{ k: 'IdleDisconnectTime', l: '空闲断开(秒)', t: 'text' },
	{ k: 'X_CT-COM_MAXUser', l: '最大会话数', t: 'text' },
	{ k: 'X_CT-COM_ProxyEnable', l: '代理拨号', t: 'sel', o: YN },
	{ k: 'X_CT-COM_PPPoEPassthrough', l: 'PPPoE 透传', t: 'sel', o: [
		[ 'Disabled', '关闭' ], [ 'Enabled', '启用' ] ] },
	{ k: 'LINK.VLANIDMark', l: 'VLAN ID（必填）', t: 'text', ph: '如 1025' },
	{ k: 'LINK.802-1pMark', l: '802.1p 优先级', t: 'text', ph: '0-7' },
	{ k: 'LINK.Enable', l: 'VLAN 标记', t: 'sel', o: YN },
	{ k: 'X_CT-COM_MulticastVlan', l: '组播 VLAN', t: 'text', ph: '-1 或 VLAN' },
	{ k: 'X_CT-COM_LanInterface', l: 'LAN 端口绑定', t: 'ports' },
	{ k: 'X_CT-COM_LanInterface-DHCPEnable', l: '绑定口 DHCP', t: 'sel', o: YN },
	{ k: 'X_CT-COM_UpstreamWAN', l: '作为上行 WAN', t: 'sel', o: YN },
	{ k: 'ExternalIPAddress', l: 'IPv4 地址', t: 'text' },
	{ k: 'SubnetMask', l: '子网掩码', t: 'text', ph: '255.255.255.0' },
	{ k: 'DefaultGateway', l: '默认网关', t: 'text' },
	{ k: 'DNSServers', l: 'DNS（逗号分隔）', t: 'text' },
	{ k: 'X_CT-COM_IPv6IPAddressOrigin', l: 'IPv6 获取方式', t: 'sel', o: [
		[ 'DHCPv6', 'DHCPv6' ], [ 'Static', '静态' ], [ 'AutoConfigured', '自动配置' ], [ '', '(无)' ] ] },
	{ k: 'X_CT-COM_IPv6IPAddress', l: 'IPv6 地址', t: 'text' },
	{ k: 'X_CT-COM_DefaultIPv6Gateway', l: 'IPv6 网关', t: 'text' },
	{ k: 'X_CT-COM_IPv6DNSServers', l: 'IPv6 DNS', t: 'text' },
	{ k: 'X_CT-COM_IPv6PrefixDelegationEnabled', l: '前缀代理 (PD)', t: 'sel', o: YN },
	{ k: 'X_CT-COM_IPv6PrefixOrigin', l: '前缀来源', t: 'sel', o: [
		[ 'PrefixDelegation', '前缀代理' ], [ 'Static', '静态' ], [ '', '(无)' ] ] },
	{ k: 'X_CT-COM_IPv6Prefix', l: 'IPv6 前缀', t: 'text' },
	{ k: 'X_FH_MSS_Enable', l: 'MSS 钳制', t: 'sel', o: YN },
	{ k: 'X_FH_MSS_Value', l: 'MSS 值', t: 'text' },
	{ k: 'X_CT-COM_PingResponseEnable', l: '响应 WAN 侧 Ping', t: 'sel', o: YN },
	{ k: 'X_CT-COM_PingWhiteList', l: 'Ping 白名单', t: 'text' },
	{ k: 'X_CT-COM_SpeedLimit_UP', l: '上行限速 (kbps)', t: 'text' },
	{ k: 'X_CT-COM_SpeedLimit_DOWN', l: '下行限速 (kbps)', t: 'text' },
	{ k: 'X_CT-COM_CloudCPEEnable', l: 'CloudCPE', t: 'sel', o: YN },
	{ k: 'X_CT-COM_Dslite_Enable', l: 'DS-Lite', t: 'sel', o: YN },
	{ k: 'X_CT-COM_AftrMode', l: 'AFTR 模式', t: 'sel', o: [
		[ '1', '手工配置' ], [ '2', 'DHCPv6 获取' ], [ '', '(默认)' ] ] },
	{ k: 'X_CT-COM_Aftr', l: 'AFTR 地址', t: 'text' },
	{ k: 'X_CT-COM_NPTv6Enable', l: 'NPTv6', t: 'sel', o: YN },
	{ k: 'X_CT-COM_IPForwardList', l: 'IP 转发例外', t: 'text' }
];

function newCard(conns) {
	var els = {};
	conns = conns || [];

	function buildRow(it) {
		var el;
		if (it.t === 'sel') {
			el = E('select', { 'class': 'cbi-input-select' }, (it.o || []).map(function(o) {
				return E('option', { value: o[0] }, [ o[1] ]);
			}));
		} else if (it.t === 'ports') {
			el = E('div', {}, ETHS.map(function(p) {
				return E('label', { style: 'margin-right:12px;white-space:nowrap' }, [
					E('input', { type: 'checkbox', value: p[0] }), ' ' + p[1] ]);
			}));
		} else {
			el = E('input', { 'class': 'cbi-input-text', type: it.t === 'pass' ? 'password' : 'text',
				placeholder: it.ph || '' });
		}
		els[it.k] = { el: el, it: it };
		return E('div', { 'class': 'onu-field' }, [
			E('div', { 'class': 'onu-fk' }, [ it.l ]),
			E('div', { 'class': 'onu-fv' }, [ el ])
		]);
	}

	function fieldValue(conn, k) {
		if (k === 'mtu') return conn.mtu || '';
		if (k.indexOf('LINK.') === 0) return (conn.link || {})[k.substring(5)] || '';
		var v = (conn.fields || {})[k];
		return (v === undefined || v === null) ? '' : String(v);
	}

	/* 从现有连接复制：除 VLAN ID 外全部预填（连接名称留空，后端按 <序号>_<业务>_<R|B>_VID_<VLAN> 自动生成） */
	function applyTemplate(conn) {
		if (!conn) return;
		NEW_ITEMS.forEach(function(it) {
			var rec = els[it.k], e = rec.el;
			if (it.k === 'LINK.VLANIDMark') { e.value = ''; return; }
			var v = fieldValue(conn, it.k);
			if (it.t === 'ports') {
				var want = String(v).split(',');
				[].slice.call(e.querySelectorAll('input[type=checkbox]')).forEach(function(c) {
					c.checked = want.indexOf(c.value) !== -1;
				});
			} else if (it.t === 'sel') {
				if (v !== '' && !Array.prototype.some.call(e.options, function(o) { return o.value === v; }))
					e.appendChild(E('option', { value: v }, [ v + '（当前值）' ]));
				e.value = v;
			} else {
				e.value = v;
			}
		});
	}

	function collectLines() {
		var lines = [];
		NEW_ITEMS.forEach(function(it) {
			var rec = els[it.k], e = rec.el, v;
			if (it.t === 'ports') {
				v = [].slice.call(e.querySelectorAll('input[type=checkbox]'))
					.filter(function(c) { return c.checked; })
					.map(function(c) { return c.value; }).join(',');
			} else {
				v = e.value || '';
			}
			v = String(v).trim();
			if (v === '') return;
			lines.push(it.k + '=' + v);
		});
		var hasVlan = lines.some(function(l) { return l.indexOf('LINK.VLANIDMark=') === 0; });
		if (hasVlan && !lines.some(function(l) { return l.indexOf('LINK.Enable=') === 0; }))
			lines.push('LINK.Enable=1');
		lines.unshift('Enable=1');
		return lines;
	}

	/* ---------- 模式一：原厂配置（写模型） ---------- */
	var tplSel = E('select', { 'class': 'cbi-input-select' }, [ E('option', { value: '' }, [ '（不复制，手工填写）' ]) ]
		.concat(conns.map(function(c, i) {
			return E('option', { value: String(i) },
				[ '#' + (i + 1) + ' ' + (c.name || c.uri) + ' · ' + (c.kind === 'PPP' ? 'PPPoE' : 'IPoE')
					+ ' · ' + (c.service || '-') + (c.vlan ? ' · VLAN ' + c.vlan : '') ]);
		})));
	var tplPick = common.button('复制配置', null, function() {
		var idx = tplSel.value;
		if (idx === '') { ui.addNotification(null, E('p', {}, [ '请先选择一个现有连接' ]), 'warning'); return; }
		applyTemplate(conns[Number(idx)]);
		ui.addNotification(null, E('p', {}, [ '已按所选连接预填（VLAN ID 保留为空，请自行填写）' ]), 'info');
	});

	var modelPane = E('div', {}, [
		E('div', { 'class': 'onu-field' }, [
			E('div', { 'class': 'onu-fk' }, [ '从现有连接复制' ]),
			E('div', { 'class': 'onu-fv', style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
				[ tplSel, tplPick ])
		]),
		E('div', { 'class': 'onu-note' }, [
			'复制会预填所选连接的', E('b', {}, ['除 VLAN ID 以外']),
			'的全部字段（封装/业务/IP 获取方式/IP 模式/NAT/MTU/PPPoE/组播/LAN 绑定/IPv4/IPv6/高级）；',
			'VLAN ID 需自己填，连接名称留空由后端自动生成。',
			E('br'),
			E('b', {}, [ '写模型不会立即生效' ]),
			'：保存后需重启设备（或重拨）由原厂栈应用；',
			'本固件未启用原厂热应用接口（实测会把该连接的 veip 口/父 pon 口带 down，风险高）。'
		]),
		E('div', { 'class': 'onu-fields' }, NEW_ITEMS.map(buildRow))
	]);

	/* ---------- 模式二：只建设备 veip<VID>（不带点） ---------- */
	var devVid = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '1-4094' });
	var devPbit = E('input', { 'class': 'cbi-input-text', type: 'text', value: '0', placeholder: '0-7' });
	var devMac = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '留空自动分配（本机身份 MAC 段）' });
	var devNameEl = E('code', { id: 'wan-dev-name' }, [ 'veip<VID>' ]);
	function updDevName() {
		var dv = String(devVid.value || '').trim();
		devNameEl.textContent = (/^[0-9]+$/.test(dv) && +dv >= 1 && +dv <= 4094) ? ('veip' + dv) : 'veip<VID>';
	}
	devVid.addEventListener('input', updDevName);
	var devOut = E('div', { 'id': 'wan-dev-out', style: 'margin-top:10px' });
	var devList = E('div', { 'id': 'wan-dev-list', style: 'margin-top:10px' },
		[ E('div', { 'class': 'onu-note' }, [ '读取中…' ]) ]);

	function devOutMsg(text, isErr) {
		devOut.innerHTML = '';
		devOut.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [ String(text || '') ]));
	}

	function refreshDevs() {
		return callVlanList().then(function(r) {
			var list = (r && r.vlans) || [];
			devList.innerHTML = '';
			if (!list.length) {
				devList.appendChild(E('div', { 'class': 'onu-note' }, [ '当前没有任何 veip<VID> / pon_* 设备。' ]));
				return;
			}
			var rows = list.map(function(v) {
				var acts = [];
				if (v.persist && v.section && v.section !== '-') {
					acts.push(common.button('删除', 'danger', function() {
						if (!confirm('删除设备 ' + v.dev + ' (VID ' + v.vid + ' / 802.1p ' + v.pbit + ') ?')) return;
						callVlanDel(String(v.vid), String(v.pbit), String(v.idx), String(v.section)).then(function(rr) {
							devOutMsg((rr && (rr.output || rr.error)) || JSON.stringify(rr),
								!(rr && rr.ok !== false && !rr.error));
							refreshDevs();
						});
					}));
				} else {
					acts.push(E('span', { 'class': 'onu-note' }, [ v.exists ? '运行态（原厂/OLT 下发，不在此删除）' : '未建' ]));
				}
				return E('tr', {}, [
					E('td', {}, [ E('code', {}, [ v.dev || '-' ]) ]),
					E('td', {}, [ String(v.vid) ]),
					E('td', {}, [ String(v.pbit) ]),
					E('td', {}, [ String(v.idx) ]),
					E('td', {}, [ v.exists ? '存在' : '不存在' ]),
					E('td', {}, acts)
				]);
			});
			devList.appendChild(E('div', { style: 'overflow-x:auto' }, [
				E('table', {}, [
					E('thead', {}, [ E('tr', {}, [
						E('th', {}, [ '设备' ]), E('th', {}, [ 'VID' ]), E('th', {}, [ '802.1p' ]),
						E('th', {}, [ '序号' ]), E('th', {}, [ '状态' ]), E('th', {}, [ '操作' ])
					]) ]),
					E('tbody', {}, rows)
				])
			]));
		}).catch(function(e) {
			devList.innerHTML = '';
			devList.appendChild(E('div', { 'class': 'onu-errbox' }, [ String(e) ]));
		});
	}

	var devPane = E('div', { style: 'display:none' }, [
		E('div', { 'class': 'onu-note' }, [
			'只创建 ', E('code', {}, ['veip<VID>']),
			' 厂商二层设备（走厂商 ',
			E('code', {}, ['smuxctl add ipoe pon veip<VID> -1 3 <VID> <pbit> <VID>']),
			'，即原厂 WAN 口的同一种 multiwan 虚口）。设备名不带点 —— netifd 会把带点设备名（veip0.<VID>）当成 VLAN 子接口（父口 veip0 + vlan），接口里选它永远报 NO_DEVICE。不注册 netifd device、不 reload、不写原厂 WAN 模型、不建网络接口、不动防火墙。',
			'网络接口请到 ',
			E('a', { href: '/cgi-bin/luci/admin/network/network', target: '_blank' }, [ '网络 → 接口' ]),
			' 自行创建（协议按需选 PPPoE / DHCP / 静态，设备选 veip<VID>）。',
			' 设备名固定为 veip<VID>（如 VLAN 1025 → veip1025），由 VLAN ID 自动决定，不能自定义。'
		]),
		E('div', { 'class': 'onu-fields' }, [
			E('div', { 'class': 'onu-field' }, [
				E('div', { 'class': 'onu-fk' }, [ 'VLAN ID（必填）' ]),
				E('div', { 'class': 'onu-fv' }, [ devVid,
					E('div', { 'class': 'onu-note', style: 'margin-top:4px' }, [
						'设备名（固定，由 VLAN ID 自动生成）: ', devNameEl,
						' —— 如 VLAN 1025 就是 ', E('code', {}, [ 'veip1025' ])
					])
				])
			]),
			E('div', { 'class': 'onu-field' }, [
				E('div', { 'class': 'onu-fk' }, [ '802.1p 优先级' ]),
				E('div', { 'class': 'onu-fv' }, [ devPbit ])
			]),
			E('div', { 'class': 'onu-field' }, [
				E('div', { 'class': 'onu-fk' }, [ 'MAC 地址' ]),
				E('div', { 'class': 'onu-fv' }, [ devMac,
					E('div', { 'class': 'onu-note', style: 'margin-top:4px' }, [
						'留空 = 自动分配：从本机身份 MAC 段 ',
						E('code', {}, [ '<身份 MAC 前 5 字节>:e1..ef' ]),
						' 中挑一个未被现有 veip* 占用的地址（与原厂 veip0.46 / veip1025 / veip0.3779 的 e3 / e2 / e1 同段），',
						'避免沿用父口 pon 的 00:aa:bb:01:23:40（OLT 侧 MAC 冲突会导致 PPPoE 拨号失败）。'
					])
				])
			])
		]),
		E('div', { style: 'margin-top:14px' }, [
			common.button('建设备', 'primary', function() {
				var v = String(devVid.value || '').trim();
				var p = String(devPbit.value || '0').trim();
				if (!/^[0-9]+$/.test(v) || +v < 1 || +v > 4094) { devOutMsg('VLAN ID 必须是 1-4094 的数字', true); return; }
				if (!/^[0-9]+$/.test(p) || +p < 0 || +p > 7) { devOutMsg('802.1p 必须是 0-7 的数字', true); return; }
				var m = String(devMac.value || '').trim().toLowerCase();
				if (m && !/^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/.test(m)) { devOutMsg('MAC 格式应为 aa:bb:cc:dd:ee:ff', true); return; }
				callDevAdd(v, p, '', m).then(function(rr) {
					var okk = rr && rr.ok !== false && !rr.error;
					devOutMsg((rr && (rr.output || rr.error)) || JSON.stringify(rr), !okk);
					if (okk) {
						var dn = 'veip' + v;
						ui.addNotification(null, E('div', {}, [
							E('p', {}, [ '已创建二层设备 ', E('code', {}, [ dn ]),
								'（VLAN ' + v + '，立即生效，无需重启）。' ]),
							E('p', {}, [
								'下一步：到 ', E('a', { href: '/cgi-bin/luci/admin/network/network', target: '_blank' }, [ '网络 → 接口' ]),
								' 新建接口 —— 设备选 ', E('code', {}, [ dn ]),
								'（协议按需选 PPPoE / DHCP / 静态）；不要用带点的 veip0.' + v + '（netifd 当 VLAN 子接口会报 NO_DEVICE）。'
							])
						]), 'info');
					}
					refreshDevs();
				}).catch(function(e) { devOutMsg(String(e), true); });
			})
		]),
		devOut,
		E('h4', { style: 'margin:16px 0 6px' }, [ '现有设备（veip<VID> / pon_*）' ]),
		devList
	]);

	/* ---------- 模式切换 ---------- */
	var rbModel = E('input', { type: 'radio', name: 'wanmode', value: 'model', checked: '' });
	var rbDev = E('input', { type: 'radio', name: 'wanmode', value: 'dev' });
	function setMode(m) {
		modelPane.style.display = (m === 'model') ? '' : 'none';
		devPane.style.display = (m === 'dev') ? '' : 'none';
	}
	rbModel.addEventListener('change', function() { setMode('model'); });
	rbDev.addEventListener('change', function() { setMode('dev'); });

	var kind = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: 'ppp' }, [ 'PPPoE 拨号' ]),
		E('option', { value: 'ip' }, [ 'IPoE / 桥接' ])
	]);

	var card = E('details', { 'class': 'onu-wan-card' }, [
		E('summary', {}, [ '＋ 新建 WAN 连接 / 设备（点击展开）' ]),
		E('div', { 'class': 'onu-wan-body' }, [
			E('div', { 'class': 'onu-field' }, [
				E('div', { 'class': 'onu-fk' }, [ '创建方式' ]),
				E('div', { 'class': 'onu-fv', style: 'display:flex;gap:16px;flex-wrap:wrap;align-items:center' }, [
					E('label', {}, [ rbModel, ' 原厂配置（写模型，重启/重拨后生效）' ]),
					E('label', {}, [ rbDev, ' 只建设备 veip<VID>（不写模型）' ])
				])
			]),
			E('div', { 'class': 'onu-field' }, [
				E('div', { 'class': 'onu-fk' }, [ '连接类型' ]),
				E('div', { 'class': 'onu-fv' }, [ kind ])
			]),
		E('div', { style: 'margin-top:12px;padding-top:12px;border-top:1px dashed var(--x-border)' }, [
			E('div', { 'class': 'onu-note', style: 'margin-bottom:8px' }, [
				E('b', {}, [ 'PON 设备急救（重新拉起）：' ]),
				'删除原厂上网连接会触发厂商 pwan_net_stop，把 ',
				E('code', {}, ['pon']), ' 与所有 ', E('code', {}, ['veip0.*']),
				' 一起带 down（设备还在、但全 down 且丢 IP）。点此重新拉起并补建缺失的 VLAN 设备；',
				'若 veip 口仍无 IP（地址由厂商栈下发），需要重启设备。'
			]),
			common.button('重新拉起 PON 设备（急救）', 'danger', function() {
				if (!confirm('把 pon / veip0* / pon_* 重新拉起，并补建缺失的 VLAN 设备？')) return;
				callPonRecover().then(function(rr) {
					devOutMsg((rr && (rr.output || rr.error)) || JSON.stringify(rr), !(rr && rr.ok !== false));
				}).catch(function(e) { devOutMsg(String(e), true); });
			})
		]),
			modelPane,
			devPane,
			E('div', { style: 'margin-top:14px' }, [
				common.button('创建连接（原厂配置）', 'primary', function() {
					if (modelPane.style.display === 'none') { setMode('model'); rbModel.checked = true; return; }
					var kindV = kind.value;
					var lines = collectLines();
					var has = function(pfx) { return lines.some(function(l) { return l.indexOf(pfx + '=') === 0; }); };
					if (!has('LINK.VLANIDMark')) { devOutMsg('VLAN ID 必填（1-4094）', true); return; }
					if (kindV === 'ppp' && !has('ConnectionType')) lines.push('ConnectionType=PPPoE_Routed');
					callAdd(kindV, lines.join('\n')).then(function(r) {
						if (r && r.ok) {
							ui.addNotification(null, E('div', {}, [
								E('p', {}, [ '已创建连接: ' + (r.conn || '') ]),
								E('p', {}, [ '该方式只写原厂数据模型，需重启设备（或重拨）后才由原厂栈应用。' ]),
								E('p', {}, [ '若你要的是「立即能拨号」，请改用上面提示里的两种做法：只建设备 + 网络→接口 配 PPPoE。' ])
							]), 'info');
							window.setTimeout(function() { location.reload(); }, 1200);
						} else {
							ui.addNotification(null, E('div', { 'class': 'onu-errbox' }, [ (r && (r.output || r.error)) || '创建失败' ]), 'error');
						}
					});
				})
			])
		])
	]);

	window.setTimeout(refreshDevs, 0);
	return card;
}

return view.extend({
	load: function() {
		return callConns();
	},

	render: function(data) {
		var conns = (data && data.conns) || [];
		var nodes = [
			common.style(),
			E('style', {}, [ WAN_CSS ]),
			E('h2', {}, [ 'WAN 连接管理' ]),
			E('div', { 'class': 'onu-sec', style: 'margin:10px 0 14px' }, [
				E('h3', { style: 'margin:0 0 8px;font-size:13px' }, [ '建议怎么选' ]),
				E('ul', { style: 'margin:0;padding-left:18px;line-height:1.9;font-size:12px' }, [
					E('li', {}, [
						E('b', {}, [ '上网 (INTERNET)：' ]),
						'建议选「只建设备 veip<VID>」，再到 ',
						E('a', { href: '/cgi-bin/luci/admin/network/network', target: '_blank' }, [ '网络 → 接口' ]),
						' 新建接口（协议选 PPPoE，设备选 veip<VID>）拨号 —— 立即生效，默认路由由 netifd 管。'
					]),
					E('li', {}, [
						E('b', {}, [ 'IPTV / 语音 (VOICE)：' ]),
						'建议选「原厂配置」—— 组播、语音、OMCI 联动都由原厂栈处理。'
					]),
					E('li', {}, [
						E('b', {}, [ 'TR-069：' ]),
						'维持原厂配置即可；它和上网口各自独立，是否占用默认路由取决于 netifd 侧 metric（见下方说明）。'
					]),
					E('li', {}, [
						E('b', {}, [ '生效时间：' ]),
						'「只建设备」立即生效（设备 veip<VID> 马上出现在 /sys/class/net；到网络→接口的设备下拉里选它；不要用带点的 veip0.<VID> —— netifd 会把它当 VLAN 子接口报 NO_DEVICE）；',
						'「原厂配置」只写数据模型，需要重启设备或重拨后才由原厂栈应用。'
					])
				])
			]),
			E('div', { 'class': 'onu-note' }, [
				'数据源为原厂 WAN 数据模型（InternetGatewayDevice.WANDevice.1），与原厂 Web 语义一致：可新建/删除连接，可分别设置封装类型、业务类型、IP 获取方式、VLAN、NAT、MTU、IPv6 与 LAN 端口绑定。',
				' 保存只写模型；运行时（pppd/udhcpc）沿用缓存配置，改动完全生效需重启设备。',
				E('br'),
				'各连接与新建表单默认折叠，点击标题行展开后显示全部参数。'
				+ ' 新建可选「原厂配置（写模型）」或「只建设备 veip<VID>」（后者需自己在网络→接口建接口）。'
			]),
			common.button('重启设备使配置生效', 'danger', function() {
				if (!confirm('确认重启设备？')) return;
				callReboot(3).then(function() {
					ui.addNotification(null, E('p', {}, [ '设备将在 3 秒后重启' ]), 'info');
				});
			}),
			newCard(conns)
		];

		if (!conns.length) {
			nodes.push(E('div', { 'class': 'onu-note' }, [ '未读取到 WAN 连接（可能模型不可用）' ]));
		} else {
			nodes.push(E('h2', {}, [ '现有连接（' + conns.length + '）' ]));
			conns.forEach(function(c, i) { nodes.push(connCard(c, i)); });
		}

		return E('div', { 'class': 'onu' }, nodes);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
