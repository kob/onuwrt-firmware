'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';
// 注意: 不要加 expect:{conns:[]} — rpc.js 会把 {conns:[...]} 剥成裸数组,
// 导致 render 里 data.conns 变成 undefined -> "未读取到 WAN 连接"
var callConns = rpc.declare({ object: 'luci.onu', method: 'getWanConns' });
var callSet = rpc.declare({ object: 'luci.onu', method: 'setWanConn', params: [ 'conn', 'key', 'value' ] });
var callAdd = rpc.declare({ object: 'luci.onu', method: 'addWanConn', params: [ 'kind', 'fields' ] });
var callDel = rpc.declare({ object: 'luci.onu', method: 'delWanConn', params: [ 'conn' ] });
var callRedial = rpc.declare({ object: 'luci.onu', method: 'wanRedial' });
// 断开/连接拨号: 只停/起原厂 pppoe-start+pppd 会话 (模型 Enable 与 veip VLAN 接口保留)
var callEnable = rpc.declare({ object: 'luci.onu', method: 'setWanConn', params: [ 'conn', 'key', 'value' ] });
var callDialStop = rpc.declare({ object: 'luci.onu', method: 'dialStop', params: [ 'conn' ] });
var callDialStart = rpc.declare({ object: 'luci.onu', method: 'dialStart', params: [ 'conn' ] });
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
	var card = E('div', { 'class': 'onu-card', 'data-conn': conn.uri }, [
		E('h3', {}, [ 'WAN 连接 #' + (idx + 1) ]),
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
				if (!confirm('删除连接 ' + (conn.name || conn.uri) + ' ?')) return;
				callDel(conn.uri).then(function(r) {
					ui.addNotification(null, E('p', {}, [ (r && r.output) || '已删除；重启后生效' ]), (r && r.ok) ? 'info' : 'error');
					window.setTimeout(function() { location.reload(); }, 1200);
				});
			})
		])
	]);
	return card;
}
function newCard() {
	var access = E('select', { 'class': 'cbi-input-select' }, [
        ['DHCP', 'DHCP 上网'], ['Static', '静态 IP'], ['PPPoE_Routed', 'PPPoE 拨号'],
        ['IP_Bridged', 'IPoE 桥接'], ['PPPoE_Bridged', 'PPPoE 桥接'], ['IP_Mix', 'IPoE 混合']
    ].map(function(pair) { return E('option', { value: pair[0] }, [pair[1]]); }));
    var svc = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: 'INTERNET' }, [ '上网 INTERNET' ]),
		E('option', { value: 'OTHER' }, [ '其它 OTHER (IPTV/桥接)' ]),
		E('option', { value: 'TR069' }, [ '管理 TR069' ]),
		E('option', { value: 'VOICE' }, [ '语音 VOICE' ])
	]);
	var addr = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: 'PPPoE' }, [ 'PPPoE' ]),
		E('option', { value: 'DHCP' }, [ 'DHCP' ]),
		E('option', { value: 'Static' }, [ '静态 IP' ])
	]);
	var vlan = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '如 1025' });
	var pbit = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '0-7', value: '0' });
	var mcast = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '-1 或 VLAN', value: '-1' });
	var ipmode = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: '3' }, [ 'IPv4 + IPv6 双栈' ]),
		E('option', { value: '1' }, [ '仅 IPv4' ]),
		E('option', { value: '2' }, [ '仅 IPv6' ])
	]);
	var nat = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: '1' }, [ '启用' ]),
		E('option', { value: '0' }, [ '关闭' ])
	]);
	var mtu = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '1492 (PPP) / 1500 (IP)' });
	var ipv4 = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '静态 IP 时填写' });
	var mask = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '255.255.255.0' });
	var gw = E('input', { 'class': 'cbi-input-text', type: 'text' });
	var dns = E('input', { 'class': 'cbi-input-text', type: 'text', placeholder: '逗号分隔' });
	var v6origin = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: 'DHCPv6' }, [ 'DHCPv6' ]),
		E('option', { value: 'Static' }, [ '静态' ]),
		E('option', { value: 'AutoConfigured' }, [ '自动配置' ])
	]);
	var v6pd = E('select', { 'class': 'cbi-input-select' }, [
		E('option', { value: '1' }, [ '启用' ]),
		E('option', { value: '0' }, [ '关闭' ])
	]);
	var user = E('input', { 'class': 'cbi-input-text', type: 'text' });
	var pass = E('input', { 'class': 'cbi-input-text', type: 'password' });
	var lanBoxes = ETHS.map(function(p) {
		return E('label', { style: 'margin-right:12px;white-space:nowrap' }, [
			E('input', { type: 'checkbox', value: p[0] }), ' ' + p[1] ]);
	});
	var lanWrap = E('div', {}, lanBoxes);
	var card = E('div', { 'class': 'onu-card' }, [
		E('h3', {}, [ '新建 WAN 连接' ]),
		E('div', { 'class': 'onu-note' }, [ '按原厂语义在 L3 模型里新增一条连接（含独立 WANConnectionDevice）；VLAN/业务/封装可自由选择，建好后可在下方继续精细编辑。' ]),
		E('div', { 'class': 'onu-fields' }, [
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '接入方式' ]), E('div', { 'class': 'onu-fv' }, [ access ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '业务类型' ]), E('div', { 'class': 'onu-fv' }, [ svc ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'IP 获取方式' ]), E('div', { 'class': 'onu-fv' }, [ addr ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'VLAN ID' ]), E('div', { 'class': 'onu-fv' }, [ vlan ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '802.1p' ]), E('div', { 'class': 'onu-fv' }, [ pbit ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '组播 VLAN' ]), E('div', { 'class': 'onu-fv' }, [ mcast ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'IP 模式' ]), E('div', { 'class': 'onu-fv' }, [ ipmode ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'NAT' ]), E('div', { 'class': 'onu-fv' }, [ nat ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'MTU / MRU' ]), E('div', { 'class': 'onu-fv' }, [ mtu ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'IPv4 地址（静态）' ]), E('div', { 'class': 'onu-fv' }, [ ipv4 ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '子网掩码' ]), E('div', { 'class': 'onu-fv' }, [ mask ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '默认网关' ]), E('div', { 'class': 'onu-fv' }, [ gw ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'DNS' ]), E('div', { 'class': 'onu-fv' }, [ dns ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'IPv6 地址获取方式' ]), E('div', { 'class': 'onu-fv' }, [ v6origin ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'IPv6 前缀代理(PD)' ]), E('div', { 'class': 'onu-fv' }, [ v6pd ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '拨号账号' ]), E('div', { 'class': 'onu-fv' }, [ user ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ '拨号密码' ]), E('div', { 'class': 'onu-fv' }, [ pass ]) ]),
			E('div', { 'class': 'onu-field' }, [ E('div', { 'class': 'onu-fk' }, [ 'LAN 端口绑定' ]), E('div', { 'class': 'onu-fv' }, [ lanWrap ]) ])
		]),
		E('div', { style: 'margin-top:14px' }, [
			common.button('创建连接', 'primary', function(ev) {
				ev.preventDefault();
				var btn = ev.currentTarget, label = btn.textContent;
				if (btn.disabled) return;
				var kindV = access.value.indexOf('PPP') === 0 ? 'ppp' : 'ip';
				var ct = ['DHCP', 'Static'].indexOf(access.value) >= 0 ? 'IP_Routed' : access.value;
				if (kindV === 'ppp' && ct.indexOf('PPP') !== 0) ct = 'PPPoE_Routed';
				if (kindV === 'ip' && ct.indexOf('PPP') === 0) ct = 'IP_Routed';
				var lines = [];
				lines.push('ConnectionType=' + ct);
				lines.push('X_CT-COM_ServiceList=' + svc.value);
				if (!addr.disabled || (kindV === 'ppp' && ct === 'PPPoE_Routed')) lines.push('AddressingType=' + addr.value);
				lines.push('Enable=1');
				if (!nat.disabled) lines.push('NATEnabled=' + nat.value);
				if (!ipmode.disabled) lines.push('X_CT-COM_IPMode=' + ipmode.value);
				if (!mtu.disabled && mtu.value) lines.push('mtu=' + mtu.value);
				if (vlan.value) { lines.push('LINK.VLANIDMark=' + vlan.value); lines.push('LINK.Enable=1'); }
				if (!pbit.disabled && pbit.value !== '') lines.push('LINK.802-1pMark=' + pbit.value);
				if (!mcast.disabled && mcast.value !== '') lines.push('X_CT-COM_MulticastVlan=' + mcast.value);
				if (!ipv4.disabled && ipv4.value) lines.push('ExternalIPAddress=' + ipv4.value);
				if (!mask.disabled && mask.value) lines.push('SubnetMask=' + mask.value);
				if (!gw.disabled && gw.value && kindV === 'ip') lines.push('DefaultGateway=' + gw.value);
				if (!dns.disabled && dns.value) lines.push('DNSServers=' + dns.value);
				if (!v6origin.disabled) lines.push('X_CT-COM_IPv6IPAddressOrigin=' + v6origin.value);
				if (!v6pd.disabled) lines.push('X_CT-COM_IPv6PrefixDelegationEnabled=' + v6pd.value);
				var sel = [].slice.call(lanWrap.querySelectorAll('input[type=checkbox]'))
					.filter(function(c) { return c.checked; }).map(function(c) { return c.value; });
				if (ct.indexOf('Bridged') >= 0 && sel.length) lines.push('X_CT-COM_LanInterface=' + sel.join(','));
				if (!user.disabled && user.value) lines.push('Username=' + user.value);
				if (!pass.disabled && pass.value) lines.push('Password=' + pass.value);
				btn.disabled = true; btn.textContent = label + "…";
				return callAdd(kindV, lines.join('\n')).then(function(r) {
					if (r && r.ok) {
						ui.addNotification(null, E('p', {}, [ '已创建: ' + (r.conn || '') + '；重启设备后运行时生效' ]), 'info');
						window.setTimeout(function() { location.reload(); }, 1200);
					} else {
						ui.addNotification(null, E('div', { 'class': 'onu-errbox' }, [ (r && (r.output || r.error)) || '创建失败' ]), 'error');
					}
				}).catch(function(err) {
					ui.addNotification(null, E("p", {}, [String(err)]), "error");
				}).finally(function() { btn.disabled = false; btn.textContent = label; });
			})
		])
	]);
	function showField(input, visible) {
		input.disabled = !visible;
		input.closest('.onu-field').style.display = visible ? '' : 'none';
	}
	function selectOptions(select, allowed, fallback) {
		Array.prototype.forEach.call(select.options, function(option) {
			option.disabled = !allowed(option.value);
			option.hidden = option.disabled;
		});
		if (!allowed(select.value)) select.value = fallback;
	}
	function refresh() {
		var mode = access.value;
        var ppp = mode.indexOf('PPP') === 0;
        var routed = mode.indexOf('Bridged') < 0;
        selectOptions(addr, function(v) { return (v === 'PPPoE') === ppp; }, ppp ? 'PPPoE' : 'DHCP');
        if (mode === 'DHCP' || mode === 'Static') addr.value = mode;
        var v4 = ipmode.value !== '2';
		var manual = routed && v4 && !ppp && addr.value === 'Static';
		addr.disabled = !routed || !v4;
        addr.closest('.onu-field').style.display = mode === 'IP_Mix' && v4 ? '' : 'none';
        showField(pbit, vlan.value.trim() !== '');
        showField(mcast, svc.value === 'OTHER');
        lanWrap.closest('.onu-field').style.display = routed ? 'none' : '';
		[user, pass].forEach(function(input) { showField(input, routed && ppp); });
		[ipv4, mask, gw].forEach(function(input) { showField(input, manual); });
		showField(dns, routed && v4);
		showField(nat, routed && v4);
		showField(ipmode, routed);
		showField(mtu, routed);
		[v6origin, v6pd].forEach(function(input) { showField(input, routed && ipmode.value !== '1'); });
	}
	var advanced = E('details', {}, [E('summary', {}, ['高级设置'])]);
    var fields = card.querySelector('.onu-fields');
    fields.appendChild(advanced);
    [nat, mtu, dns, v6origin, v6pd, mcast].forEach(function(input) {
        advanced.appendChild(input.closest('.onu-field'));
    });
    vlan.addEventListener('input', refresh);
    [access, addr, svc, ipmode].forEach(function(input) { input.addEventListener('change', refresh); });
	refresh();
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
			E('h2', {}, [ 'WAN 连接管理' ]),
			E('div', { 'class': 'onu-note' }, [
				'数据源为原厂 WAN 数据模型（InternetGatewayDevice.WANDevice.1），与原厂 Web 语义一致：可新建/删除连接，可分别设置封装类型、业务类型、IP 获取方式、VLAN、NAT、MTU、IPv6 与 LAN 端口绑定。',
				' 保存只写模型；运行时（pppd/udhcpc）沿用缓存配置，改动完全生效需重启设备。'
			]),
			newCard()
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
