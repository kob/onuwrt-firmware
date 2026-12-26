-- lib_factory.lua — 5855F / XG040G 原厂参数公共库（RI / factory_conf / BOSA bob.conf / bosa table）
--
-- 2026-12-20  factory 页重做：xg040g 原厂备份（bosa.bin=mtd6 / ri.bin=mtd7）转换给本系统
--   （5855F 栈：身份模型 = /fhdata/factory_conf；BOSA = /vendorroot/usr/etc/lddla/bob.conf
--    + /fhdata/table；驱动 en7572.ko 启动时读 /etc/lddla/bob.conf，chroot 根=/vendorroot）
--   **不写 flash**，只解析备份文件 → 落模型文件（重启后生效）。
--
-- 用法: 被 /usr/script/factory_*.sh 与 /usr/libexec/rpcd/luci.onu 通过 dofile 加载。
--   纯 Lua 5.1（不依赖 bit 库 / strtonum；CRC32 用 nibble 异或表 + 算术实现）。

local M = {}

----------------------------------------------------------------------
-- 路径
----------------------------------------------------------------------
M.P = {
	conf       = "/fhdata/factory_conf",              -- 身份真源（libfhsysmgr/cfgmgr 读）
	conf_bak   = "/fhbak/factory_conf_bak",           -- factory_conf 备份目录
	ri         = "/fhdata/ri.bin",                    -- RI 记录文件（mtd7 备份）
	ri_bak     = "/fhbak/ri_bak",                     -- ri 备份目录
	bob        = "/vendorroot/usr/etc/lddla/bob.conf",-- 驱动读点真文件（chroot 内 /etc/lddla）
	bob_host   = "/etc/lddla/bob.conf",               -- 宿主视角路径（软链，可能悬空）
	bob_bak    = "/fhbak/bosa_backups",               -- bob.conf / bosa.bin / table 备份目录
	table      = "/fhdata/table",                     -- 标定表（2048B，头 fiberhomebdbob）
	table_bak  = "/fhbak/bosa_backups",
	bosa_calib = "/fhdata/bosa_calib.bin",            -- 可选：原厂 bosa 标定原样落地（本实现不主动写）
	seed_bob   = "/opt/vendor/6.6/bosa/xg040_bob_512.bin",
	seed_ri    = "/opt/vendor/6.6/bosa/xg040_ri_512.bin",
	up_bosa    = "/etc/luci-uploads/bosa.bin",
	up_ri      = "/etc/luci-uploads/ri.bin",
	log_bosa   = "/tmp/onu_bosa.log",
	log_ri     = "/tmp/onu_ri.log",
	ko         = "/lib/modules/en7572.ko",
}

----------------------------------------------------------------------
-- 基础工具
----------------------------------------------------------------------
function M.sq(s)
	return "'" .. (tostring(s):gsub("'", "'\\''")) .. "'"
end

function M.exists(path)
	local f = io.open(path, "rb")
	if f then f:close(); return true end
	return false
end

function M.readfile(path)
	local f = io.open(path, "rb")
	if not f then return nil end
	local d = f:read("*a")
	f:close()
	return d
end

function M.run(cmd)
	local p = io.popen(cmd .. " 2>/dev/null", "r")
	if not p then return "" end
	local out = p:read("*a") or ""
	p:close()
	return (out:gsub("[\r\n]+$", ""))
end

function M.mkdir(dir)
	if not dir or dir == "" then return false end
	os.execute("mkdir -p " .. M.sq(dir) .. " 2>/dev/null")
	return true
end

