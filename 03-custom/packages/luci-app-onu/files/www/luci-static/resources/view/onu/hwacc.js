'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * 硬件加速状态（只读；MTK PPE / HW NAT）
 *
 *   数据源（安全只读节点，见 onu-ctl hwacc_get）:
 *     /proc/modules                          hw_nat / npu / npu_wifi / multiwan / vlantag_ct / ponvlan ...
 *     /proc/tc3162/hwnat_bandwidth           enable + portMultiMacEn + 各端口计数行
 *     /proc/tc3162/hwnat_function_bitmap     bitmap + bit0..4 + mirror_up / mirror_down
 *     /proc/tc3162/hwnat_multicast_account   （弃用：未初始化内存，垃圾值）
 *     /sys/class/net/<if>/statistics/multicast  每接口组播 RX 计数（真实可靠）
 *     /proc/net/igmp、/proc/net/igmp6         加入的组播组
 *     /proc/tc3162/soft_ratelimit_mac
 *     /proc/tc3162/fe_oq_cnt / fe_oq_cnt_max  FE 输出队列缓冲
 *     /proc/net/stat/nf_conntrack            连接跟踪统计
 *     /proc/uptime /proc/loadavg /proc/meminfo  系统状态
 *     /sys/class/net/<if>/*                  接口统计 / 链路（speed/duplex/carrier/operstate/mtu）
 *     /sys/class/net/br0/bridge/*            桥组播属性
 *     /sys/module/hw_nat/parameters/ip_proto_chk
 *
 *   禁止：读 /proc/tc3162/hwnat_wan_account、/proc/tc3162/fe_reg（会内核 panic 重启）、
 *         /proc/tc3162/qos_type（触发 vsnprintf 内核 WARNING）、
 *         /proc/tc3162/queue_account（返回 0xdeadbeef 垃圾值）；
 *         不要用 hw_nat -b/-c/-e/-f/-g/-5（输出走 dmesg 会刷爆日志）；
 *         不要通配 cat /proc/tc3162/*。
 */

var getHwAcc = rpc.declare({ object: 'luci.onu', method: 'getHwAcc' });

var BIT_NAMES = {
	0: 'CANCEL_HW_ACC_FUNCTION_BIT（加速取消）',
	1: 'HWNAT_FUNCTION_BITMAP_UP_MIRROR（上行业务镜像）',
	2: 'HWNAT_FUNCTION_BITMAP_DOWN_MIRROR（下行业务镜像）',
	3: 'HWNAT_FUNCTION_BITMAP_LAN_XSI_UP_MIRROR（LAN XSI 上行镜像）',
	4: 'HWNAT_FUNCTION_BITMAP_LAN_XSI_DOWN_MIRROR（LAN XSI 下行镜像）'
};

function fmtBytes(n) {
	n = Number(n) || 0;
	if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GiB';
	if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MiB';
	if (n >= 1024) return (n / 1024).toFixed(1) + ' KiB';
	return n + ' B';
}

function fmtNum(n) {
	n = Number(n) || 0;
	return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fmtUptime(sec) {
	sec = Math.floor(Number(sec) || 0);
	var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60), s = sec % 60;
	if (d > 0) return d + ' 天 ' + h + ' 小时 ' + m + ' 分';
	if (h > 0) return h + ' 小时 ' + m + ' 分 ' + s + ' 秒';
	if (m > 0) return m + ' 分 ' + s + ' 秒';
	return s + ' 秒';
}

function badge(text, kind) {
	return E('span', { 'class': 'onu-badge' + (kind ? ' onu-' + kind : '') }, [ text ]);
}

function card(label, val, sub, state) {
	return common.card(label, val, sub, state);
}

function table(headers, rows) {
	return E('table', {}, [ E('tr', {}, headers.map(function(h) { return E('th', {}, [ h ]); })) ].concat(rows));
}

function renderBits(h) {
	var bits = h.bits || [];
	if (!bits.length) return E('div', { 'class': 'onu-note' }, [ '（bitmap 不是 0x 形式的数值，未展开）' ]);
	return table([ '位', '名称', '状态' ], bits.map(function(b) {
		return E('tr', {}, [
			E('td', {}, [ 'bit ' + b.bit ]),
			E('td', {}, [ BIT_NAMES[b.bit] || ('（未命名位 ' + b.bit + '）') ]),
			E('td', {}, [ badge(b.on ? '置位' : '未置位', b.on ? 'ok' : null) ])
		]);
	}));
}

