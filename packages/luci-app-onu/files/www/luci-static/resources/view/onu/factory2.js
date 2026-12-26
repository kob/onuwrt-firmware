'use strict';

'require view';
'require rpc';
'require ui';
'require view/onu/common as common';

/*
 * 原厂参数（factory2）—— xg040 bosa.bin / ri.bin → 5855F 模型转换 + factory_conf 参数编辑
 *
 * 顶部标签切换（ui.tabs.initTabGroup，同「状态总览」页）：
 *   BOSA 标定 | RI 身份 | factory_conf 参数
 *
 * 数据流（/usr/script/lib_factory.lua，与转换脚本同源）：
 *   bosa.bin（040 mtd6：magic + 512B EN7572 标定页）
 *     → /vendorroot/usr/etc/lddla/bob.conf（en7572.ko 读取点）
 *     → /fhdata/table（2048B 标定表，CRC32）
 *   ri.bin（040 mtd7：512B 身份记录）
 *     → /fhdata/ri.bin + 按键合并 /fhdata/factory_conf 身份键
 *   参数编辑 → 直接按键合并写入 /fhdata/factory_conf（旧文件备份 /fhbak/factory_conf_bak/）
 *   不写 flash；重启 PON 进程或整机后生效。
 */

var getBosa          = rpc.declare({ object: 'luci.onu', method: 'getBosa' });
var getRi            = rpc.declare({ object: 'luci.onu', method: 'getRi' });
var getFactoryParams = rpc.declare({ object: 'luci.onu', method: 'getFactoryParams' });
var setFactoryParams = rpc.declare({ object: 'luci.onu', method: 'setFactoryParams', params: ['updates'] });
var bosaPreview      = rpc.declare({ object: 'luci.onu', method: 'bosaPreview', params: ['file'] });
var bosaUpload       = rpc.declare({ object: 'luci.onu', method: 'bosaUpload', params: ['file'] });
var bosaApply        = rpc.declare({ object: 'luci.onu', method: 'bosaApply', params: ['reload'] });
var riPreview        = rpc.declare({ object: 'luci.onu', method: 'riPreview', params: ['file'] });
var riUpload         = rpc.declare({ object: 'luci.onu', method: 'riUpload', params: ['file'] });
var riApply          = rpc.declare({ object: 'luci.onu', method: 'riApply' });

var UP_BOSA = '/etc/luci-uploads/bosa.bin';
var UP_RI   = '/etc/luci-uploads/ri.bin';

function showOut(box, r) {
	if (!box) return;
	box.style.display = '';
	box.innerHTML = '';
	if (r && r.error) {
		box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
		return;
	}
	var txt;
	if (r && typeof r.output === 'string') txt = r.output;
	else if (typeof r === 'string') txt = r;
	else txt = JSON.stringify(r, null, 1);
	if (!txt || !txt.replace(/\s+/g, '')) txt = '（无输出）';
	box.appendChild(common.dump(txt, 300));
}

function showErr(box, e) {
	if (!box) return;
	box.style.display = '';
	box.innerHTML = '';
	box.appendChild(E('div', { 'class': 'onu-errbox' }, [String((e && e.message) || e)]));
}

function outBox() {
	return E('div', { 'style': 'display:none;margin-top:8px' });
}

function kv(items) {
	return E('div', { 'style': 'overflow-x:auto' }, [
		E('table', { 'class': 'table' }, [
			E('tbody', {}, items.map(function (r) {
				return E('tr', {}, [E('td', {}, [r[0]]), E('td', {}, [r[1]])]);
			}))
		])
	]);
}

function details(title, body) {
	return E('details', { 'style': 'margin-top:8px' }, [
		E('summary', {}, [title]),
		E('div', { 'style': 'margin-top:6px' }, [body])
	]);
}

function inp(id, ph, w) {
	return E('input', { 'id': id, 'class': 'cbi-input-text', 'placeholder': ph || '',
		'style': 'width:' + (w || 170) + 'px' });
}