-- 原子写：同目录 .new → rename；可选 chmod/chown
function M.writefile(path, data, opts)
	opts = opts or {}
	local tmp = path .. ".new"
	local f, err = io.open(tmp, "wb")
	if not f then return nil, "无法写临时文件 " .. tmp .. ": " .. tostring(err) end
	local ok, werr = f:write(data)
	f:close()
	if not ok then os.remove(tmp); return nil, "写入失败: " .. tostring(werr) end
	if opts.mode then os.execute("chmod " .. opts.mode .. " " .. M.sq(tmp) .. " 2>/dev/null") end
	if opts.chown then os.execute("chown " .. opts.chown .. " " .. M.sq(tmp) .. " 2>/dev/null") end
	local ok2, rerr = os.rename(tmp, path)
	if not ok2 then os.remove(tmp); return nil, "替换失败 " .. path .. ": " .. tostring(rerr) end
	return true
end

function M.md5(path)
	local h = M.run("md5sum " .. M.sq(path))
	return (h:match("^(%x+)") or "")
end

function M.stamp()
	return os.date("%Y%m%d_%H%M%S")
end

-- 目录内保留最近 keep 个条目（按 mtime 新→旧），多出的删除；只对备份目录使用
function M.prune(dir, keep)
	keep = keep or 5
	local ls = M.run("ls -1t " .. M.sq(dir))
	local n = 0
	for line in ls:gmatch("[^\r\n]+") do
		local name = line:match("^%s*(.-)%s*$")
		if name ~= "" then
			n = n + 1
			if n > keep then os.remove(dir .. "/" .. name) end
		end
	end
end

-- 备份一个现存文件到 dir/<base>.<stamp>（保留 keep 份）；返回备份路径或 nil
function M.backup_file(path, dir, base, keep)
	local data = M.readfile(path)
	if not data then return nil end
	M.mkdir(dir)
	local stamp = M.stamp()
	local target = dir .. "/" .. base .. "." .. stamp
	local n = 1
	while M.exists(target) do n = n + 1; target = dir .. "/" .. base .. "." .. stamp .. "_" .. n end
	local ok = M.writefile(target, data, { mode = "644" })
	if not ok then return nil end
	M.prune(dir, keep or 5)
	return target
end

-- 数值格式：8 位大写 hex（宽字节拆分，避免大数 %X 的平台差异）
function M.hex8(n)
	n = n % 4294967296
	local t = {}
	for i = 4, 1, -1 do
		local byte = math.floor(n % 256)
		t[i] = string.format("%02X", byte)
		n = math.floor((n - byte) / 256)
	end
	return table.concat(t)
end

function M.hexdump(data)
	local t = {}
	for i = 1, #data do t[#t + 1] = string.format("%02x", data:byte(i)) end
	return table.concat(t)
end

function M.le32(s, off)
	return string.byte(s, off + 1) + string.byte(s, off + 2) * 256
		+ string.byte(s, off + 3) * 65536 + string.byte(s, off + 4) * 16777216
end

function M.pack_le32(n)
	n = math.floor(n or 0) % 4294967296
	local t = {}
	for i = 1, 4 do
		local b = math.floor(n % 256)
		t[i] = string.char(b)
		n = math.floor((n - b) / 256)
	end
	return table.concat(t)
end

function M.trim(s)
	return (tostring(s or ""):match("^%s*(.-)%s*$"))
end

function M.norm_mac(s)
	local h = tostring(s or ""):gsub("[^0-9a-fA-F]", ""):lower()
	if #h ~= 12 or not h:match("^[0-9a-f]+$") then return nil end
	return (h:gsub("(..)", "%1:"):gsub(":$", "")), h
end

-- MAC + n（48 位，小写冒号格式）
function M.mac_at(mac, n)
	local hex = tostring(mac or ""):gsub(":", "")
	if #hex ~= 12 then return nil end
	local d = {}
	for i = 1, 12 do
		local v = tonumber(hex:sub(i, i), 16)
		if not v then return nil end
		d[i] = v
	end
	local carry = n or 0
	for i = 12, 1, -1 do
		local x = d[i] + carry
		d[i] = x % 16
		carry = math.floor(x / 16)
	end
	local t = {}
	for i = 1, 12 do t[i] = string.format("%x", d[i]) end
	return (table.concat(t):gsub("(..)", "%1:"):gsub(":$", ""))