function renderPorts(h) {
	var ports = h.ports || [];
	if (!ports.length) return E('div', { 'class': 'onu-note' }, [ '（hwnat_bandwidth 没有端口计数行）' ]);
	return table([ '端口', 'MAC', 'RX 字节', 'TX 字节' ], ports.map(function(p) {
		return E('tr', {}, [
			E('td', {}, [ String(p.port) ]),
			E('td', {}, [ p.mac || '—' ]),
			E('td', {}, [ fmtNum(p.rx) + '（' + fmtBytes(p.rx) + '）' ]),
			E('td', {}, [ fmtNum(p.tx) + '（' + fmtBytes(p.tx) + '）' ])
		]);
	}));
}

function renderIfaces(h) {
	var list = h.ifaces || [];
	if (!list.length) return E('div', { 'class': 'onu-note' }, [ '（未找到接口）' ]);
	return table([ '接口', 'operstate', 'carrier', '速率', '双工', 'MTU', 'RX', 'TX', '错误 rx/tx' ], list.map(function(f) {
		var up = (f.oper === 'up');
		var sp = (f.speed >= 0 && f.speed !== 4294967295) ? (f.speed + ' Mb/s') : '—';
		var car = (f.carrier === 1) ? badge('有链路', 'ok') : (f.carrier === 0 ? badge('无链路', 'warn') : (f.carrier || '—'));
		return E('tr', {}, [
			E('td', {}, [ E('b', {}, [ f.name ]) ]),
			E('td', {}, [ badge(f.oper || 'unknown', up ? 'ok' : 'warn') ]),
			E('td', {}, [ car ]),
			E('td', {}, [ sp ]),
			E('td', {}, [ f.duplex || '—' ]),
			E('td', {}, [ String(f.mtu) ]),
			E('td', {}, [ fmtNum(f.rxp) + ' pkt / ' + fmtBytes(f.rx) ]),
			E('td', {}, [ fmtNum(f.txp) + ' pkt / ' + fmtBytes(f.tx) ]),
			E('td', {}, [ String(f.rxe) + ' / ' + String(f.txe) ])
		]);
	}));
}

function ip4FromHex(hex) {
	// /proc/net/igmp 的组地址是 8 位小端十六进制，如 010000E0 = 224.0.0.1
	var h = String(hex || '');
	if (h.length !== 8 || !/^[0-9A-Fa-f]+$/.test(h)) return hex;
	var o = [];
	for (var i = 6; i >= 0; i -= 2) o.push(parseInt(h.substr(i, 2), 16));
	return o.join('.');
}

function ip6FromHex(hex) {
	// /proc/net/igmp6 是 32 位大端十六进制，按 16 位分组压缩前导零
	var h = String(hex || '');
	if (h.length !== 32 || !/^[0-9A-Fa-f]+$/.test(h)) return hex;
	var g = [];
	for (var i = 0; i < 32; i += 4) g.push(String(parseInt(h.substr(i, 4), 16)).replace(/^0+/, '') || '0');
	return g.join(':');
}

function isLinkLocalMC(addr, v6) {
	if (!v6) {
		var a = ip4FromHex(addr);
		return (a === '224.0.0.1' || a === '224.0.0.2' || a.indexOf('224.0.0.') === 0);
	}
	return /^ff0[12]:/.test(ip6FromHex(addr));
}

