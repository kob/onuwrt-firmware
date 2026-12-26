'use strict';
'require view';
'require rpc';
'require view/onu/common as common';

var getAuth = rpc.declare({ object: 'luci.onu', method: 'getAuth' });
var setAuth = rpc.declare({
	object: 'luci.onu', method: 'setAuth',
	params: ['loid', 'authtype', 'password', 'ploam', 'ascii', 'hex', 'sn']
});
/* [2026-09-27 z48] 前端不再传重启放行参数（z45 反转：失败自动直接重启，无弹窗确认）；
 *   rpcd 的 args schema 仅为 API 兼容保留该可选参数（强制 reboot 档运维入口）。 */
var callRereg = rpc.declare({ object: 'luci.onu', method: 'authReregister' });
var getAuthLog = rpc.declare({ object: 'luci.onu', method: 'getAuthLog' });
/* [2026-09-27 z50] 注册成功后的可选重启（标准 LuCI 系统重启 RPC） */
var sysReboot = rpc.declare({ object: 'luci.system', method: 'reboot' });
var callStatus = rpc.declare({ object: 'luci.onu', method: 'getStatus', params: ['details'] });
var getPonMode = rpc.declare({ object: 'luci.onu', method: 'getPonMode' });
var setPonMode = rpc.declare({
	object: 'luci.onu', method: 'setPonMode',
	params: ['mode']
});

function inp(id, ph, type) {
	return E('input', {
		'id': id, 'class': 'cbi-input-text', 'type': type || 'text',
		'placeholder': ph || '', 'style': 'width:220px'
	});
}

/* 折叠块：<details> + <summary> + 内容容器(bodyId)。paint 只刷新 body，不重建 details，保留展开态 */
function collapsible(id, summaryText, bodyId) {
	return E('details', { 'id': id }, [
		E('summary', {}, [summaryText]),
		E('div', { 'id': bodyId }, [common.card('加载中', '…')])
	]);
}

/* 从 getStatus 摘要推断注册 / 认证状态，作为「重新注册」成功判据 */
function regState(st) {
	var items = (st && st.summary) || [];
	var mpcpp = null, onu = null, auth = null;
	for (var i = 0; i < items.length; i++) {
		var it = items[i];
		if (it.label === 'MPCP 注册') mpcpp = it;
		else if (it.label === 'ONU 状态') onu = it;
		else if (it.label === 'OAM 认证' || it.label === 'OMCI 认证') auth = it;
	}
	var registered = false, detail = '';
	if (mpcpp) { registered = (mpcpp.level === 'ok'); detail = mpcpp.value; }
	else if (onu) { registered = /O5/.test(onu.value || ''); detail = onu.value; }
	var authenticated = !!(auth && auth.level === 'ok');
	return { mpcpp: mpcpp, onu: onu, auth: auth, registered: registered, authenticated: authenticated, detail: detail };
}

