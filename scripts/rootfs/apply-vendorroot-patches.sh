#!/bin/bash
# apply-vendorroot-patches.sh — patches/vendorroot 历史差异的校验/诊断工具
# 说明：vendorroot-xg040g.tar.gz 已是裁剪合并后的原厂基线，patches/vendorroot/ 中
#       5 个 +++ /dev/null 条目为历史移动删除记录（自动 SKIP），另 1 个 *-from-factory-orig.patch
#       为原厂 rcS 基线参考（对基线自然报 baseline drift）。因此 compile 不会自动打这组补丁，
#       本脚本仅供 prepare 信息性预检或人工诊断，不参与默认镜像装配。
# 用法：apply-vendorroot-patches.sh [--dry-run] [--source | <vendorroot目录>]
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
CFG=${XBUILD_CONFIG:-$SDK/xbuild.config}
PDIR="$SDK/patches/vendorroot"
DRY=0
TARGET=""
while [ $# -gt 0 ]; do
    case "$1" in
        --dry-run) DRY=1; shift ;;
        --source)  TARGET="$SDK/out/vendorroot/files"; shift ;;
        *)         TARGET="$1"; shift ;;
    esac
done
if [ -z "$TARGET" ]; then
    ART=$(sed -n 's/^CONFIG_L1_ARTIFACT="\(.*\)"$/\1/p' "$CFG" 2>/dev/null | head -1)
    TARGET="$SDK/${ART:-out/rootfs}/vendorroot"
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
