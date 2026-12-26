#!/usr/bin/lua
-- factory_ident.sh — 5855F 设备标识读取 / 写入（/fhdata/factory_conf + /fhdata/ri.bin）
--
-- 用法:
--   factory_ident.sh get
--   factory_ident.sh set [mfr=XXXX] [serial=XXXXXXXX] [mac=xx:xx:xx:xx:xx:xx] [onumode=NNNN]
--
-- 5855F 口径:
--   * 身份真源 = /fhdata/factory_conf（MfrID=VendorCode/vendor_id，G984=GponSN 后 8 位 hex，
--     MAC= brmac/APMAC_*/internetmac+1..+4 等），不是 /fhdata/ri.bin（ri.bin 仅 512B 记录文件）
--   * set 只改给出的字段并按 9 个身份键重算合并（保留 SSID/eth1..4mac/transceiver 等其它键）
--   * 若 /fhdata/ri.bin 存在且可解析，同步 patch 其 MfrID/G984/MAC/YPSer 字节（保持记录一致）
--   * onumode: 5855F 的 PON 模式真源为 /fhconf/poninfo pon_mode（由 PON 模式页管理），
--     本命令仅校验/打印，不改 factory_conf
--   * 不写 flash；重启 PON 进程或整机重启后生效

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end
local function say(fmt, ...) print(string.format(fmt, ...)) end

local cmd = arg[1] or "get"

local function logline(msg)
	local f = io.open(L.P.log_ri, "a")
	if f then f:write(os.date("%Y-%m-%d %H:%M:%S") .. " " .. msg .. "\n"); f:close() end
end

