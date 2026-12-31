#!/bin/bash
# smoke-check.sh — CI 最小回归冒烟：验证 LAN IP / DHCPv4 / DNS / RA 权威模型关键不变量
# 用法：
#   bash scripts/test/smoke-check.sh [rootfs_dir]
# 默认检查 out/rootfs；任一 FAIL 即退出 1，阻止把坏固件发布为 Release。
set -u
FW=$(cd "$(dirname "$0")/../.." && pwd)
R=${1:-$FW/out/rootfs}
[ -d "$R" ] || { echo "SMOKE FAIL: rootfs 不存在: $R"; exit 1; }
R=$(cd "$R" && pwd)

fail=0; pass=0; warn=0
ok()   { pass=$((pass+1)); echo "  OK   $1"; }
bad()  { fail=$((fail+1)); echo "  FAIL $1"; }
warn() { warn=$((warn+1)); echo "  WARN $1"; }
has()  { [ -e "$R/$1" ]; }
executable() { [ -x "$R/$1" ]; }
grepq() { grep -q "$2" "$R/$1" 2>/dev/null; }
grepv() { ! grep -q "$2" "$R/$1" 2>/dev/null; }

echo "=== smoke-check: $R ==="

# 1) LAN 权威模型：UCI network.lan 绑定 br0（桥成员留给原厂 lancc），LAN IPv4 由 netifd/UCI 管理
grepq etc/config/network "option device 'br0'" && grepq etc/config/network "option proto 'static'" \
  && ok "network.lan device=br0 proto=static" || bad "network.lan 未绑定 br0/static"
has etc/init.d/onu-lanbridge && grepq etc/init.d/onu-lanbridge 'onu-lan-sync' \
  && ok "onu-lanbridge 调用 onu-lan-sync" || bad "onu-lanbridge 缺少 onu-lan-sync"
executable usr/bin/onu-lan-sync && ok "onu-lan-sync 可执行" || bad "onu-lan-sync 缺失/不可执行"
has etc/hotplug.d/iface/99-onu-lan-sync && ok "ifup lan 热插拔校正脚本就位" || bad "99-onu-lan-sync 缺失"
has etc/init.d/onu-lan-fallback && bad "遗留 onu-lan-fallback 会自建 br-lan 192.168.1.1" \
  || ok "无遗留 onu-lan-fallback"
if ls "$R"/etc/rc.d/S*onu-lan-fallback >/dev/null 2>&1; then
  bad "rc.d 存在 S*onu-lan-fallback"
else
  ok "rc.d 无 S*onu-lan-fallback"
fi

# 2) DHCPv4/DNS 归 dnsmasq，DHCPv6/RA 归 odhcpd
grepq etc/config/dhcp "config dhcp 'lan'" && grepq etc/config/dhcp "option dhcpv4 'server'" \
  && grepq etc/config/dhcp "option ra 'server'" && grepq etc/config/dhcp "option maindhcp '0'" \
  && ok "dhcp lan: dnsmasq DHCPv4 + odhcpd RA" || bad "/etc/config/dhcp 缺少 lan DHCPv4/RA 配置"
has etc/init.d/dnsmasq && has etc/init.d/odhcpd && executable usr/sbin/odhcpd \
  && ok "dnsmasq/odhcpd 服务脚本与二进制就位" || bad "dnsmasq/odhcpd 缺失"
ls "$R"/etc/rc.d/S*dnsmasq >/dev/null 2>&1 && ok "rc.d 有 dnsmasq 启动链" || bad "rc.d 缺 dnsmasq 启动链"
ls "$R"/etc/rc.d/S*odhcpd >/dev/null 2>&1 && ok "rc.d 有 odhcpd 启动链" || bad "rc.d 缺 odhcpd 启动链"
if ls "$R"/usr/sbin/dnsmasq-owrt >/dev/null 2>&1 || has usr/sbin/dnsmasq; then
  ok "dnsmasq 二进制就位"
else
  bad "dnsmasq 二进制缺失"
fi

# 3) 原厂 vendorroot 不得抢 DHCP/DNS 或写死 br0 IPv4
T="vendorroot/userfs/script/traffic.sh"
if has "$T"; then
  grepv "$T" "ifconfig br0 192\.168\.1\.1" && ok "traffic.sh 不写死 br0 IPv4" || bad "traffic.sh 仍写死 192.168.1.1"
