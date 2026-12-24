'use strict';
'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * 原厂参数（factory）—— BOSA 校准 + RI 身份 合并页（v6 分区方案）
 *
 * 【数据源】v6 起两份数据同源：factory 分区（mtd5，UBI 卷 fhdata，挂载于 /fhdata）
 *   /fhdata/ri.bin          512B 设备身份（PLOAM SN / MAC / 模式，掉电持久）
 *   /fhdata/bosa_calib.bin  512B 光模块逐台标定（驱动读取点 /configs/bosa/en7572_bob.conf）
 * 首启由 etc/rc.d/onu_mount_rw.sh 从只读种子落盘；本页上传/写入直接改 /fhdata，
 * 重启保留。v6 分区表里已不存在 /dev/mtdblock6/7，旧「BOSA 校准」「RI 身份配置」
 * 两个分页退役，合并为本页。
 *
 * 上传通道：rpcd 不处理 multipart → 先 ui.uploadFile() 走 /cgi-bin/cgi-upload
 *   落到 /etc/luci-uploads/（cgi-io upload 只放行此前缀），再把路径交给 ubus 方法 bosaUpload / riUpload。
 */

var getBosa    = rpc.declare({ object: 'luci.onu', method: 'getBosa' });
var bosaUpload = rpc.declare({ object: 'luci.onu', method: 'bosaUpload', params: ['file'] });
var bosaApply  = rpc.declare({ object: 'luci.onu', method: 'bosaApply', params: ['reload'] });
var getRi      = rpc.declare({ object: 'luci.onu', method: 'getRi' });
var riUpload   = rpc.declare({ object: 'luci.onu', method: 'riUpload', params: ['file'] });
var riApply    = rpc.declare({ object: 'luci.onu', method: 'riApply' });
var getIdent   = rpc.declare({ object: 'luci.onu', method: 'getIdent' });
var setIdent   = rpc.declare({
	object: 'luci.onu', method: 'setIdent',
	params: ['mfr', 'serial', 'mac', 'onumode']
});

var UP_BOSA = '/etc/luci-uploads/bosa.bin';
var UP_RI   = '/etc/luci-uploads/ri.bin';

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
			E('h2', {}, ['原厂参数']),
			E('div', { 'class': 'onu-note' }, [
				'BOSA 校准与 RI 身份在 v6 固件同源：factory 分区（UBI 卷，挂载于 ',
				E('code', {}, ['/fhdata']), '）。', E('br', {}),
				'上传的是原厂备份文件（mtd6 / mtd7 备份），后端按 magic 自动识别：',
				'bosa.bin → 512B 标定落 ', E('code', {}, ['/configs/bosa/en7572_bob.conf']),
				'（驱动读取点，不写 flash）；ri.bin → 同步 /fhdata/ri.bin + 重派生 /fhdata/factory_conf（vendor 注册身份源）+ 写 uci（',
				E('code', {}, ['xpon.device.*']), ' 与 br-lan MAC）。'
			]),

			common.section('上传原厂备份（自动识别 bosa.bin / ri.bin）',
				E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap' }, [
					common.button('上传 bosa.bin…', 'primary', function (ev) { self.upBosa(ev); }),
					common.button('校验并应用', null, function (ev) { self.bosaApply(ev, '0', '校验并应用'); }),
					common.button('应用 + 重载驱动', 'danger', function (ev) { self.bosaApply(ev, '1', '应用 + 重载驱动'); }),
					common.button('上传 ri.bin…', 'primary', function (ev) { self.upRi(ev); }),
					common.button('应用到运行态', null, function (ev) { self.riApply(ev); })
				]),
				E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
					'⚠ 「应用 + 重载驱动」会 rmmod / insmod en7572.ko —— 它被 xpon 链依赖，',
					'会短暂断掉光链路，非必要别点。',
					'「应用到运行态」把 uci 里的 SN / vendorId 下发给 OMCI 并回读校验。'
				]),
				this.out
			),

			common.section('设备标识（写 /fhdata/ri.bin，重启后 PLOAM 注册携带）',
				E('div', { 'class': 'onu-note' }, [
					'只填要改的项，留空=不改。改 MAC 会影响所有业务口的派生地址；',
					'OnuMode 非 0002 可能起不来链路。写入即刻持久到 /fhdata/ri.bin 并重派生 factory_conf（重启 PON 进程后生效）。'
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

			E('div', { 'id': 'factory-bosa' }, [common.card('加载中', '…')]),
			E('div', { 'id': 'factory-ri' }, [common.card('加载中', '…')])
		]);
		this.fetch();
		return v;
	},

	upBosa: function (ev) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		btn.textContent = '上传中…';
		self.out.innerHTML = '';
		self.out.appendChild(E('div', { 'class': 'onu-note' }, ['选择文件并上传…']));
		return ui.uploadFile(UP_BOSA).then(function () {
			btn.textContent = '解析中…';
			return run(bosaUpload, [UP_BOSA], self.out, btn, '上传 bosa.bin…');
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

	bosaApply: function (ev, reload, label) {
		var self = this;
		return run(bosaApply, [reload], self.out, ev.target, label).then(function () { self.fetch(); });
	},

	upRi: function (ev) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		btn.textContent = '上传中…';
		self.out.innerHTML = '';
		self.out.appendChild(E('div', { 'class': 'onu-note' }, ['选择文件并上传…']));
		return ui.uploadFile(UP_RI).then(function () {
			btn.textContent = '解析中…';
			return run(riUpload, [UP_RI], self.out, btn, '上传 ri.bin…');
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

	riApply: function (ev) {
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
		return getBosa().then(function (r) {
			var box = document.getElementById('factory-bosa');
			if (!box) return;
			r = r || {};
			box.innerHTML = '';
			box.appendChild(common.section('BOSA 落点 /configs/bosa（驱动读取点）', common.dump(r.ls)));
			box.appendChild(common.section('BOSA MD5', common.dump(r.md5)));
			box.appendChild(common.section('BOSA 状态摘要', common.dump(r.status)));
		}).then(function () {
			return getRi();
		}).then(function (r) {
			var box = document.getElementById('factory-ri');
			if (!box) return;
			r = r || {};
			box.innerHTML = '';
			box.appendChild(common.section('当前 uci 身份（xpon.device）', common.dump(r.ls)));
			box.appendChild(common.section('型号 /tmp/sysinfo/model', common.dump(r.md5)));
			box.appendChild(common.section('/fhdata 校验（ri.bin + 只读种子）', common.dump(r.mtd7)));
			box.appendChild(common.section('RI 状态摘要', common.dump(r.status)));
		}).catch(function (e) { console.error('[onu-factory]', e); });
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
