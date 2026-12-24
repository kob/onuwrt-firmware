#!/bin/bash
# pull-base.sh — 按 base.lock 拉取底座 rootfs 并校验 SHA256，解包到 image/base-artifact/rootfs
# 用法：
#   bash scripts/pull-base.sh local /mnt/build/OnuWRT-V2/image/base-artifact/base-rootfs-20261223.tar.gz
#   bash scripts/pull-base.sh release   # GitHub Actions 环境从 onuwrt-baserootfs Release 下载
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
source "$FW/base.lock"
OUT="$FW/image/base-artifact"
mkdir -p "$OUT"

MODE=${1:-release}
if [ "$MODE" = "local" ]; then
    SRC=${2:?用法: pull-base.sh local <本地 base-rootfs.tar.gz>}
elif [ "$MODE" = "release" ]; then
    SRC="$OUT/$BASE_ROOTFS_NAME"
    URL="${BASE_REPO}/releases/download/${BASE_VERSION}/${BASE_ROOTFS_NAME}"
    echo "=== 拉取底座 $BASE_VERSION ==="
    echo "    $URL"
    # 私有仓库 Release 资产需带 Authorization，否则 GitHub 返回 404
    if [ -n "${GH_TOKEN:-}" ]; then
        curl -fsSL -H "Authorization: Bearer $GH_TOKEN" -o "$SRC" "$URL"
    else
        curl -fsSL -o "$SRC" "$URL"
    fi
else
    echo "ERROR: 未知模式 $MODE (local|release)"; exit 1
fi

echo "校验 SHA256..."
echo "$BASE_ROOTFS_SHA256  $SRC" | sha256sum -c -
rm -rf "$OUT/rootfs" && mkdir -p "$OUT/rootfs"
tar -xzf "$SRC" -C "$OUT/rootfs"
echo "=== 底座就绪: $OUT/rootfs ==="