function okSpan(ok, yes, no) {
	return E('span', { 'style': 'color:' + (ok ? 'var(--x-ok,#2e7d32)' : 'var(--x-err,#c62828)') },
		[ok ? yes : no]);
}

/* ---------------- RI 派生键一致性 ---------------- */
function macAdd(mac, n) {
	var b = mac.split(':').map(function (x) { return parseInt(x, 16); });
	var c = n;
	for (var i = 5; i >= 0; i--) { var s = b[i] + c; b[i] = s & 255; c = Math.floor(s / 256); }
	return b.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(':');
}
function hexUpper(s) {
	var o = '';
	for (var i = 0; i < s.length; i++) o += ('0' + s.charCodeAt(i).toString(16)).slice(-2).toUpperCase();
	return o;
}
function riExpected(fields) {
	if (!fields) return null;
	var mfr = String(fields.MfrID || ''), g984 = String(fields.G984Serial || '').toLowerCase();
	var mac = String(fields.MACAddress || '').toLowerCase();
	if (!/^[A-Za-z0-9]{4}$/.test(mfr) || !/^[0-9a-f]{8}$/.test(g984) || !/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(mac))
		return null;
	var G = g984.toUpperCase();
	return {
		MfrID: mfr, G984Serial: g984,
		SerialNumber: mfr + G,
		GponSN: hexUpper(mfr) + G,
		MACAddress: mac, base_mac: mac, ponmac: mac, brmac: mac, APMAC_1: mac, APMAC_2: mac,
		ManufacturerOUI: mac.replace(/:/g, '').slice(0, 6).toUpperCase(),
		VendorCode: mfr, vendor_id: mfr,
		internetmac: macAdd(mac, 1), tr069mac: macAdd(mac, 2),
		voipmac: macAdd(mac, 3), priprotocolmac: macAdd(mac, 4)
	};
}
function riMismatch(identity, fields) {
	var exp = riExpected(fields);
	if (!exp || !identity) return null;
	var bad = [];
	Object.keys(exp).forEach(function (k) {
		if (identity[k] !== undefined && String(identity[k]) !== exp[k])
			bad.push({ k: k, got: identity[k], exp: exp[k] });
	});
	return bad;
}

