#!/bin/bash
# fix-vendorroot-dnsmasq.sh — 阻止原厂进程/脚本杀掉 OpenWrt 的 dnsmasq（DHCPv4/DNS）
# 原因：wancc / protocolmgr / gdecms 及 fhshell 脚本在 WAN 事件/设置里执行
#   `killall -9 dnsmasq` / `killall dnsmasq` 后启动 /fhrom/bin/dnsmasq stub，
#   导致 OpenWrt dnsmasq-owrt 被终止、DHCPv4 失效（fw-r11 实测）。
# 处理（幂等，可重复执行）：
#   1) 二进制内等长替换：killall [-SIG] dnsmasq / pkill dnsmasq / /fhrom/bin/dnsmasq &
#      -> dnsmasX（保持字节长度不变，避免破坏二进制串表偏移）
#   2) 原厂 dnsmasq.sh 启动脚本改为 no-op
#   3) fhshell 脚本内 killall dnsmasq 改为 dnsmasX；set_dns_conf.sh 不再 killproc / 启动原厂 dnsmasq
# 用法：fix-vendorroot-dnsmasq.sh [rootfs_dir]   （默认 image/base-artifact/rootfs）
set -e
cd "$(dirname "$0")/.."
ROOT=${1:-image/base-artifact/rootfs}
V="$ROOT/vendorroot"
[ -d "$V" ] || { echo "fix-vendorroot-dnsmasq: skip (no $V)"; exit 0; }

python3 - "$V" <<'PY'
import os, sys
v = sys.argv[1]
changed = []
for rel in ('fhrom/bin/wancc', 'fhrom/bin/protocolmgr', 'fhrom/bin/gdecms'):
    p = os.path.join(v, rel)
    if not os.path.exists(p):
        continue
    b = open(p, 'rb').read()
    n = b
    for sig in (b'', b'-9 ', b'-15 ', b'-TERM ', b'-HUP ', b'-SIGHUP '):
        n = n.replace(b'killall ' + sig + b'dnsmasq', b'killall ' + sig + b'dnsmasX')
    n = n.replace(b'pkill dnsmasq', b'pkill dnsmasX')
    n = n.replace(b'/fhrom/bin/dnsmasq &', b'/fhrom/bin/dnsmasX &')
    if n != b:
        open(p, 'wb').write(n)
        changed.append(rel)
print('fix-vendorroot-dnsmasq: binaries patched:', ', '.join(changed) or '(none)')
PY

# 原厂 dnsmasq 启动脚本改为空操作（所有同名脚本）
find "$V/fhrom/fhshell" -type f -name 'dnsmasq.sh' 2>/dev/null | while read -r S; do
  cat > "$S" <<'EOF'
#!/bin/sh
# xg040: vendor dnsmasq disabled; OpenWrt dnsmasq-owrt handles DNS/DHCP
exit 0
EOF
  chmod 775 "$S"
done

# fhshell 脚本中的 killall [-SIG] dnsmasq 改为不存在的名字，避免误杀
find "$V/fhrom/fhshell" -type f -name '*.sh' -print0 2>/dev/null | \
  xargs -0 -r sed -i 's/killall\(-[0-9A-Za-z]*\)\{0,1\} dnsmasq/killall\1 dnsmasX/g; s/pkill dnsmasq/pkill dnsmasX/g'

# process_check.sh：dns_check 已在上游补丁禁用，再屏蔽函数体内残留的 /fhrom/bin/dnsmasq 启动
PCHECK="$V/fhrom/fhshell/process_check.sh"
[ -f "$PCHECK" ] && sed -i 's|^\([[:space:]]*\)/fhrom/bin/dnsmasq -k|\1# xg040: vendor dnsmasq start disabled|' "$PCHECK"

# userfs/script/traffic.sh：不该写死 br0 IPv4（LAN IP 由 OpenWrt UCI 权威管理）
T="$V/userfs/script/traffic.sh"
if [ -f "$T" ]; then
  sed -i 's|^\([[:space:]]*\)ifconfig br0 192\.168\.1\.1|\1# xg040: br0 IPv4 managed by OpenWrt UCI|' "$T"
fi

# set_dns_conf.sh：不杀 dnsmasq、不启动原厂 dnsmasq
S2="$V/fhrom/fhshell/set_dns_conf.sh"
if [ -f "$S2" ]; then
  sed -i 's|^\(\s*\)/rom/fhshell/misc_shell/stdaction killproc dnsmasq|\1# xg040: vendor killproc disabled|' "$S2"
  sed -i 's|^\(\s*\)dnsmasq &|\1# xg040: vendor dnsmasq start disabled|' "$S2"
fi
echo "fix-vendorroot-dnsmasq: done ($ROOT)"
