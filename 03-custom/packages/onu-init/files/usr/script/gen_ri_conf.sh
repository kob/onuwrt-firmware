#!/usr/bin/lua
-- gen_ri_conf.sh — 解析 xg040g 原厂 ri.bin（mtd7 备份）→ 5855F 身份模型合并
--
-- 用法: gen_ri_conf.sh [<ri.bin>] [--dry-run]
--   默认输入: /etc/luci-uploads/ri.bin
--   --dry-run: 只解析校验并打印，不写任何文件
--
-- 5855F 口径（与 040 不同：本栈无 /etc/config/xpon、无 ritool/omcicfgCmd 链）:
--   身份真源 = /fhdata/factory_conf（libfhsysmgr/cfgmgr 启动读取）
--   1) 保存 512B 有效记录 → /fhdata/ri.bin（旧文件备份 /fhbak/ri_bak/ri.<TS>.bin）
--   2) 按键合并 /fhdata/factory_conf（备份 /fhbak/factory_conf_bak/）:
--        ManufacturerOUI / SerialNumber / GponSN / VendorCode / vendor_id /
--        APMAC_1 / APMAC_2 / brmac / base_mac / ponmac /
--        internetmac(+1) / tr069mac(+2) / voipmac(+3) / priprotocolmac(+4)
--      **其它键（SSID*/PreSharedKey*/BeaconType*/eth1mac..eth4mac/transceiver_*/
--        certificate_num/PCBASN/pon_mode/Apei/GPONPassWord/UserPasswd…）保留现网**
--   若 factory_conf 缺失: 用 V5-4 默认模板（身份键按 RI 计算）新建
--   不写 flash；不自动重启（重启 PON 进程或整机重启后生效）
--
-- RI 格式（前 512B，偏移已核对真机备份）:
--   Format@0(2) MfrID@2(4) FactoryCode@6(2) HwVer@8(12) ICS@20(2) YPSer@22(16)
--   CleiCode@38(10) Mnem1@48(8) ProgDate@56(6) MAC@62(6) Mnem2@74(2)
--   G984@88(4 hex) BoardID@298(12)

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end
local function say(fmt, ...) print(string.format(fmt, ...)) end

local src, dry = nil, false
do
	local i = 1
	while arg and arg[i] do
		local a = arg[i]
		if a == "--dry-run" then
			dry = true
		elseif a == "-h" or a == "--help" then
			print("用法: gen_ri_conf.sh [<ri.bin>] [--dry-run]")
			os.exit(0)
		elseif a:sub(1, 1) == "-" then
			die("未知选项: " .. a)
		elseif not src then
			src = a
		else
			die("多余参数: " .. a)
		end
		i = i + 1
	end
end
src = src or L.P.up_ri

local data = L.readfile(src)
if not data then die("文件不存在或不可读: " .. src) end
local f, perr = L.parse_ri(data)
if not f then die("解析失败: " .. tostring(perr)) end

say("=== ri.bin 解析结果 (%s, %d 字节) ===", src, #data)
for _, it in ipairs(L.RI_FIELD_ORDER) do
	local label, key = it[1], it[2]
	local v = f[label]
	if label == "Format" or label == "FactoryCode" or label == "ICS" then
		v = tostring(v):gsub("[%z\1-\31\127]", ".")
	end
	say("  %-14s = %s", key, tostring(v))
end
say("  %-14s = %s", "Mnemonic", f.Mnemonic)
say("  %-14s = %s", "gpon_sn", f.gpon_sn)
say("  %-14s = %s", "epon_sn", f.epon_sn)
if not f.YPSerMatch then
	say("WARN: 交叉校验不严格一致 YPSerialNum='%s' vs MfrID+G984Serial(大写)='%s'（不阻断，以 G984 为准）",
		f.YPSerTrim, string.upper(f.MfrID .. f.G984))
end
say("  MfrID=%s  G984Serial=%s  MAC=%s", f.MfrID, f.G984, f.MAC)

local pairs_new, perr2 = L.identity_pairs({ mfr = f.MfrID, g984 = f.G984, mac = f.MAC })
if not pairs_new then die("派生身份键失败: " .. tostring(perr2)) end

local _, cur_keys = L.load_conf(L.P.conf)
if cur_keys then
	say("== 将合并的身份键（其余键保留现网） ==")
	for _, p in ipairs(pairs_new) do
		local cur = cur_keys[p[1]]
		if cur == nil then
			say("  + %-18s = %s", p[1], p[2])
		elseif cur ~= p[2] then
			say("  ~ %-18s : %s -> %s", p[1], cur, p[2])
		end
	end
else
	say("info: %s 不存在 → 将按 V5-4 默认模板新建（仅含模板键）", L.P.conf)
end

if dry then
	say("== --dry-run: 未写入任何文件 ==")
	os.exit(0)
end

-- 1) 保存 512B 记录
if L.exists(L.P.ri) then
	local rb = L.backup_file(L.P.ri, L.P.ri_bak, "ri", 5)
	if rb then say("已备份旧 ri.bin -> %s", rb) end
end
do
	local ok, err = L.writefile(L.P.ri, data:sub(1, 512), { mode = "644", chown = "0:0" })
	if not ok then die("写 /fhdata/ri.bin 失败: " .. tostring(err)) end
	say("OK: 已保存 %s (512 字节, md5 %s)", L.P.ri, L.md5(L.P.ri))
end

-- 2) 按键合并 factory_conf（缺失则建模板）
if not L.readfile(L.P.conf) then
	local tpl = L.conf_template(f.MfrID, f.G984, f.MAC)
	if not tpl then die("生成 factory_conf 模板失败") end
	local ok, err = L.writefile(L.P.conf, tpl, { mode = "664", chown = "1000:1000" })
	if not ok then die("写 factory_conf 模板失败: " .. tostring(err)) end
	say("OK: factory_conf 缺失 → 已生成 V5-4 模板 (%d 字节)", #tpl)
end
local ok, res = L.apply_conf_updates(pairs_new)
if not ok then die("合并 factory_conf 失败: " .. tostring(res)) end
if res and res.changed then
	if #res.changed == 0 then
		say("factory_conf 身份键已是目标值（无改动）")
	else
		say("OK: factory_conf 已合并 %d 项变更 (md5 %s)", #res.changed, L.md5(L.P.conf))
		for _, c in ipairs(res.changed) do
			say("  %s %-18s : %s -> %s", c.added and "+" or "~", c.k, tostring(c.old or ""), c.new)
		end
		if res.backup then say("    旧文件备份 -> %s", res.backup) end
	end
end
say("=== 完成: 重启 PON 进程（或整机重启）后生效 ===")
os.exit(0)
