#!/bin/bash
# sync-vendorroot.sh — 从外部来源目录同步原厂 vendorroot 到 out/vendorroot/（不入 git）
# 用法：bash scripts/pull/sync-vendorroot.sh <含 files/ 的 vendorroot 目录>
# 与 scripts/pull/pull-vendorroot.sh 等价输入：两者都产出 out/vendorroot/files。
set -e
FW=$(cd "$(dirname "$0")/../.." && pwd)
SRC=${1:?用法: bash scripts/pull/sync-vendorroot.sh <含 files/ 的原厂 vendorroot 目录>}
[ -d "$SRC/files" ] || { echo "ERROR: 源目录下缺少 files/: $SRC"; exit 1; }
DST="$FW/out/vendorroot"
rm -rf "$DST"
mkdir -p "$DST"
cp -a "$SRC/files" "$DST/files"
echo "=== vendorroot 已同步: $DST/files ($(find "$DST/files" -type f | wc -l) files) ==="
du -sh "$DST"
