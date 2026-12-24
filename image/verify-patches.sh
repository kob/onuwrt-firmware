#!/bin/bash
# verify-patches.sh — 校验底座源(onuwrt-baserootfs)的 patch 是否仍可贴到官源
# 直接委托给底座源的 apply-overlay.sh --check，避免两处重复维护补丁清单。
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
BASE_SRC=${BASE_SRC:-$(cd "$FW/../onuwrt-baserootfs" && pwd)}
# 本地官源树路径：优先用 UPSTREAM 环境变量，否则取 xbuild.config 的 CONFIG_L1_MAINLINE
if [ -z "${UPSTREAM:-}" ] && [ -f "$FW/xbuild.config" ]; then
    UPSTREAM=$(sed -n 's/^CONFIG_L1_MAINLINE="\(.*\)"/\1/p' "$FW/xbuild.config" | head -n 1)
fi
[ -n "${UPSTREAM:-}" ] || { echo "ERROR: 请设置 UPSTREAM=<ImmortalWrt 官源树>（或在 xbuild.config 配置 L1_MAINLINE）"; exit 1; }
[ -f "$BASE_SRC/scripts/apply-overlay.sh" ] || { echo "ERROR: 底座源未找到: $BASE_SRC"; exit 1; }
[ -d "$UPSTREAM/package/base-files" ] || { echo "ERROR: 官源树未找到: $UPSTREAM"; exit 1; }
UPSTREAM="$UPSTREAM" bash "$BASE_SRC/scripts/apply-overlay.sh" --check
