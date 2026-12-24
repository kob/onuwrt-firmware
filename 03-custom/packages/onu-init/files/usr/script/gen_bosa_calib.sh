#!/usr/bin/lua
-- gen_bosa_calib.sh — 解析 xg040g 原厂 bosa.bin（mtd6 备份）→ 落 en7572 bob 标定页
--
-- 用法: gen_bosa_calib.sh <bosa.bin> [--dry-run] [--bob <输出路径>]
--   --dry-run: 只解析/预览，不写任何文件
--   默认输出: /vendorroot/usr/etc/lddla/bob.conf（驱动读取点；chroot 内 /etc/lddla/bob.conf）
--
-- 输入: 原厂 bosa.bin（mtd6 备份，或 514 字节头部切片）
--   [0..1]     magic: aa55 或 55aa
--   [2..513]   512B en7572 bob 标定页（A0@0x14 = 厂商名 "ECONET"，PN@0x28 = "EN7572"）
--   其余（若有）: 原厂 mtd6 填充，本脚本忽略
-- 输出: 512B 标定页原样原子写（.new + rename）；旧 bob.conf 备份到 /fhbak/bosa_backups/
--   (bob.conf.prev_<TS>，保留最近 5 份)；原始输入头部 514B 备份为 bosa_<TS>.bin
-- 不做: 不写 flash；不自动重载驱动（bosa_calib.sh apply --reload 才重载）；不写 /fhdata/bosa_calib.bin
--
-- 参考: 040 栈 ref-1128 gen_bosa_calib.sh（落点/备份起点相同，5855F 路径修正）

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end
local function say(fmt, ...) print(string.format(fmt, ...)) end

local src, dry, bobpath = nil, false, nil
do
	local i = 1
	while arg and arg[i] do
		local a = arg[i]
		if a == "--dry-run" then
			dry = true
		elseif a == "--bob" then
			i = i + 1
			bobpath = arg[i]
		elseif a == "-h" or a == "--help" then
			print("用法: gen_bosa_calib.sh <bosa.bin> [--dry-run] [--bob <path>]")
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
if not src then
	print("用法: gen_bosa_calib.sh <bosa.bin> [--dry-run] [--bob <path>]")
	os.exit(1)
end
bobpath = bobpath or L.bob_path()

local data = L.readfile(src)
if not data then die("文件不存在或不可读: " .. src) end
if #data < 514 then die(string.format("文件只有 %d 字节（bosa.bin 至少 514 字节）", #data)) end

local magic = data:sub(1, 2)
if magic ~= "\170\85" and magic ~= "\85\170" then
	die(string.format("magic 不符: 得到 %s（需 aa55 或 55aa）", L.hexdump(magic)))
end
local page = data:sub(3, 514)
local nonff = 0
for i = 1, 512 do if page:byte(i) ~= 255 then nonff = nonff + 1 end end
if nonff == 0 then die("512B 标定页全为 0xFF（无效）") end

local function asc(b) return (b:gsub("[^\32-\126]", "?")) end
local a0 = asc(page:sub(21, 26)):gsub("%z+$", ""):gsub(" +$", "")
local pn = asc(page:sub(41, 46)):gsub("%z+$", ""):gsub(" +$", "")

say("=== gen_bosa_calib: %s ===", src)
say("文件大小: %d 字节  md5: %s", #data, L.md5(src))
say("magic: %s OK", L.hexdump(magic))
say("标定页: 512B  (非FF字节 %d)  A0@0x14=%s  PN@0x28=%s%s", nonff, a0, pn,
	pn:find("EN7572", 1, true) and "  [EN7572]" or "  [WARN: 非 EN7572]")
local old = L.readfile(bobpath)
say("bob.conf: %s  (%s)", bobpath, old and ("现存 " .. #old .. " 字节 md5 " .. L.md5(bobpath)) or "当前不存在")

-- table 预览（由新 bob 标定页 + 现 /fhdata/table 模板拼装）
local base = L.readfile(L.P.table)
if base then
	local tout, tinfo = L.table_build(page, base)
	if tout then
		say("table 预览: stamp=%s  data_crc=%s  hdr_crc=%s  (需 bosa_apply/gen_bosa_table --apply 才落盘)",
			tinfo.stamp, L.hex8(tinfo.data_crc), L.hex8(tinfo.hdr_crc))
	else
		say("table 预览失败: %s", tostring(tinfo))
	end
else
	say("table 预览: %s 不存在，跳过（不阻断 bob 写入）", L.P.table)
end

if dry then
	say("== --dry-run: 未写入任何文件 ==")
	os.exit(0)
end

-- 备份旧 bob.conf + 输入头部 514B
local k = 0
if old then
	local b1 = L.backup_file(bobpath, L.P.bob_bak, "bob.conf.prev", 5)
	if b1 then k = k + 1; say("已备份旧 bob.conf -> %s", b1) end
end
local stamp = L.stamp()
local bdir = L.P.bob_bak
L.mkdir(bdir)
do
	local h1 = bdir .. "/bosa_" .. stamp .. ".bin"
	local ok = L.writefile(h1, data:sub(1, 514), { mode = "644" })
	if ok then k = k + 1; say("已备份输入头部 514B -> %s", h1) else say("WARN: 备份输入头部失败") end
	L.prune(bdir, 5)
end

local ok, err = L.writefile(bobpath, page, { mode = "644", chown = "0:0" })
if not ok then die("写 bob.conf 失败: " .. tostring(err)) end
say("OK: 已写入 %s  (%d 字节, md5 %s)", bobpath, 512, L.md5(bobpath))
say("    生效: bosa_apply（重建 table + 校验）→ 重启后加载；或 bosa_apply --reload 立即重载 en7572.ko")
os.exit(0)