fi
D="vendorroot/fhrom/fhshell/dnsmasq.sh"
if has "$D"; then
  grepq "$D" "xg040: vendor dnsmasq disabled" && ok "原厂 dnsmasq.sh 已禁用" || bad "原厂 dnsmasq.sh 未禁用"
fi
if grep -rqsE 'killall([[:space:]]+-[0-9A-Za-z]+)?[[:space:]]+dnsmasq([^X]|$)|pkill[[:space:]]+dnsmasq([^X]|$)' "$R/vendorroot/fhrom/fhshell" --include='*.sh'; then
  bad "vendorroot fhshell 仍有脚本会 killall/pkill dnsmasq"
else
  ok "vendorroot fhshell 脚本无残留 dnsmasq 终止命令"
fi
for b in wancc protocolmgr gdecms; do
  F="vendorroot/fhrom/bin/$b"
  has "$F" || continue
  if grep -aqE 'killall (-9 |-15 |-TERM |-HUP |-SIGHUP )?dnsmasq|pkill dnsmasq|/fhrom/bin/dnsmasq &' "$R/$F"; then
    bad "vendorroot 二进制 $b 仍会杀/启动 dnsmasq"
  else
    ok "vendorroot 二进制 $b 无 dnsmasq 干扰"
  fi
done

# 4) rc.d 链完整性：所有启动/停止链的目标必须存在
broken=0
for l in "$R"/etc/rc.d/S* "$R"/etc/rc.d/K*; do
  [ -e "$l" ] || { broken=$((broken+1)); echo "    broken link: ${l##*/}"; }
done
[ "$broken" -eq 0 ] && ok "rc.d 无断链" || bad "rc.d 存在 $broken 条断链"

# 5) 恢复出厂 / sysupgrade 平台脚本关键不变量
executable usr/sbin/ubiupdatevol && ok "ubiupdatevol 工具就位" || bad "ubiupdatevol 缺失"
if [ -x "$R/sbin/firstboot" ] && grepq sbin/firstboot '/overlay' && grepq sbin/firstboot 'upper' && grepq sbin/firstboot 'reboot'; then
  ok "firstboot 清空 /overlay/upper 内容并按 -r 重启（保留 upper 目录本身）"
else
  bad "firstboot 恢复出厂逻辑不正确"
fi
if grepq etc/rc.button/reset 'firstboot -y -r'; then
  ok "物理复位键（长按 5s）走 firstboot 清 /overlay/upper"
else
  bad "物理复位键未走统一 firstboot"
fi
if grepq www/luci-static/resources/view/system/flash.js '恢复出厂设置' \
   && grepq www/luci-static/resources/view/system/flash.js '/sbin/firstboot' \
   && grepq www/luci-static/resources/view/system/flash.js 'const has_rootfs_data=true'; then
  ok "LuCI 页面顶部中文恢复出厂按钮就位（调 firstboot，ACL 原生放行）"
else
  bad "flash.js 恢复出厂按钮缺失"
fi
if grepq lib/upgrade/platform.sh 'get_image_size'; then
  bad "platform.sh 调用未定义的 get_image_size（本版 OpenWrt common.sh 无此函数）"
else
  ok "platform.sh 不依赖 get_image_size"
fi
if grepq lib/upgrade/platform.sh '68736173'; then
  bad "platform.sh 的 squashfs magic 拼写错误 68736173（应为 68737173 / hsqs）"
else
  ok "platform.sh squashfs magic 正确"
fi
if grepq lib/upgrade/platform.sh 'XG040_MAINIMG_MTD="mtd6"'; then
  bad "platform.sh 用裸标签 mtd6 擦除（mtd-utils 按 /proc/mtd 卷名解析，会 Could not open mtd device）"
else
  ok "platform.sh 不使用裸标签 mtd6"
fi
if grepq lib/upgrade/platform.sh 'XG040_MAINIMG_MTD="/dev/mtd6"'; then
  ok "platform.sh 通过 /dev/mtd6 写主镜像"
else
  bad "platform.sh 未使用 /dev/mtd6（mtdchar 路径）"