end

----------------------------------------------------------------------
-- CRC32（反射 poly 0xEDB88320, init 0, xorout 0xFFFFFFFF）
-- 只用 nibble 异或表 + 算术，适用于 Lua 5.1/5.3/5.4（无 bit 库依赖）
----------------------------------------------------------------------
local X4
local function nibble_xor(a, b)
	if not X4 then
		X4 = {}
		for x = 0, 15 do
			for y = 0, 15 do
				local r, bit, p, q = 0, 1, x, y
				for _ = 1, 4 do
					local xa, xb = p % 2, q % 2
					if xa ~= xb then r = r + bit end
					p = (p - xa) / 2
					q = (q - xb) / 2
					bit = bit * 2
				end
				X4[x * 16 + y] = r
			end
		end
	end
	return X4[a * 16 + b]
end

local function bxor(a, b)
	local r, bit = 0, 1
	for _ = 1, 8 do
		local xa, xb = a % 16, b % 16
		r = r + nibble_xor(xa, xb) * bit
		a = (a - xa) / 16
		b = (b - xb) / 16
		bit = bit * 16
	end
	return r
end

function M.crc32(data, init, xorout)
	local crc = init or 0
	for i = 1, #data do
		crc = bxor(crc, data:byte(i))
		for _ = 1, 8 do
			if crc % 2 == 1 then
				crc = bxor((crc - 1) / 2, 0xEDB88320)
			else
				crc = crc / 2
			end
		end
	end
	return bxor(crc, xorout or 0xFFFFFFFF)
end

----------------------------------------------------------------------
-- RI 格式（mtd7 备份前 512B；偏移已与种子/真机备份逐字节核对）
----------------------------------------------------------------------
M.RI_LAYOUT = {
	{ "Format",      0,   2, "asc" },
	{ "MfrID",       2,   4, "asc" },
	{ "FactoryCode", 6,   2, "asc" },
	{ "HwVer",       8,  12, "asc" },
	{ "ICS",        20,   2, "asc" },
	{ "YPSer",      22,  16, "asc" },
	{ "CleiCode",   38,  10, "asc" },
	{ "Mnem1",      48,   8, "asc" },
	{ "ProgDate",   56,   6, "asc" },
	{ "MAC",        62,   6, "mac" },
	{ "Mnem2",      74,   2, "asc" },
	{ "G984",       88,   4, "hex" },
	{ "BoardID",   298,  12, "asc" },
}

-- 显示序（gen_ri_conf --dry-run / factory_ident get）
M.RI_FIELD_ORDER = {
	{ "Format", "Format" },
	{ "MfrID", "MfrID" },
	{ "FactoryCode", "FactoryCode" },
	{ "HwVer", "HardwareVer" },
	{ "ICS", "ICS" },
	{ "YPSer", "YPSerialNum" },
	{ "CleiCode", "CleiCode" },
	{ "Mnem1", "Mnem1" },
	{ "Mnem2", "Mnem2" },
	{ "ProgDate", "ProgDate" },
	{ "MAC", "MACAddress" },
	{ "G984", "G984Serial" },
	{ "BoardID", "BoardID" },
}