function renderMcast(h) {
	var m = h.mcast || {};
	var ifaces = m.ifaces || [], g4 = m.groups4 || [], g6 = m.groups6 || [];
	var parts = [
		common.fields({
			'组播包合计（各网卡 multicast RX）': fmtNum(m.if_total || 0) + ' pkt',
			'非零接口数': String(m.if_count || 0),
			'IGMPv4 加入组': String(g4.length),
			'MLDv6 加入组': String(g6.length),
			'HW 加速计数节点 (hwnat_multicast_account)': '未初始化（已弃用，改用内核网卡统计）'
		}),
		E('div', { 'class': 'onu-note' }, [
			'说明：原厂 hwnat_multicast_account 每次读取返回不同的随机值（bytes 接近 2^63），是未初始化内存，不能作为组播计数。'
		])
	];
	if (ifaces.length) {
		parts.push(E('h4', {}, [ '每接口组播接收（/sys/class/net/*/statistics/multicast）' ]));
		parts.push(table([ '接口', '组播 RX 包数' ], ifaces.map(function(f) {
			return E('tr', {}, [ E('td', {}, [ E('b', {}, [ f.name ]) ]), E('td', {}, [ fmtNum(f.pkts) ]) ]);
		})));
	} else {
		parts.push(E('div', { 'class': 'onu-note' }, [ '（无非零组播接收接口）' ]));
	}
	var groups = g4.map(function(x) { return { addr: ip4FromHex(x), hex: x, v6: false }; })
		.concat(g6.map(function(x) { return { addr: ip6FromHex(x), hex: x, v6: true }; }));
	parts.push(E('h4', {}, [ '加入的组播组（/proc/net/igmp、/proc/net/igmp6）' ]));
	if (groups.length) {
		parts.push(table([ '协议', '组地址', '类型', '原始 hex' ], groups.map(function(g) {
			var local = isLinkLocalMC(g.hex, g.v6);
			return E('tr', {}, [
				E('td', {}, [ g.v6 ? 'MLDv6' : 'IGMPv4' ]),
				E('td', {}, [ g.addr ]),
				E('td', {}, [ local ? badge('链路本地/全部主机', null) : badge('实际组播组', 'ok') ]),
				E('td', {}, [ E('code', {}, [ g.hex ]) ])
			]);
		})));
	} else {
		parts.push(E('div', { 'class': 'onu-note' }, [ '（当前没有加入任何组播组；IPTV 业务未开时属正常）' ]));
	}
	return parts;
}

function renderBridge(h) {
	var b = h.bridge || {};
	if (!b.snooping) return E('div', { 'class': 'onu-note' }, [ '（br0 bridge 属性不可读）' ]);
	var ms = function(v) { return (v && v !== '?') ? (v + ' ms') : '—'; };
	return common.fields({
		'br0 组播侦听（multicast_snooping）': (String(b.snooping) === '1') ? '开启' : ('关闭 (' + b.snooping + ')'),
		'组播路由器（multicast_router）': String(b.router || '—'),
		'IGMP 版本（multicast_igmp_version）': String(b.igmp_version || '—'),
		'MLD 版本（multicast_mld_version）': String(b.mld_version || '—'),
		'查询间隔（multicast_query_interval）': ms(b.query_interval),
		'成员间隔（multicast_membership_interval）': ms(b.membership_interval)
	});
}

function renderNf(h) {
	var nf = h.nfstat || {};
	var header = String(nf.header || '').split(',').filter(function(x) { return x !== ''; });
	var rows = nf.rows || [];
	if (!header.length || !rows.length) return E('div', { 'class': 'onu-note' }, [ '（/proc/net/stat/nf_conntrack 无数据）' ]);
	var sums = header.map(function() { return 0; });
	var ok = true;
	rows.forEach(function(r) {
		var cols = String(r).split(',');
		if (cols.length !== header.length) { ok = false; return; }
		cols.forEach(function(v, i) {
			var n = parseInt(String(v).replace(/^0x/i, ''), 16);
			if (!isNaN(n)) sums[i] += n;
		});
	});
	if (!ok) return E('div', { 'class': 'onu-note' }, [ '（nf_conntrack 统计列数与表头不一致，见原始输出）' ]);
	return table([ '统计项', '合计（跨 ' + rows.length + ' 个 CPU）' ], header.map(function(name, i) {
		return E('tr', {}, [
			E('td', {}, [ name ]),
			E('td', {}, [ sums[i] ? E('b', {}, [ fmtNum(sums[i]) ]) : '0' ])
		]);
	}));
}

function renderOq(h) {
	var list = h.oq || [];
	if (!list.length) return E('div', { 'class': 'onu-note' }, [ '（所有 FE 输出队列均为 0）' ]);
	return table([ '端口', '队列号', '当前 (a / b)', '上限 (a / b)' ], list.map(function(o) {
		return E('tr', {}, [
			E('td', {}, [ String(o.port) ]),
			E('td', {}, [ 'OQ' + o.oq ]),
			E('td', {}, [ fmtNum(o.cur_a) + ' / ' + fmtNum(o.cur_b) ]),
			E('td', {}, [ fmtNum(o.max_a) + ' / ' + fmtNum(o.max_b) ])
		]);
	}));
}

function renderModules(mods) {
	var list = mods || [];
	var fields = {};
	list.forEach(function(m) {
		var s = m.loaded ? ('已加载  size=' + m.size + '  refs=' + m.refs) : '未加载';
		if (m.loaded && m.deps) s += '  deps=' + m.deps;
		fields[m.mod] = s;
	});
	if (!list.length) fields['(无)'] = '读取失败';
	return common.fields(fields);
}