fi
if grepq lib/upgrade/platform.sh 'UPGRADE_BACKUP' && grepq lib/upgrade/platform.sh '_xg040_reset_config'; then
  if grep -qF '*"$UPGRADE_BACKUP"*' "$R/lib/upgrade/platform.sh" 2>/dev/null; then
    bad "platform.sh 用空变量通配判断保留配置（-n 恒不清 overlay）"
  elif grep -qF '[ -n "${UPGRADE_BACKUP:-}" ]' "$R/lib/upgrade/platform.sh" 2>/dev/null \
    || grep -qF '[ -z "${UPGRADE_BACKUP:-}" ]' "$R/lib/upgrade/platform.sh" 2>/dev/null; then
    ok "platform.sh 以 UPGRADE_BACKUP 非空判断保留配置，-n 时清空 /overlay/upper"
  else
    bad "platform.sh 保留配置判断不严谨"
  fi
else
  ok "platform.sh 无 XG040 -n 清配置逻辑（非本平台实现）"
fi
if sed -n '/^platform_pre_upgrade()/,/^}/p' "$R/lib/upgrade/platform.sh" | grep -qF '_xg040_reset_config' \
  && grep -qF 'if [ "$keep_config" -eq 0 ] && [ ! -f /tmp/.xg040-config-reset-ok ]' "$R/lib/upgrade/platform.sh"; then
  ok "platform.sh 在切 RAM 前 platform_pre_upgrade 清 /overlay/upper 并写标记，stage2 仅在无标记时兜底"
else
  bad "platform.sh 未把无配置升级的 reset 提前到 platform_pre_upgrade（切 RAM 后 rootfs_data 只读会导致升级中止）"
fi
if grepq lib/upgrade/platform.sh 'mtd verify'; then
  ok "platform.sh 写入后回读校验"
else
  bad "platform.sh 缺少写入后校验（短写会静默保留旧 rootfs）"
fi

# 6) 底座 odhcpd fad2c8b4 回移植补丁（BASE-MANIFEST.txt 由 pull-base.sh 拉取）
M="$FW/out/downloads/BASE-MANIFEST.txt"
if [ -f "$M" ]; then
  if grep -q 'PACKAGE_PATCH_SHA256 .*network/services/odhcpd/0001-config-keep-inuse-interface-over-reload.patch' "$M"; then
    ok "底座含 odhcpd fad2c8b4 回移植补丁"
  elif [ "${SMOKE_STRICT_BASE:-0}" = "1" ]; then
    bad "底座缺少 odhcpd fad2c8b4 回移植补丁"
  else
    warn "底座 BASE-MANIFEST 未声明 odhcpd 补丁（待底座发布并更新 base.lock 后启用强制检查）"
  fi
fi

# 7) /opt 树（与 20261223 已验证可用基线一致）与厂商 check_rootkit.ko
if [ -L "$R/opt" ]; then
  bad "/opt 是软链（厂商 check_rootkit.ko 的 workqueue 需宿主根真实目录 opt/upt）"
elif [ -d "$R/opt/upt/apps" ] && [ -d "$R/opt/upt/framework" ]; then
  ok "/opt 真实目录 + upt/apps、upt/framework 就位"
else
  bad "/opt/upt/{apps,framework} 缺失（GL_LD/VLIB 与 check_rootkit 基线不一致）"
fi
if [ -L "$R/opt/vendor/6.6/lib" ] && [ "$(readlink "$R/opt/vendor/6.6/lib")" = "../../../vendorroot/lib" ]; then
  ok "/opt/vendor/6.6/lib -> ../../../vendorroot/lib（指向 chroot 内 glibc 库与 loader，非库副本）"
else
  bad "/opt/vendor/6.6/lib 软链缺失或目标错误（onu-ctl GL_LD / onu_ponlib VLIB 依赖）"
fi
if [ -d "$R/vendorroot/opt/upt/apps" ] && [ -d "$R/vendorroot/opt/upt/framework" ]; then
  ok "chroot 内 /opt/upt/{apps,framework} 就位"
else
  bad "vendorroot/opt/upt 缺失"
fi
if has vendorroot/lib/check_rootkit.ko; then
  bad "vendorroot/lib/check_rootkit.ko 仍存在（secmgr insmod 后会触发内核 panic）"
else
  ok "check_rootkit.ko 已移除（不再加载）"