function M.parse_ri(data)
	if type(data) ~= "string" or #data < 512 then
		return nil, "ri.bin 少于 512 字节（mtd7 至少 512B）"
	end
	local f = {}
	for _, fld in ipairs(M.RI_LAYOUT) do
		local name, off, len, kind = fld[1], fld[2], fld[3], fld[4]
		local raw = data:sub(off + 1, off + len)
		if kind == "asc" then
			f[name] = raw
		elseif kind == "hex" then
			f[name] = M.hexdump(raw)
		elseif kind == "mac" then
			local t = {}
			for i = 1, #raw do t[#t + 1] = string.format("%02x", raw:byte(i)) end
			f[name] = table.concat(t, ":")
		end
	end
	f.Mnemonic = tostring(f.Mnem1 or "") .. tostring(f.Mnem2 or "")
	local g984 = tostring(f.G984 or ""):lower()
	if not g984:match("^[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]$") then
		return nil, "G984Serial='" .. tostring(f.G984) .. "' 不是 8 位 hex，ri.bin 结构不符"
	end
	if not tostring(f.MAC or ""):match("^%x%x:%x%x:%x%x:%x%x:%x%x:%x%x$") then
		return nil, "MACAddress='" .. tostring(f.MAC) .. "' 不是合法 MAC，ri.bin 结构不符"
	end
	if #tostring(f.MfrID or "") ~= 4 then
		return nil, "MfrID='" .. tostring(f.MfrID) .. "' 不是 4 位"
	end
	f.G984 = g984
	local yp = (tostring(f.YPSer or ""):gsub("^%s+", ""))
	f.YPSerTrim = yp
	f.YPSerMatch = (yp == (tostring(f.MfrID) .. g984):upper())
	f.gpon_sn = (tostring(f.MfrID) .. g984):lower()
	f.epon_sn = (tostring(f.MfrID) .. g984):upper()
	return f
end

-- 用 changes={mfr=,g984=,mac=} 修补 512B RI 记录的对应字节（其余保留）
function M.patch_ri(data, changes)
	if type(data) ~= "string" or #data < 512 then return nil, "RI 数据不足 512B" end
	changes = changes or {}
	local out = data
	local mfr = changes.mfr or data:sub(3, 6)
	local g984 = changes.g984 or M.hexdump(data:sub(89, 92))
	local mac = changes.mac or data:sub(63, 68)
	local machex = tostring(mac):gsub(":", "")
	if #mfr ~= 4 then return nil, "mfr 非 4 位" end
	if #g984 ~= 8 or not g984:match("^[0-9a-fA-F]+$") then return nil, "g984 非 8 位 hex" end
	if #machex ~= 12 or not machex:match("^[0-9a-fA-F]+$") then return nil, "mac 非法" end
	local g984b = {}
	for i = 1, 4 do g984b[i] = string.char(tonumber(g984:sub(i * 2 - 1, i * 2), 16)) end
	local macb = {}
	for i = 1, 6 do macb[i] = string.char(tonumber(machex:sub(i * 2 - 1, i * 2), 16)) end
	out = out:sub(1, 2) .. mfr:sub(1, 4) .. out:sub(7) -- MfrID @2 (4B)
	out = out:sub(1, 22) .. ("    " .. mfr:sub(1, 4) .. g984:upper()) .. out:sub(39) -- YPSer @22 (16B)
	out = out:sub(1, 62) .. table.concat(macb) .. out:sub(69) -- MAC @62 (6B)
	out = out:sub(1, 88) .. table.concat(g984b) .. out:sub(93) -- G984 @88 (4B)
	return out
end

