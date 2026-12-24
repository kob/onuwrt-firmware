#!/bin/bash
# verify-patches.sh — 校验底座源(onuwrt-baserootfs)的 patch 是否仍可贴到官源
# 直接委托给底座源的 apply-overlay.sh --check，避免两处重复维护补丁清单。
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
BASE_SRC=${BASE_SRC:-$(cd "$FW/../onuwrt-baserootfs" && pwd)}
UPSTREAM=${UPSTREAM:-/mnt/build2/immortalwrt24.10}
[ -f "$BASE_SRC/scripts/apply-overlay.sh" ] || { echo "ERROR: 底座源未找到: $BASE_SRC"; exit 1; }
[ -d "$UPSTREAM/package/base-files" ] || { echo "ERROR: 官源树未找到: $UPSTREAM"; exit 1; }
UPSTREAM="$UPSTREAM" bash "$BASE_SRC/scripts/apply-overlay.sh" --check