fi
if grepq sbin/xg040-mount-root 'ubiattach'; then
  ok "xg040-mount-root 在 preinit 阶段主动 ubiattach（rootfs_data 持久）"
else
  bad "xg040-mount-root 缺少 ubiattach（会退回 RAM overlay，配置不持久）"
fi
if grepq etc/config/uhttpd "option script_timeout.*3600" && grepq etc/config/uhttpd "option network_timeout.*3600"; then
  ok "uhttpd script_timeout/network_timeout=3600（opkg/LuCI 长任务不超时）"
else
  bad "uhttpd 超时仍为默认 60/30（opkg install 会被 cgi-exec 切断）"
fi
if grepq lib/netifd/ppp-up 'ip route replace default via'; then
  ok "ppp-up 每次 PPP 建链兜底默认路由（PON 重注册后不丢路由）"
else
  bad "ppp-up 缺少默认路由兜底（1223 之后的修复未整合）"
fi
if executable etc/init.d/microsocks && executable usr/bin/microsocks; then
  ok "microsocks 服务与二进制就位且可执行（默认 disabled）"
else
  bad "microsocks 缺失或不可执行（0644 权限回归）"
fi
if executable etc/init.d/onu-nft-extra && executable etc/rc.d/onu_nft_extra.sh && has etc/rc.d/S18onu-nft-extra; then
  ok "init.d/onu-nft-extra 可执行且 S18 链就位（早于 S19 firewall/chroot 加载 shim + tproxy/socket ko）"
else
  bad "init.d/onu-nft-extra 不可执行或 S18 启动链缺失（检查 git 100755 与 START=18）"
fi
if has etc/modules.d/nf-socket || has etc/modules.d/nf-tproxy || has etc/modules.d/nft-socket || has etc/modules.d/nft-tproxy; then
  bad "tproxy/socket 的 modules.d 条目仍在（kmodloader 会先加载并报 Unknown symbol udp4_lib_l00kup）"
else
  ok "tproxy/socket modules.d 条目已移除（由 onu-nft-extra 加载）"
fi
if has lib/modules/6.6.23/modules.dep && has lib/modules/6.6.23/modules.alias \
   && grepq etc/modules.d/30-onu-6.6.23 nft_redir; then
  ok "本类注入模块 depmod 索引与 nft_redir/diag modules.d 条目就位"
else
  bad "缺少 lib/modules/6.6.23 modules.dep/modules.alias 或 30-onu-6.6.23 条目（pull-kbuild.sh 未跑 depmod）"
fi
if has etc/hotplug.d/block/15-automount; then
  bad "非标准 15-automount 仍存在（会与 block-mount 10-mount 抢挂载）"
else
  ok "挂载仅走 block-mount 10-mount + fstab（15-automount 已移除）"
fi
if grepq etc/config/fstab "anon_mount.*'1'"; then
  ok "fstab anon_mount=1（未显式配置的 U 盘分区可自动挂载）"
else
  bad "fstab anon_mount 非 1（onu-init fstab 覆盖回归）"
fi
if has etc/init.d/onu-nat || has etc/rc.d/S21onu-nat; then
  bad "onu-nat 死服务残留（依赖不存在的 onu-nat-apply）"
else
  ok "onu-nat 死服务已移除"
fi

# 9) PON OAM 认证链：glibc-run + fhdrv 节点 + LOID 预置（2026-12-26 实测三重根因）
if executable usr/bin/glibc-run && grepq usr/bin/glibc-run 'ld-linux-aarch64.so.1'; then
  ok "usr/bin/glibc-run 就位（onu-pon-chain/onu-vendor-apps 启动原厂 glibc 二进制）"
else
  bad "usr/bin/glibc-run 缺失（fhoam/cfgmgr 以 127 退出，OAM LOID 认证不过）"
fi
if grepq etc/init.d/onu-pon-chain 'fhdrv_pon_dev' && grepq etc/init.d/onu-pon-chain '/proc/devices'; then
  ok "onu-pon-chain 按 /proc/devices 重建 fhdrv 设备节点"
else
  bad "onu-pon-chain 缺少 fhdrv 节点重建（Init ioctl ENOENT -> OAM 无收发）"