----------------------------------------------------------------------
-- factory_conf（config key 'K' / option value 'V' / option encryflag '0'）
----------------------------------------------------------------------
function M.parse_conf_blocks(text)
	text = tostring(text or "")
	local starts, init = {}, 1
	while true do
		local s, e = text:find("config key '", init, true)
		if not s then break end
		local q = text:find("'", e + 1, true)
		if not q then break end
		starts[#starts + 1] = { name = text:sub(e + 1, q - 1), s = s }
		init = q + 1
	end
	local blocks = {}
	for i, st in ipairs(starts) do
		blocks[#blocks + 1] = {
			name = st.name,
			s = st.s,
			e = (starts[i + 1] and (starts[i + 1].s - 1)) or #text,
		}
	end
	return blocks
end

local function block_value(text, blk)
	local body = text:sub(blk.s, blk.e)
	local vs = body:find("option value '", 1, true)
	if not vs then return nil end
	local q = body:find("'", vs + 14, true)
	if not q then return nil end
	return body:sub(vs + 14, q - 1)
end

function M.parse_conf(text)
	local keys, order = {}, {}
	for _, blk in ipairs(M.parse_conf_blocks(text)) do
		local v = block_value(text, blk)
		if v == nil then v = "" end
		order[#order + 1] = blk.name
		keys[blk.name] = v
	end
	return keys, order
end

function M.load_conf(path)
	path = path or M.P.conf
	local text = M.readfile(path)
	if not text then return nil, nil, nil, "无法读取 " .. path end
	local keys, order = M.parse_conf(text)
	return text, keys, order
end

function M.get_conf(key, path)
	local _, keys = M.load_conf(path)
	return keys and keys[key] or nil
end

-- 设置单个键（找到则原位替换 option value；没有则追加新块），返回 new_text, change
function M.set_conf_raw(text, k, v)
	k = tostring(k or "")
	v = tostring(v or "")
	if k == "" or not k:match("^[%w_%.%-]+$") then return nil, "键名非法: " .. k end
	if v:find("'", 1, true) or v:find("\n", 1, true) or v:find("\r", 1, true) then
		return nil, "值不能包含单引号或换行: " .. k
	end
	for _, blk in ipairs(M.parse_conf_blocks(text)) do
		if blk.name == k then
			local body = text:sub(blk.s, blk.e)
			local vs = body:find("option value '", 1, true)
			if vs then
				local q = body:find("'", vs + 14, true)
				if q then
					local old = body:sub(vs + 14, q - 1)
					if old == v then return text, nil end
					local newbody = body:sub(1, vs + 13) .. v .. body:sub(q)
					return text:sub(1, blk.s - 1) .. newbody .. text:sub(blk.e + 1),
						{ k = k, old = old, new = v, added = false }
				end
			end
			-- 块内无 value 行：在 config 行后插入
			local nl = body:find("\n", 1, true) or #body
			local newbody = body:sub(1, nl) .. "\n\toption value '" .. v .. "'" .. body:sub(nl + 1)
			return text:sub(1, blk.s - 1) .. newbody .. text:sub(blk.e + 1),
				{ k = k, old = "", new = v, added = true }
		end
	end
	local sep = (text:sub(-1) == "\n") and "" or "\n"
	local add = sep .. "\nconfig key '" .. k .. "'\n\toption encryflag '0'\n\toption value '" .. v .. "'\n"
	return text .. add, { k = k, old = nil, new = v, added = true }
end

-- 合并多组 {k,v}，返回 new_text, changed_list
function M.merge_conf_text(text, pairs)
	local changed = {}
	for _, p in ipairs(pairs or {}) do
		local nt, ch = M.set_conf_raw(text, p[1] or p.k, p[2] or p.v)
		if not nt then return nil, ch end
		text = nt
		if ch then changed[#changed + 1] = ch end
	end
	return text, changed
end

-- 应用按键修改到 factory_conf（备份 + 原子写 664 1000:1000）
function M.apply_conf_updates(pairs, opts)
	opts = opts or {}
	local path = opts.path or M.P.conf
	local old = M.readfile(path)
	if not old then return nil, "无法读取 " .. path .. "（/fhdata 未挂载？）" end
	local new, changed = M.merge_conf_text(old, pairs)
	if not new then return nil, changed end
	if #changed == 0 then
		return true, { changed = {}, new = new, text = new, backup = nil, path = path }
	end
	local bak = nil
	if opts.backup ~= false then
		bak = M.backup_file(path, opts.backup_dir or M.P.conf_bak, "factory_conf", opts.keep or 5)
	end
	local ok, err = M.writefile(path, new, { mode = "664", chown = "1000:1000" })
	if not ok then return nil, err end
	return true, { changed = changed, new = new, text = new, backup = bak, path = path }
end

-- 全新模板（用户确认覆盖式转换不再用：仅在 factory_conf 缺失时兜底；默认值同 V5-4）
function M.conf_template(mfr, g984, mac)
	mac = mac or "02:00:00:00:00:01"
	g984 = tostring(g984 or "00000000"):lower()
	local macn = M.norm_mac(mac)
	if not macn then return nil end
	local oui = macn:gsub(":", ""):sub(1, 6):upper()
	local f = {
		mfr = mfr or "NBEL",
		g984 = g984,
		mac = macn,
		serial = (mfr or "NBEL") .. g984:upper(),
		gponsn = string.upper((mfr or "NBEL"):gsub(".", function(c) return string.format("%02x", c:byte()) end)) .. g984:upper(),
	}
	local function blk(k, v)
		return "config key '" .. k .. "'\n\toption value '" .. v .. "'\n\toption encryflag '0'\n\n"
	end
	local parts = {}
	local function add(k, v) parts[#parts + 1] = blk(k, tostring(v)) end
	local function addmac(k, n) add(k, M.mac_at(f.mac, n)) end
	add("UserPasswd", "12345")
	add("ManufacturerOUI", oui)
	add("SerialNumber", f.serial)
	add("SSID_2G", "ChinaNet-10gpon2g1")
	add("PreSharedKey_2G", "12345678")
	add("SSID_5G", "ChinaNet-10gpon5g1")
	add("PreSharedKey_5G", "12345678")
	for i = 1, 4 do
		add("SSID" .. i, "ChinaNet-10gpon2g" .. i)
		add("PreSharedKey" .. i, "12345678")
		add("BeaconType" .. i, "WPA/WPA2")
	end
	for i = 1, 4 do
		add("SSID5_" .. i, "ChinaNet-10gpon5g" .. i)
		add("PreSharedKey5_" .. i, "12345678")
		add("BeaconType5_" .. i, "UCI_NULL")
	end
	add("APMAC_1", f.mac)
	add("APMAC_2", f.mac)
	add("macnum", "12")
	add("brmac", f.mac)
	addmac("internetmac", 1)
	addmac("tr069mac", 2)
	addmac("voipmac", 3)
	addmac("priprotocolmac", 4)
	add("GponSN", f.gponsn)
	add("GPONPassWord", "0000000000000000")
	add("VendorCode", f.mfr)
	add("pon_mode", "4")
	add("Apei", "123451234512345")
	return "\n" .. table.concat(parts)
end

----------------------------------------------------------------------
-- BOSA：bob.conf（512B en7572 标定页）与 table（2048B fiberhomebdbob 标定表）
----------------------------------------------------------------------
function M.bob_path()
	if M.exists("/vendorroot/usr/etc/lddla") then return M.P.bob end
	return M.P.bob_host
end

function M.bob_info(path)
	path = path or M.bob_path()
	local d = M.readfile(path)
	if not d then return nil end
	local info = { path = path, size = #d, md5 = M.md5(path) }
	info.all_ff = true
	for i = 1, #d do
		if d:byte(i) ~= 255 then info.all_ff = false; break end
	end
	local function asc(b) return (b:gsub("[^\32-\126]", "?")) end
	local a0 = d:sub(0x15, 0x1a)
	local pn = d:sub(0x29, 0x2e)
	info.a0 = asc(a0):gsub("%s+$", "")
	info.pn = asc(pn):gsub("%s+$", "")
	info.en7572 = (info.pn:find("EN7572", 1, true) ~= nil)
	info.size_ok = (#d == 512)
	return info
end

function M.table_info(path)
	path = path or M.P.table
	local d = M.readfile(path)
	if not d then return { ok = false, exists = false, err = "文件不存在: " .. path, path = path } end
	local info = { exists = true, size = #d, path = path, md5 = M.md5(path) }
	if #d ~= 2048 then info.err = "大小 " .. #d .. " 字节（应为 2048）"; return info end
	local magic = d:sub(1, 14)
	info.magic = magic
	if magic ~= "fiberhomebdbob" then info.err = "magic 不符 ('" .. magic .. "')"; return info end
	info.stamp = d:sub(17, 28)
	info.len = M.le32(d, 0x70)
	info.data_crc = M.le32(d, 0x74)
	info.len2 = M.le32(d, 0x78)
	info.hdr_crc = M.le32(d, 0x7c)
	info.data_crc_calc = M.crc32(d:sub(0x81, 0x800))
	info.hdr_crc_calc = M.crc32(d:sub(1, 0x70) .. d:sub(0x71, 0x7c))
	info.data_crc_ok = (info.data_crc_calc == info.data_crc)
	info.hdr_crc_ok = (info.hdr_crc_calc == info.hdr_crc)
	info.ok = info.data_crc_ok and info.hdr_crc_ok and info.len == 1920 and info.len2 == 128
	if not info.ok then
		local e = {}
		if not info.data_crc_ok then e[#e + 1] = "data CRC 不符" end
		if not info.hdr_crc_ok then e[#e + 1] = "hdr CRC 不符" end
		if info.len ~= 1920 or info.len2 ~= 128 then e[#e + 1] = string.format("长度字段异常(%d/%d)", info.len, info.len2) end
		info.err = table.concat(e, "，")
	end
	return info
end

-- 由 512B bob 页 + 现有 2048B table 生成新 table（见 gen_bosa_table.sh 说明）
--   data[0x80:0x800] = base[0x80:0x94](20) + seed[0x14:0x200](492) + base[0x280:0x800](1408)
--   header: base[0:0x10] + stamp(12) + base[0x1c:0x70]；[0x70] le32(1920)+le32(data_crc)+le32(128)
--   [0x7c] le32(hdr_crc=CRC32(head112+meta12))
function M.table_build(seed, base, stamp)
	if type(seed) ~= "string" or #seed ~= 512 then return nil, "seed 需 512 字节（当前 " .. tostring(seed and #seed or 0) .. "）" end
	if type(base) ~= "string" or #base ~= 2048 then return nil, "base 需 2048 字节（当前 " .. tostring(base and #base or 0) .. "）" end
	if base:sub(1, 14) ~= "fiberhomebdbob" then return nil, "base magic 不符（非 fiberhomebdbob）" end
	local data = base:sub(0x81, 0x94) .. seed:sub(0x15, 0x200) .. base:sub(0x281, 0x800)
	if #data ~= 1920 then return nil, "数据拼装长度异常 " .. #data end
	local dcrc = M.crc32(data)
	stamp = stamp or os.date("%Y%m%d%H%M")
	if #tostring(stamp) ~= 12 then return nil, "stamp 需 12 位 YYYYMMDDHHMM" end
	stamp = tostring(stamp)
	local head = base:sub(1, 16) .. stamp .. base:sub(29, 112)
	if #head ~= 112 then return nil, "头长度异常 " .. #head end
	local meta = M.pack_le32(1920) .. M.pack_le32(dcrc) .. M.pack_le32(128)
	local hcrc = M.crc32(head .. meta)
	local out = head .. meta .. M.pack_le32(hcrc) .. data
	if #out ~= 2048 then return nil, "输出长度异常 " .. #out end
	return out, { data_crc = dcrc, hdr_crc = hcrc, stamp = stamp }
end

-- 用 bob 页重建 table 并落盘（备份旧表到 /fhbak/bosa_backups/table.prev_<stamp>）
function M.table_regen(bob_page, opts)
	opts = opts or {}
	local base = M.readfile(opts.base or M.P.table)
	if not base then
		return nil, "现有 " .. (opts.base or M.P.table) .. " 不存在（首启种子缺失，无法重建 table）"
	end
	local out, info = M.table_build(bob_page, base, opts.stamp)
	if not out then return nil, info end
	local bak = nil
	if opts.apply then
		bak = M.backup_file(opts.path or M.P.table, opts.backup_dir or M.P.table_bak, "table.prev", opts.keep or 5)
		local ok, err = M.writefile(opts.path or M.P.table, out, { mode = "664", chown = "1000:1000" })
		if not ok then return nil, err end
		info.bak = bak
		info.out = out
	end
	info.applied = opts.apply and true or false
	return info, nil
end

----------------------------------------------------------------------
-- 身份（factory_conf 身份键）派生
----------------------------------------------------------------------
M.CONF_IDENTITY_KEYS = {
	"VendorCode", "vendor_id", "ManufacturerOUI", "SerialNumber", "GponSN",
	"brmac", "APMAC_1", "APMAC_2", "internetmac", "tr069mac", "voipmac", "priprotocolmac",
}

-- 由 factory_conf 键表推出 identity（优先 conf，缺则 nil）
function M.ident_from_conf(keys)
	if not keys then return nil end
	local mfr = keys.VendorCode or ""
	local gponsn = keys.GponSN or ""
	local g984 = ""
	if gponsn:match("^[0-9A-Fa-f]+$") and #gponsn == 16 then
		g984 = gponsn:sub(9, 16):upper()
	else
		local sn = keys.SerialNumber or ""
		if #sn == 12 then g984 = sn:sub(5, 12):upper() end
	end
	local mac = keys.brmac or ""
	local macn = M.norm_mac(mac)
	if #mfr ~= 4 or #g984 ~= 8 or not g984:match("^[0-9A-F]+$") then return nil end
	local oui = keys.ManufacturerOUI or ""
	if oui == "" and macn then oui = macn:gsub(":", ""):sub(1, 6):upper() end
	return {
		MfrID = mfr,
		G984Serial = g984:lower(),
		SerialNumber = keys.SerialNumber or (mfr .. g984),
		MACAddress = macn or mac,
		ManufacturerOUI = oui,
		GponSN = gponsn,
		OnuMode = keys.pon_mode or "",
	}
end

-- 由 identity 生成应写入 factory_conf 的键值对（用于 ri/factory_conf 合并）
--   fields = { mfr=, g984=(8hex), mac=(冒号小写) }
function M.identity_pairs(fields)
	local mfr = fields.mfr
	local g984 = fields.g984
	local mac = fields.mac
	local pairs = {}
	if mfr and #mfr == 4 then
		local mc = mac or ""
		if mc == "" then return nil, "缺少 mac" end
		if #mac ~= 17 or not mac:match("^%x%x:%x%x:%x%x:%x%x:%x%x:%x%x$") then return nil, "mac 非法" end
		local gzh = g984:upper()
		pairs[#pairs + 1] = { "ManufacturerOUI", mac:gsub(":", ""):sub(1, 6):upper() }
		pairs[#pairs + 1] = { "SerialNumber", mfr .. gzh }
		pairs[#pairs + 1] = { "GponSN", string.upper(mfr:gsub(".", function(c) return string.format("%02x", c:byte()) end)) .. gzh }
		pairs[#pairs + 1] = { "VendorCode", mfr }
		pairs[#pairs + 1] = { "vendor_id", mfr }
		pairs[#pairs + 1] = { "APMAC_1", mac }
		pairs[#pairs + 1] = { "APMAC_2", mac }
		pairs[#pairs + 1] = { "brmac", mac }
		pairs[#pairs + 1] = { "base_mac", mac }
		pairs[#pairs + 1] = { "ponmac", mac }
		pairs[#pairs + 1] = { "internetmac", M.mac_at(mac, 1) }
		pairs[#pairs + 1] = { "tr069mac", M.mac_at(mac, 2) }
		pairs[#pairs + 1] = { "voipmac", M.mac_at(mac, 3) }
		pairs[#pairs + 1] = { "priprotocolmac", M.mac_at(mac, 4) }
	end
	return pairs
end

return M
