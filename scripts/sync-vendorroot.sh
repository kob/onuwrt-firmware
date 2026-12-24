#!/bin/bash
# sync-vendorroot.sh — 从现有 SDK 或设备同步原厂 vendorroot（约 107M，不入 git）
# 用法：bash scripts/sync-vendorroot.sh /mnt/build/OnuWRT-V2/02-vendorroot
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
SRC=${1:?用法: sync-vendorroot.sh <原 02-vendorroot 目录>}
[ -d "$SRC" ] || { echo "ERROR: 源不存在: $SRC"; exit 1; }
DST="$FW/02-vendorroot"
rm -rf "$DST"
cp -a "$SRC" "$DST"
echo "=== vendorroot 已同步: $DST ==="
du -sh "$DST"