return view.extend({
	render: function () {
		var self = this;
		this.bosaOut = outBox();
		this.riOut = outBox();
		this.bosaBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);
		this.riBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);
		this.paramBox = E('div', {}, [E('div', { 'class': 'onu-note' }, ['加载中…'])]);
		this.paramOut = E('div', {});
		this.paramInputs = {};
		this.paramOld = {};
		this.paramRows = [];
		this.extraUpdates = {};
		this.filterText = '';

		var wrapper = E('div', {}, [
			E('div', { 'class': 'cbi-section', 'data-tab': 'bosa', 'data-tab-title': 'BOSA 标定' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			]),
			E('div', { 'class': 'cbi-section', 'data-tab': 'ri', 'data-tab-title': 'RI 身份' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			]),
			E('div', { 'class': 'cbi-section', 'data-tab': 'params', 'data-tab-title': 'factory_conf 参数' }, [
				E('div', { 'class': 'onu-note' }, ['加载中…'])
			])
		]);

		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['原厂参数（xg040 → 5855F 转换）']),
			E('div', { 'class': 'onu-note' }, [
				'上传原厂备份（mtd6 bosa.bin / mtd7 ri.bin）转换为 5855F 模型；不写 flash，重启 PON 进程或整机后生效。',
				'参数页的修改直接写入 ', E('code', {}, ['/fhdata/factory_conf']), '（按原文件备份后才落盘）。'
			]),
			wrapper
		]);

		/* 把三块内容挂进对应 pane */
		this.panes = {};
		Array.prototype.forEach.call(wrapper.childNodes, function (pn) {
			self.panes[pn.getAttribute('data-tab')] = pn;
		});
		this.panes.bosa.innerHTML = '';
		this.panes.bosa.appendChild(this.bosaBox);
		this.panes.bosa.appendChild(this.bosaOut);
		this.panes.ri.innerHTML = '';
		this.panes.ri.appendChild(this.riBox);
		this.panes.ri.appendChild(this.riOut);
		this.panes.params.innerHTML = '';
		this.panes.params.appendChild(this.paramBox);
		this.panes.params.appendChild(this.paramOut);

		ui.tabs.initTabGroup(wrapper.childNodes);

		this.fetch();
		return v;
	},

	fetch: function () {
		var self = this;
		return Promise.all([
			getBosa().catch(function (e) { return { error: String(e) }; }),
			getRi().catch(function (e) { return { error: String(e) }; }),
			getFactoryParams().catch(function (e) { return { error: String(e) }; })
		]).then(function (res) {
			self.paintBosa(res[0]);
			self.paintRi(res[1]);
			self.paintParams(res[2]);
		});
	},

	/* ---------------- BOSA 标定 ---------------- */
	paintBosa: function (r) {
		var self = this, box = this.bosaBox;
		box.innerHTML = '';
		r = r || {};
		if (r.error) { box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)])); return; }
		var info = r.info || null;
		if (!info) {
			box.appendChild(E('div', { 'class': 'onu-errbox' }, [
				String(r.error || 'lib_factory.lua 未部署（/usr/script/lib_factory.lua）')
			]));
			return;
		}
		var bob = info.bob || {}, tb = info.table || {};
		var items = [
			['bob.conf（驱动读取点）', E('span', {}, [
				E('code', {}, [String(info.bob_path || '')]), '　',
				(bob.size || 0) + ' B　md5 ' + String(bob.md5 || '—') + '　',
				okSpan(!!(bob.size_ok && bob.en7572) && !bob.all_ff, 'EN7572 标定页 ✓', '校验失败 ✗')
			])],
			['标定表 /fhdata/table', E('span', {}, [
				tb.exists
					? ((tb.size || 0) + ' B　magic ' + String(tb.magic || '—') + '　stamp ' + String(tb.stamp || '—') + '　' +
						(okSpan(tb.data_crc_ok && tb.hdr_crc_ok, 'CRC 一致 ✓', 'CRC 不一致 ✗')))
					: okSpan(false, '', '不存在')
			])],
			['驱动 en7572', info.driver ? String(info.driver) : okSpan(false, '', '未加载')],
			['只读种子 bob 页', info.seed_bob && info.seed_bob.exists ? String(info.seed_bob.md5) : '不存在（不影响）']
		];
		box.appendChild(kv(items));
		box.appendChild(E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' }, [
			common.button('上传 bosa.bin 并预览', 'primary', function (ev) { self.upBosa(ev, 'preview'); }),
			common.button('上传并转换应用', null, function (ev) { self.upBosa(ev, 'apply'); }),
			common.button('应用 + 重载驱动', 'danger', function (ev) { self.bosaApply(ev, '1'); })
		]));
		box.appendChild(E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
			'预览 = 干跑解析不写文件；转换应用 = 写 bob.conf + 重建 table（旧文件备份 /fhbak/bosa_backups/）；',
			'「应用 + 重载驱动」rmmod/insmod en7572.ko，会短暂断光链路。'
		]));
		if (r.backup) box.appendChild(details('bosa 备份（/fhbak/bosa_backups）', common.dump(r.backup, 120)));
		if (r.log) box.appendChild(details('BOSA 操作日志', common.dump(r.log, 200)));
	},

	upBosa: function (ev, mode) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		return ui.uploadFile(UP_BOSA).then(function () {
			return (mode === 'preview' ? bosaPreview(UP_BOSA) : bosaUpload(UP_BOSA));
		}).then(function (r) {
			showOut(self.bosaOut, r);
			return self.fetch();
		}).catch(function (e) { showErr(self.bosaOut, e); })
		.finally(function () { btn.disabled = false; });
	},

	bosaApply: function (ev, reload) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		return bosaApply(reload).then(function (r) {
			showOut(self.bosaOut, r);
			return self.fetch();
		}).catch(function (e) { showErr(self.bosaOut, e); })
		.finally(function () { btn.disabled = false; });
	},

	/* ---------------- RI 身份 ---------------- */
	paintRi: function (r) {
		var self = this, box = this.riBox;
		box.innerHTML = '';
		r = r || {};
		if (r.error) { box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)])); return; }
		var info = r.info || null;
		if (!info) {
			box.appendChild(E('div', { 'class': 'onu-errbox' }, [
				String(r.error || 'lib_factory.lua 未部署（/usr/script/lib_factory.lua）')
			]));
			return;
		}
		var ri = info.ri || {}, id = info.identity || {};
		var riLine, riTable = null, bad;
		if (ri.exists && ri.fields) {
			riLine = E('span', {}, [
				E('code', {}, [String(ri.path || '/fhdata/ri.bin')]), '　' +
				String(ri.size || 0) + ' B　md5 ' + String(ri.md5 || '—')
			]);
			riTable = kv([
				['MfrID', ri.fields.MfrID], ['G984Serial', ri.fields.G984Serial],
				['SerialNumber', String(ri.fields.MfrID || '') + String(ri.fields.G984Serial || '').toUpperCase()],
				['MACAddress', ri.fields.MACAddress],
				['BoardID', ri.fields.BoardID], ['Mnemonic', ri.fields.Mnemonic],
				['HwVer', ri.fields.HwVer], ['ProgDate', ri.fields.ProgDate],
				['YPSerialNum', ri.fields.YPSerialNum],
				['YPSer 校验', ri.fields.YPSerMatch === '1' ? '一致' : '不一致（不阻断）']
			]);
			bad = riMismatch(id, ri.fields);
		} else if (ri.exists) {
			riLine = E('span', {}, [String(ri.path || '/fhdata/ri.bin') + ' 解析失败：' + String(ri.error || '')]);
		} else {
			var confLine = ['未保存 ', E('code', {}, ['/fhdata/ri.bin']),
				'（当前身份以 /fhdata/factory_conf 为准：' + String(id.SerialNumber || '—') +
				' / ' + String(id.ManufacturerOUI || '—') + ' / ' + String(id.brmac || id.base_mac || '—') + '）'];
			riLine = E('span', {}, confLine);
		}

		box.appendChild(kv([
			['RI 记录 /fhdata/ri.bin', riLine],
			['与 factory_conf 身份键', ri.exists && ri.fields
				? (bad && bad.length
					? E('span', { 'style': 'color:var(--x-warn,#b26a00)' }, [
						'不一致（' + bad.map(function (b) { return b.k + ' ' + b.got + ' → ' + b.exp; }).join('；') + '）；以 factory_conf 为准'])
					: okSpan(true, '一致 ✓', '一致 ✓'))
				: '—']
		]));
		if (riTable) box.appendChild(details('RI 字段', riTable));
		box.appendChild(E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' }, [
			common.button('上传 ri.bin 并预览', 'primary', function (ev) { self.upRi(ev, 'preview'); }),
			common.button('上传并转换应用', null, function (ev) { self.upRi(ev, 'apply'); }),
			common.button('重新应用', null, function (ev) { self.riApply(ev); })
		]));
		box.appendChild(E('div', { 'class': 'onu-note', 'style': 'margin-top:6px' }, [
			'转换 = 保存 /fhdata/ri.bin + 按键合并 factory_conf 身份键（VendorCode/vendor_id/ManufacturerOUI/SerialNumber/GponSN/',
			'brmac/APMAC_1/2/base_mac/ponmac/internetmac/tr069mac/voipmac/priprotocolmac）；其它键保留。',
			'修改身份键也可直接在「factory_conf 参数」页手动改。'
		]));
		if (r.log) box.appendChild(details('RI 操作日志', common.dump(r.log, 200)));
	},

	upRi: function (ev, mode) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		return ui.uploadFile(UP_RI).then(function () {
			return (mode === 'preview' ? riPreview(UP_RI) : riUpload(UP_RI));
		}).then(function (r) {
			showOut(self.riOut, r);
			return self.fetch();
		}).catch(function (e) { showErr(self.riOut, e); })
		.finally(function () { btn.disabled = false; });
	},

	riApply: function (ev) {
		var self = this, btn = ev.target;
		btn.disabled = true;
		return riApply().then(function (r) {
			showOut(self.riOut, r);
			return self.fetch();
		}).catch(function (e) { showErr(self.riOut, e); })
		.finally(function () { btn.disabled = false; });
	},

	/* ---------------- factory_conf 参数 ---------------- */
	paintParams: function (r) {
		var self = this, box = this.paramBox;
		box.innerHTML = '';
		r = r || {};
		if (r.error) { box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)])); return; }
		if (r.ok === false) {
			box.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error || '读取失败')]));
			return;
		}
		var params = r.params || [];
		self.paramInputs = {};
		self.paramOld = {};
		self.paramRows = [];

		var rows = params.map(function (p) {
			var input = E('input', { 'class': 'cbi-input-text', 'style': 'width:100%;min-width:150px',
				'value': p.value });
			self.paramInputs[p.name] = input;
			self.paramOld[p.name] = p.value;
			input.addEventListener('input', function () { self.markDirty(p.name); });
			var tr = E('tr', {}, [
				E('td', {}, [E('code', {}, [p.name])]),
				E('td', { 'style': 'width:46%' }, [input]),
				E('td', {}, [E('span', { 'class': 'onu-fk', 'style': 'white-space:pre-wrap;word-break:break-all' },
					[p.value === '' ? '（空）' : p.value])])
			]);
			tr.dataset.name = p.name;
			tr.dataset.search = (p.name + ' ' + p.value).toLowerCase();
			self.paramRows.push(tr);
			return tr;
		});

		box.appendChild(E('div', { 'class': 'onu-note' }, [
			E('code', {}, [String(r.conf_path || '/fhdata/factory_conf')]),
			'　' + String(r.conf_exists ? (String(r.conf_size || 0) + ' B') : '不存在') +
			'　md5 ' + String(r.conf_md5 || '—') + '　' + params.length + ' 键',
			'　—　保存即直接按键合并写回该文件（原文件先备份到 /fhbak/factory_conf_bak/），重启后生效。'
		]));
		box.appendChild(E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px' }, [
			E('span', {}, ['过滤：']),
			E('input', { 'class': 'cbi-input-text', 'placeholder': '键或值关键字', 'style': 'width:200px',
				'input': function (ev) { self.filterText = this.value.toLowerCase(); self.applyFilter(); } }),
			common.button('保存更改', 'primary', function (ev) { self.saveParams(ev); }),
			common.button('重新加载', null, function (ev) { self.fetch(); })
		]));
		box.appendChild(E('div', { 'style': 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px' }, [
			E('span', {}, ['新增键：']),
			inp('f2-new-key', '键名（字母数字_.-）', 180),
			inp('f2-new-val', '值', 220),
			common.button('加入待保存', null, function (ev) { self.addExtra(ev); })
		]));
		box.appendChild(E('div', { 'style': 'overflow-x:auto;max-height:520px;overflow-y:auto;margin-top:8px' }, [
			E('table', { 'class': 'table' }, [
				E('thead', {}, [E('tr', {}, [
					E('th', {}, ['键']), E('th', {}, ['值（可编辑）']), E('th', {}, ['原值'])
				])]),
				E('tbody', {}, rows)
			])
		]));
		self.paramOut.innerHTML = '';
		box.appendChild(self.paramOut);
		self.applyFilter();
	},

	markDirty: function (name) {
		var input = this.paramInputs[name];
		if (!input) return;
		var dirty = input.value !== this.paramOld[name];
		input.style.background = dirty ? 'rgba(255,214,102,0.28)' : '';
		input.style.borderColor = dirty ? '#e0a800' : '';
	},

	applyFilter: function () {
		var f = (this.filterText || '').trim();
		(this.paramRows || []).forEach(function (tr) {
			tr.style.display = (!f || (tr.dataset.search || '').indexOf(f) >= 0) ? '' : 'none';
		});
	},

	addExtra: function (ev) {
		var box = this.paramOut;
		var k = (document.getElementById('f2-new-key') || {}).value || '';
		var val = (document.getElementById('f2-new-val') || {}).value || '';
		k = k.trim();
		box.innerHTML = '';
		if (!k) { box.appendChild(E('div', { 'class': 'onu-errbox' }, ['键名不能为空'])); return; }
		if (!/^[A-Za-z0-9_.-]+$/.test(k)) { box.appendChild(E('div', { 'class': 'onu-errbox' }, ['键名只能含字母数字 _ . -'])); return; }
		this.extraUpdates[k] = val;
		var ni = document.getElementById('f2-new-key'), nv = document.getElementById('f2-new-val');
		if (ni) ni.value = ''; if (nv) nv.value = '';
		box.appendChild(E('div', { 'class': 'onu-note' }, [
			'已加入待保存新键：', E('code', {}, [k]), ' = ', E('code', {}, [val || '（空）']),
			'（点「保存更改」提交）'
		]));
	},

	saveParams: function (ev) {
		var self = this, resBox = this.paramOut;
		var updates = {}, n = 0;
		Object.keys(self.paramInputs || {}).forEach(function (k) {
			var el = self.paramInputs[k], old = self.paramOld[k];
			if (el && el.value !== old) { updates[k] = el.value; n++; }
		});
		Object.keys(self.extraUpdates || {}).forEach(function (k) { updates[k] = self.extraUpdates[k]; n++; });
		resBox.innerHTML = '';
		if (!n) {
			resBox.appendChild(E('div', { 'class': 'onu-note' }, ['没有改动项']));
			return;
		}
		if (typeof window.confirm === 'function' && !window.confirm(
			'确认写入 /fhdata/factory_conf ' + n + ' 项？（直接按键合并写回，原文件先备份；重启后生效）'))
			return;
		var btn = ev && ev.target;
		if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
		setFactoryParams(JSON.stringify(updates)).then(function (r) {
			if (!r || r.ok === false || r.error) {
				resBox.appendChild(E('div', { 'class': 'onu-errbox' }, [String((r && r.error) || '保存失败')]));
				return;
			}
			self.extraUpdates = {};
			resBox.appendChild(E('div', { 'class': 'onu-note' }, [
				String(r.note || ('已写入 ' + (r.count || 0) + ' 项')),
				'　md5 ', E('code', {}, [String(r.md5 || '—')]),
				r.backup ? ('　备份 ' + r.backup) : ''
			]));
			if (r.changed && r.changed.length) {
				resBox.appendChild(kv(r.changed.map(function (c) {
					return [E('code', {}, [String(c.k)]),
						String(c.old || '（无）') + ' → ' + String(c.new === undefined ? '' : c.new) + (c.added ? '（新增）' : '')];
				})));
			}
			self.fetch();
		}).catch(function (e) {
			resBox.appendChild(E('div', { 'class': 'onu-errbox' }, [String((e && e.message) || e)]));
		}).finally(function () {
			if (btn) { btn.disabled = false; btn.textContent = '保存更改'; }
		});
	},

	handleSaveApply: null, handleSave: null, handleReset: null
});
