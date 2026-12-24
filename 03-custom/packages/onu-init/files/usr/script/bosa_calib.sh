#!/usr/bin/lua
-- bosa_calib.sh — 5855F BOSA 标定状态 / 生效（bob.conf + en7572 驱动）
--
-- 用法: bosa_calib.sh apply [--reload]
--       bosa_calib.sh status
--   apply:  校验 bob.conf（512B、非全 FF）；默认不重载驱动（重启后生效）；
--           --reload: rmmod en7572 → insmod en7572.ko（会短暂断光链路，慎用）
--   status: 打印 bob.conf / table / 备份 / 驱动加载状态
-- 驱动读取点: /vendorroot/usr/etc/lddla/bob.conf（chroot 内 /etc/lddla/bob.conf）
-- 驱动文件:   /vendorroot/lib/modules/en7572.ko（chroot 内 /lib/modules/en7572.ko）

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function say(fmt, ...) print(string.format(fmt, ...)) end
local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end

local function ko_path()
	if L.exists("/vendorroot/lib/modules/en7572.ko") then return "/vendorroot/lib/modules/en7572.ko" end
	return "/lib/modules/en7572.ko"
end

local function driver_line()
	local t = L.run("grep -m1 '^en7572 ' /proc/modules")
	return t ~= "" and t or ""
end

local function bk_list()
	local t = L.run("ls -1t " .. L.sq(L.P.bob_bak) .. " 2>/dev/null | head -10")
	return t
end

local cmd = arg[1] or "status"
local reload = false
for i = 2, #arg do if arg[i] == "--reload" then reload = true end end

if cmd == "status" then
	say("== BOSA 标定状态（5855F / xg040 转换） ==")
	local bobp = L.bob_path()
	local bi = L.bob_info(bobp)
	if bi then
		say("bob.conf: %s", bobp)
		say("  大小=%d  md5=%s  A0=%s  PN=%s%s", bi.size, bi.md5, bi.a0, bi.pn,
			bi.en7572 and "  [EN7572]" or "  [非 EN7572]")
		say("  全FF=%s  大小合法=%s", bi.all_ff and "是" or "否", bi.size_ok and "是" or "否")
	else
		say("bob.conf: %s 不存在或不可读", bobp)
	end
	local ti = L.table_info(L.P.table)
	if ti.exists then
		if ti.ok then
			say("table: %s  (%d 字节, magic=%s, stamp=%s)", L.P.table, ti.size, ti.magic, ti.stamp)
			say("  data_crc=%s(%s)  hdr_crc=%s(%s)  md5=%s", L.hex8(ti.data_crc), ti.data_crc_ok and "对" or "错",
				L.hex8(ti.hdr_crc), ti.hdr_crc_ok and "对" or "错", ti.md5)
		else
			say("table: %s  (%d 字节) 异常: %s", L.P.table, ti.size, tostring(ti.err))
		end
	else
		say("table: %s 不存在", L.P.table)
	end
	local dl = driver_line()
	say("驱动 en7572: %s  (ko: %s)", dl ~= "" and ("已加载 [" .. dl:sub(1, 44) .. "]") or "未加载", ko_path())
	local ko = ko_path()
	say("ko 存在: %s", L.exists(ko) and "是" or "否")
	say("备份目录 %s:", L.P.bob_bak)
	say("%s", bk_list() ~= "" and bk_list() or "  （空）")
	os.exit(0)
elseif cmd == "apply" then
	local bobp = L.bob_path()
	local bi = L.bob_info(bobp)
	if not bi then die("bob.conf 不存在: " .. bobp .. "（先上传并应用 bosa.bin）") end
	if not bi.size_ok then die(string.format("bob.conf 大小 %d（应为 512 字节）", bi.size)) end
	if bi.all_ff then die("bob.conf 全为 0xFF（无效）") end
	say("=== bosa_calib apply: %s ===", bobp)
	say("大小=%d  md5=%s  A0=%s  PN=%s", bi.size, bi.md5, bi.a0, bi.pn)
	if not bi.en7572 then say("WARN: PN 非 EN7572（本板硬件为 EN7572），仍按输入写入") end
	-- 校验 table（若存在）
	local ti = L.table_info(L.P.table)
	if ti.exists then
		say("table: %s  %s", L.P.table, ti.ok and ("OK (data_crc=" .. L.hex8(ti.data_crc) .. " hdr_crc=" .. L.hex8(ti.hdr_crc) .. ")")
			or ("异常: " .. tostring(ti.err)))
	else
		say("WARN: %s 不存在（bob 已就绪但无标定表）", L.P.table)
	end
	if not reload then
		say("OK: bob.conf 校验通过；驱动未重载（默认行为）")
		say("    重启后 en7572.ko 重新加载即生效；或执行 bosa_calib.sh apply --reload 立即重载（会短暂断光链路）")
		os.exit(0)
	end
	local ko = ko_path()
	if not L.exists(ko) then die("驱动文件不存在: " .. ko) end
	say("--reload: rmmod en7572 && insmod %s", ko)
	local o1 = L.run("rmmod en7572 2>&1; echo RC=$?")
	say("%s", o1)
	L.run("sleep 1")
	local o2 = L.run("insmod " .. L.sq(ko) .. " 2>&1; echo RC=$?")
	say("%s", o2)
	local dl = driver_line()
	if dl ~= "" then
		say("OK: en7572 已重新加载 [%s]", dl:sub(1, 48))
		os.exit(0)
	else
		say("WARN: 重载后 /proc/modules 未见 en7572（可能 insmod 失败；重启后可恢复）")
		os.exit(1)
	end
else
	die("未知子命令: " .. tostring(cmd) .. "（支持 apply [--reload] | status）")
end