return view.extend({
	render: function () {
		var v = E('div', { 'class': 'onu' }, [
			common.style(),
			E('h2', {}, ['认证设置']),
			E('div', { 'class': 'onu-note' },
				['PON 认证参数。LOID/密码按原厂 legal_loid / legal_password 落盘（cfgmgr 加密存 /fhconf）。保存后点「重新注册」生效（EPON 会整机重启，约 1~2 分钟自动恢复；整机重启同样保留）。']),

			/* 当前状态：默认折叠，点击展开 */
			collapsible('auth-cur', '当前认证参数（点击展开）', 'auth-cur-body'),
			collapsible('ponmode-cur', '当前 PON 模式（点击展开）', 'ponmode-cur-body'),

			common.section('修改认证参数',
				E('div', { 'class': 'onu-fields' }, [
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['LOID']), inp('a-loid', '留空=不改')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['认证方式']), inp('a-type', '1/2/3，留空=不改')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['Password']), inp('a-pass', '留空=不改')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['PLOAM']), inp('a-ploam', '留空=不改')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['is_ascii_mode']), inp('a-ascii', '0/1')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['HexSLID']), inp('a-hex', '0/1')]),
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['SN 序列号']), inp('a-sn', '留空=不改；12位 MfrID4+G984Serial8hex')])
				]),
				E('div', { 'style': 'margin-top:10px;display:flex;gap:8px' }, [
					common.button('保存', 'primary', (function (self) {
						return function () { self.save(); };
					})(this)),
					common.button('重新注册', null, (function (self) {
						return function () { self.rereg(); };
					})(this))
				]),
				E('div', { 'id': 'auth-out' }, [])
			),

			/* 重新注册进度 / 信息流（点击后填充） */
			E('div', { 'id': 'auth-rereg' }, []),

			common.section('PON 工作模式（双模）',
				E('div', { 'class': 'onu-fields' }, [
					E('div', { 'class': 'onu-field' }, [
						E('span', { 'class': 'onu-fk' }, ['目标模式']),
						E('select', { 'id': 'a-ponmode', 'class': 'cbi-input-select' }, [
							E('option', { 'value': 'auto' }, ['auto（按板型判定）']),
							E('option', { 'value': 'xgpon' }, ['XGPON（pon_mode 4）']),
							E('option', { 'value': 'xepon' }, ['XEPON 10G ASY（pon_mode 2）'])
						])
					])
				]),
				E('div', { 'style': 'margin-top:10px;display:flex;gap:8px' }, [
					common.button('切换模式', 'primary', (function (self) {
						return function () { self.setponmode(); };
					})(this))
				]),
				E('div', { 'class': 'onu-note' },
					['模式写入 UCI onu.cfg.mode（overlay 持久，重启不丢）：xepon→pon_mode 2(fhoam)、xgpon→pon_mode 4(fhomci)、auto→按线路自动判定。重启后由 onu-pon-mode 注入生效。']),
				E('div', { 'id': 'ponmode-out' }, [])
			)
		]);
		this.fetch();
		return v;
	},

	fetch: function () {
		var self = this;
		return getAuth().then(function (r) { self.paint(r || {}); })
			.catch(function (e) { console.error('[onu-auth]', e); })
			.then(function () { return getPonMode(); })
			.then(function (r) { self.paintmode(r || {}); })
			.catch(function (e) { console.error('[onu-auth-mode]', e); });
	},

	paintmode: function (r) {
		var box = document.getElementById('ponmode-cur-body');
		if (!box) return;
		box.innerHTML = '';
		if (r.fields && Object.keys(r.fields).length) box.appendChild(common.fields(r.fields));
		var t = String(((r && r.fields) || {})['锁定目标'] || '').toLowerCase();
		if (t === 'xgpon' || t === 'xepon' || t === 'auto') {
			var el = document.getElementById('a-ponmode');
			if (el) el.value = t;
		}
		/* [2026-09-27 z51] 「锁定目标」是持久化在 /configs 的覆盖值（分段刷不擦 data 会残留），
		 *   与 cmdline 实际家族不一致时必须明示——否则用户把残留目标误当实际模式。
		 * [2026-10-21 恢复 auto] auto 档已恢复；ctl 无锁定时显示 "auto"（= 按板型判定）。 */
		var fam = String(((r && r.fields) || {})['mode'] || '').trim().split(/\s+/)[0].toLowerCase();
		var famNorm = (fam === 'xepon_asy') ? 'xepon' : fam;
		var locked = (t === 'xgpon' || t === 'xepon');
		if (locked && famNorm && famNorm !== t) {
			box.appendChild(E('div', { 'class': 'onu-errbox' },
				['⚠ 覆盖目标（' + t + '）与当前实际模式（' + fam + '）不一致。'
					+ '状态页显示的是实际模式（cmdline）；覆盖目标在重启后才生效。'
					+ '若与线路不符，请在下方改目标并重启；若一致（残留旧值），可改回 auto 清除覆盖。']));
		} else if (locked && famNorm && famNorm === t) {
			box.appendChild(E('div', { 'class': 'onu-note' },
				['覆盖目标（' + t + '）与当前实际模式一致。']));
		}
	},

	setponmode: function () {
		var out = document.getElementById('ponmode-out');
		var self = this;
		var el = document.getElementById('a-ponmode');
		out.innerHTML = '';
		out.appendChild(E('div', { 'class': 'onu-note' }, ['提交中…']));
		setPonMode(String(el ? el.value : 'auto')).then(function (r) {
			out.innerHTML = '';
			if (r && r.error) out.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
			else out.appendChild(E('div', { 'class': 'onu-note' },
				['已执行 —— 详细输出见「调试诊断」页。']));
			self.fetch();
		}).catch(function (e) {
			out.innerHTML = '';
			out.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
		});
	},

	paint: function (r) {
		var box = document.getElementById('auth-cur-body');
		if (!box) return;
		box.innerHTML = '';
		if (r.fields && Object.keys(r.fields).length) box.appendChild(common.fields(r.fields));
		/* 把当前运行态 SN 预填进可编辑输入框（留空=不改；与 RI 相同则保存时跳过写，幂等） */
		var snEl = document.getElementById('a-sn');
		if (snEl && r.fields) snEl.value = (r.fields['SN'] || r.fields['sn'] || '');
	},

	save: function () {
		var out = document.getElementById('auth-out');
		var g = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
		var self = this;
		out.innerHTML = '';
		out.appendChild(E('div', { 'class': 'onu-note' }, ['提交中…']));
		setAuth(g('a-loid'), g('a-type'), g('a-pass'), g('a-ploam'), g('a-ascii'), g('a-hex'), g('a-sn'))
			.then(function (r) {
				out.innerHTML = '';
				if (r && r.error) out.appendChild(E('div', { 'class': 'onu-errbox' }, [String(r.error)]));
				else out.appendChild(E('div', { 'class': 'onu-note' },
					['已保存 —— 详细输出见「调试诊断」页。']));
				self.fetch();
			}).catch(function (e) {
				out.innerHTML = '';
				out.appendChild(E('div', { 'class': 'onu-errbox' }, [String(e)]));
			});
	},

	rereg: function () {
		var box = document.getElementById('auth-rereg');
		var self = this;
		self._rebootReminded = false; /* 旧重启提醒标记（保留以兼容旧流程，不再弹窗） */
		if (!box) return;
		box.innerHTML = '';
		box.appendChild(common.section('重新注册进度',
			E('div', { 'class': 'onu-note' },
				['已触发重新注册（后台执行）：原厂 cfgmgr 保持存活，只重启 PON 应用完成 MPCP/LOID 重认证，'
					+ '不重启整机（业务中断约 10~60 秒）。注册成功后自动拉起上行与业务口。'
					+ '下方显示实时步骤日志。']),
			E('div', { 'id': 'auth-rereg-state', 'class': 'onu-note' }, ['状态：进行中（无需重启）…']),
			E('pre', { 'id': 'auth-rereg-log', 'class': 'onu-dump', 'style': 'max-height:240px' }, ['（等待日志…）'])
		));
		var stEl = document.getElementById('auth-rereg-state');
		var logEl = document.getElementById('auth-rereg-log');
		callRereg().then(function () {
			self._pollRereg(stEl, logEl, 0);
		}).catch(function (e) {
			stEl.textContent = '触发失败：' + e;
		});
	},

	_pollRereg: function (stEl, logEl, n) {
		var self = this;
		/* [2026-12-22] 无重启重注册: cfgmgr 存活, 只重启 PON 应用, 约 10~90s 完成。
		 *   保留 60×3s 轮询窗口; 终态以后端日志为准。 */
		var MAX = 60; /* 60 × 3s ≈ 180s */
		if (n > MAX) {
			stEl.innerHTML = '';
			stEl.appendChild(E('div', { 'class': 'onu-errbox' },
				['轮询超时（后台可能仍在执行，稍后刷新本页查看日志）。若长时间未注册，请核对 LOID / 密码与 OLT 登记是否一致。']));
			return;
		}
		Promise.all([getAuthLog(), callStatus(1)]).then(function (res) {
			var log = (res[0] && res[0].log) || '';
			var st = res[1] || {};
			logEl.textContent = log || '（暂无日志）';
			logEl.scrollTop = logEl.scrollHeight;
			var rs = regState(st);
			/* [2026-12-22] 无重启重注册: cfgmgr 存活, 仅重启 PON 应用; 不再弹"是否立即重启"确认框。 */
			/* ★ z36（铁律 132）：MPCP 注册 ≠ 业务下发。
			 *   后端终态行里带 LOID 认证态 —— 只有 AuthStatus=1 才是"OLT 会下发业务"。
			 *   口径与后端 _auth_ok 一致：**只有明确读到 0 才算未认证**，
			 *   空/读不到（cfgcli 未就绪）一律放行，避免误报失败。 */
			if (/重新注册完成: 已注册|直通注册完成: 已注册/.test(log)) {
				var mauth = /AuthStatus=\[([^\]]*)\]/.exec(log);
				var aok = mauth ? (mauth[1] !== '0') : rs.authenticated;
				stEl.innerHTML = '';
				if (aok) {
					stEl.appendChild(E('div', { 'class': 'onu-badge onu-ok' },
						['✓ 已注册成功' + (mauth ? '（LOID AuthStatus=' + mauth[1] + '）' : '（认证通过）')]));
					stEl.appendChild(E('div', { 'class': 'onu-note' },
						['无需重启设备；若业务接口仍未获取 IP，请查看上方 [起接口] 日志。']));
				} else {
					stEl.appendChild(E('div', { 'class': 'onu-errbox' },
						['△ MPCP 已注册，但 LOID 未认证通过（AuthStatus=' + mauth[1] + '）：'
							+ 'OLT 不会下发业务。请核对 LOID / 认证方式 / 密码与 OLT 侧登记是否一致。']));
				}
				self.fetch();
				return;
			}
			if (/重新注册完成: 业务未就绪/.test(log)) {
				stEl.innerHTML = '';
				stEl.appendChild(E('div', { 'class': 'onu-errbox' },
					['△ PON 已注册，但上行口或业务接口未就绪：请查看上方 [起接口] 日志，核对 OLT 是否下发业务 VLAN。']));
				return;
			}
			if (/重新注册完成: 未注册/.test(log)) {
				stEl.innerHTML = '';
				stEl.appendChild(E('div', { 'class': 'onu-errbox' },
					['✗ 未注册：请核对认证凭证（EPON=LOID，GPON/XGPON=SN/PLOAM）与 OLT 登记是否一致（无光/光纤未插也会如此）；修正后可再次点「重新注册」。']));
				return;
			}
			/* ★ z36（铁律 132）：删掉"MPCP 一注册就自报成功"的早退。
			 *   EPON 上 MPCP 注册（state=8）只代表拿到 LLID，重拉认证栈后很快就成立；
			 *   而 OLT 下发业务的前置是 LOID 经 OAM 认证通过。旧版在这里就报
			 *   「✓ 已注册」并停止轮询 ⇒ 后端此时往往还在拉认证栈、认证尚未重做，
			 *   用户看到"已注册"却仍无业务，误判成"修复无效"。
			 *   ⇒ 成功与否一律以后端终态日志为准，这里只显示实时进度。 */
			stEl.textContent = '状态：进行中…（已等待 ' + (n * 3) + ' 秒）'
				+ '　MPCP：' + (rs.registered ? '已注册' : '未注册/重启中')
				+ '　LOID 认证：' + (rs.authenticated ? '通过' : '未通过/重启中');
			setTimeout(function () { self._pollRereg(stEl, logEl, n + 1); }, 3000);
		}).catch(function (e) {
			stEl.textContent = '状态：暂时无法读取状态（' + e + '）。请稍候刷新本页查看注册结果。';
		});
	},
		handleSaveApply: null, handleSave: null, handleReset: null
});
