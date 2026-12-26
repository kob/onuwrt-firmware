#!/bin/bash
# apply-vendorroot-patches.sh — L4 vendorroot 补丁应用/校验
# 目标：staging rootfs 的 /vendorroot（或 --source 时的 02-vendorroot/files）
# 补丁路径 a/package/onu-vendor-root/files/<rel> -> 在 vendorroot 根下用 -p5 落地 <rel>
# 注意：git mv 后 git diff 生成的 5 个 "deleted file" patch 是移动痕迹，不是内容补丁，
#       本脚本自动跳过（详见 patches/vendorroot/README.md）。
set -e
XB=$(cd "$(dirname "$0")" && pwd)
SDK=$(cd "$XB/../.." && pwd)
CFG=${XBUILD_CONFIG:-$SDK/xbuild.config}
PDIR="$SDK/patches/vendorroot"
DRY=0
TARGET=""
while [ $# -gt 0 ]; do
    case "$1" in
        --dry-run) DRY=1; shift ;;
        --source)  TARGET="$SDK/02-vendorroot/files"; shift ;;
        *)         TARGET="$1"; shift ;;
    esac
done
if [ -z "$TARGET" ]; then
    ART=$(sed -n 's/^CONFIG_L1_ARTIFACT="\(.*\)"$/\1/p' "$CFG" 2>/dev/null | head -1)
    TARGET="$SDK/${ART:-image/base-artifact/rootfs}/vendorroot"
fi
[ -d "$TARGET" ] || { echo "ERROR: vendorroot target missing: $TARGET"; exit 1; }

pass=0; skip=0; fail=0; total=0
for p in "$PDIR"/*.patch; do
    [ -f "$p" ] || continue
    total=$((total+1))
    name=$(basename "$p")
    if grep -q '^+++ /dev/null' "$p"; then
        echo "  SKIP $name (git-move deletion artifact, no content change)"
        skip=$((skip+1))
        continue
    fi
    args="-p5 --batch --forward"
    [ "$DRY" -eq 1 ] && args="$args --dry-run"
    if (cd "$TARGET" && patch $args < "$p" >/dev/null 2>&1); then
        echo "  $([ "$DRY" -eq 1 ] && echo VERIFY || echo APPLIED) $name"
        pass=$((pass+1))
    elif (cd "$TARGET" && patch -p5 --batch --reverse --dry-run < "$p" >/dev/null 2>&1); then
        echo "  ALREADY_APPLIED $name"
        pass=$((pass+1))
    else
        echo "  FAIL $name (baseline drift)"
        fail=$((fail+1))
    fi
done
echo "[xbuild] vendorroot patches: total=$total pass=$pass skip=$skip fail=$fail"
[ "$total" -gt 0 ] || { echo "ERROR: $PDIR 未匹配到任何 .patch" >&2; exit 1; }
[ "$fail" -eq 0 ]
