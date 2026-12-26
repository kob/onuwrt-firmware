-- [方向 E / 6.6.23] 由 make_patches_v2.py 生成：保留 onuwrt UI 与
-- JSON 编码，采集端点改接 5585F 的 /proc/driver/fh_hw_cfg 与 shim。
-- 原文件 58463 字节，patch 后 58940 字节。
-- luci.onu_ponlib -- PON 状态数据采集库
-- 由 luci-xpon (TF 移植版) 的 collect_status 机制整体迁移而来, onu 自持,
-- 不再依赖 luci-xpon 控制器。数据端点见 onu.lua: action_pondata / action_pondetails。
local sys  = require "luci.sys"
local util = require "luci.util"
local fs = require "nixio.fs"
local uci  = require "luci.model.uci"


------------------------------------------------------------------------
-- PON 模式 / 技术 / onu_type 解码
------------------------------------------------------------------------

local pon_techs = {
	{ id = "GPON",         name = "GPON 2.5G/1.25G不对称",             desc = "bits[7:4]=1；OLT 为 GPON 口时选择" },
	{ id = "XGPON",        name = "XGPON 10G/2.5G不对称",    desc = "bits[7:4]=6；本机 TTL 当前 61/62" },
	{ id = "XGSPON",       name = "XGSPON 10G/10G 对称",              desc = "bits[7:4]=7；出厂默认 71/72" },
	{ id = "EPON_10G_1G",  name = "10G/1G-EPON 10G/1G不对称",    desc = "bits[7:4]=3；EPON OAM 认证" },
	{ id = "EPON_10G_10G", name = "10G/10G-EPON 10G/10G对称",     desc = "bits[7:4]=4；EPON OAM 认证" },
}

-- 技术 ID <-> onu_type bits[7:4]
local pon_tech_bits = {
	GPON = 1, EPON = 2, XGPON = 6, XGSPON = 7,
	EPON_10G_1G = 3, EPON_10G_10G = 4, EPON_1G_1G = 5, EPON_TURBO = 12,
}
local pon_tech_by_bits = {}
for _id, _bits in pairs(pon_tech_bits) do pon_tech_by_bits[_bits] = _id end
local pon_tech_short_names = {
	GPON = "GPON",
	XGPON = "XGPON",
	XGSPON = "XGSPON",
	EPON = "1G-EPON",
	EPON_10G_1G = "10G/1G-EPON",
	EPON_10G_10G = "10G/10G-EPON",
	EPON_1G_1G = "1G/1G-EPON",
	EPON_TURBO = "TURBO-EPON",
}


