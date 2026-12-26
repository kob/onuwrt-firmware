#!/usr/bin/lua
-- factory_conf_set.sh — 手动设置 /fhdata/factory_conf 任意键（合并，非整文件覆盖）
--
-- 用法: factory_conf_set.sh [--dry-run] k=v [k=v ...]
--   * 按键原位替换 option value（不改 encryflag）；缺失的键追加新块
--   * 备份旧文件到 /fhbak/factory_conf_bak/factory_conf.<TS>（保留最近 5 份）
--   * 值不能含单引号/换行；键名仅 [A-Za-z0-9_.-]+（最长 64）
--   * 不写 flash；重启后生效（身份键另可用 factory_ident.sh set）

local function script_dir()
	local a0 = (arg and arg[0]) or ""
	local d = a0:match("^(.*)[/\\][^/\\]+$")
	return d or "/usr/script"
end
local L = dofile(script_dir() .. "/lib_factory.lua")

local function die(msg) io.stderr:write("ERROR: " .. tostring(msg) .. "\n"); os.exit(1) end
local function say(fmt, ...) print(string.format(fmt, ...)) end

local dry, pairs = false, {}
local i = 1
while arg and arg[i] do
	local a = arg[i]
	if a == "--dry-run" then
		dry = true
	elseif a == "-h" or a == "--help" then
		print("用法: factory_conf_set.sh [--dry-run] k=v [k=v ...]")
		os.exit(0)
	else
		local k, v = a:match("^([^=]+)=(.*)$")
		if not k then die("参数格式非法（需 k=v）: " .. a) end
		if #k > 64 then die("键名过长: " .. k) end
		pairs[#pairs + 1] = { k, v }
	end
	i = i + 1
end
if #pairs == 0 then
	print("用法: factory_conf_set.sh [--dry-run] k=v [k=v ...]")
	os.exit(1)
end

if dry then
	local old = L.readfile(L.P.conf)
	if not old then die("无法读取 " .. L.P.conf) end
	local new, changed = L.merge_conf_text(old, pairs)
	if not new then die("校验失败: " .. tostring(changed)) end
	if #changed == 0 then say("无改动（值相同）"); os.exit(0) end
	for _, c in ipairs(changed) do
		say("%s %-20s : %s -> %s", c.added and "+" or "~", c.k, tostring(c.old or ""), c.new)
	end
	say("== --dry-run: 未写入 ==")
	os.exit(0)
end

local ok, res = L.apply_conf_updates(pairs)
if not ok then die("写入失败: " .. tostring(res)) end
if res and res.changed then
	if #res.changed == 0 then
		say("OK: 无改动（值相同），未写文件")
	else
		for _, c in ipairs(res.changed) do
			say("%s %-20s : %s -> %s", c.added and "+" or "~", c.k, tostring(c.old or ""), c.new)
		end
		if res.backup then say("旧文件备份 -> %s", res.backup) end
		say("OK: %s 已更新（%d 项变更, md5 %s）", L.P.conf, #res.changed, L.md5(L.P.conf))
		say("=== 完成: 重启后生效 ===")
	end
end
os.exit(0)
