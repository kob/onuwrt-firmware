'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * RI 身份配置（mtd7）
 *
 * 两条入口，别混：
 *   ① 上传备份文件（本页上部）—— 后端**离线解析**，只把数据写进相关 uci
 *      （xpon.device.* / br-lan macaddr），**不写 flash**。偏移表见
 *      040g-md/RI-MTD7-FORMAT.md。
 *   ② 手工改标识（本页下部 setIdent）—— 走原厂路径 ritool，**直接写 RI 区**
 *      （/dev/mtdblock7），重启生效；ctl 写成功后会从分区重派生一次 uci 镜像。
 *
 * 上传通道：rpcd 不处理 multipart，所以先 ui.uploadFile() 走 /cgi-bin/cgi-upload
 *   落到 /tmp/（cgi-io 只允许 /tmp），再把路径交给 ubus 方法 riUpload。
 */

var getRi    = rpc.declare({ object: 'luci.onu', method: 'getRi' });
var riUpload = rpc.declare({ object: 'luci.onu', method: 'riUpload', params: ['file'] });
var riApply  = rpc.declare({ object: 'luci.onu', method: 'riApply' });
var getIdent = rpc.declare({ object: 'luci.onu', method: 'getIdent' });
var setIdent = rpc.declare({
	object: 'luci.onu', method: 'setIdent',
	params: ['mfr', 'serial', 'mac', 'onumode']
});

var UP_PATH = '/tmp/ri.bin';

/* 调 ubus 并把 output 渲染进容器；不覆盖按钮文字（common.run 会改成"执行"） */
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

function inp(id, ph, w) {
	return E('input', { 'id': id, 'class': 'cbi-input-text',
		'placeholder': ph || '', 'style': 'width:' + (w || 170) + 'px' });
}

function fld(label, node) {
	return E('div', { 'class': 'onu-field' }, [
		E('span', { 'class': 'onu-fk' }, [label]), node
	]);
}

function g(id) {
	var e = document.getElementById(id);
	return e ? String(e.value).trim() : '';
}

return view.extend({
	render: function () {
		var self = this;
		this.out = E('div', { 'class': 'onu-dump' }, ['（尚未执行）']);
		this.iout = E('div', { 'class': 'onu-dump' }, ['（尚未读取）']);

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['RI 身份配置']),
			E('div', { 'class': 'onu-note' }, [
				'上传原厂备份的 RI 分区文件（ri.bin，mtd7 备份）。后端按偏移离线解析，',
				'把身份数据写进相关 uci（', E('code', {}, ['xpon.device.*']),
				' 与 br-lan MAC），**不写 flash**。'
			]),

			common.section('上传 / 应用（只动 uci）',
				E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap' }, [
					common.button('上传 ri.bin…', 'primary', function (ev) { self.up(ev); }),
					common.button('应用到运行态', null, function (ev) { self.apply(ev); })
				]),
				E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
					'「应用到运行态」把 uci 里的 SN / vendorId 下发给 OMCI，并**回读校验**',
					'（厂商链会覆盖运行态，回读不符只告警不判成功）。'
				]),
				this.out
			),

			common.section('设备标识（写 RI 区，重启生效）',
				E('div', { 'class': 'onu-errbox' }, [
					'这条走原厂路径：ritool set 直接写 RI 分区。只填要改的项，留空=不改。',
					'改 MAC 会影响所有业务口的派生地址；OnuMode 非 0002 可能起不来链路。'
				]),
				E('div', { 'class': 'onu-fields' }, [
					fld('MfrID', inp('i-mfr', '4 位字母数字，如 NBEL')),
					fld('G984Serial', inp('i-ser', '8 位十六进制')),
					fld('MACAddress', inp('i-mac', '12 位十六进制或 xx:xx:…')),
					fld('OnuMode', inp('i-mode', '0000-0004（本机已验证 0002）'))
				]),
				E('div', { 'style': 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap' }, [
					common.button('读取标识', null, function (ev) { self.readIdent(ev); }),
					common.button('写入标识', 'danger', function (ev) { self.writeIdent(ev); })
				]),
				this.iout
			),

			E('div', { 'id': 'ri-body' }, [common.card('加载中', '…')])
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
			return run(riUpload, [UP_PATH], self.out, btn, '上传 ri.bin…');
		}).then(function () {
			self.fetch();
		}).catch(function (e) {
			self.out.innerHTML = '';
			self.out.appendChild(E('div', { 'class': 'onu-errbox' }, [String((e && e.message) || e)]));
		}).finally(function () {
			btn.disabled = false;
			btn.textContent = '上传 ri.bin…';
		});
	},

	apply: function (ev) {
		var self = this;
		return run(riApply, [], self.out, ev.target, '应用到运行态').then(function () { self.fetch(); });
	},

	readIdent: function (ev) {
		var self = this;
		return run(getIdent, [], self.iout, ev.target, '读取标识');
	},

	writeIdent: function (ev) {
		var self = this;
		var vals = [g('i-mfr'), g('i-ser'), g('i-mac'), g('i-mode')];
		if (vals.join('') === '') {
			self.iout.innerHTML = '';
			self.iout.appendChild(common.dump('四个字段都为空 —— 没有要写入的内容'));
			return;
		}
		return run(setIdent, vals, self.iout, ev.target, '写入标识').then(function () {
			self.readIdent();
		});
	},

	fetch: function () {
		return getRi().then(function (r) {
			var box = document.getElementById('ri-body');
			if (!box) return;
			r = r || {};
			box.innerHTML = '';
			box.appendChild(common.section('当前 uci 身份（xpon.device）', common.dump(r.ls)));
			box.appendChild(common.section('型号 /tmp/sysinfo/model', common.dump(r.md5)));
			box.appendChild(common.section('mtd7 校验（/dev/mtdblock7）', common.dump(r.mtd7)));
			box.appendChild(common.section('状态摘要', common.dump(r.status)));
		}).catch(function (e) { console.error('[onu-ri]', e); });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