-- PON 模式名（sys_xpon_mode 取值）
-- [方向 E / 6.6.23] 采集层适配：5585F 侧没有 /lib/driver/*.ko，
-- 板型/模式真值改由 fhdrv_kdrv_board 与 module_sel 的 proc 端点提供。
-- 注意：LuCI 字符串没有 :trim() 方法，这里用 gsub 去尾部空白。
local function read_66_hwcfg()
    local s = sys.exec("cat /proc/driver/fh_hw_cfg 2>/dev/null") or ""
    s = s:gsub("%s+$", "")
    return s ~= "" and s or nil
end
local function read_66_xpon_mode()
    local s = sys.exec("cat /proc/tc3162/sys_xpon_mode 2>/dev/null") or ""
    s = s:gsub("%s+$", "")
    return s ~= "" and s or nil
end

local pon_mode_names = {
	[1]  = "GPON",
	[2]  = "1G-EPON",
	[3]  = "10G/1G-EPON（XEPON 不对称）",
	[4]  = "10G/10G-EPON（XEPON 对称）",
	[5]  = "1G/1G-EPON",
	[6]  = "XGPON（X-GPON 不对称）",
	[7]  = "XGSPON（X-GPON 对称）",
	[8]  = "NGPON2 10G/10G",
	[9]  = "NGPON2 10G/2G",
	[10] = "NGPON2 2G/2G",
	[11] = "GPON-SYM",
	[12] = "TURBO-EPON",
}

-- [2026-09-10 tf/ECNT 栈适配] tf 侧模式读取 = /sbin/ritool getsysponmode（助记符），
-- /proc/tc3162/sys_xpon_mode（数字）为 MD 栈路径，tf 上不存在 -> 仅作回退。
local pon_mode_mnemonics = {
	gpon        = "GPON 2.5G/1.25G",
	xgpon       = "XGPON 10G/2.5G",
	xgspon      = "XGSPON 10G/10G",
	xepon_1g    = "1G-EPON",
	xepon_10g_1g = "10G/1G-EPON（不对称）",
	xepon_asy   = "10G/1G-EPON（不对称）",
	xepon_sym   = "10G/10G-EPON（对称）",
	ng2_10g_sym = "NGPON2 10G/10G",
	ng2_10g_asy = "NGPON2 10G/2G",
	ng2_2g_sym  = "NGPON2 2G/2G",
	auto_mode   = "自动",
}

------------------------------------------------------------------------
-- ★[2026-09-22] 原厂件 / vendor 库的真身位置（铁律：**别写死路径**）
--
--   · 本固件**没有 `/userfs/bin`** —— `/userfs` 里只有 led.conf / npu_*.bin / *.cfg
--     之类配置，没有任何可执行工具。原厂件的真身在 **`/sbin`**
--     （实测 imm-pon 与 pon-min 的 /sbin：ponmgr / oamcfgCmd / gponmapcmd /
--      ponvlancmd / xponblapicmd / ritool / eponcmd / omciMgr 全在）。
--   · 本固件**没有 `/usr/vendor/lib`** —— vendor glibc 库的真身在 **`/opt/vendor/lib`**。
--     历史值 `/usr/vendor/lib`、`/rom/usr/vendor/lib` 仍留在搜索列表里，只为兼容其它形态。
--   · 个别件本平台压根没有（`omcicfgCmd` / `devmem` / `cputemp_cmd`，三个树都无）
--     → 探测不到就让调用方降级，**绝不产生误导性输出**。
--
--   ⚠ 定义在 `sh()` 之前，所以这里只能用 sys.exec（probe_bin_raw）。
------------------------------------------------------------------------
-- [xg040 2026-12-23 5855F] 原厂件真身在 /vendorroot/usr/bin（宿主上 /usr/bin 下只有 busybox 工具），
--   必须在 /vendorroot chroot 里才能读到 PON 运行态（ponmgr 宿主直跑报 Exec. Failed），故追加末尾；
--   /userfs/bin 等经符号链接的既有探测顺序不变，EPON(oamcfgCmd) 路径不受影响。
local BIN_DIRS = "/sbin /usr/sbin /usr/bin /bin /opt/vendor/bin /userfs/bin /vendorroot/usr/bin"
local VLIB = "/opt/vendor/6.6/lib:/fhrom/lib:/usr/lib:/lib"

-- 探测可执行文件绝对路径；不存在返回 nil（不依赖 sh，供文件靠前的函数用）
local function probe_bin_raw(name)
	local p = sys.exec("for d in " .. BIN_DIRS .. "; do [ -x \"$d/" .. name ..
		"\" ] && { echo \"$d/" .. name .. "\"; break; }; done 2>/dev/null")
	p = (p or ""):gsub("%s+$", "")
	return p ~= "" and p or nil
end

-- 返回 (mode_str, is_mnemonic)。tf: ("xgpon1"/"xgpon", true)；MD 回退: ("6", false)。
-- 注意: 用 sys.exec 而非下方才定义的 local sh —— 避免 upvalue 顺序依赖。
local function read_sys_mode()
	-- [xg040 2026-11-30 双模随动] ✓ 先读 deviceinfo.pon_mode:
	--   web 切换写 onu.poncfg.mode(xepon/xgpon) -> onu-pon-mode 把真值写入
	--   deviceinfo.pon_mode(2=EPON/fhoam, 4=XGPON/fhomci) -> onu-pon-chain 据此选进程.
	--   这才是随模式切换的运行时真值; cmdline onu_type 只在重启时变.
	do
		local pm = (sys.exec("uci -q -c /var get deviceinfo.pon_mode.value 2>/dev/null") or ""):match("%d+")
		if not pm then pm = (sys.exec("uci -q -c /fhconf get poninfo.pon_mode.value 2>/dev/null") or ""):match("%d+") end
		if pm then
			local n = tonumber(pm)
			if n == 2 or n == 3 then return "xepon", true end
			if n == 1 or n == 4 or n == 5 then return "xgpon", true end
		end
	end
	-- ①[2026-09-22 双模] bootargs 的 onu_type 是本次开机实际模式的唯一可信判据；
	--    ritool getsysponmode 读的是 RI/flash 区，双模机上会与 cmdline 不一致
	--    （实测 .121：cmdline onu_type=62=XGPON，ritool 仍报 xepon_10g_1g）。
	--    技术 bits：1=GPON 2=EPON 3=EPON_10G_1G 4=EPON_10G_10G 5=EPON_1G_1G 6=XGPON 7=XGSPON 12=EPON_TURBO
	local ot = (sys.exec("cat /proc/cmdline 2>/dev/null") or ""):match("onu_type=0?[xX]?(%x+)")
	if ot then
		local b = tonumber(ot, 16)
		if b then
			local tid = pon_tech_by_bits[math.floor(b / 16)]
			local mn = ({ XGPON = "xgpon", XGSPON = "xgspon", GPON = "gpon",
				EPON = "xepon_1g", EPON_1G_1G = "xepon_1g",
				EPON_10G_1G = "xepon_10g_1g", EPON_10G_10G = "xepon_sym",
				EPON_TURBO = "xepon_asy" })[tid]
			if mn then return mn, true end
		end
	end
	-- ritool 真身在 /sbin（探测式取用，找不到就自然落到下面的 /proc 回退）
	local rt = probe_bin_raw("onu-ritool")
	local raw = ""
	if rt then
		raw = sys.exec("LD_LIBRARY_PATH=" .. VLIB .. " " .. rt ..
			" getsysponmode 2>/dev/null") or ""
	end
	raw = (raw or ""):gsub("\r", ""):gsub("%s+$", "")
	if raw ~= "" then
		local mn = raw:match(":%s*(%S+)%s*$") or raw:match("^(%S+)%s*$")
		if mn and #mn > 0 then return mn, true end
	end
	local num = sys.exec("cat /proc/tc3162/sys_xpon_mode 2>/dev/null")
	if num and tonumber(num:match("%S+") or "") then
		return num:match("%S+"), false
	end
	return "", false
end

-- 解码 onu_type 十六进制为“人话”：
-- 低 2 bit=ONU 形态 1=SFU/2=HGU，高 4 bit=PON 技术）
local function decode_onu(hex)
	local b = tonumber(hex, 16)
	if not b then
		return { form = "未知", form_cn = "未知", tech = "?", tech_cn = "未知", label = "未知" }
	end
	local low = b % 16
	local form = (low == 2 and "HGU") or (low == 1 and "SFU") or "未知"
	local form_cn = (low == 2 and "HGU（家庭网关）") or (low == 1 and "SFU（桥形态）") or "未知"
	local tid = pon_tech_by_bits[math.floor(b / 16)]
	local tech_cn = tid or "未知"
	for _, t in ipairs(pon_techs) do
		if t.id == tid then tech_cn = t.name end
	end
	local tech_short = pon_tech_short_names[tid] or "未知"
	local label = (form ~= "未知" and tech_short ~= "未知") and (form .. " / " .. tech_short) or "未知"
	return { form = form, form_cn = form_cn, tech = tid or "?", tech_cn = tech_cn, label = label }
end


local function sh(cmd)
	-- /tmp/ponstatus 的定长记录带大量 NUL 填充；它们没有文本意义，
	-- 且会被 JSON 编码成成百上千个 \u0000。
	local out = sys.exec(cmd .. " 2>&1") or ""
	return util.trim((out:gsub("%z", "")))
end


local function klog_show(cmd)
	local before = tonumber(sh("dmesg 2>/dev/null | wc -l")) or 0
	local out = sh(cmd)
	local tail = sh("dmesg 2>/dev/null | tail -n +" .. (before + 1) ..
		" | sed 's/^\\[ *[0-9][0-9]*\\.[0-9][0-9]*\\] //'")
	local parts = {}
	if out ~= "" then parts[#parts + 1] = out end
	if tail ~= "" then parts[#parts + 1] = tail end
	return table.concat(parts, "\n")
end


------------------------------------------------------------------------
-- [2026-09-22] 原厂工具取用 helper（路径常量 BIN_DIRS / VLIB 见文件开头）
--   上游 luci-xpon 继承下来的 /userfs/bin/... 在本固件根本不存在 —— 原厂件真身在 /sbin。
--   探测不到就让调用方降级，绝不产生误导性输出。
------------------------------------------------------------------------
local bin_cache = {}

-- 返回可执行文件的绝对路径；不存在返回 nil（结果缓存，一次 collect 只探测一次）
local function find_bin(name)
	if bin_cache[name] ~= nil then return bin_cache[name] end
	bin_cache[name] = probe_bin_raw(name) or false
	return bin_cache[name] or nil
end

-- 拼出一条原厂命令（可带 env 前缀，如 LD_PRELOAD=...）；找不到返回 nil
-- ★ 2026-09-22 .121 真机：ponmgr 等 vendor 件**裸跑会 Segmentation fault**
--   （缺 /opt/vendor/lib），状态页因此整片 "?"。vendor_cmd 必须一律带上
--   LD_LIBRARY_PATH；调用方自带 env（如 LD_PRELOAD）时拼在它前面。
local function vendor_cmd(name, args, env)
	local b = find_bin(name)
	if not b then return nil end
	local ld = "LD_LIBRARY_PATH=" .. VLIB
	-- [xg040 2026-12-23 5855F] /vendorroot 下的原厂二进制（ponmgr/omcicfgCmd/xponblapicmd 等）
	--   走 chroot /vendorroot 执行：宿主经 GL_LD 直跑 ponmgr 报
	--   "Exec. Failed: Get the 'info' command failed"；chroot 内实测 O5/ONU ID/GEM/TCONT 正常。
	--   宿主链（/userfs/bin、/fhrom/bin、/usr/bin）保持原 LD_LIBRARY_PATH 方式不动（EPON 依赖）。
	if b:sub(1, 11) == "/vendorroot" then
		local rel = b:sub(12)
		return (env and (env .. " ") or "") .. "chroot /vendorroot " .. rel .. " " .. args
	end
	return (env and (env .. " " .. ld) or ld) .. " " .. b .. " " .. args
end

-- vsh / vklog = sh / klog_show 的原厂版：工具不存在时返回 ""（不执行、不报错）
local function vsh(name, args, env)
	local c = vendor_cmd(name, args, env)
	return c and sh(c) or ""
end

local function vklog(name, args, env)
	local c = vendor_cmd(name, args, env)
	return c and klog_show(c) or ""
end

-- 给「诊断命令串」用的 shell 片段：运行时探测该原厂件，找不到就打印一行说明。
-- （诊断页是整段 shell 交给后端跑，不能用 Lua 的 find_bin，必须在 shell 侧探测）
local function bin_probe_shell(name)
	-- 注意：诊断串是整段交给 shell 跑的命令行，这里的 $ 由 shell 展开，
	-- 在 Lua 侧**不能**再加反斜杠（否则 shell 会把它当字面 $）。
	return "c=$(for d in " .. BIN_DIRS .. "; do [ -x $d/" .. name ..
		" ] && { echo $d/" .. name .. "; break; }; done); "
end


------------------------------------------------------------------------
-- GEM / ponvlan 只读表解析
------------------------------------------------------------------------

local function trim(s)
	return (tostring(s or ""):gsub("^%s+", ""):gsub("%s+$", ""))
end

-- 按空白拆字段
local function fields(line)
	local f = {}
	for w in (line .. " "):gmatch("%S+") do f[#f + 1] = w end
	return f
end

-- 上行映射：表头 tagFlag uni vid dscp pbit gemPort，
-- 每列 = tagCtl 位决定：位 1 显示值，位 0 显示 N/A=通配不参与匹配）
local function parse_gem_up(text)
	local rows, raw = {}, {}
	for rawline in (text .. "\n"):gmatch("([^\n]+)") do
		local line = trim(rawline)
		if line ~= "" then
			local f = fields(line)
			if #f == 6 and not f[1]:match("^tagFlag") and not f[1]:match("^gemPortmapping") then
				rows[#rows + 1] = {
					tagFlag = f[1], userPort = f[2], vid = f[3], dscp = f[4], pbit = f[5], gemPort = f[6],
				}
			else
				raw[#raw + 1] = line
			end
		end
	end
	return rows, table.concat(raw, "\n")
end

-- 下行映射：`total rule num is N` + `Gem Port:%d, If Mask:%08x, queue Index:%d,
-- trtcm Id:%d, queue_enable:%d, trtcm_enable:%d, down weight:%d`
local function parse_gem_down(text)
	local total, rows, raw = "", {}, {}
	for rawline in (text .. "\n"):gmatch("([^\n]+)") do
		local line = trim(rawline)
		if line ~= "" then
			local t = line:match("^total rule num is (%d+)")
			if t then
				total = t
			else
				local gp, im, q, tr, qe, te, w = line:match(
					"Gem Port:(%d+), If Mask:(%x+), queue Index:(%d+), trtcm Id:(%d+), queue_enable:(%d+), trtcm_enable:(%d+), down weight:(%d+)")
				if gp then
					rows[#rows + 1] = { gemPort = gp, ifMask = im, queue = q, trtcm = tr, qEnable = qe, tEnable = te, weight = w }
				else
					raw[#raw + 1] = line
				end
			end
		end
	end
	return total, rows, table.concat(raw, "\n")
end

-- 队列映射：`queuemapping-->` + 表头 gemPort pqMode tcont queue tse tsChannelId + 行
local function parse_gem_queue(text)
	local rows, raw = {}, {}
	for rawline in (text .. "\n"):gmatch("([^\n]+)") do
		local line = trim(rawline)
		if line ~= "" then
			local f = fields(line)
			if f[1] == "gemPort" or f[1] == "queuemapping" or f[1] == "pqMode" then
				raw[#raw + 1] = line
			elseif #f == 6 and f[1]:match("^%d+$") then
				rows[#rows + 1] = {
					gemPort = f[1], pqMode = f[2], tcont = f[3], queue = f[4], tse = f[5], tsChannelId = f[6],
				}
			else
				raw[#raw + 1] = line
			end
		end
	end
	return rows, table.concat(raw, "\n")
end


------------------------------------------------------------------------
-- 极简 JSON 编码（不依赖 luci.jsonc，裁剪版也能跑）
------------------------------------------------------------------------

local function json_escape(s)
	s = tostring(s or "")
	s = s:gsub("\\", "\\\\"):gsub('"', '\\"')
	s = s:gsub("\r", "\\r"):gsub("\n", "\\n"):gsub("\t", "\\t")
	s = s:gsub("[%z\1-\31]", function(c) return string.format("\\u%04x", c:byte()) end)
	return s
end

local function encode_json(t)
	local out = {}
	local function enc(v)
		if type(v) == "string" then
			out[#out + 1] = '"' .. json_escape(v) .. '"'
		elseif type(v) == "number" or type(v) == "boolean" then
			out[#out + 1] = tostring(v)
		elseif type(v) == "table" then
			if v[1] ~= nil then
				out[#out + 1] = "["
				for i, e in ipairs(v) do
					if i > 1 then out[#out + 1] = "," end
					enc(e)
				end
				out[#out + 1] = "]"
			else
				out[#out + 1] = "{"
				local first = true
				for k, e in pairs(v) do
					if not first then out[#out + 1] = "," end
					first = false
					out[#out + 1] = '"' .. json_escape(k) .. '":'
					enc(e)
				end
				out[#out + 1] = "}"
			end
		else
			out[#out + 1] = "null"
		end
	end
	enc(t)
	return table.concat(out)
end


------------------------------------------------------------------------
-- 本机业务列表 (network.xpon_service -> netifd 运行态)
------------------------------------------------------------------------

local function service_values()
	local rows, owners, untag_owner = {}, {}, nil
	local uc = uci.cursor()
	uc:foreach("network", "interface", function(s)
		local dev = s.device or ""
		local vid = dev:match("^pon%.(%d+)$")
		if vid then owners[vid] = s elseif dev == "pon" then untag_owner = s end
	end)
	uc:foreach("network", "xpon_service", function(s)
		local access_mode = s.access_mode == "untagged" and "untagged" or "tagged"
		local vid = tonumber(s.vlan_id or "")
		if s.xpon_managed == "1" and (access_mode == "untagged" or (vid and vid >= 1 and vid <= 4094)) then
			local key = s.service_key or s[".name"]
			if #key > 12 or not key:match("^[A-Za-z0-9_]+$") then key = "svc" .. tostring(#rows + 1) end
			local shared_owner = access_mode == "untagged" and untag_owner or owners[tostring(vid)]
			local iface = s.interface or ("xpon_" .. key)
			local owner = shared_owner and shared_owner[".name"] == iface and shared_owner or nil
			local raw = sh("ubus call network.interface." .. iface .. " status 2>/dev/null")
			local up = raw:match('"up"%s*:%s*true') ~= nil
			local pending = raw:match('"pending"%s*:%s*true') ~= nil
			local uptime = raw:match('"uptime"%s*:%s*(%d+)') or ""
			local address = raw:match('"address"%s*:%s*"([0-9%.:]+)"') or ""
			local vlan_id = access_mode == "untagged" and "" or tostring(vid)
			local ifdev = access_mode == "untagged" and "pon" or ("pon." .. vlan_id)
			local row = {
				key=key, section=s[".name"], name="业务 " .. tostring(#rows + 1),
				access_mode=access_mode, access_label=access_mode == "untagged" and "untag" or "tag", ifdev=ifdev,
				vlan_id=vlan_id, priority=s.priority or "0", remark=s.remark or "",
				enable=s.enable ~= "0" and "1" or "0", service_type=s.service_type or "internet",
				mode=s.mode or s.payload or "routed", proto=s.proto or (owner and owner.proto) or "dhcp", mtu=s.mtu or (owner and owner.mtu) or "1500",
				username=s.username or (owner and owner.username) or "", ipaddr=s.ipaddr or (owner and owner.ipaddr) or "", netmask=s.netmask or (owner and owner.netmask) or "",
				password_set=((s.password and s.password ~= "") or (owner and owner.password and owner.password ~= "")) and true or nil,
				gateway=s.gateway or (owner and owner.gateway) or "", dns1=s.dns1 or "", dns2=s.dns2 or "",
				lan_port=s.lan_port or "none", mcast_vlan=s.mcast_vlan or "",
				interface=iface, external_owner=owner and owner.xpon_managed ~= "1" and owner[".name"] or nil,
				runtime=up, address=address, uptime=uptime,
				state=up and "已连接" or (pending and "连接中" or (s.enable == "0" and "已禁用" or "未连接"))
			}
			rows[#rows + 1] = row
		end
	end)
	table.sort(rows, function(a,b)
		local av = a.access_mode == "untagged" and -1 or tonumber(a.vlan_id) or 0
		local bv = b.access_mode == "untagged" and -1 or tonumber(b.vlan_id) or 0
		return av < bv
	end)
	return rows
end


------------------------------------------------------------------------
-- GEM <-> VLAN <-> 业务 联动分析
------------------------------------------------------------------------

local function build_gem_vlan_analysis(opt)
	opt = opt or {}
	local up_text    = opt.up_text    or vklog("gponmapcmd", "showGemPortRule")
	local down_text  = opt.down_text  or vklog("gponmapcmd", "showDownRule")
	local queue_text = opt.queue_text or vklog("gponmapcmd", "showQueueRule")
	local gp_out     = opt.gp_out     or vsh("ponmgr", "gpon get gemport 2>&1")
	local me84_out   = opt.me84_out   or sh("cat /tmp/ponstatus/me84_tag_info 2>/dev/null")
	local me171_out  = opt.me171_out  or sh("cat /tmp/ponstatus/me171_tag_info 2>/dev/null")
	local up_rows, _ = parse_gem_up(up_text)
	local down_total, down_rows, _ = parse_gem_down(down_text)
	local queue_rows, _ = parse_gem_queue(queue_text)

	-- 本机业务 VID → 名称（/etc/config/pon 的 service 列表）
	local svc_by_vid = {}
	for _, v in ipairs(service_values()) do
		if v.vlan_id ~= "" then svc_by_vid[v.vlan_id] = v.name end
	end

	-- ME84：下行显式打标（vid → gem）
	local me84_map = {}
	for l in (me84_out .. "\n"):gmatch("([^\n]+)") do
		local vid, gp = l:match("vid=(%d+).-gemPort=(%d+)")
		if vid then
			me84_map[gp] = me84_map[gp] or {}
			me84_map[gp][#me84_map[gp] + 1] = vid
		end
	end
	-- 上行表：显式 VID / 通配（vid=N/A）/ pbit
	local up_explicit, up_wild, up_pbit = {}, {}, {}
	for _, r in ipairs(up_rows) do
		local g = r.gemPort
		if r.vid ~= "N/A" and r.vid ~= "" then
			up_explicit[g] = up_explicit[g] or {}
			up_explicit[g][#up_explicit[g] + 1] = r.vid
		elseif r.vid == "N/A" then
			up_wild[g] = true
		end
		if r.pbit ~= "N/A" and r.pbit ~= "" then
			up_pbit[g] = up_pbit[g] or {}
			up_pbit[g][r.pbit] = true
		end
	end
	local down_map, queue_map = {}, {}
	for _, r in ipairs(down_rows) do down_map[r.gemPort] = r.ifMask end
	for _, r in ipairs(queue_rows) do
		queue_map[r.gemPort] = { tcont = r.tcont, queue = r.queue, pq = r.pqMode }
	end
	-- ★ 2026-09-22 .121 真机：本 SDK 的 ponmgr **没有** `gpon get omcc` 子命令
	--   （跑了只会打印 valid subcommands 列表）；OMCC gemport 在 `gpon get info` 的
	--   "OMCC ID:" 行里（实测 ONU ID=137 / OMCC ID=137）。
	local omcc_gem = vsh("ponmgr", "gpon get info 2>&1"):match("OMCC ID:%s*(%d+)") or "57"

	-- GEM 全集：上行表 ∪ 下行表 ∪ ME84 ∪ ponmgr 硬表
	local gem_set, gem_meta = {}, {}
	for _, r in ipairs(up_rows) do gem_set[r.gemPort] = true end
	for _, r in ipairs(down_rows) do gem_set[r.gemPort] = true end
	for gp in pairs(me84_map) do gem_set[gp] = true end
	for l in (gp_out .. "\n"):gmatch("([^\n]+)") do
		local kind, gp, tcont, macif =
			l:match("(%a+) GEM Port:%s*(%d+), TCONT:%s*(%d+), MAC If:(%S+),")
			or l:match("GEM Port:%s*(%d+), TCONT:%s*(%d+), MAC If:(%S+),")
		if gp then
			gem_set[gp] = true
			gem_meta[gp] = { tcont = tcont, macif = macif, kind = kind or "" }
		end
	end

	local rows, wild_gems, gem_count = {}, 0, 0
	for g in pairs(gem_set) do
		local vids, vids_plain, seen = {}, {}, {}
		for _, v in ipairs(me84_map[g] or {}) do
			vids[#vids + 1] = v .. "（ME84 显式打标）"
			vids_plain[#vids_plain + 1] = v
		end
		for _, v in ipairs(up_explicit[g] or {}) do
			vids[#vids + 1] = v .. "（上行表）"
			vids_plain[#vids_plain + 1] = v
		end
		local plain = {}
		for _, v in ipairs(vids_plain) do
			if not seen[v] then seen[v] = true plain[#plain + 1] = v end
		end
		-- 业务推测：优先用实际 VID 匹配本机业务配置，不硬编码
		local biz_parts = {}
		for _, v in ipairs(plain) do
			if svc_by_vid[v] then
				biz_parts[#biz_parts + 1] = svc_by_vid[v] .. "（VID " .. v .. "）"
			else
				biz_parts[#biz_parts + 1] = "VID " .. v .. "（OLT 下发，未匹配本机业务配置）"
			end
		end
		local pbits = {}
		for p in pairs(up_pbit[g] or {}) do pbits[#pbits + 1] = p end
		table.sort(pbits)
		local meta = gem_meta[g] or {}
		local q = queue_map[g]
		local wild = up_wild[g]
		if wild then wild_gems = wild_gems + 1 end
		local role = (g == omcc_gem) and "OMCC 管理"
			or (g == "65534") and "组播"
			or (meta.kind == "Multicast") and "组播"
			or "业务"
		local biz = table.concat(biz_parts, "、")
		if biz == "" then
			if role == "组播" then
				biz = "组播/广播通道（下行专用，组播 VLAN 白名单）"
			elseif role == "OMCC 管理" then
				biz = "OMCI 管理通道"
			elseif wild then
				biz = "通配承载任意 VLAN（OLT 未标注业务，需 OLT 侧工单/抓包确认）"
			else
				biz = "（OLT 未标注，无显式 VID）"
			end
		elseif wild then
			biz = biz .. "（另含通配）"
		end
		gem_count = gem_count + 1
		rows[#rows + 1] = {
			gem = g, tcont = (q and q.tcont) or meta.tcont or "—",
			queue = (q and q.queue) or "—", pq = (q and q.pq) or "—",
			ifmask = down_map[g] or "", kind = meta.kind or "",
			macif = meta.macif or "", role = role,
			vids = table.concat(vids, "、"), wild = wild and "是（任意 VLAN）" or "否",
			wild_bool = wild, pbits = table.concat(pbits, ","), biz = biz,
			omcc = (g == omcc_gem),
		}
	end
	table.sort(rows, function(a, b) return tonumber(a.gem) < tonumber(b.gem) end)

	local has_up = #up_rows > 0
	local conclusion
	if has_up and wild_gems > 0 then
		conclusion = {
			level = "ok",
			title = "OLT 已下发通配规则（vid=N/A）",
			text = "上行表存在 " .. wild_gems .. " 个通配 GEM（任意 VLAN），所有带 Tag 的业务 VLAN 会自动匹配到对应 GEM，"
				.. "无需手动添加任何规则。请保持「已存在则跳过」勾选；重复/错配写入可能引发匹配冲突（风暴）并被运营商封锁。",
		}
	elseif has_up then
		conclusion = {
			level = "warn",
			title = "OLT 按 VID 显式下发（无通配）",
			text = "上行表只有显式 VID 规则。页面已将其与本机 Services 自动匹配；未匹配项表示 OLT 工单与本机配置可能不一致，请核对业务配置，禁止在通配关系不明时重复写表。",
		}
	else
		conclusion = {
			level = "manual",
			title = "尚未读取到 OMCI 业务规则",
			text = "GEM 上行表、ME84 和 ME171 当前为空。可能是 ONU 尚未进入 O5、OLT 尚未下发，或 OMCI 守护未就绪。",
		}
	end
	local svc_parts = {}
	for _, v in ipairs(service_values()) do
		if v.vlan_id ~= "" then svc_parts[#svc_parts + 1] = v.name .. "=" .. v.vlan_id end
	end
	local me84_txt = (me84_out ~= "") and me84_out:gsub("\n", "；") or "无"
	local note = "上行表 vid=N/A = 该 GEM 通配承载任意 VLAN——OLT 未按 VID 显式下发，本机业务 VID（"
		.. (table.concat(svc_parts, "、") ~= "" and table.concat(svc_parts, "、") or "未配置")
		.. "）由通配 GEM 承载；ME84 显式打标：" .. me84_txt .. "。"

	return {
		rows = rows, note = note, conclusion = conclusion,
		gem_count = gem_count, wild_gems = wild_gems,
		has_up = has_up, has_omci = (#rows > 0 or me84_out ~= "" or me171_out ~= ""),
		down_total = down_total, omcc_gem = omcc_gem,
	}
end


local function onu_state_name(state_id)
	local names = {
		["O1"] = "O1 初始 Initial",
		["O2"] = "O2 待命 Standby",
		["O3"] = "O3 序列号 Serial-Number",
		["O4"] = "O4 测距 Ranging",
		["O5"] = "O5 运行 Operation（已注册）",
		["O6"] = "O6 中断 Interruption",
		["O7"] = "O7 去激活 Deactivated",
		["O9"] = "O9 紧急停止 Emergency-Stop（NGPON2）",
	}
	return names[state_id] or (state_id and ("O" .. state_id)) or ""
end

------------------------------------------------------------------------
-- 光模块 DDM / 温度：
--   en7572.ko（BOB 驱动）→ /proc/lddla/debug 写 bob_info/bosa_info，
--     printk 打到 dmesg（private/lddla/en7572_cmd.c）：
--     bob_info  → LOS/Temp/VccT/Ibias/Imod/TxPwr(dBm)/RxPwr(dBm)
--     bosa_info → BOSA Temp / 校准（TxPwr_cal/RxPwr1~3_cal）
--   phy_10g.ko → /proc/pon_phy/temperature（hex，0x2c=44°C，可负=补码）
--   libblapi 用户态 → xponblapicmd get transTemp（%.1lf C；真身 /sbin/xponblapicmd）
--   CPU 温度 → cputemp_cmd（temp=[%d]；★本平台没有这个件，探测不到就跳过）
------------------------------------------------------------------------

-- 千分位格式化
local function fmt_num(n)
	local s = tostring(n or 0)
	local out = {}
	local c = 0
	for i = #s, 1, -1 do
		c = c + 1
		out[#out + 1] = s:sub(i, i)
		if c % 3 == 0 and i > 1 then out[#out + 1] = "," end
	end
	return table.concat(out):reverse()
end

-- 执行写 proc 命令并取 dmesg 增量（与 klog_show 同法）
local function ktail(cmd)
	local before = tonumber(sh("dmesg 2>/dev/null | wc -l")) or 0
	sh(cmd)
	return sh("dmesg 2>/dev/null | tail -n +" .. (before + 1) ..
		" | sed 's/^\\[ *[0-9][0-9]*\\.[0-9][0-9]*\\] //'")
end

local function hexword(s)
	local h = s and s:match("0[xX]([0-9a-fA-F]+)") or nil
	if not h then h = s and s:match("^%s*([0-9a-fA-F]+)%s*$") end
	return h and tonumber(h, 16) or nil
end

local function epon_olt_mac()
	-- ★本平台三个树都没有 devmem（探测不到 → 返回 ""，olt_mac 保持 nil）
	local function read_reg(addr)
		local d = find_bin("devmem")
		if not d then return "" end
		return sh(d .. " " .. addr .. " 32")
	end
	local hi = hexword(read_reg("0x1FB66390"))
	local lo = hexword(read_reg("0x1FB66394"))
	if hi and lo and (hi ~= 0 or lo ~= 0) and hi <= 0xffff then
		return string.format("%02X:%02X:%02X:%02X:%02X:%02X",
			math.floor(hi / 0x100) % 0x100, hi % 0x100,
			math.floor(lo / 0x1000000) % 0x100, math.floor(lo / 0x10000) % 0x100,
			math.floor(lo / 0x100) % 0x100, lo % 0x100)
	end
	return nil
end

-- 汇总光模块 DDM 原始输出（无 /proc/lddla/debug 时返回空）
local function optical_diag()
	local notes = {}
	local out = {}
	local lddla_ok = (sh("test -e /proc/lddla/debug && echo yes") == "yes")
	local ko = sh("lsmod 2>/dev/null | awk '$1 ~ /^(en7572|phy_10g)/ {print $1}' | tr '\\n' ' '")
	if lddla_ok then
		local b = ktail("printf 'bob_info' > /proc/lddla/debug 2>/dev/null")
		-- ★ 2026-09-22 .121：dmesg 增量经常只截到**半块**（实测出现「有 RxPwr 没
		--   TxPwr」），而原判断是 TxPwr/RxPwr/VccT 三选一就算有 => 不回退 =>
		--   发光/Vcc/Ibias/Imod 恒 N/A。改成逐字段校验：缺任何一个就用更大的
		--   全量窗口整体替换（不做拼接，避免新旧值混在一起）。
		if not (b:match("TxPwr") and b:match("RxPwr") and b:match("VccT")) then
			local full = sh("dmesg 2>/dev/null | grep -E 'VccT|Ibias|Imod|TxPwr|RxPwr|bob_info' | tail -60")
			if full:match("TxPwr") or full:match("RxPwr") then b = full end
		end
		if b:match("TxPwr") or b:match("RxPwr") then
			out[#out + 1] = "==== /proc/lddla/debug: bob_info（实时 DDM） ====\n" .. b
		else
			notes[#notes + 1] = "（诊断：bob_info 无 TxPwr/RxPwr 输出——DDM I2C 读取可能未就绪或光模块无响应）"
		end
		-- [2026-09-19] 原判断只看「是否为空」，而 ktail 靠 dmesg 增量取数；
		--   本平台 dmesg 被周期性 EPON 计数器日志刷满，增量常只剩 "OCP enabled" 一行
		--   → 必须校验关键字段（BOSA Temp / Vapd），否则回退全量 grep。
		local s = ktail("printf 'bosa_info' > /proc/lddla/debug 2>/dev/null")
		if not (s:match("BOSA%s+Temp") or s:match("Vapd") or s:match("Temp%s*=")) then
			s = sh("dmesg 2>/dev/null | grep -E 'BOSA|Vapd|Temp%s*=|Date code|Driver Ver' | tail -30")
		end
		if s ~= "" and not s:match("^%s*$") then
			out[#out + 1] = "==== /proc/lddla/debug: bosa_info（BOSA 温度/校准） ====\n" .. s
		end
	else
		notes[#notes + 1] = "（诊断：/proc/lddla/debug 不存在，BOB 驱动未加载；当前相关模块：" ..
			(ko ~= "" and ko or "无 en7572/phy_10g") .. "）"
	end
	local tt = vsh("xponblapicmd", "get transTemp 2>&1")
	if tt ~= "" then out[#out + 1] = "==== xponblapicmd get transTemp ====\n" .. tt end
	local pt = sh("cat /proc/pon_phy/temperature 2>/dev/null")
	if pt ~= "" then out[#out + 1] = "==== /proc/pon_phy/temperature ====\n" .. pt end
	local body = table.concat(out, "\n\n")
	if #notes > 0 then
		body = (body ~= "" and (body .. "\n\n") or "") .. table.concat(notes, "\n")
	end
	return body ~= "" and body or "（无任何输出：/proc/lddla/debug 不存在且备用命令均无输出）"
end


------------------------------------------------------------------------
-- [2026-09-19 定案] EPON 认证与计数的权威源
------------------------------------------------------------------------

-- EPON 的「认证」不能只看 oamcfgCmd authStatus：该命令在本 build 取不到可解析的值，
-- 而且**LOID 认证没跑是本 OLT 的常态** —— 参照机 eponok 业务全通（wan=pon_1025_0_1
-- pppoe、tr069=pon_46_0_7 dhcp），其 /configs/webini/UserInfoObject 同样是
-- Status:99 / Result:99 / LoidValidated:0。把 99/0 显示成"失败/未知"是误报。
-- 权威源 = cfgmgr 写的 /configs/webini/UserInfoObject（纯文本，读取零成本，不阻塞 15s 轮询）。
-- 文件形如若干重复块：
--   {
--   Status:99
--   Result:99
--   X_ASB_COM_BindInformed:0
--   LoidValidated:0
--   }
local function userinfo_from_webini()
	local txt = sh("cat /configs/webini/UserInfoObject 2>/dev/null")
	if txt == "" then return nil end
	local last = txt:match("%{(.-)%}%s*$") or txt:match("%{(.-)%}")
	if not last then return nil end
	local function num(k)
		return tonumber(last:match(k .. "%s*:%s*(%-?%d+)"))
	end
	return {
		status         = num("Status"),
		result         = num("Result"),
		loid_validated = num("LoidValidated"),
		bind_informed  = num("X_ASB_COM_BindInformed"),
	}
end

-- EPON 没有 GPON 那套 `ponmgr gpon get WanCnt` 计数（该子命令属 GPON 面，EPON 下无意义）。
-- 真实 MAC 层计数取 /proc/net/dev：pon（业务面）+ oam（OAM 面），零成本、不调 ponmgr。
-- 列序：rx_bytes rx_packets rx_errs rx_drop ...(8 列) tx_bytes tx_packets tx_errs tx_drop
local function netdev_counter(dev)
	local line = sh("grep -E '^[[:space:]]*" .. dev .. ":' /proc/net/dev 2>/dev/null")
	if line == "" then return nil end
	local f = {}
	for w in (line:gsub("^[^:]*:", "") .. " "):gmatch("%S+") do f[#f + 1] = tonumber(w) or 0 end
	if not f[2] then return nil end
	return {
		rx_bytes = f[1] or 0, rx_packets = f[2] or 0,
		rx_errors = f[3] or 0, rx_drop = f[4] or 0,
		tx_bytes = f[9] or 0, tx_packets = f[10] or 0,
		tx_errors = f[11] or 0, tx_drop = f[12] or 0,
	}
end


------------------------------------------------------------------------
-- collect_status: 状态汇总 + 深度详情 (含 EPON/GPON 自适应)
------------------------------------------------------------------------

local function collect_status(include_details)
	include_details = include_details == true
	local function sec(title, cmd)
		return { title = title, body = sh(cmd) }
	end
	local function ksec(title, cmd)
		return { title = title, body = klog_show(cmd) }
	end

	-- 驱动模式比 UCI 更接近当前实际运行状态。EPON 家族包括
	-- 1G/10G/Turbo EPON；其余模式均使用 GPON/OMCI 查询接口。
	-- [2026-09-10] tf: ritool getsysponmode 助记符优先, MD proc 数字回退。
	local sys_mode, sys_mn = read_sys_mode()
	local is_epon
	if sys_mn then
		is_epon = (sys_mode:match("^xepon") ~= nil)
	else
		local sys_mode_num = tonumber(sys_mode)
		is_epon = sys_mode_num == 2 or sys_mode_num == 3 or sys_mode_num == 4
			or sys_mode_num == 5 or sys_mode_num == 12
	end
	local pon_family = is_epon and "epon" or "gpon"
	-- [2026-09-26→27] ★★ LOID 未配置判据（用户反复反馈的老问题：清空 overlay 进 web 初始状态，
	--   LOID 一个字没填，PON 状态页却显示「已注册（MPCP）」）。
	--   事实分层：驱动层 MAC 会对 OLT 的 discovery GATE 自动应答并拿到 LLID ⇒ MPCP
	--   state=8 成立，**与 LOID 无关**。⇒ 把「驱动层 MPCP 已注册」当成「业务已开通」呈现，
	--   在出厂/未开户状态下就是误报。
	--   [2026-09-27 z47 用户定案] LOID 空 ⇒ **什么也不要做**（不再有任何门控/压制机制，
	--     loid-gate 已整体删除；出厂态=厂商栈自然跑、认证自然不过）。
	--   判据：legal_loid 为空 ⇒ 按「未配置」呈现（不报 ok / 不报已注册）。
	--   [2026-11-24] 对齐原厂: 真源改为 cfgmgr reginfo.legal_loid(经 onu-ctl auth_loid 读取)，
	--     不再看 /configs/onu_loid（那是旧自定义持久层）。
	-- [xg040 2026-12-22] LOID 判据修正:
	--   ① 占位值 loid00000000 / 全 0 视为"未配置", 修出厂态误报 MPCP 已注册;
	--   ② cfgmgr 未就绪的读回窗口内 auth_loid 可能为空 ⇒ 直接读 register_config_ok
	--      /var/loid_info 的明文兜底, 不再把"读不到"误判成"LOID 没了";
	--   ③ oamcfgCmd 是 glibc 程序, 裸调报 libapi_oam_lib.so.1 找不到 ⇒ glibc-run 包装。
	local function valid_loid(v)
		v = (v or ""):gsub("^%s+", ""):gsub("%s+$", "")
		if v == "" or v == "0" or v:match("^0+$") then return nil end
		-- [2026-12-22 fix3] 原厂运行态默认 LOID "mtk1111" 不是用户配置:
		--   出厂/清空配置时 oamcfgCmd get loid0 会回落到它, 旧判据把它当成"已配置",
		--   驱动层 MPCP 自动拿 LLID 就被误报成"已注册"。必须与其他占位值一并排除。
		if v:lower() == "loid00000000" or v:lower() == "mtk1111" then return nil end
		-- 动态库报错文本不能当成 LOID (sh() 会把 stderr 一并带回来)
		if not v:match("^[%w]+$") or #v > 32 then return nil end
		return v
	end
	local function saved_loid()
		local f = io.open("/fhconf/register_config_ok", "r")
		local s = f and f:read("*a") or ""
		if f then f:close() end
		if s == "" then
			f = io.open("/var/loid_info", "r")
			s = f and f:read("*a") or ""
			if f then f:close() end
		end
		return valid_loid(s:match("option%s+value%s+['\"]([^'\"]+)['\"]") or s)
	end
	local loid_now = valid_loid(sh("/usr/bin/onu-ctl auth_loid 2>/dev/null | tr -d '\r\n\t '"))
	if not loid_now then loid_now = saved_loid() end
	if not loid_now then
		-- [2026-12-22 fix] 本固件无 /usr/bin/glibc-run; 裸设 LD_LIBRARY_PATH 也加载不了
		-- glibc 程序(需 ld-linux loader)。显式用 vendor loader 探测多个可能路径。
		local _l0 = sh("_c=''; for _p in /sbin/oamcfgCmd /usr/sbin/oamcfgCmd /userfs/bin/oamcfgCmd /usr/bin/oamcfgCmd; do [ -x \"$_p\" ] && { _c=\"$_p\"; break; }; done; "
		.. "[ -n \"$_c\" ] && LD_LIBRARY_PATH=/opt/vendor/6.6/lib /opt/vendor/6.6/lib/ld-linux-aarch64.so.1 "
		.. "--library-path /opt/vendor/6.6/lib \"$_c\" get loid0 2>/dev/null "
		.. "| sed -n 's/^loid0://p' | tr -d '\r\n\t '")
		loid_now = valid_loid(_l0)
	end
	local loid_configured = (loid_now ~= nil)
	local pon_unconfigured = is_epon and not loid_configured
	-- [2026-10-25] ★ 锁定目标 vs 当前生效：切换 PON 模式走 `sys onumode <mode> noReboot`，
	--   改的是 flash，**cmdline onu_type 要重启才变**。切完不重启时本页仍按旧模式渲染，
	--   用户看到的就是"切了 XEPON 还是 XGPON 那一套（含 O5）"，误以为切换无效或页面造假。
	--   这里把两者摊开：不一致 ⇒ level=warn + 明写"重启后生效"。
	local pon_target = sh("cat /configs/pon_mode_target 2>/dev/null | tr -d ' \\t\\r\\n'")
	if pon_target ~= "xgpon" and pon_target ~= "xepon" then pon_target = "" end
	local pon_mode_pending = (pon_target ~= "" and pon_target ~= (is_epon and "xepon" or "xgpon"))
	local epon_llid_out, epon_auth_out, epon_status_file, epon_oam_log = "", "", "", ""
	local epon_dmesg = ""
	local fhoam_auth, fhoam_disc, fhoam_vlan
	local pon_info
	if is_epon then
		-- [2026-09-15] oamcfgCmd 直接跑会 "undefined symbol: TCSUPPORT_FUNC_MVAL"
		--   (该符号由 libcompileoption_bsp.so 定义, libxpon.so 只引用未加载) -> 必须 LD_PRELOAD。
		epon_auth_out = vsh("oamcfgCmd", "get authStatus 2>&1",
			"LD_PRELOAD=/opt/vendor/lib/libcompileoption_bsp.so")
		epon_status_file = sh("cat /tmp/epon_reg_auth_status 2>/dev/null")
		epon_oam_log = sh("tail -120 /tmp/oam_debug 2>/dev/null")
		-- [2026-11-25] 驱动 dmesg 是 EPON 注册的实时真值（与本仓 onu-ctl / luci.onu
		--   uplinkStatus 同一判据）。llid_info 的 Entry Num 在本内核缺失、状态文件也可能
		--   不存在，只靠它们会把 "MPCP_INSERVICE + reg_status:YES" 误报成"未检测到有效 LLID"。
		epon_dmesg = sh("dmesg 2>/dev/null | grep -E 'status:MPCP_(INSERVICE|WAITE_REGISTER|DISCOVERY|DISCOVER)|reg_status:(YES|NO)' | tail -n 1")

		-- [xg040 2026-11-28] 本栈真值源：fhoam 运行时日志 /tmp/fhoam.log
		--   本内核 dmesg 的 EPON 事件格式是 "eventId(...):102,...status(...):N"，
		--   不匹配下面 MPCP_INSERVICE/reg_status:YES 判据；且 dmesg 环形缓冲被
		--   BOSA 温度周期刷屏冲掉，不能作为唯一证据。fhoam 日志里
		--   oamDiscState 0x03 = 发现完成（已拿到 LLID），OamCtcSetVlan = OLT 已下发业务 VLAN。
		local fhoam_log = sh("tail -n 200 /tmp/fhoam.log 2>/dev/null")
		fhoam_disc = fhoam_log:match("oamDiscState%s+0x(%x+)")
		fhoam_auth = fhoam_log:match("AuthState:%s*(%d+)")
		fhoam_vlan = fhoam_log:match("OamCtcSetVlan") ~= nil
		if epon_dmesg == "" and (fhoam_vlan or (fhoam_disc and tonumber(fhoam_disc, 16) >= 3)) then
			epon_dmesg = "status:MPCP_INSERVICE reg_status:YES"
		end
		-- The 10-second poll never invokes ponmgr. It consumes the status file
		-- maintained by xpon-app so the main MPCP label still has LLID evidence.
		epon_llid_out = epon_status_file
		-- Keep ponmgr out of the 10-second status poll, but allow one bounded query
		-- while rendering the detailed view. A successful live result takes priority
		-- over the cache; proc and kernel output remain supplementary evidence.
		if include_details then
			-- [2026-09-15] 本 build 无 llid_info 子命令 (正确调用 ponmgr epon get llid <idx> 恒返回
			--   llidValue = 0, 不能作判据; 无参调用还会 SIGSEGV) -> LLID 判据只认 xpon-app
			--   维护的 /tmp/epon_reg_auth_status (其数据源 = 驱动 MPCP state)。
			local epon_live = ""
			local epon_proc = sh("cat /proc/epon/debug 2>/dev/null")
			-- [2026-09-19] 本平台该节点读出的是 "read error: I/O error"；拼进证据会误导，
			--   只接受真有内容的输出。
			if epon_proc:match("read error") or epon_proc:match("[Ii]/[Oo]%s*error") then
				epon_proc = ""
			end
			local epon_klog = sh("dmesg 2>/dev/null | grep -Ei 'epon|mpcp|register|llid' | tail -120")
			if epon_live ~= "" then
				epon_llid_out = epon_live
			end
			if epon_llid_out == "" then
				epon_llid_out = epon_proc
			elseif epon_proc ~= "" then
				epon_llid_out = epon_llid_out .. "\n\n---- /proc/epon/debug ----\n" .. epon_proc
			end
			if epon_klog ~= "" then
				epon_llid_out = (epon_llid_out ~= "" and (epon_llid_out .. "\n\n") or "")
					.. "---- kernel log ----\n" .. epon_klog
			end
		end
		pon_info = epon_llid_out
	else
		pon_info = vsh("ponmgr", "gpon get info 2>&1")
	end
	local fec_out
	local mac_cnt
	if is_epon then
		fec_out = "（10 秒轮询不调用 ponmgr；详情页和状态文件刷新器均使用 timeout 保护）"
		mac_cnt = "（EPON 使用 pon 接口计数与只读内核证据）"
	else
		fec_out = vsh("ponmgr", "gpon get fec_status 2>&1")
		mac_cnt = vsh("ponmgr", "gpon get WanCnt 2>&1")
	end
	-- [2026-09-19] EPON：真实计数走 /proc/net/dev（pon = 业务面，oam = 管理面）
	local epon_pon_cnt, epon_oam_cnt
	if is_epon then
		epon_pon_cnt = netdev_counter("pon")
		epon_oam_cnt = netdev_counter("oam")
	end

	-- 光模块 DDM：收发光 dBm / BOSA 温度 / CPU 温度
	local diag = optical_diag()
	local tx_pwr = diag:match("TxPwr%s*=%s*([%-]?%d+%.%d+)%s*dBm")
	local rx_pwr = diag:match("RxPwr%s*=%s*([%-]?%d+%.%d+)%s*dBm")
	-- [2026-11-04 ★522] 发光死值兜底：已注册且在跑业务的 ONU，物理上不可能
	--   发光 ≤-35 dBm（正常 +1~+5；-40 = 驱动 DDM 通道死值/未标定，真机实例）。
	--   原样显示会误导排障，置为 N/A 并注明；原始 bob_info 全文仍在调试页可见。
	local tx_dead = false
	if tx_pwr then
		local tx_n = tonumber(tx_pwr)
		if tx_n and tx_n <= -35 then tx_pwr = nil; tx_dead = true end
	end
	-- [2026-09-19] bob_info 的 Ibias/Imod 也可能是整数（无小数点），原正则要求 %.%d+
	--   会漏匹配 -> 三个值统一放开小数部分。
	local vcc    = diag:match("VccT?%s*=%s*([%-]?%d+%.?%d*)")
	local ibias  = diag:match("Ibias%s*=%s*([%-]?%d+%.?%d*)")
	local imod   = diag:match("Imod%s*=%s*([%-]?%d+%.?%d*)")
	local los    = diag:match("LOS%s*=%s*(%d+)")
	local bosa_t = diag:match("BOSA%s+Temp%s*=%s*([%-]?%d+)'C")
	local xp_t   = vsh("xponblapicmd", "get transTemp 2>&1"):match("temperature%s+is%s+([%-]?%d+%.?%d*)")
	-- /proc/pon_phy/temperature 的 hex（0x2c=44，>127 为负数补码）
	local pp_t
	local pp_hex = sh("cat /proc/pon_phy/temperature 2>/dev/null"):match("0x(%x+)")
	if pp_hex then
		pp_t = tonumber(pp_hex, 16)
		if pp_t and pp_t > 127 then pp_t = pp_t - 256 end
	end
	local bosa_t_c = tonumber(bosa_t)
	-- [2026-09-19 / 09-22 订正] xponblapicmd 的真身在 /sbin（探测式取用），
	--   但它在本平台取不到 transTemp → xp_t 通常仍为 nil，
	--   导致「光模块温度」一直是 N/A。本平台真可用的温度源是
	--   /proc/pon_phy/temperature（hex，0x1e=30°C，已实测与 bosa_info 的
	--   Temp=30.2'C 一致）→ 作为 Transceiver 温度的回退。
	local trans_t = xp_t or (pp_t and tostring(pp_t))
	local trans_c = tonumber(trans_t)
	local temp_level = (trans_c and trans_c >= 75) and "warn" or "ok"
	local bosa_level = (bosa_t_c and bosa_t_c >= 75) and "warn" or "ok"
	-- OLT 下发的光功率门限（olt_info，单位 0.001 dBm）：收光低于低门限即告警
	local olt = sh("cat /tmp/ponstatus/olt_info 2>/dev/null")
	local rx_low = olt:match("lowOptThreshold=([%-]?%d+)")
	local rx_low_db = rx_low and (tonumber(rx_low) / 1000) or nil
	local rx_level = (los == "1") and "err"
		or (rx_pwr and rx_low_db and tonumber(rx_pwr) < rx_low_db and "warn")
		or (rx_pwr and "ok") or "info"
	local rx_note = (los == "1") and "（LOS 无光）"
		or (rx_pwr and rx_low_db and tonumber(rx_pwr) < rx_low_db and
			("（低于 OLT 低门限 " .. rx_low_db .. " dBm）")) or ""

	-- PON 接口收发（ifconfig pon 计数），可视化用 bars
	local ifc = sh("ifconfig pon 2>/dev/null | grep -E 'RX packets|TX packets'")
	local pon_rx  = tonumber(ifc:match("RX packets:(%d+)")) or 0
	local pon_tx  = tonumber(ifc:match("TX packets:(%d+)")) or 0
	local rx_err  = tonumber(ifc:match("RX packets:%d+ errors:(%d+)")) or 0
	local rx_drop = tonumber(ifc:match("RX packets:%d+ errors:%d+ dropped:(%d+)")) or 0
	local tx_err  = tonumber(ifc:match("TX packets:%d+ errors:(%d+)")) or 0
	local tx_drop = tonumber(ifc:match("TX packets:%d+ errors:%d+ dropped:(%d+)")) or 0
	local pmax = math.max(pon_rx, pon_tx, 1)
	local pon_bars = {
		{ name = "RX 收", val = fmt_num(pon_rx) .. "（err " .. rx_err .. " / drop " .. rx_drop .. "）",
		  pct = math.floor(pon_rx / pmax * 100), cls = "xpon-fill-rx" },
		{ name = "TX 发", val = fmt_num(pon_tx) .. "（err " .. tx_err .. " / drop " .. tx_drop .. "）",
		  pct = math.floor(pon_tx / pmax * 100), cls = "xpon-fill-tx" },
	}

	-- PON MAC 层计数不同于 ifconfig 的业务接口计数，可直接反映 FEC、
	-- CRC/BIP 和驱动丢包。字段格式已在 XGPON 真机及 AN7583 固件核对。
	local mac_rx = tonumber(mac_cnt:match("rxFrameCnt%s+(%d+)") or mac_cnt:match("rx packets:%s*(%d+)"))
	local mac_tx = tonumber(mac_cnt:match("txFrameCnt:%s*(%d+)") or mac_cnt:match("tx packets:%s*(%d+)"))
	local mac_rx_drop = tonumber(mac_cnt:match("rxDropCnt:%s*(%d+)")) or 0
	local mac_tx_drop = tonumber(mac_cnt:match("txDropCnt:%s*(%d+)")) or 0
	local fec_uncorrectable = tonumber(mac_cnt:match("rxFecErrorCnt:%s*(%d+)")
		or mac_cnt:match("rx FEC error cnt:%s*(%d+)")) or 0
	local fec_corrected = tonumber(mac_cnt:match("rxFecCerrorCnt:%s*(%d+)"))
	local crc_errors = tonumber(mac_cnt:match("rxCrcCnt:%s*(%d+)"))
	local bip_errors = tonumber(mac_cnt:match("BipError:%s*(%d+)"))
	local fec_rx = fec_out:match("fec_rx_status%s+is%s+(%w+)")
		or fec_out:match("fec_rx%s*=%s*(%d+)")
	local fec_tx = fec_out:match("fec_tx_status%s+is%s+(%w+)")
		or fec_out:match("FEC state%s*=%s*(%d+)")
	-- [2026-09-19] EPON 没有 GPON 的 FEC 状态字，别再显示 "RX ? / TX ?" 这种假值
	local fec_label = is_epon and "EPON 无 FEC 状态字（错误见「PON 错误计数」）"
		or ("RX " .. (fec_rx or "?") .. " / TX " .. (fec_tx or "?"))
	local fec_level = (is_epon and epon_pon_cnt ~= nil) and "info"
		or ((fec_rx or fec_tx) and "ok" or "info")
	local mac_label, mac_level
	if is_epon and epon_pon_cnt then
		mac_label = "RX " .. fmt_num(epon_pon_cnt.rx_packets)
			.. " / TX " .. fmt_num(epon_pon_cnt.tx_packets)
			.. "（err " .. epon_pon_cnt.rx_errors .. "/" .. epon_pon_cnt.tx_errors
			.. "，drop " .. epon_pon_cnt.rx_drop .. "/" .. epon_pon_cnt.tx_drop .. "）"
			.. (epon_oam_cnt and ("　OAM " .. fmt_num(epon_oam_cnt.rx_packets)
				.. "/" .. fmt_num(epon_oam_cnt.tx_packets)) or "")
		mac_level = "ok"
	else
		mac_label = (mac_rx and mac_tx) and
			("RX " .. fmt_num(mac_rx) .. " / TX " .. fmt_num(mac_tx)
			 .. "（drop " .. mac_rx_drop .. "/" .. mac_tx_drop .. "）") or "N/A"
		mac_level = (mac_rx and mac_tx) and "ok" or "info"
	end
	-- [2026-09-19] EPON 拿不到 GPON 的 FEC/CRC/BIP 计数（那些来自 ponmgr GPON 面），
	--   用 /proc/net/dev 的真实 err/drop 顶上，否则这一栏恒是假的 "不可纠正 FEC 0"。
	local err_parts
	if is_epon and epon_pon_cnt then
		err_parts = {
			"RX err " .. epon_pon_cnt.rx_errors .. " / drop " .. epon_pon_cnt.rx_drop,
			"TX err " .. epon_pon_cnt.tx_errors .. " / drop " .. epon_pon_cnt.tx_drop,
		}
	else
		err_parts = { "不可纠正 FEC " .. fec_uncorrectable }
		if fec_corrected then err_parts[#err_parts + 1] = "已纠正 FEC " .. fmt_num(fec_corrected) end
		if crc_errors then err_parts[#err_parts + 1] = "CRC " .. crc_errors end
		if bip_errors then err_parts[#err_parts + 1] = "BIP " .. bip_errors end
	end
	local pon_error_label = table.concat(err_parts, " / ")
	local pon_error_level = (fec_uncorrectable > 0 or (crc_errors or 0) > 0 or (bip_errors or 0) > 0)
		and "warn" or "ok"
	if is_epon and epon_pon_cnt then
		pon_error_level = ((epon_pon_cnt.rx_errors + epon_pon_cnt.tx_errors) > 0) and "warn" or "ok"
	end
	local pon_error_level = (fec_uncorrectable > 0 or (crc_errors or 0) > 0 or (bip_errors or 0) > 0)
		and "warn" or "ok"

	-- 摘要：ONU State / 认证 / OMCC / 模式 / OLT 下发（尽量取 OMCI 可查状态）
	-- ★ 2026-09-22 .121 真机：`gpon get omcc` 不是本 SDK 的子命令。OMCC 的
	--   alloc/gemport 取自 pon_info（`gpon get info`）："ONU ID: 137" 与
	--   "OMCC ID: 137"（GPON 的 OMCC alloc-ID 与 ONU-ID 同值，ITU G.988）。
	local omcc_out  = is_epon and "" or pon_info
	local alloc_id  = omcc_out:match("ONU ID:%s*(%d+)")
	local gem_id    = omcc_out:match("OMCC ID:%s*(%d+)")
	local gemport_out = is_epon and "" or vsh("ponmgr", "gpon get gemport 2>&1")
	local tcont_out = is_epon and "" or vsh("ponmgr", "gpon get tcont 2>&1")
	local gem_entries = gemport_out:match("Entries%s*:%s*(%d+)")
	local tcont_entries = is_epon and "?" or tostring(select(2, tcont_out:gsub("ALLOC ID:", "")))
	-- GEM ↔ VLAN 关联：ponmgr GEM 表 × 上行映射（vid 列）× ME84 显式打标
	local map_up, map_down, map_queue = "", "", ""
	if include_details and not is_epon then
		map_up = vklog("gponmapcmd", "showGemPortRule")
		map_down = vklog("gponmapcmd", "showDownRule")
		map_queue = vklog("gponmapcmd", "showQueueRule")
	end
	local analysis = is_epon and { rows = {}, note = "EPON/OAM 模式不使用 GPON GEM/TCONT 映射。" }
		or include_details and build_gem_vlan_analysis({
			up_text = map_up, down_text = map_down, queue_text = map_queue,
			gp_out = gemport_out,
		}) or { rows = {}, note = "" }
	local gem_vlan = { rows = analysis.rows, note = analysis.note }

	-- EPON 的 MPCP 注册和 OAM 认证是两个独立状态。llid_info 只证明
	-- 驱动已有有效 LLID；authStatus 才是 OAM 认证结果，不能互相推断。
	local epon_llid_lower = epon_llid_out:lower()
	local epon_entry_num = tonumber(epon_llid_lower:match("entry%s*num%s*[:=]%s*(%d+)")
		or epon_llid_lower:match("entries%s*[:=]%s*(%d+)")
		or epon_llid_lower:match("number%s*[:=]%s*(%d+)"))
	-- llidIdx is an internal/control index on some kernels and may stay at zero
	-- even when the registered data LLID is non-zero. Only parse an explicit LLID.
	local epon_llid_token = epon_llid_lower:match("llid%s*[:=]%s*([%w]+)")
	local epon_llid
	if epon_llid_token then
		if epon_llid_token:match("^0x%x+$") then
			epon_llid = tonumber(epon_llid_token:sub(3), 16)
		else
			epon_llid = tonumber(epon_llid_token)
		end
	end
	local epon_auth_status = tonumber(epon_auth_out:match("[Aa]uth[Ss]tatus%s*=%s*(%d+)"))
	local epon_auth_evidence = (epon_status_file .. "\n" .. epon_oam_log):upper()
	-- [2026-09-24] EPON 链路实时性兜底: 状态文件由 dmesg 历史派生, 断链/无光后驱动未必重打
	--   mpcp state:0 -> 文件滞留"已注册", 状态页误报。用 pon 网口 carrier(实时物理链路) 纠正:
	--   carrier=0 明确无载波 -> 强制未注册; carrier 不可读("")不强行干预, 以免误伤。
	local epon_carrier = is_epon and (sh("cat /sys/class/net/pon/carrier 2>/dev/null"):match("([01])") or "") or ""
	local epon_link_down = (epon_carrier == "0")
	local epon_registered = is_epon and not epon_link_down and ((
		-- dmesg 明确事件优先：INSERVICE/YES = 已注册；WAITE_REGISTER/DISCOVER/NO = 未注册
		(epon_dmesg:match("MPCP_INSERVICE") or epon_dmesg:match("reg_status:YES"))
		-- 其次才是 LLID / 状态文件等间接证据
		or (epon_dmesg == "" and ((epon_entry_num and epon_entry_num > 0)
			or (epon_llid ~= nil and epon_llid_out ~= "")
			or epon_auth_evidence:match("REG_AND_AUTH") ~= nil
			or epon_auth_evidence:match("REG_BUT_NOT_AUTH") ~= nil
			-- [2026-09-15] xpon-app 维护的 /tmp/epon_reg_auth_status 是 MPCP 视角证据，
			-- 内容形如 "LLID0 已注册 (MPCP state=8 REGISTERED)"，不含 OAM 的
			-- REG_AND_AUTH/REG_BUT_NOT_AUTH 关键字 -> 必须显式识别 已注册/registered/state=8。
			or epon_status_file:match("已注册") ~= nil
			or epon_status_file:lower():match("registered") ~= nil
			or epon_status_file:lower():match("state=8") ~= nil)))) or false
	-- [2026-09-26] ★★ LOID 未配置 ⇒ 一律不算"已注册"。
	--   上面所有证据（含状态文件里的 state=8、OAM 日志残留的 REG_AND_AUTH）都只证明
	--   驱动层 MPCP 拿到 LLID，与 LOID 认证无关（出厂态认证栈自然跑、认证不过）。
	--   出厂状态把它显示成"已注册"正是用户反复反馈的误报 ⇒ 这里硬性归零。
	if pon_unconfigured then
		epon_registered = false
	end
	-- 当前共享内存 authStatus 优先；只有命令不可读时，才回退文件/日志，
	-- 避免旧日志中的成功或失败记录覆盖当前状态。
	local epon_oam_authenticated = epon_auth_status == 1
		or (epon_auth_status == nil and (epon_auth_evidence:match("REG_AND_AUTH") ~= nil
			or epon_auth_evidence:match("AUTH SUCCESS") ~= nil))
	local epon_oam_rejected = epon_auth_status == nil
		and (epon_auth_evidence:match("REG_BUT_NOT_AUTH") ~= nil
			or epon_auth_evidence:match("AUTH FAILURE") ~= nil)

	-- [xg040 2026-11-28] 本栈 oamcfgCmd get authStatus 恒为 0（取不到驱动值），
	--   唯一可信源是 fhoam 日志 AuthState：1=loid success，2=loid not exist，3=password wrong。
	if fhoam_auth then
		local _fa = tonumber(fhoam_auth)
		if _fa == 1 then
			if epon_auth_status == nil or epon_auth_status == 0 then
				epon_oam_authenticated, epon_oam_rejected = true, false
			end
		elseif _fa == 2 or _fa == 3 then
			epon_oam_rejected = true
		end
	end
	-- [2026-09-19] oamcfgCmd 在本 build 取不到可解析的 authStatus，认证判定改走 cfgmgr
	--   写的 /configs/webini/UserInfoObject（定案：参照机 eponok 业务全通时该文件同样是
	--   Status=99 / Result=99 / LoidValidated=0 —— 即本 OLT 不要求 LOID 认证）。
	local ui = is_epon and userinfo_from_webini() or nil

	-- GPON ONU State：优先使用 ponmgr，再回退内核日志；全部不可读时
	-- 才根据 OMCC alloc 推断。EPON 不套用 GPON 的 O1-O7 状态机。
	local state_id
	if not is_epon then
		state_id = pon_info:match("ONU State:%s*O(%d+)")
	end
	local last_pt = ""
	local pt_src = "ponmgr"
	if not is_epon and not state_id then
		last_pt = sh("dmesg 2>/dev/null | grep -o 'ponTime:O[0-9]*' | tail -1")
		pt_src = "dmesg"
	end
	if not is_epon and not state_id and last_pt == "" then
		last_pt = sh("logread 2>/dev/null | grep -o 'ponTime:O[0-9]*' | tail -1")
		pt_src  = "logread"
	end
	if not is_epon and not state_id then state_id = last_pt:match("O(%d+)$") end
	local state_inf  = false
	if not is_epon and not state_id and alloc_id and alloc_id ~= "1023" then
		state_id = "5"
		state_inf = true
	end
	local pt_tail = sh("dmesg 2>/dev/null | grep ponTime | tail -8")
	if pt_tail == "" then pt_tail = sh("logread 2>/dev/null | grep ponTime | tail -8") end

	-- authStat is both the firmware's output label and CLI subcommand on this SDK.
	-- ★本平台没有 omcicfgCmd（三个树都无）→ vsh 返回 ""，auth_raw 自然为空
	local auth_out = is_epon and epon_auth_out or vsh("omcicfgCmd", "get authStat 2>&1")
	local auth_raw = is_epon and (epon_auth_status ~= nil and tostring(epon_auth_status) or "")
		or (auth_out:match("authStat%s*=%s*(%d+)") or "")
	-- OLT 标识：/tmp/ponstatus/olt_info（OMCI ME131 OLT-G 运行信息）
	local olt_out    = sh("cat /tmp/ponstatus/olt_info 2>/dev/null")
	local olt_vendor = olt_out:match("oltVendorId%s*=%s*([%w]+)") or ""
	-- %s 会跨越换行；equipmentId 为空时不能误把下一行的键名当设备型号。
	local olt_equip  = olt_out:match("equipmentId[ \t]*=[ \t]*([^\r\n]*)") or ""
	olt_equip = util.trim(olt_equip)
	-- 040/MD 链回退：/tmp/ponstatus 由 TF omci 生成（MD 链不跑），OLT 标识改从
	-- omciMgr 日志的 compOltVendorInfo 行取当前 OLT（如 "Current OLT: ZTEG0000000000000"）。
	if olt_vendor == "" and olt_equip == "" and not is_epon then
		local cvi = sh("grep -a -m1 'compOltVendorInfo' /tmp/omci.log 2>/dev/null")
		local cur_olt = cvi:match("Current OLT:%s*([%w]+)") or ""
		if cur_olt ~= "" and cur_olt ~= "XXXX" then
			olt_vendor = cur_olt:sub(1, 4)
			olt_equip  = cur_olt
		end
	end
	local olt_names  = {
		HWTC = "华为 Huawei", ZTEG = "中兴 ZTE", FHTT = "烽火 FiberHome",
		FHTS = "烽火 FiberHome", ALCL = "诺基亚 Nokia(原阿尔卡特)", UTST = "UT 斯达康",
	}
	local olt_label = olt_vendor
	if olt_names[olt_vendor] then olt_label = olt_names[olt_vendor] end
	if olt_equip ~= "" and olt_equip ~= "0" then olt_label = olt_label .. " / " .. olt_equip end
	local olt_mac = is_epon and epon_olt_mac() or nil
	-- [2026-09-19] 本平台 OLT MAC 确实取不到，已逐条验证：
	--   无 devmem 命令（/dev/mem 存在但无用户态工具）｜无 tcpdump｜
	--   /proc/epon/debug 读返回 I/O error｜/tmp/ponstatus/olt_info 为空｜
	--   ritool dump 里的 MACAddress 是本端 ONU（e0:3d:…）而非 OLT｜dmesg/logread 无任何 OLT MAC。
	--   → 改为展示等效可用的连通性证据（LLID + OAM 双向帧计数），别显示成"故障"。
	local oam_alive = epon_oam_cnt and ((tonumber(epon_oam_cnt.rx_packets) or 0)
		+ (tonumber(epon_oam_cnt.tx_packets) or 0) > 0)
	local olt_device_label = is_epon and (epon_link_down and "未连接（PON 无载波 / 光纤未接或 LOS）"
		or olt_mac and ("OLT MAC " .. olt_mac)
		or (epon_oam_cnt and not oam_alive
			and "未检测到 OAM 交互（rx 0 / tx 0：光纤未接 / 未注册 / OLT 未下发）")
		or (epon_oam_cnt and string.format(
			"OLT 已连接（LLID0，OAM rx %s / tx %s）；OLT MAC 本平台不可读（无 devmem / 抓包工具）",
			fmt_num(epon_oam_cnt.rx_packets), fmt_num(epon_oam_cnt.tx_packets)))
		or "OLT MAC 本平台不可读（无 devmem 寄存器访问）")
		or ((olt_label ~= "" and olt_label) or "N/A（未收到 ME131 OLT-G）")

	local onu_env_raw = sh("fw_printenv onu_type 2>/dev/null")
	local onu_env   = onu_env_raw:match("=([0-9a-fA-F]+)$") or onu_env_raw
	local onu_cmd   = sh("grep -o 'onu_type=[0-9a-fA-F]*' /proc/cmdline | head -1"):match("=(.*)$") or ""
	local onu_env_dec = decode_onu(onu_env)
	local onu_cmd_dec = decode_onu(onu_cmd)

	-- [2026-10-21] 注册/认证呈现按 PON 模式拆成两个自包含视图函数。
	--   原实现是一条 12 分支的 if-elseif 链：前 7 个分支全带 `is_epon and`，
	--   后 3 个才是 GPON；state_label / level 还各挂了一段 `if not is_epon` 补丁。
	--   后果：① 改一侧要在链里数序号；② EPON 的 LOID 判据与 GPON 的链路判据
	--   在同一条链里互相排队，容易串。拆开后两侧判据物理隔离，互不可见。
	--   前端 status.js 零改动 —— 它只认 summary 里的 label / value / level。
	local function epon_reg_view()
		local sl, lv, al, alv
		if pon_unconfigured then
			-- [2026-09-27 z47] LOID 未配置：不报「已注册」，明确指向"还没开户配置"。
			sl = "未注册（LOID 未配置；MPCP 仅为物理层建链）"
		elseif epon_link_down then
			sl = "未注册（PON 无载波 / 链路down）"
		elseif epon_registered then
			if fhoam_vlan or (fhoam_disc and tonumber(fhoam_disc, 16) >= 3) then
				sl = "已注册（fhoam OAM 发现完成" .. (fhoam_vlan and "，OLT 已下发业务 VLAN" or "") .. "）"
			elseif epon_dmesg:match("MPCP_INSERVICE") or epon_dmesg:match("reg_status:YES") then
				sl = "已注册（dmesg MPCP_INSERVICE" .. (epon_dmesg:match("reg_status:YES") and " / reg_status:YES" or "") .. "）"
			else
				sl = "已注册（MPCP" .. (epon_llid ~= nil and ("，LLID=" .. epon_llid) or "") .. "）"
			end
		else
			sl = "未检测到有效 LLID（MPCP 发现/注册中）"
		end
		-- [2026-09-26] 出厂状态别吓人 → [2026-09-27 z49] 用户令反转：**未填 LOID /
		--   未注册成功一律红（err）**，成功才绿（ok）。
		lv = epon_registered and "ok" or "err"
		if pon_unconfigured then
			-- [2026-09-27 z47] LOID 未配置 ⇒ 说"需先完成 MPCP 注册"是误导
			--   （MPCP 其实已由驱动自行注册）⇒ 直接指向待办动作。
			al = "未配置（LOID 未填写：请到「认证设置」填 LOID 并点「注册」）"
			alv = "err"
		elseif epon_oam_authenticated then
			if fhoam_auth then
				al = "已认证（fhoam AuthState=" .. fhoam_auth .. "，LOID 认证通过）"
			else
				al = "已认证" .. (epon_auth_status ~= nil and ("（authStatus=" .. epon_auth_status .. "）") or "（OAM 日志确认）")
			end
			alv = "ok"
		elseif not epon_registered then
			al = "尚未开始（需先完成 MPCP 注册）"
			alv = "err"
		elseif epon_oam_rejected then
			al = "认证失败或未通过（OAM 明确返回失败）"
			alv = "err"
		elseif epon_auth_status == 0 then
			-- [2026-11-25] MPCP 已注册时 authStatus=0 只说明本 OLT 未跑 LOID/OAM 认证
			--   （本线常态），不是故障 ⇒ 给 info；未注册时才是 err。
			al = "未确认认证（authStatus=0；MPCP 已注册，部分 OLT 仅要求 MPCP 注册）"
			alv = epon_registered and "info" or "err"
		elseif ui and ui.loid_validated == 1 then
			al = "已认证（UserInfoObject LoidValidated=1）"
			alv = "ok"
		elseif ui then
			-- LOID 认证没跑是本 OLT 的常态（参照机 eponok 同值且业务全通），不是故障，
			-- 因此只要 MPCP 已注册就给 info，不报 warn/err。
			al = string.format(
				"未执行 LOID 认证（LoidValidated=%d，Status=%s / Result=%s；本 OLT 仅凭 MPCP 注册开通）",
				ui.loid_validated or 0, tostring(ui.status), tostring(ui.result))
			alv = epon_registered and "info" or "err"
		else
			al = "状态未知（UserInfoObject 与 OAM 均未返回可识别的认证值）"
			alv = "info"
		end
		return sl, lv, al, alv
	end
	-- GPON / XGPON：ONU O1-O9 状态机 + OMCI/GEM 链路证据。
	--   [2026-10-21] 三项口径修正（原为混写链尾部两个分支，判据与 LOID 完全无关）：
	--   ① 去掉 `md_loid or "已配置"` 的造假 fallback —— legal_loid 为空时
	--      页面会凭空写出"LOID 已配置"四个字；
	--   ② state_inf（ponmgr/dmesg/logread 全读不到、仅凭 alloc≠1023 推断出的 O5）
	--      不得作为「已认证」依据，最多 warn；
	--   ③ 未配置 LOID 时「已认证」降级为「已注册（已被 OLT 激活）」+ warn。
	--   ★ 为什么不套 EPON 的 pon_unconfigured：z47 定案（见 onu-ctl 注册链前置检查）
	--     GPON/XGPON 走 SN/PLOAM 认证，不依赖 LOID；且本 OLT 可能按 SN 认 ONU，
	--     ONU 侧清配置不会让 OLT 忘掉开通记录 ⇒ 判"未注册"就是反向误报。
	--     故只降措辞与等级，不动事实判据（O5 + GEM 仍是"已被 OLT 激活"的硬证据）。
	local function gpon_reg_view()
		local sl, lv, al, alv
		-- [2026-10-25] ★ 与 EPON 侧口径对齐：LOID 未配置 ⇒ **不呈现为「已注册 / ok」**。
		--   事实分层（不动的部分）：O5 是驱动层被 OLT 激活的硬证据，与 LOID 无关，
		--   本 OLT 也可能按 SN 认 ONU ⇒ **不改判为「未注册」**（那才是反向误报）。
		--   动的是呈现：出厂/未开户状态下把裸 "O5" 染绿，会被读成"已经通了"。
		--   ⇒ 降 warn + 明写业务未开通，与 EPON 侧「未注册（LOID 未配置…）」指向同一待办。
		-- [2026-12-22 XGPON] 但 LOID 不是 GPON/XGPON 的认证凭证(SN/PLOAM 才是),
		--   loid00000000/全 0 占位已被 valid_loid 收紧为"未配置", 不能再据此把 O5 染 warn。
		local gpon_unconf = false
		if state_inf then
			sl = "O5 运行（推断：OMCC alloc=" .. alloc_id .. " 已分配，dmesg 不可读）"
		else
			sl = onu_state_name(state_id)
		end
		if state_id == "5" then
			lv = (alloc_id and alloc_id ~= "1023") and "ok" or "warn"
		elseif state_id then
			lv = "err"
		else
			lv = "info"
		end
		-- 链路证据：OLT 已向本 ONU 下发 GEM port（/tmp/omci.log 的 SAL_ConfigGemPort succeeded）
		-- [xg040 2026-11-30] sh() 用 2>&1, /tmp/omci.log 不存在时 grep 的 "No such file" stderr
		--   会被当成返回值 -> gem_ok 假 true -> authStat=0 仍报"GEM 已下发/ok".
		local _omci_f = fs and fs.access and fs.access("/tmp/omci.log") or nil
		local gem_ok = false
		if _omci_f then
			gem_ok = sh("grep -a -m1 'SAL_ConfigGemPort.*succeeded' /tmp/omci.log 2>/dev/null") ~= ""
		end
		-- [xg040 2026-12-23 5855F] /tmp/omci.log 是 TF omciMgr 栈产物，本平台(fhomci)不写 ⇒ 恒不存在。
		--   改以 ponmgr 运行态「OLT 已下发 GEM 条目」为证：gpon get gemport Entries≥1（本机实测 3 条）
		--   且 ONU 处于 O5；与旧判据（SAL_ConfigGemPort succeeded）同义：OLT 已配置 GEM。
		if not gem_ok and state_id == "5" and tonumber(gem_entries or "") and tonumber(gem_entries) > 0 then
			gem_ok = true
		end
		if auth_raw == "1" then
			al, alv = "已认证（authStat=1）", "ok"
		elseif auth_raw == "0" then
			-- 040/MD 链：omcicfgCmd 属 TF 栈（MD 链未跑），authStat 恒 0，不能作认证结论。
			-- 用链路证据判定：O5 + OLT 已下发 GEM（SAL_ConfigGemPort succeeded）。
			-- [2026-11-24] LOID 真源 = cfgmgr reginfo.legal_loid(经 onu-ctl auth_loid)，不再看 /tmp/loidXml.txt
			local md_loid = sh("/usr/bin/onu-ctl auth_loid 2>/dev/null | tr -d '[:space:]'") or ""
			if state_id == "5" and gem_ok then
				local who = md_loid ~= "" and ("LOID " .. md_loid) or "未配置 LOID（本 OLT 可能按 SN 认证）"
				al = "已注册（" .. who .. "，O5，GEM 已下发）"
				alv = (not state_inf) and "ok" or "warn"
			elseif state_id == "5" and not gem_ok then
				-- [xg040 2026-11-30] O5 仅证明物理层激活, GEM/OAM 无证据(authStat=0
				--   且 /tmp/omci.log 无 succeeded) -> 不报"GEM 已下发", 降为未确认.
				al = "未确认（authStat=0，O5 物理层已激活，未见 GEM 下发）"
				alv = "warn"
			else
				al, alv = "未认证（authStat=0）", "err"
			end
		elseif not find_bin("omcicfgCmd") and state_id == "5" and gem_ok then
			-- ★ 本平台没有 omcicfgCmd（TF 栈件）→ auth_raw 恒空，报"获取失败"是误导。
			--   O5 + GEM 只证明"OLT 已激活本 ONU"，不校验任何凭据 ⇒ 不叫「已认证」。
			if state_inf then
				al = "已注册（推断：O5 且 GEM 已下发；ponmgr/dmesg 不可读，非确证）"
				alv = "warn"
			else
				al = "已注册（O5 且 GEM 已下发" .. (loid_configured and ("；LOID " .. tostring(loid_now)) or "；未配置 LOID，本 OLT 可能按 SN 认 ONU") .. "）"
				alv = "ok"
			end
		else
			al = (auth_raw ~= "" and ("authStat=" .. auth_raw)) or "获取失败"
			alv = "info"
		end
		return sl, lv, al, alv
	end
	local state_label, level, auth_label, auth_level
	if is_epon then
		state_label, level, auth_label, auth_level = epon_reg_view()
	else
		state_label, level, auth_label, auth_level = gpon_reg_view()
	end

	local summary = {
		{ label = is_epon and "MPCP 注册" or "ONU 状态", value = state_label, level = level, group = "reg", wide = true },
		{ label = is_epon and "OAM 认证" or "OMCI 认证", value = auth_label, level = auth_level, group = "reg" },
		{ label = "OLT 设备", value = olt_device_label,
		  level = (is_epon and (epon_link_down or (epon_oam_cnt and not oam_alive))) and "warn"
			or ((is_epon and olt_mac or olt_vendor ~= "") and "ok" or "info"), group = "reg" },
		{ label = sys_mn and "PON 模式（bootargs onu_type 优先）" or "PON 模式（驱动 sys_xpon_mode）",
		  value = (sys_mode ~= "" and (sys_mode .. " → " .. (sys_mn and (pon_mode_mnemonics[sys_mode] or "未知") or (pon_mode_names[tonumber(sys_mode)] or "未知")))
			.. (pon_target == "" and "；未锁定（auto：按板型 / bootargs）"
				or (pon_mode_pending and ("；已锁定 " .. pon_target .. "，重启后生效")
					or ("；已锁定 " .. pon_target .. "（已生效）"))))
			or "N/A",
		  level = pon_mode_pending and "warn" or "info", group = "reg" },
		{ label = "ONU 形态（env / 本次启动）",
		  value = (onu_env_dec.form ~= "未知" and onu_env_dec.label)
			or (onu_cmd_dec.label ~= "未知" and (onu_cmd_dec.label .. "（env 未配置，依据 cmdline onu_type=" .. onu_cmd .. "）") or "未知"), level = "info", group = "reg" },
		{ label = "OMCC 分配（alloc / gemport）", value = ((alloc_id or "?") .. " / " .. (gem_id or "?")), group = "reg" },
		{ label = "OLT 下发（GEM / TCONT）", value = ((gem_entries or "?") .. " 条 / " .. tcont_entries .. " 条"
			.. (#gem_vlan.rows > 0 and "（关联见下）" or "")), group = "reg" },
		{ label = "PON 接口流量", value = "RX " .. fmt_num(pon_rx) .. " | TX " .. fmt_num(pon_tx), bars = pon_bars, group = "traffic", wide = true },
		{ label = "PON MAC 计数（" .. string.upper(pon_family) .. "）", value = mac_label,
		  level = mac_level, group = "traffic", wide = true },
		{ label = "FEC 状态", value = fec_label, level = fec_level, group = "traffic" },
		{ label = "PON 错误计数", value = pon_error_label, level = pon_error_level, group = "traffic" },
		{ label = "收光（OLT→ONU 下行）", value = (rx_pwr and (rx_pwr .. " dBm" .. rx_note) or "N/A"), level = rx_level, group = "optical" },
		{ label = "发光（ONU→OLT 上行）", value = (tx_pwr and (tx_pwr .. " dBm") or (tx_dead and "N/A（DDM 死值，读数无效——注册/业务正常即可忽略）" or "N/A")), level = tx_pwr and "ok" or "info", group = "optical" },
		{ label = "供电电压（Vcc）", value = (vcc and (vcc .. " V") or "N/A"), level = vcc and "ok" or "info", group = "optical" },
		{ label = "偏置电流（Ibias）", value = (ibias and (ibias .. " mA") or "N/A"), level = ibias and "ok" or "info", group = "optical" },
		{ label = "调制电流（Imod）", value = (imod and (imod .. " mA") or "N/A"), level = imod and "ok" or "info", group = "optical" },
		{ label = "光模块温度（Transceiver）", value = (trans_t and (trans_t .. " °C") or "N/A"), level = (trans_t and temp_level or "info"), group = "optical" },
		{ label = "BOSA 温度", value = (bosa_t and (bosa_t .. " °C") or "N/A"), level = (bosa_t and bosa_level or "info"), group = "optical" },
	}
	if is_epon then
		local filtered = {}
		for _, item in ipairs(summary) do
			if not item.label:match("^OMCC 分配") and not item.label:match("^OLT 下发") then
				filtered[#filtered + 1] = item
			end
		end
		summary = filtered
	end
	local sections = include_details and {
		is_epon and { title = "EPON MPCP 注册（只读驱动/内核证据）",
			body = (pon_unconfigured and
				"⚠ LOID 未配置：出厂/未开户状态，下列 MPCP 证据只反映驱动层，不代表业务已开通。\n\n" or "")
				.. (epon_dmesg ~= "" and ("驱动注册事件（dmesg）: " .. epon_dmesg .. "\n\n") or "")
				.. (epon_llid_out ~= "" and epon_llid_out
				or "（ponmgr、状态文件、/proc 与内核日志均无有效 LLID 输出）") }
			or sec("认证参数 (omcicfgCmd)",
				bin_probe_shell("omcicfgCmd") ..
				"if [ -n \"$c\" ]; then for k in loid loidPasswd sn vendorId equipmentId onuVersion omccVersion specVer authStat; do $c get $k; done; else echo '（本平台没有 omcicfgCmd —— 三个树都无此件，认证参数无法从它读取）'; fi; " ..
				"echo '---- PASSWORD/REG_ID 保存状态（明文） ----'; " ..
				"am=$(uci -q get network.xpon_auth.auth_method_g); [ -n \"$am\" ] || am=$(uci -q get xpon.device.auth_method_g); echo \"auth_method_g=${am:-未知}\"; " ..
				"st=$(uci -q get network.xpon_auth.xpon_sn_auth_type); [ -n \"$st\" ] || st=$(uci -q get xpon.device.xpon_sn_auth_type); echo \"xpon_sn_auth_type=${st:-未知}\"; " ..
				"rp=$(uci -q get network.xpon_auth.sn_regid_password); [ -n \"$rp\" ] || rp=$(uci -q get xpon.device.sn_regid_password); [ -n \"$rp\" ] && echo \"sn_regid_password=$rp\" || echo 'sn_regid_password=（空）'; " ..
				"echo '---- 最近严格下发日志（若使用应用按钮） ----'; sed -n '/ponmgr gpon set passwd/,$p' /tmp/xpon-auth-native.log 2>/dev/null | tail -20"),
		is_epon and { title = "OLT MAC（EPON/MPCP）",
			body = olt_mac and ("OLT MAC " .. olt_mac)
				or ("OLT MAC 未读取到。已尝试的途径（全部无果）：\n"
					.. "  - devmem 读寄存器 0x1FB66390/0x1FB66394：本平台无 devmem 命令\n"
					.. "  - /proc/epon/debug：read error (I/O error)\n"
					.. "  - /tmp/ponstatus/olt_info：为空\n"
					.. "  - ritool dump：MACAddress 是本端 ONU，不是 OLT\n"
					.. "  - tcpdump：未安装（无法从 OAM/MPCP 帧取源 MAC）\n"
					.. "  - dmesg / logread：无任何 OLT MAC 输出\n"
					.. "结论：本平台无可用 OLT MAC 数据源；改用 LLID + OAM 帧计数表征 OLT 连通性。") }
		or nil,
		sec("PON 接口",
			"ifconfig pon 2>/dev/null | head -6; ip link show pon 2>/dev/null | head -3"),
		{ title = "PON MAC / FEC 原生计数（" .. string.upper(pon_family) .. "）",
		  body = "---- FEC ----\n" .. fec_out .. "\n\n---- counters ----\n" .. mac_cnt },
		{ title = "光模块 DDM（en7572.ko /proc/lddla/debug + phy_10g.ko /proc/pon_phy）",
		  body = (diag ~= "" and diag) or "（空：/proc/lddla/debug 不存在，BOB 驱动未加载）" },
		is_epon and { title = "EPON OAM 认证（只读）",
			body = "---- /configs/webini/UserInfoObject（cfgmgr 权威源）----\n"
				.. (sh("cat /configs/webini/UserInfoObject 2>/dev/null | tail -6") ~= ""
					and sh("cat /configs/webini/UserInfoObject 2>/dev/null | tail -6") or "（不存在）")
				.. "\n\n---- oamcfgCmd get authStatus ----\n" .. (epon_auth_out ~= "" and epon_auth_out or "（无输出）")
				.. "\n\n---- 原厂状态文件（若存在） ----\n" .. (epon_status_file ~= "" and epon_status_file or "（不存在）")
				.. "\n\n---- OAM 最近日志 ----\n" .. (epon_oam_log ~= "" and epon_oam_log or "（无输出）") }
			or { title = "OMCC / GEM / TCONT",
				body = omcc_out .. "\n" .. gemport_out .. "\n" .. tcont_out },
		is_epon and { title = "GEM 映射", body = "EPON/OAM 模式不使用 GPON GEM 映射。" }
			or { title = "GEM 上行映射", body = map_up },
		is_epon and { title = "GEM 下行映射", body = "EPON/OAM 模式不使用 GPON GEM 映射。" }
			or { title = "GEM 下行映射", body = map_down },
		is_epon and { title = "GEM 队列映射", body = "EPON/OAM 模式不使用 GPON GEM 映射。" }
			or { title = "GEM 队列映射", body = map_queue },
		ksec("PON VLAN 规则",
			bin_probe_shell("ponvlancmd") ..
			"if [ -n \"$c\" ]; then for i in 1 2 3 4; do $c showrule $i; done; else echo '（未找到 ponvlancmd）'; fi"),
		sec("LED 状态",
			"for d in /sys/class/leds/*/brightness; do echo $d=$(cat $d 2>/dev/null); done"),
		sec("接口状态",
			"ifstatus wan 2>/dev/null | head -c 600; echo; ip addr show 2>/dev/null | grep -E '^[0-9]+:|inet ' | head -40"),
		{ title = "最近 PON 状态变化 (ponTime)",
		  body = pt_tail },
		sec("BBF247 标志",
			"for f in /proc/xgpon/bbf247Flag /proc/gpon/bbf247Flag; do [ -e $f ] && echo $f=$(cat $f 2>/dev/null); done"),
		sec("PON 模式",
			bin_probe_shell("ritool") ..
			"echo -n 'flash(ritool): '; if [ -n \"$c\" ]; then LD_LIBRARY_PATH=" .. VLIB ..
			" $c getsysponmode 2>/dev/null || echo N/A; else echo 'N/A(未找到 ritool)'; fi; " ..
			"echo -n 'sys_xpon_mode: '; cat /proc/tc3162/sys_xpon_mode 2>/dev/null || echo N/A; lsmod 2>/dev/null | awk '$1 ~ /^xpon/ {print $1}' | tr '\\n' ' '"),
		sec("组播登记快照 (xpon-mvlan-snap.sh)",
			"cat /tmp/xpon-mvlan-act.txt 2>/dev/null || echo '未生成：开机/添加组播后由后台刷新'"),
		sec("OMCI 运行文件 (/tmp/ponstatus)",
			"for f in olt_info me84_tag_info me171_tag_info omci_trap_event error_cnts xpon_mode; do if [ -e /tmp/ponstatus/$f ]; then echo '--- ' $f; cat /tmp/ponstatus/$f 2>/dev/null; fi; done"),
	} or {}

	return {
		summary = summary,
		summary_groups = {
			{ id = "reg", name = "注册与链路（ONU 状态 / 认证 / OLT / 模式）" },
			{ id = "optical", name = "光模块 DDM（收光 / 发光 / 供电 / 温度）" },
			{ id = "traffic", name = "接口流量（PON 收发）" },
		},
		sections = sections,
		gem_vlan = gem_vlan,
	}
end

local M = {
	collect_status = collect_status,
	encode_json    = encode_json,
}
return M