fi
if grepq usr/libexec/onu-prepare-fhoam '/usr/bin/glibc-run /userfs/bin/oamcfgCmd' \
   && grepq etc/init.d/onu-loid-restore '/usr/bin/glibc-run /userfs/bin/oamcfgCmd'; then
  ok "LOID 预置/恢复均经 glibc-run 调 oamcfgCmd"
else
  bad "LOID 预置/恢复裸调 glibc 程序 oamcfgCmd（loid0 滞留 mtk1111）"
fi

# 10) 冷启动 LOID 时序竞争：cfgmgr_finish_flag 出现时持久配置可能尚未载入，
#     实测会先读到占位值 loid00000000（含字母，旧判据 grep '[^0]' 挡不住）
#     -> 灌进 OAM 驱动 -> fhoam AuthState:2(loid not exist)。
if grepq etc/init.d/onu-pon-chain '/usr/libexec/onu-prepare-fhoam' && grepq usr/libexec/onu-prepare-fhoam 'loid_placeholder' \
   && grepq etc/init.d/onu-loid-restore 'loid_placeholder'; then
  ok "LOID 读取统一占位判据 + 轮询（冷启动不会把 loid00000000 灌进 OAM 驱动）"
else
  bad "LOID 判据未防占位值（冷启动会读到 loid00000000 导致认证失败）"
fi

# 11) 新 LOID 无重启重注册: 实测 OAM 帧铁证 —— fhoam 组认证帧读的是 cfgmgr 的
#     X_CT-COM_UserInfo.UserName (ponhw_get_loidinfo), 不是驱动 loid0 / 不是 legal_loid。
#     只写 legal_loid 或 loid0 时包里仍是占位值 loid00000000 -> OLT AuthState:2。
#     正确路径: 写 UserName(清占位/旧值) -> 只 kill fhoam 真本体(procd 5s 重拉) -> AuthState:1,
#     整机/cfgmgr/ponmgr 均不重启; 同时不得残留 auto⇒reboot 或错误 pon_type 判据。
if grepq usr/bin/onu-ctl '写认证源 UserName + 仅重启 PON 应用本体'    && grepq usr/bin/onu-ctl 'X_CT-COM_UserInfo.UserName'    && grepv usr/bin/onu-ctl '已保存 ⇒ 整机重启重注册'    && grepq usr/libexec/onu-prepare-fhoam 'X_CT-COM_UserInfo.UserName'    && grepq etc/init.d/onu-loid-restore 'X_CT-COM_UserInfo.UserName'    && grepq usr/bin/onu-ctl '_pp/comm'    && grepv etc/init.d/onu-pon-chain 'grep -c pon_type:2,'    && grepq etc/init.d/onu-pon-chain 'grep -c PON_TYPE'; then
  ok "新 LOID 无重启重注册（同步认证源 UserName 清占位 + procd 重拉 fhoam 本体，不重启整机）"
else
  bad "新 LOID 重注册未同步 UserName 认证源或仍含 auto⇒reboot / 错误 pon_type 判据"
fi


# 12) LuCI 去重启化与认证密码源 UserId:
#     - 认证页「重新注册」后端固定 app 档、前端无 luci.system reboot RPC、onu-ctl 不再执行 sleep 3; reboot；
#     - 密码真源 X_CT-COM_UserInfo.UserId (ponhw_get_loid_password) 在 auth_set / 重拉 / 开机恢复三处同步；
#     - 全部 wan*.js 无「重启设备使配置生效」按钮与 callReboot 引用。
if grepq usr/bin/onu-ctl 'X_CT-COM_UserInfo.UserId' \
   && grepq usr/libexec/onu-prepare-fhoam 'X_CT-COM_UserInfo.UserId' \
   && grepq etc/init.d/onu-loid-restore 'X_CT-COM_UserInfo.UserId' \
   && grepq usr/libexec/rpcd/luci.onu 'ctl("auth_reregister", "app")' \
   && grepv usr/bin/onu-ctl '整机重启重拉 (3s 后执行' \
   && grepq usr/bin/onu-ctl 'reboot) _stages="app"' \
   && grepq www/luci-static/resources/view/onu/auth.js 'X_CT-COM_UserInfo.UserName' \
   && grepv www/luci-static/resources/view/onu/auth.js 'luci.system' \
   && ! grep -qs '重启设备使配置生效\|callReboot' "$R"/www/luci-static/resources/view/onu/wan*.js; then
  ok "LuCI 重新注册/WAN 页去重启化 + 密码源 UserId 同步（无整机重启入口，UserId 三处同步）"