function renderExtra(h) {
	var extra = h.extra || [];
	if (!extra.length) return E('div', { 'class': 'onu-note' }, [ '（无额外节点）' ]);
	return table([ '节点', '值' ], extra.map(function(x) {
		return E('tr', {}, [
			E('td', {}, [ E('code', {}, [ x.name ]) ]),
			E('td', {}, [ x.val ? x.val : '（空）' ])
		]);
	}));
}

function render(h, mods, raw) {
	var accOn = (String(h.enable) === '1');
	var mc = h.multicast || {};
	var mcast = h.mcast || { if_total: 0, if_count: 0, ifaces: [], groups4: [], groups6: [] };
	var ct = h.conntrack || {};
	var fb = h.fbuf || {};
	var sys = h.sys || {};
	var ports = h.ports || [];
	var totRx = 0, totTx = 0;
	ports.forEach(function(p) { totRx += Number(p.rx) || 0; totTx += Number(p.tx) || 0; });
	var ctp = (ct.max > 0) ? Math.min(100, Math.round((ct.count / ct.max) * 100)) : 0;

	var memTotal = Number(sys.mem_total) || 0;          // kB
	var memAvail = Number(sys.mem_avail) || 0;          // kB
	if (!memAvail && sys.mem_free !== undefined) memAvail = (Number(sys.mem_free) || 0) + (Number(sys.mem_buffers) || 0) + (Number(sys.mem_cached) || 0);
	var memUsed = Math.max(0, memTotal - memAvail);
	var memPct = (memTotal > 0) ? Math.round((memUsed / memTotal) * 100) : 0;

	var kids = [];

	kids.push(E('div', { 'class': 'onu-summary' }, [
		card('HW NAT 加速', accOn ? '已开启' : (h.enable === '0' ? '已关闭' : '未知'),
			'hwnat_bandwidth enable=' + (h.enable || '?') + ' / portMultiMacEn=' + (h.port_multi_mac || '?'), accOn ? 'ok' : 'warn'),
		card('功能位图', String(h.bitmap || '?'), 'hwnat_function_bitmap（bit0..4 见下表）', null),
		card('镜像', (h.mirror_up ? '上行开' : '上行关') + ' / ' + (h.mirror_down ? '下行开' : '下行关'),
			'mirror_up / mirror_down', (h.mirror_up || h.mirror_down) ? 'warn' : null),
		card('组播接收统计', fmtNum(mcast.if_total || 0),
			('内核各网卡 multicast RX 合计（' + (mcast.if_count || 0) + ' 个接口非零）'), null),
		card('连接跟踪', fmtNum(ct.count) + ' / ' + fmtNum(ct.max), 'nf_conntrack_count / max（' + ctp + '%）', ctp > 80 ? 'warn' : null),
		card('端口流量合计', fmtBytes(totRx) + ' ↓', fmtBytes(totTx) + ' ↑（' + ports.length + ' 个端口）', null),
		card('系统负载', (sys.load || '—').split(' ')[0] || '—', 'loadavg: ' + (sys.load || '—') + (sys.procs ? ('  procs: ' + sys.procs) : ''), null),
		card('内存使用', memTotal ? (memPct + '%') : '—',
			memTotal ? (fmtBytes(memUsed * 1024) + ' / ' + fmtBytes(memTotal * 1024) + '（可用 ' + fmtBytes(memAvail * 1024) + '）') : '（无 meminfo）',
			memPct > 85 ? 'warn' : null),
		card('运行时间', fmtUptime(sys.uptime),
			sys.uptime ? (Math.floor(Number(sys.uptime) || 0) + ' 秒（/proc/uptime）') : '（无 uptime）', null)
	]));

	kids.push(common.section('加速开关与功能位图',
		common.fields({
			'加速开关 (enable)': (h.enable === '1') ? '开启' : (h.enable === '0' ? '关闭' : '未知'),
			'portMultiMacEn': (h.port_multi_mac || '?'),
			'bitmap': (h.bitmap || '?'),
			'mirror_up': (h.mirror_up ? '开启' : '关闭'),
			'mirror_down': (h.mirror_down ? '开启' : '关闭'),
			'ip_proto_chk（hw_nat 模块参数）': (h.ip_proto_chk || '?'),
			'hwnat_bandwidth 原始': (h.bandwidth || '（空）')
		}),
		renderBits(h)
	));

	kids.push(common.section('硬件加速端口计数（hwnat_bandwidth）', renderPorts(h)));

	kids.push(common.section('接口状态与流量（/sys/class/net）', renderIfaces(h)));

	kids.push(common.section('组播状态（内核网卡统计 / IGMP 加入组，真实值）', renderMcast(h)));
	kids.push(common.section('桥组播状态（/sys/class/net/br0/bridge）', renderBridge(h)));

	kids.push(common.section('连接跟踪统计（/proc/net/stat/nf_conntrack）', renderNf(h)));

	kids.push(common.section('FE 输出队列缓冲（fe_oq_cnt / fe_oq_cnt_max）',
		common.fields({
			'share use': (fb.share_use || '?'),
			'share free': (fb.share_free || '?'),
			'share use max': (fb.share_use_max || '?')
		}),
		renderOq(h)));

	kids.push(common.section('系统状态（/proc/uptime、/proc/loadavg、/proc/meminfo）',
		common.fields({
			'运行时间': fmtUptime(sys.uptime),
			'平均负载 (1/5/15 分钟)': (sys.load || '—'),
			'进程/线程信息': (sys.procs || '—'),
			'内存总量': memTotal ? (fmtNum(memTotal) + ' kB') : '—',
			'内存可用': memAvail ? (fmtNum(memAvail) + ' kB') : '—',
			'内存空闲 (MemFree)': sys.mem_free !== undefined ? (fmtNum(sys.mem_free) + ' kB') : '—',
			'Buffers': sys.mem_buffers !== undefined ? (fmtNum(sys.mem_buffers) + ' kB') : '—',
			'Cached': sys.mem_cached !== undefined ? (fmtNum(sys.mem_cached) + ' kB') : '—'
		})));

	kids.push(common.section('内核模块（/proc/modules）', renderModules(mods)));

	kids.push(common.section('其他硬件加速相关节点',
		common.fields({
			'soft_ratelimit_mac': (h.soft_ratelimit_mac || '（空）'),
			'adaptmgr 进程': (h.adaptmgr ? '运行中' : '未运行')
		}),
		renderExtra(h)));

	kids.push(E('details', { style: 'margin-top:12px' }, [
		E('summary', {}, [ '原始输出（hwacc_get）' ]),
		common.dump(raw || '', 360)
	]));

	return kids;
}

