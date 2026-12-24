'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * 系统管理：定时重启 / LED 开关 / 系统日志 / 设备重启
 *
 *   定时重启: uci onumgmt.main.timed（清单） + /etc/crontabs/root 标记行 `# onumgmt-timed`
 *            -> /etc/init.d/cron restart；cron 条目由 /usr/sbin/crond 执行 `/sbin/reboot`
 *   LED:      uci onumgmt.main.led + `ubus call dev_mgm_led run_led`（status 1=ON 0=OFF）；
 *            开机由 /etc/init.d/onuled (S96onuled) 恢复
 *   日志:     DeviceInfo.X_CT-COM_Syslog.{Enable,Level,X_FH_LogViewLevel} + /fhconf/message_syslog
 */

var getTimedRestart = rpc.declare({ object: 'luci.onu', method: 'getTimedRestart' });
var setTimedRestart = rpc.declare({ object: 'luci.onu', method: 'setTimedRestart', params: ['tasks'] });
var getLedSwitch = rpc.declare({ object: 'luci.onu', method: 'getLedSwitch' });
var setLedSwitch = rpc.declare({ object: 'luci.onu', method: 'setLedSwitch', params: ['status'] });
var getSyslog = rpc.declare({ object: 'luci.onu', method: 'getSyslog' });
var setSyslog = rpc.declare({ object: 'luci.onu', method: 'setSyslog', params: ['enable', 'level', 'viewlevel'] });
var clearSyslog = rpc.declare({ object: 'luci.onu', method: 'clearSyslog' });
var rebootNow = rpc.declare({ object: 'luci.onu', method: 'rebootNow', params: ['delay'] });

function out(id, text, isErr) {
	var n = document.getElementById(id);
	if (!n) return;
	n.innerHTML = '';
	n.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [String(text || '')]));
}

function lvlOptions(cur) {
	var o = [], names = ['0 紧急', '1 警报', '2 严重', '3 错误', '4 警告', '5 通知', '6 信息', '7 调试'];
	for (var i = 0; i < 8; i++) o.push([String(i), names[i], String(cur) === String(i)]);
	return o;
}

function mkSel(id, cur, opts) {
	var k = [];
	for (var i = 0; i < opts.length; i++) k.push(E('option', { 'value': opts[i][0], 'selected': opts[i][2] ? 'selected' : null }, [opts[i][1]]));
	return E('select', { 'id': id }, k);
}

function frow(label, ctl) {
	return E('div', { 'class': 'onu-field' }, [E('span', { 'class': 'onu-fk' }, [label]), ctl]);
}