else
  bad "LuCI 仍存在重注册重启或 WAN 重启按钮，或 UserId 密码源未同步"
fi

# 13) SN 写入真源同步 (2026-12-27 反汇编+实测):
#     PLOAM SN 真源 = /fhdata/factory_conf GponSN (fhomci 启动经 get_gponsn_and_pwd 读取下发芯片),
#     旧原厂 CLI 非交互调用被 main 忽略且限厂商前缀, 已废弃; 统一走 factory_ident.sh 联动 GponSN/SerialNumber/VendorCode;
#     SN 变更在 XGPON 下重拉 fhomci 本体 (_sn_only 路径跳过空 LOID 限制), 不调不存在的 onu-ri-apply。
if grepq usr/bin/onu-ctl 'factory_ident.sh set' \
   && grepq usr/bin/onu-ctl 'factory_conf.GponSN.value' \
   && grepq usr/bin/onu-ctl 'sn)     _stages="app"; _sn_only=1 ;;' \
   && grepq usr/bin/onu-ctl '[ "$_rpa" != "fhomci" ]' \
   && grepv usr/bin/onu-ctl 'set gpon_sn' \
   && grepv usr/bin/onu-ctl 'load_cli' \
   && grepv usr/bin/onu-ctl 'onu-ri-apply' \
   && grepv usr/bin/onu-ctl 'FHTT/IPGT' \
   && executable usr/script/factory_ident.sh \
   && has usr/script/lib_factory.lua; then
  ok "SN 写走 factory_ident.sh 同步 factory_conf GponSN（无旧 CLI/前缀白名单），XGPON 重拉 fhomci"
else
  bad "SN 写入仍残留旧 CLI/白名单/不存在脚本或 XGPON fhomci 重拉逻辑缺失"
fi

# OnuWRT 系统加固与溯源门禁（25.12 / 24.10 一致）
grepv etc/passwd '^telnetadmin:' && grepv etc/shadow '^telnetadmin:' \
  && ok "无 telnetadmin 后门账户（passwd/shadow 均无）" || bad "仍存在 telnetadmin 账户"
grepq etc/shadow '^ctuser:\*:' && ok "ctuser 保留且密码锁死" || bad "ctuser 缺失或密码未锁定"
! has vendorroot/usr/sbin/notelnetd && grepv vendorroot/etc/rc.d/rcS 'notelnetd' && grepv vendorroot/etc/rc.d/rcS ':2323 ' \
  && ok "2323 免密 telnet 后门 notelnetd 二进制与 rcS 启动项均已移除" || bad "notelnetd 后门残留"
grepq vendorroot/fhrom/fhshell/telnet_process.sh 'onuwrt-disable-telnet' && ! grepq vendorroot/fhrom/fhshell/telnet_process.sh 'telnetd -L' \
  && ok "原厂 telnet_process.sh 已置为禁用桩（不启动 23 端口 telnetd）" || bad "telnet_process.sh 未禁用"

grep -qxF "export PS1='\\u@\\h:\\w\\$ '" "$R/etc/profile" && grepq etc/profile 'ENV=/etc/shinit' \
  && ok "profile 为纯官方无色带路径提示符" || bad "profile PS1 不是标准带路径样式"
grepv etc/profile 'LD_LIBRARY_PATH' && grepv etc/profile 'export TZ=' \
  && ok "profile 无全局 LD_LIBRARY_PATH / TZ 污染" || bad "profile 仍有全局 LD_LIBRARY_PATH 或 TZ"
grepq etc/profile 'PATH="/usr/sbin:/usr/bin:/sbin:/bin:' \
  && ok "profile PATH 系统目录优先（/sbin/reboot 不被 fhshell 抢占）" || bad "profile PATH 顺序异常"

grepq etc/config/system "option hostname 'OnuWRT'" && grepq etc/config/system "option timezone 'CST-8'" \
  && ok "主机名 OnuWRT 与时区 CST-8 已统一（config/system）" || bad "system hostname/timezone 不正确"

