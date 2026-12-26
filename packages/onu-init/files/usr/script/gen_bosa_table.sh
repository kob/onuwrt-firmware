#!/usr/bin/lua
-- gen_bosa_table.sh — 由 bob 标定页（512B）+ 现有 /fhdata/table 模板 重建 2048B 标定表
--
-- 用法: gen_bosa_table.sh [--apply] [--seed <bob.conf>] [--base <table>] [--out <table>] [--stamp YYYYMMDDHHMM]
--   默认: 只构建并打印校验（预览）；--apply 才备份旧表并原子落盘
--   seed 默认 /vendorroot/usr/etc/lddla/bob.conf（512B bob 页）
--   base/out 默认 /fhdata/table（2048B，头 fiberhomebdbob）
--
-- 表结构（已对现网表 CRC 验算）:
--   [0x00:0x10]  base 头前 16B（fiberhomebdbob + 版本）
--   [0x10:0x1c]  12 位 ASCII 时间戳 YYYYMMDDHHMM（本脚本重新生成）
--   [0x1c:0x70]  base 头其余 84B
--   [0x70:0x7c]  le32(1920) + le32(data_crc) + le32(128)
--   [0x7c:0x80]  le32(hdr_crc = CRC32(head[0:0x70] + meta[0x70:0x7c]))
--   [0x80:0x800] data(1920B) = base[0x80:0x94](20) + seed[0x14:0x200](492) + base[0x280:0x800](1408)
--   CRC32: poly 0xEDB88320, init 0, xorout 0xFFFFFFFF（反射）
--   备份: /fhbak/bosa_backups/table.prev_<TS>（保留最近 5 份）

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end
local function say(fmt, ...) print(string.format(fmt, ...)) end

local apply, seedp, basep, outp, stamp = false, nil, nil, nil, nil
do
	local i = 1
	while arg and arg[i] do
		local a = arg[i]
		if a == "--apply" then
			apply = true
		elseif a == "--seed" then i = i + 1; seedp = arg[i]
		elseif a == "--base" then i = i + 1; basep = arg[i]
		elseif a == "--out" then i = i + 1; outp = arg[i]
		elseif a == "--stamp" then i = i + 1; stamp = arg[i]
		elseif a == "-h" or a == "--help" then
			print("用法: gen_bosa_table.sh [--apply] [--seed <bob.conf>] [--base <table>] [--out <table>] [--stamp YYYYMMDDHHMM]")
			os.exit(0)
		else
			die("未知参数: " .. a)
		end
		i = i + 1
	end
end
seedp = seedp or L.bob_path()
basep = basep or L.P.table
outp = outp or basep

local seed = L.readfile(seedp)
if not seed then die("seed 不存在: " .. seedp) end
if #seed ~= 512 then die(string.format("seed=%s 大小 %d（需 512 字节 bob 页）", seedp, #seed)) end
local base = L.readfile(basep)
if not base then die("base 模板不存在: " .. basep .. "（无法拼装 table 头/尾）") end
if #base ~= 2048 then die(string.format("base=%s 大小 %d（需 2048 字节）", basep, #base)) end

local out, info = L.table_build(seed, base, stamp)
if not out then die("构建失败: " .. tostring(info)) end

say("=== gen_bosa_table: seed=%s base=%s out=%s ===", seedp, basep, outp)
say("magic=%s  stamp=%s", out:sub(1, 14), info.stamp)
say("data_crc=%s  hdr_crc=%s  len=%d/%d", L.hex8(info.data_crc), L.hex8(info.hdr_crc), 1920, 128)

if not apply then
	say("== 预览（未写入；加 --apply 落盘） ==")
	os.exit(0)
end

if L.exists(outp) then
	local b = L.backup_file(outp, L.P.table_bak, "table.prev", 5)
	if b then say("已备份旧表 -> %s", b) end
end
local ok, err = L.writefile(outp, out, { mode = "664", chown = "1000:1000" })
if not ok then die("写 table 失败: " .. tostring(err)) end
say("OK: 已写入 %s  (%d 字节, md5 %s)", outp, #out, L.md5(outp))
say("    生效: 重启后由驱动/标定引擎重新读取")
os.exit(0)