return view.extend({
	render: function () {
		var self = this;
		this.syslogEnabled = 0;
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['系统管理']),
			E('div', { 'class': 'onu-note' }, ['定时重启、LED 开关与系统日志。保存即写入持久配置并应用。']),

			common.section('定时重启',
				E('div', { 'class': 'onu-note' }, [
					'每行一条：HH:MM:星期列表（如 04:30:Mon,Tue,Fri 或 03:00:Daily）。',
					'时间到后执行 /sbin/reboot；留空并保存 = 清空全部。星期可用 Mon..Sun 或 0..6（0=Sun）。'
				]),
				E('textarea', { 'id': 'mg-timed', 'rows': '3', 'style': 'width:100%;font-family:monospace', 'placeholder': '04:30:Mon,Tue,Fri' }, ['']),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:8px' }, [
					common.button('保存定时重启', 'primary', function (ev) {
						var ta = document.getElementById('mg-timed');
						if (!ta.value.trim() && !confirm('将清空所有定时重启任务，继续？')) return;
						if (ev.target) ev.target.disabled = true;
						setTimedRestart(ta.value).then(function (r) {
							out('mg-timed-out', (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
							self.loadTimed();
						}).catch(function (e) { out('mg-timed-out', String(e), true); })
							.then(function () { if (ev.target) ev.target.disabled = false; });
					}),
					common.button('刷新', null, function () { self.loadTimed(); })
				]),
				E('pre', { 'id': 'mg-cron', 'style': 'white-space:pre-wrap;margin-top:8px' }, ['']),
				E('div', { 'id': 'mg-timed-out', 'style': 'margin-top:8px' }, [])
			),

			common.section('LED 开关',
				E('div', { 'class': 'onu-fields', 'style': 'grid-template-columns:1fr' }, [
					frow('指示灯', mkSel('mg-led', '1', [['1', '开启'], ['0', '关闭']]))
				]),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:8px' }, [
					common.button('保存 LED 开关', 'primary', function (ev) {
						var val = document.getElementById('mg-led').value;
						if (ev.target) ev.target.disabled = true;
						setLedSwitch(parseInt(val, 10)).then(function (r) {
							out('mg-led-out', (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
							self.loadLed();
						}).catch(function (e) { out('mg-led-out', String(e), true); })
							.then(function () { if (ev.target) ev.target.disabled = false; });
					}),
					common.button('刷新', null, function () { self.loadLed(); })
				]),
				E('div', { 'id': 'mg-led-out', 'style': 'margin-top:8px' }, [])
			),

			common.section('系统日志',
				E('div', { 'class': 'onu-fields', 'style': 'grid-template-columns:1fr' }, [
					frow('Syslog 开关', mkSel('mg-sys-en', '1', [['1', '启用'], ['0', '关闭']])),
					frow('日志级别', mkSel('mg-sys-lvl', '3', lvlOptions('3'))),
					frow('日志查看级别', mkSel('mg-sys-vlvl', '3', lvlOptions('3')))
				]),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:8px' }, [
					common.button('保存日志设置', 'primary', function (ev) {
						var en = document.getElementById('mg-sys-en').value;
						var lv = document.getElementById('mg-sys-lvl').value;
						var vl = document.getElementById('mg-sys-vlvl').value;
						if (ev.target) ev.target.disabled = true;
						setSyslog(en, lv, vl).then(function (r) {
							out('mg-sys-out', (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
							self.loadSyslog();
						}).catch(function (e) { out('mg-sys-out', String(e), true); })
							.then(function () { if (ev.target) ev.target.disabled = false; });
					}),
					common.button('刷新日志', null, function () { self.loadSyslog(); }),
					common.button('清空日志', 'danger', function (ev) {
						if (!confirm('清空 /fhconf/message_syslog，继续？')) return;
						clearSyslog().then(function (r) {
							out('mg-sys-out', (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
							self.loadSyslog();
						}).catch(function (e) { out('mg-sys-out', String(e), true); });
					})
				]),
				E('div', { 'id': 'mg-sys-out', 'style': 'margin-top:8px' }, []),
				E('pre', { 'id': 'mg-log', 'style': 'white-space:pre-wrap;max-height:360px;overflow:auto;margin-top:8px;font-size:12px;background:#111;color:#ddd;padding:8px;border-radius:4px' }, ['(读取中…)'])
			),

			common.section('设备操作',
				E('div', { 'class': 'onu-note' }, ['修改普通管理员/root 密码请使用 LuCI 的「系统 → 管理权」。']),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap' }, [
					common.button('重启设备', 'danger', function (ev) {
						if (!confirm('确认重启设备？')) return;
						rebootNow(2).then(function (r) {
							out('mg-boot-out', (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
						}).catch(function (e) { out('mg-boot-out', String(e), true); });
					})
				]),
				E('div', { 'id': 'mg-boot-out', 'style': 'margin-top:8px' }, [])
			)
		]);
		this.loadTimed();
		this.loadLed();
		this.loadSyslog();
		return v;
	},

	loadTimed: function () {
		var self = this;
		return getTimedRestart().then(function (r) {
			var ta = document.getElementById('mg-timed');
			var pre = document.getElementById('mg-cron');
			if (!ta || !pre) return;
			var lines = (r && r.tasks || []).map(function (t) { return t.raw || ''; }).filter(function (x) { return x; });
			ta.value = lines.join('\n');
			pre.textContent = 'crond: ' + ((r && r.crond) || 'unknown') + '\n' + ((r && r.cron) || '(无 cron 条目)');
		}).catch(function (e) { out('mg-timed-out', String(e), true); });
	},

	loadLed: function () {
		var self = this;
		return getLedSwitch().then(function (r) {
			var s = String((r && r.led != null) ? r.led : '1');
			var sel = document.getElementById('mg-led');
			if (sel) sel.value = (s === '0') ? '0' : '1';
			out('mg-led-out', '当前: ' + (s === '0' ? '关闭' : '开启') + '，硬件 gpio0=' + ((r && r.hw) || '-'), false);
		}).catch(function (e) { out('mg-led-out', String(e), true); });
	},

	loadSyslog: function () {
		var self = this;
		return getSyslog().then(function (r) {
			var en = document.getElementById('mg-sys-en');
			var lv = document.getElementById('mg-sys-lvl');
			var vl = document.getElementById('mg-sys-vlvl');
			if (en && r && r.enable != null && r.enable !== '') en.value = String(r.enable);
			if (lv && r && r.level != null && r.level !== '') lv.value = String(r.level);
			if (vl && r && r.viewlevel != null && r.viewlevel !== '') vl.value = String(r.viewlevel);
			var pre = document.getElementById('mg-log');
			if (pre) pre.textContent = (r && r.tail) || '(空)';
		}).catch(function (e) { out('mg-sys-out', String(e), true); });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