FWVER=$(cat "$R/etc/xg040-build" 2>/dev/null || true)
if [ -n "$FWVER" ] && grep -q "^FW_VERSION='${FWVER#OnuWRT }'" "$R/etc/onu-build-info" 2>/dev/null; then
  ok "onu-build-info 与 xg040-build 版本号一致 ($FWVER)" || true
else
  bad "onu-build-info 或 FW_VERSION 缺失/不一致"
fi
grepq etc/openwrt_release "DISTRIB_DESCRIPTION='$FWVER'" && ok "openwrt_release DISTRIB_DESCRIPTION 已对齐固件版本" || bad "openwrt_release 未同步固件版本"
grepq etc/banner "$FWVER" && grepq etc/banner 'Base:' && ok "banner 含固件版本与底座版本" || bad "banner 未含版本信息"
grepq etc/init.d/onu-version 'cat /etc/xg040-build' && grepv etc/init.d/onu-version '\$STRING' \
  && ok "onu-version 正确读取版本写入 kmsg/logger" || bad "onu-version 脚本逻辑异常"

executable usr/sbin/onu-device-guard && [ -f "$R/usr/share/onu/device-baseline.uci" ] \
  && ok "onu-device-guard 与白名单快照就位" || bad "onu-device-guard 或白名单缺失"
if python3 - "$R/etc/init.d/network" <<'PYEOF'
import sys
lines = open(sys.argv[1], encoding="utf-8").read().splitlines()
n = sum(1 for i, l in enumerate(lines) if l in ("start_service() {", "reload_service() {") and i + 1 < len(lines) and lines[i+1] == "\t/usr/sbin/onu-device-guard")
sys.exit(0 if n == 2 else 1)
PYEOF
then ok "network start_service & reload_service 均已挂入 device guard"; else bad "network init 未正确挂入 device guard"; fi
if bash "$FW/scripts/test/test-device-guard.sh" >/dev/null 2>&1; then
  ok "onu-device-guard 模拟 uci 单测通过（禁 config device 新建/篡改，放行 interface 选口）"
else
  bad "onu-device-guard 单测失败（运行 scripts/test/test-device-guard.sh 查看详情）"
fi

# sysupgrade stage2 ramfs 修复门禁
grepv lib/upgrade/platform.sh "wc -c < .image. | tr" \
  && ok "platform.sh 镜像大小计算不依赖 stage2 缺失的 tr" || bad "platform.sh 仍使用 wc|tr 会在 stage2 失败"
grepq lib/upgrade/platform.sh '^RAMFS_COPY_BIN=.* /usr/bin/tr"' \
  && ok "platform.sh RAMFS_COPY_BIN 已包含 /usr/bin/tr" || bad "RAMFS_COPY_BIN 缺少 /usr/bin/tr"
grepq lib/upgrade/do_stage2 'if ! platform_do_upgrade "$IMAGE"; then' && grepq lib/upgrade/do_stage2 'Upgrade FAILED' \
  && ok "do_stage2 升级失败时明确报错并停止，不再伪装 Upgrade completed" || bad "do_stage2 未检查 platform_do_upgrade 失败返回值"
grepq etc/openwrt_release "DISTRIB_ID='OnuWRT'" \
  && ok "openwrt_release DISTRIB_ID=OnuWRT（LuCI 底栏可区分）" || bad "openwrt_release DISTRIB_ID 未对齐 OnuWRT"
grepq lib/upgrade/platform.sh "8/1" && ok "platform.sh FIT 头按大端字节精确解析（不依赖未加0x的hex或字节序猜测）" || bad "platform.sh FIT 头解析异常"
# EN8811H 2.5G MD32 固件软链门禁（缺失会导致 MD32 退化、eth0 Down/100M）
if [ -L "$R/lib/firmware/EthMD32.DSP.bin" ] && [ "$(readlink "$R/lib/firmware/EthMD32.DSP.bin")" = "../../vendorroot/lib/firmware/EthMD32.DSP.bin" ] \
  && [ -L "$R/lib/firmware/EthMD32.dm.bin" ] && [ "$(readlink "$R/lib/firmware/EthMD32.dm.bin")" = "../../vendorroot/lib/firmware/EthMD32.dm.bin" ] \
  && [ -f "$R/vendorroot/lib/firmware/EthMD32.DSP.bin" ] && [ -f "$R/vendorroot/lib/firmware/EthMD32.dm.bin" ]; then
  ok "EN8811H MD32 固件软链 /lib/firmware/EthMD32.{DSP,dm}.bin 完整"
