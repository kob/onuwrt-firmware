'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * BOSA 光模块校准（mtd6 备份）
 *
 * 【口径】上传的是"备份的分区文件"，后端按 magic(aa55/55aa) + 512 字节解析出
 *   en7572_bob.conf，落到 /configs/bosa/ —— 驱动读的那个位置，**不写 flash**。
 *
 * 上传通道：rpcd 不处理 multipart → 先 ui.uploadFile() 走 /cgi-bin/cgi-upload
 *   落到 /tmp/（cgi-io 只允许 /tmp），再把路径交给 ubus 方法 bosaUpload。
 */

var getBosa    = rpc.declare({ object: 'luci.onu', method: 'getBosa' });
var bosaUpload = rpc.declare({ object: 'luci.onu', method: 'bosaUpload', params: ['file'] });
var bosaApply  = rpc.declare({ object: 'luci.onu', method: 'bosaApply', params: ['reload'] });

var UP_PATH = '/tmp/bosa.bin';

function run(fn, args, out, btn, label) {
	if (btn) { btn.disabled = true; btn.textContent = '执行中…'; }
	return fn.apply(null, args || []).then(function (r) {
		out.innerHTML = '';
		if (r && r.error) out.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
		else out.appendChild(E('div', { 'class': 'onu-note' },
			['已执行 —— 详细输出见「调试诊断」页。']));
		return r;
	}).catch(function (e) {
		out.innerHTML = '';
		out.appendChild(E('div', { 'class': 'onu-errbox' }, [String((e && e.message) || e)]));
	}).finally(function () {
		if (btn) { btn.disabled = false; btn.textContent = label; }
	});
}

return view.extend({
	render: function () {
		var self = this;
		this.out = E('div', { 'class': 'onu-dump' }, ['（尚未执行）']);
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['BOSA 校准']),
			E('div', { 'class': 'onu-note' }, [
				'上传原厂备份的 BOSA 分区文件（bosa.bin，mtd6 备份）。后端校验 magic 后取',
				' 512 字节的 ', E('code', {}, ['en7572_bob.conf']), '，落到 ',
				E('code', {}, ['/configs/bosa/']), '（**不写 flash**）。'
			]),

			common.section('上传 / 应用',
				E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap' }, [
					common.button('上传 bosa.bin…', 'primary', function (ev) { self.up(ev); }),
					common.button('校验并应用', null, function (ev) { self.apply(ev, '0', '校验并应用'); }),
					common.button('应用 + 重载驱动', 'danger', function (ev) { self.apply(ev, '1', '应用 + 重载驱动'); })
				]),
				E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
					'⚠ 「重载驱动」会 rmmod / insmod en7572.ko —— 它被 xpon 链依赖，',
					'会短暂断掉光链路，非必要别点。默认只校验落点、不重载。'
				]),
				this.out
			),

			E('div', { 'id': 'bosa-body' }, [common.card('加载中', '…')])
		]);
		this.fetch();
		return v;
	},

	up: function (ev) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		btn.textContent = '上传中…';
		self.out.innerHTML = '';
		self.out.appendChild(E('div', { 'class': 'onu-note' }, ['选择文件并上传…']));
		return ui.uploadFile(UP_PATH).then(function () {
			btn.textContent = '解析中…';
			return run(bosaUpload, [UP_PATH], self.out, btn, '上传 bosa.bin…');
		}).then(function () {
			self.fetch();
		}).catch(function (e) {
			self.out.innerHTML = '';
			self.out.appendChild(E('div', { 'class': 'onu-errbox' }, [String((e && e.message) || e)]));
		}).finally(function () {
			btn.disabled = false;
			btn.textContent = '上传 bosa.bin…';
		});
	},

	apply: function (ev, reload, label) {
		var self = this;
		return run(bosaApply, [reload], self.out, ev.target, label).then(function () { self.fetch(); });
	},

	fetch: function () {
		return getBosa().then(function (r) {
			var box = document.getElementById('bosa-body');
			if (!box) return;
			r = r || {};
			box.innerHTML = '';
			box.appendChild(common.section('落点 /configs/bosa', common.dump(r.ls)));
			box.appendChild(common.section('MD5', common.dump(r.md5)));
			box.appendChild(common.section('状态摘要', common.dump(r.status)));
		}).catch(function (e) { console.error('[onu-bosa]', e); });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