if cmd == "get" then
	local text, keys = L.load_conf(L.P.conf)
	say("== 设备标识（5855F：%s） ==", L.P.conf)
	if keys then
		local id = L.ident_from_conf(keys)
		if id then
			say("  MfrID: %s", id.MfrID)
			say("  G984Serial: %s", id.G984Serial:upper())
			say("  SerialNumber: %s", id.SerialNumber)
			say("  MACAddress: %s", id.MACAddress)
			say("  ManufacturerOUI: %s", id.ManufacturerOUI)
			say("  GponSN: %s", id.GponSN)
			say("  VendorCode: %s", tostring(keys.VendorCode or ""))
			say("  vendor_id: %s", tostring(keys.vendor_id or ""))
			say("  internetmac: %s", tostring(keys.internetmac or ""))
			say("  tr069mac: %s", tostring(keys.tr069mac or ""))
			say("  voipmac: %s", tostring(keys.voipmac or ""))
			say("  priprotocolmac: %s", tostring(keys.priprotocolmac or ""))
			say("  OnuMode: %s  (factory_conf pon_mode；PON 模式真源见 /fhconf/poninfo)", tostring(keys.pon_mode or ""))
		else
			say("  WARN: factory_conf 身份键不完整（缺 VendorCode/GponSN/brmac）")
			for _, k in ipairs({ "VendorCode", "SerialNumber", "GponSN", "ManufacturerOUI", "brmac", "pon_mode" }) do
				say("  %s: %s", k, tostring(keys[k] or ""))
			end
		end
	else
		say("  WARN: %s 不存在或不可读", L.P.conf)
	end
	-- RI 记录文件
	say("== RI 记录（%s） ==", L.P.ri)
	local rdata = L.readfile(L.P.ri)
	if not rdata then
		say("  RI 记录: 不存在（仅 factory_conf 生效；可上传 ri.bin 建立记录）")
	else
		local rf, rerr = L.parse_ri(rdata)
		say("  大小: %d 字节  md5: %s", #rdata, L.md5(L.P.ri))
		if rf then
			say("  RI MfrID: %s  G984: %s  MAC: %s", rf.MfrID, rf.G984, rf.MAC)
			say("  RI BoardID: %s  Mnemonic: %s", rf.BoardID, rf.Mnemonic)
			if keys then
				local id = L.ident_from_conf(keys)
				if id then
					local same = (rf.MfrID == id.MfrID) and (rf.G984:lower() == id.G984Serial:lower())
						and (rf.MAC:lower() == id.MACAddress:lower())
					say("  与 factory_conf 一致: %s", same and "是" or "否（记录与真源不一致，可重新上传 ri.bin 或 set 同步）")
				end
			end
		else
			say("  RI 解析失败: %s", tostring(rerr))
		end
	end
	say("(提示: 写入/修改见 factory_ident.sh set … 或页面「设备标识」表单；重启后生效)")
	os.exit(0)
elseif cmd == "set" then
	local mfr, ser, mac, mode = nil, nil, nil, nil
	local i = 2
	while arg and arg[i] do
		local kv = arg[i]
		local k, v = kv:match("^([%w_]+)=(.*)$")
		if not k then die("参数格式非法（需 k=v）: " .. kv) end
		if k == "mfr" then mfr = v
		elseif k == "serial" or k == "g984" then ser = v
		elseif k == "mac" then mac = v
		elseif k == "onumode" or k == "mode" then mode = v
		else die("未知参数: " .. k .. "（支持 mfr/serial/mac/onumode）") end
		i = i + 1
	end
	if not mfr and not ser and not mac and not mode then
		die("无有效参数（支持 mfr/serial/mac/onumode）")
	end
	local _, keys = L.load_conf(L.P.conf)
	if not keys then die("无法读取 " .. L.P.conf .. "（/fhdata 未挂载？）") end
	local id = L.ident_from_conf(keys)
	if not id then die("factory_conf 身份键不完整，无法自动派生（缺 VendorCode/GponSN/brmac）") end

	local nmfr, ng984, nmac = id.MfrID, id.G984Serial:upper(), id.MACAddress
	if mfr then
		if not mfr:match("^[A-Za-z0-9][A-Za-z0-9][A-Za-z0-9][A-Za-z0-9]$") then
			die("MfrID 非法（4 位字母数字）: '" .. mfr .. "'")
		end
		nmfr = mfr:upper()
	end
	if ser then
		if not ser:match("^[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]$") then
			die("G984Serial 非法（8 位十六进制）: '" .. ser .. "'")
		end
		ng984 = ser:lower():upper()
	end
	if mac then
		local m, hex = L.norm_mac(mac)
		if not m then die("MAC 非法（12 位十六进制或 xx:xx:…）: '" .. mac .. "'") end
		nmac = m
	end
	if mode then
		if not mode:match("^000[0-4]$") then
			die("OnuMode 非法（0000-0004）: '" .. mode .. "'")
		end
		say("注意: OnuMode=%s 在 5855F 栈对应 /fhconf/poninfo pon_mode（PON 模式页管理），本命令不改 factory_conf", mode)
	end

	local pairs_new, perr = L.identity_pairs({ mfr = nmfr, g984 = ng984, mac = nmac })
	if not pairs_new then die("派生身份键失败: " .. tostring(perr)) end

	local ok, res = L.apply_conf_updates(pairs_new)
	if not ok then die("写 factory_conf 失败: " .. tostring(res)) end
	local n = 0
	if res and res.changed then
		n = #res.changed
		for _, c in ipairs(res.changed) do
			say("  %s %-18s : %s -> %s", c.added and "+" or "~", c.k, tostring(c.old or ""), c.new)
		end
		if res.backup then say("已备份旧 factory_conf -> %s", res.backup) end
	end
	if n == 0 then
		say("factory_conf 身份键无变化（mfr=%s g984=%s mac=%s）", nmfr, ng984, nmac)
	end

	-- 同步 patch ri.bin 记录（若存在且合法）
	local rdata = L.readfile(L.P.ri)
	if rdata then
		local patched, rerr = L.patch_ri(rdata, { mfr = nmfr, g984 = ng984:lower(), mac = nmac })
		if patched then
			local rb = L.backup_file(L.P.ri, L.P.ri_bak, "ri.ident", 5)
			local wok, werr = L.writefile(L.P.ri, patched, { mode = "644", chown = "0:0" })
			if wok then
				say("OK: %s 记录已同步 patch (mfr/g984/mac/YPSer)%s", L.P.ri,
					rb and ("，旧记录备份 " .. rb) or "")
			else
				say("WARN: patch ri.bin 失败: %s", tostring(werr))
			end
		else
			say("WARN: ri.bin 未 patch: %s", tostring(rerr))
		end
	end

	logline("factory_ident set mfr=" .. nmfr .. " g984=" .. ng984 .. " mac=" .. nmac .. " changed=" .. n)
	say("OK: 身份已更新（factory_conf md5 %s）", L.md5(L.P.conf))
	say("=== 完成: 重启 PON 进程（或整机重启）后生效 ===")
	os.exit(0)
else
	die("未知子命令: " .. tostring(cmd) .. "（支持 get | set …）")
end