else
  bad "EN8811H MD32 固件软链缺失（2.5G eth0 会退化为 Down/100M）"
fi
# apk 安装记录：kmods/ 外置 ko（含内核内建 tun）必须被包管理器识别为已安装 kmod-*
if [ -f "$R/lib/apk/db/installed" ]; then
  _km_missing=""
  for _km in kmod-inet-diag kmod-nf-socket kmod-nf-tproxy kmod-ipt-socket kmod-ipt-tproxy \
             kmod-nft-socket kmod-nft-tproxy kmod-nft-core kmod-nf-tproxy-shim kmod-tun; do
    grep -qx "P:$_km" "$R/lib/apk/db/installed" || _km_missing="$_km_missing $_km"
    grep -q "^${_km}\([=@ ]\|$\)" "$R/etc/apk/world" 2>/dev/null || _km_missing="$_km_missing(world:$_km)"
  done
  [ -z "$_km_missing" ] && ok "apk 已登记 kmods 外置 ko（10 个 kmod 包，含内建 kmod-tun）" \
    || bad "apk 缺少 kmod 安装记录:$_km_missing"
fi
# TR069 管理通道门禁：wan_redial 只允许 netifd 兜底，不得再杀 pppd/udhcpc；ensure 与自愈必须存在
if [ ! -f "$R/usr/bin/onu-ctl" ]; then
  bad "onu-ctl 缺失"
elif awk '/^wan_redial\)/,/^[[:space:]]*;;[[:space:]]*$/' "$R/usr/bin/onu-ctl" | grep -v '^[[:space:]]*#' | grep -qE 'pidof|kill|pgrep|udhcpc|pppd'; then
  bad "onu-ctl wan_redial 仍含杀 pppd/udhcpc 旧逻辑（会误杀 TR069 veip0.46 常驻客户端）"
else
  ok "onu-ctl wan_redial 仅走 netifd 兜底（不碰 pppd/udhcpc）"
fi
grepq usr/bin/onu-ctl 'veip_udhcpc_ensure()' && grepq usr/bin/onu-ctl 'tr069_dhcp_ensure)' \
  && grepq usr/bin/onu-los-recoverd 'tr069_dhcp_ensure' \
  && ok "TR069 常驻 udhcpc ensure 已接入 onu-ctl/los-recoverd 自愈" \
  || bad "TR069 常驻 udhcpc ensure / los-recoverd 自愈缺失"
# XGPON/GPON PLOAM 密码链门禁：auth_set 必须同步 factory_conf.GPONPassWord，auth_get 必须显示
grepq usr/bin/onu-ctl 'gpon_pwd_set()' && grepq usr/bin/onu-ctl 'GPONPassWord' \
  && grepq usr/bin/onu-ctl 'PLOAM 密码(GPONPassWord)' \
  && ok "onu-ctl 已补齐 GPONPassWord(PLOAM 密码) 同步与显示" \
  || bad "onu-ctl 缺少 GPONPassWord 同步逻辑"
# 语音启动开关门禁（纯配置, 不做硬件/进程探测）：boot 按 uci onu.voice.enabled 同步 sip + process_check ready
grepq etc/init.d/onu-chroot-boot 'onu.voice.enabled' && grepq etc/init.d/onu-chroot-boot 'sip,ready' \
  && grepq etc/init.d/onu-chroot-boot 'process_check,ready' \
  && grepq usr/bin/onu-ctl 'voice_switch)' \
  && grepq usr/bin/onu-ctl 'process_check,ready' \
  && grepq usr/bin/onu-ctl 'factory_voice_sync_line' \
  && grepq usr/bin/onu-ctl 'voice_init.sh start voice' \
  && grep -qF "040-\176" "$R/usr/bin/onu-ctl" \
  && ok "语音启动开关 + 原厂 cfg_cmd 语音配置桥接已接入（sip + process_check ready / VoiceService）" \
  || bad "语音启动开关或原厂配置桥接缺失"
echo "=== smoke-check: pass=$pass fail=$fail warn=$warn ==="
[ "$fail" -eq 0 ] || exit 1
echo "SMOKE_OK"
