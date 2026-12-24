'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

/*
 * TR-069 / 远程管理（原厂 L3 模型 InternetGatewayDevice.ManagementServer）
 *
 *   读取: luci.onu.getTr069 -> onu-ctl tr69_get -> cfg_cmd get
 *   保存: luci.onu.setTr069 -> onu-ctl tr69_set -> cfg_cmd set + 回读校验
 *   应用: luci.onu.tr69Restart -> onu-ctl tr69_apply（kill tr069，process_check 约 20s 拉起）
 *   上报: luci.onu.tr69Inform -> ubus call tr069 period_inform
 */

var getTr069 = rpc.declare({ object: 'luci.onu', method: 'getTr069' });
var setTr069 = rpc.declare({ object: 'luci.onu', method: 'setTr069', params: ['key', 'value'] });
var tr69Restart = rpc.declare({ object: 'luci.onu', method: 'tr69Restart' });
var tr69Inform = rpc.declare({ object: 'luci.onu', method: 'tr69Inform' });

function out(node, text, isErr) {
	if (!node) return;
	node.innerHTML = '';
	node.appendChild(E('div', { 'class': isErr ? 'onu-errbox' : 'onu-note' }, [String(text || '')]));
}

function sel(id, val, opts) {
	var kids = [];
	for (var i = 0; i < opts.length; i++) {
		kids.push(E('option', { 'value': opts[i][0], 'selected': String(opts[i][0]) === String(val) ? 'selected' : null }, [opts[i][1]]));
	}
	return E('select', { 'id': id }, kids);
}

function inp(id, val, type, ph) {
	return E('input', { 'id': id, 'type': type || 'text', 'value': val == null ? '' : String(val), 'placeholder': ph || '', 'class': 'cbi-input-text' });
}

function frow(label, ctl) {
	return E('div', { 'class': 'onu-field' }, [E('span', { 'class': 'onu-fk' }, [label]), ctl]);
}

function kv(k, v) {
	return E('div', { 'class': 'onu-field' }, [
		E('span', { 'class': 'onu-fk' }, [k]),
		E('span', { 'class': 'onu-fv' }, [v == null || v === '' ? '-' : String(v)])
	]);
}