return view.extend({
	load: function() {
		var self = this;
		return getHwAcc().then(function(r) {
			var box = document.getElementById('hwacc-body');
			if (!box) return;
			box.innerHTML = '';
			if (r && r.error) {
				box.appendChild(E('div', { 'class': 'onu-errbox' }, [ String(r.error) ]));
				return;
			}
			var h = (r && r.hwacc) || {};
			var mods = (r && r.modules) || [];
			render(h, mods, (r && r.raw) || '').forEach(function(k) { box.appendChild(k); });
		}).catch(function(e) {
			console.error('[hwacc]', e);
			var box2 = document.getElementById('hwacc-body');
			if (!box2) return;
			box2.innerHTML = '';
			box2.appendChild(E('div', { 'class': 'onu-errbox' }, [ '读取硬件加速状态失败: ' + String(e) ]));
		});
	},

	render: function() {
		var self = this;
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('style', { 'type': 'text/css' }, [
				'#hwacc-body .onu-summary{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}',
			]),
			E('h2', {}, [ '硬件加速状态' ]),
			E('div', { 'class': 'onu-note' }, [
				'只读展示硬件转发（HW NAT / PPE）状态：系统负载与内存、接口链路与流量、连接跟踪统计、FE 输出队列、加速开关与功能位图、端口计数、组播状态（内核网卡统计 / IGMP 加入组）、内核模块。',
				E('br'),
				'数据来自 /proc/modules、/proc/tc3162 安全只读节点、/proc/net/stat 与 /sys/class/net 统计；不修改任何加速开关，不读取会导致内核崩溃/告警的 hwnat_wan_account、fe_reg、qos_type、queue_account。'
			]),
			E('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 4px' }, [
				common.button('刷新', null, function() { self.load(); })
			]),
			E('div', { 'id': 'hwacc-body' }, [ card('读取中', '正在读取硬件加速状态 …') ])
		]);
		setTimeout(function() { self.load(); }, 0);
		return v;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
