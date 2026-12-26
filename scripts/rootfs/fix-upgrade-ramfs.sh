#!/bin/bash
# fix-upgrade-ramfs.sh — 修复 XG040 stage2 ramfs 内 sysupgrade 失败问题
# 根因：OpenWrt stage2 switch_to_ramfs 的硬编码二进制清单不含 `tr`，
#   而 platform.sh 原先用 `wc -c < img | tr -d ' \n'` 计算大小，导致 ramfs 中
#   `tr: not found` -> size 为空 -> Invalid XG040 image size -> 拒绝刷写并重启回旧系统。
# 修复（双保险）：
#   1) 大小计算改用纯 shell 分词（set -- $(wc -c ...)），不依赖外部 tr；
#   2) RAMFS_COPY_BIN 显式加入 /usr/bin/tr，供其他 ramfs 脚本使用；
#   3) do_stage2 检查 platform_do_upgrade 返回值：失败时明确打印 Upgrade FAILED 并重启回当前系统，
#      不再打印误导性的 Upgrade completed / 调用 platform_copy_config。
set -e
R=${ROOTFS_DIR:-out/rootfs}
PS="$R/lib/upgrade/platform.sh"
DS="$R/lib/upgrade/do_stage2"
[ -f "$PS" ] || { echo "ERROR: $PS missing"; exit 1; }
[ -f "$DS" ] || { echo "ERROR: $DS missing"; exit 1; }

python3 - "$PS" "$DS" <<'PYEOF'
import sys, re
ps_p, ds_p = sys.argv[1], sys.argv[2]

s = open(ps_p, encoding="utf-8").read()
# 1. RAMFS_COPY_BIN add /usr/bin/tr
m = re.search(r'^RAMFS_COPY_BIN="([^"]*)"', s, re.M)
assert m, "RAMFS_COPY_BIN line missing"
if "/usr/bin/tr" not in m.group(1).split():
    s = s[:m.start()] + 'RAMFS_COPY_BIN="' + m.group(1).strip() + ' /usr/bin/tr"' + s[m.end():]

# 2. size computation without tr
s = s.replace('size=$(wc -c < "$image" | tr -d \' \\n\')', 'set -- $(wc -c < "$image"); size=${1:-0}')

# 3. Replace FIT check block with exact byte-wise big-endian parse (hexdump 1-byte decimals)
fit_new = '''\tdd if="$image" bs=1 skip="$XG040_FIT_OFF" count=8 2>/dev/null | hexdump -v -e '8/1 "%u "' | {
\t\tread -r m1 m2 m3 m4 s1 s2 s3 s4
\t\t[ "${m1:-0} ${m2:-0} ${m3:-0} ${m4:-0}" = "208 13 254 237" ] || exit 1
\t\ttotal=$((XG040_FIT_OFF + ${s1:-0}*16777216 + ${s2:-0}*65536 + ${s3:-0}*256 + ${s4:-0}))
\t\t[ "${s1:-0}" -eq 0 ] && [ "$total" -le "$XG040_KERNEL_LEN" ]
\t} || { echo "Invalid XG040 FIT header at 0x2100"; return 1; }'''

fit_re = re.compile(
    r'\tdd if="\$image" bs=1 skip="\$XG040_FIT_OFF" count=8 .*?\n\t\} \|\| \{ echo "Invalid XG040 FIT header at 0x2100"; return 1; \}',
    re.S,
)
assert fit_re.search(s), "FIT block pattern not found"
s = fit_re.sub(lambda _: fit_new, s, count=1)
open(ps_p, "w", encoding="utf-8").write(s)
assert 'wc -c < "$image")' in s and '| tr -d' not in s
assert "/usr/bin/tr" in re.search(r'^RAMFS_COPY_BIN="([^"]*)"', s, re.M).group(1).split()

d = open(ds_p, encoding="utf-8").read()
old_call = 'if type \'platform_do_upgrade\' >/dev/null 2>/dev/null; then\n\tplatform_do_upgrade "$IMAGE"\nelse'
new_call = ('if type \'platform_do_upgrade\' >/dev/null 2>/dev/null; then\n'
            '\tif ! platform_do_upgrade "$IMAGE"; then\n'
            '\t\tv "Upgrade FAILED (image check or flash error); existing system left untouched"\n'
            '\t\tsleep 3\n'
            '\t\tumount -a\n'
            '\t\treboot -f\n'
            '\t\tsleep 5\n'
            '\t\texit 1\n'
            '\tfi\n'
            'else')
if old_call in d:
    d = d.replace(old_call, new_call)
elif 'Upgrade FAILED (image check or flash error)' not in d:
    raise SystemExit("ERROR: do_stage2 platform_do_upgrade block not found")
open(ds_p, "w", encoding="utf-8").write(d)

PYEOF

grep -q "8/1 \"%u \"" "$PS" || { echo "ERROR: FIT byte parse missing"; exit 1; }
echo "upgrade-ramfs fix OK (no tr dependency + FIT BE byte parse + RAMFS_COPY_BIN + fail-fast do_stage2)"