return view.extend({
	render: function () {
		var self = this;
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['TR-069 远程管理']),
			E('div', { 'class': 'onu-note' }, [
				'真源：InternetGatewayDevice.ManagementServer.*（原厂数据模型）。',
				'保存写模型并回读校验；重启 TR069 进程后生效；立即上报触发一次 Inform。'
			]),
			E('div', { 'id': 'tr-status' }, [ common.card('读取中', '正在读取 TR-069 配置 …') ]),
			E('div', { 'id': 'tr-form' }),
			E('div', { 'id': 'tr-out', 'style': 'margin-top:8px' }, [])
		]);
		this.load();
		return v;
	},

	load: function () {
		var self = this;
		return getTr069().then(function (r) {
			var f = (r && r.fields) || {};
			var box = document.getElementById('tr-form');
			var st = document.getElementById('tr-status');
			if (!box || !st) return;
			box.innerHTML = '';
			st.innerHTML = '';
			st.appendChild(common.section('运行状态', E('div', { 'class': 'onu-fields' }, [
				kv('ACS URL', f.URL),
				kv('Inform 周期(秒)', f.PeriodicInformInterval),
				kv('周期上报', f.PeriodicInformEnable === '1' ? '启用' : '关闭'),
				kv('连接请求 URL', f.ConnectionRequestURL),
				kv('TR069 WAN IP', f.X_FH_TR69WANIP),
				kv('WAN IP 状态', f.X_FH_TR69WANIP_Status),
				kv('ACS 连接状态', f.X_FH_ConnectACS_Status),
				kv('当前处理状态', f.X_FH_Handle_Status),
				kv('重试次数', f.X_FH_RetryTimes),
				kv('连接请求端口', f.X_FH_ConnectionRequestPort)
			])));

			box.appendChild(common.section('ACS 参数',
				E('div', { 'class': 'onu-fields', 'style': 'grid-template-columns:1fr' }, [
					frow('启用 CWMP', sel('tr-cwmp', f.EnableCWMP, [['1', '启用'], ['0', '关闭']])),
					frow('周期上报', sel('tr-pe', f.PeriodicInformEnable, [['1', '启用'], ['0', '关闭']])),
					frow('Inform 间隔(秒)', inp('tr-int', f.PeriodicInformInterval, 'text', '0-2147481')),
					frow('ACS URL', inp('tr-url', f.URL, 'text', 'http://...')),
					frow('ACS 用户名', inp('tr-u', f.Username)),
					frow('ACS 密码', inp('tr-p', f.Password, 'password')),
					frow('连接请求用户名', inp('tr-cu', f.ConnectionRequestUsername)),
					frow('连接请求密码', inp('tr-cp', f.ConnectionRequestPassword, 'password'))
				]),
				E('div', { 'style': 'display:flex;gap:10px;flex-wrap:wrap;margin-top:10px' }, [
					common.button('保存并重启 TR069', 'primary', function (ev) {
						self.save(ev.target).then(function (ok) { if (ok) return self.restart(ev.target); });
					}),
					common.button('仅保存', null, function (ev) { self.save(ev.target); }),
					common.button('重启 TR069', null, function (ev) { self.restart(ev.target); }),
					common.button('立即上报 Inform', null, function (ev) { self.inform(ev.target); }),
					common.button('刷新', null, function () { self.load(); })
				])
			));
		}).catch(function (e) {
			document.getElementById('tr-form').innerHTML = '';
			document.getElementById('tr-status').innerHTML = '';
			document.getElementById('tr-status').appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	capture: function () {
		function v(id) { var e = document.getElementById(id); return e ? String(e.value == null ? '' : e.value) : ''; }
		var out = {};
		var cfg = {
			EnableCWMP: v('tr-cwmp'), PeriodicInformEnable: v('tr-pe'), PeriodicInformInterval: v('tr-int'),
			URL: v('tr-url'), Username: v('tr-u'), Password: v('tr-p'),
			ConnectionRequestUsername: v('tr-cu'), ConnectionRequestPassword: v('tr-cp')
		};
		for (var k in cfg) out[k] = cfg[k];
		return out;
	},

	save: function (btn) {
		var self = this;
		var cfg = this.capture();
		var keys = ['EnableCWMP', 'PeriodicInformEnable', 'PeriodicInformInterval', 'URL', 'Username', 'Password', 'ConnectionRequestUsername', 'ConnectionRequestPassword'];
		var self_ = this;
		return getTr069().then(function (r) {
			var cur = (r && r.fields) || {};
			var todo = [];
			for (var i = 0; i < keys.length; i++) {
				var k = keys[i];
				if (String(cfg[k]) !== String(cur[k] == null ? '' : cur[k])) todo.push(k);
			}
			if (!todo.length) { out(document.getElementById('tr-out'), '没有改动', false); return false; }
			if (btn) btn.disabled = true;
			var lines = [];
			var idx = 0;
			function step() {
				if (idx >= todo.length) return Promise.resolve(true);
				var k = todo[idx++];
				return setTr069(k, cfg[k]).then(function (rr) {
					lines.push(k + ': ' + ((rr && (rr.output || rr.error)) || JSON.stringify(rr)));
					if (rr && rr.error) throw new Error(rr.error);
					return step();
				});
			}
			return step().then(function () {
				out(document.getElementById('tr-out'), lines.join('\n'), false);
				return true;
			}, function (e) {
				out(document.getElementById('tr-out'), lines.join('\n') + '\n' + String(e && e.message || e), true);
				return false;
			}).then(function (ok) { if (btn) btn.disabled = false; return ok; });
		});
	},

	restart: function (btn) {
		var self = this;
		if (btn) btn.disabled = true;
		out(document.getElementById('tr-out'), '正在重启 TR069 进程（最长等待 ~30s）…', false);
		return tr69Restart().then(function (r) {
			out(document.getElementById('tr-out'), (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
			self.load();
		}).catch(function (e) {
			out(document.getElementById('tr-out'), String(e), true);
		}).then(function () { if (btn) btn.disabled = false; });
	},

	inform: function (btn) {
		var self = this;
		if (btn) btn.disabled = true;
		tr69Inform().then(function (r) {
			out(document.getElementById('tr-out'), (r && (r.output || r.error)) || JSON.stringify(r), !!(r && r.error));
		}).catch(function (e) {
			out(document.getElementById('tr-out'), String(e), true);
		}).then(function () { if (btn) btn.disabled = false; });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
