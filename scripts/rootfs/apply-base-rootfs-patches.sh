#!/bin/bash
# apply-base-rootfs-patches.sh — 第二层对底座 rootfs 做设备级修整
# 底座层(onuwrt-baserootfs)只保留服务于编译的补丁；XG040 设备相关的
# inittab / platform.sh / gpio-switches / firstboot / mount-root / passwd 等
# 统一在这里对解包后的 base rootfs 打补丁（与 L3/L2 装配解耦）。
# 用法: ROOTFS_DIR=<rootfs> bash scripts/rootfs/apply-base-rootfs-patches.sh [--check]
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
R=${ROOTFS_DIR:-$SDK/out/rootfs}
[ -d "$R" ] || { echo "ERROR: ROOTFS_DIR 未设置或不存在: $R"; exit 1; }
CHECK=0
[ "${1:-}" = "--check" ] && CHECK=1

ok=0; applied=0; fail=0
for p in "$SDK"/patches/base-rootfs/*.patch; do
    [ -f "$p" ] || continue
    rel=${p#"$SDK"/patches/base-rootfs/}
    args="-p1 --batch --forward"
    [ "$CHECK" -eq 1 ] && args="$args --dry-run"
    out=$(cd "$R" && patch $args < "$p" 2>&1) && st=0 || st=$?
    if [ "$st" -eq 0 ]; then
        echo "  $([ "$CHECK" -eq 1 ] && echo OK || echo APPLIED) $rel"
        ok=$((ok+1)); applied=$((applied+1))
    elif echo "$out" | grep -q 'Reversed (or previously applied) patch detected' && ! echo "$out" | grep -q 'FAILED'; then
        echo "  ALREADY_APPLIED $rel"
        ok=$((ok+1))
    elif (cd "$R" && patch -p1 --batch --reverse --dry-run < "$p" >/dev/null 2>&1); then
        echo "  ALREADY_APPLIED $rel"
        ok=$((ok+1))
    else
        echo "  FAIL $rel"
        echo "$out" | sed 's/^/    /'
        fail=$((fail+1))
    fi
done
echo "base-rootfs patches: ok=$ok newly_applied=$applied fail=$fail"
[ "$fail" -eq 0 ] || { echo "ERROR: 底座修整补丁失败 ($fail)"; exit 1; }
# patch 新建的脚本默认 0644，显式补执行位
chmod 755 "$R/sbin/firstboot" "$R/sbin/xg040-mount-root" 2>/dev/null || true
