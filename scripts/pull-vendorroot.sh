#!/bin/bash
# pull-vendorroot.sh — 从本仓库 blobs/ 解包原厂 vendorroot 归档到 02-vendorroot/files，并补齐 UBI 工具
# 原厂 vendorroot 直接随本仓库 blobs/ 分发，不再依赖 onuwrt-baserootfs Release。
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
OUT="$FW/02-vendorroot/files"
VENDOR_TAR="$FW/blobs/${VENDORROOT_ASSET_NAME:-vendorroot-xg040g.tar.gz}"
UBI_TAR="$FW/blobs/ubi-tools-xg040.tar.gz"

echo "=== 解包原厂 vendorroot: $VENDOR_TAR ==="
[ -f "$VENDOR_TAR" ] || { echo "ERROR: 缺少 vendorroot 归档: $VENDOR_TAR"; exit 1; }
rm -rf "$FW/02-vendorroot/files" && mkdir -p "$FW/02-vendorroot"
# 归档内顶层为 vendorroot/，解包到 02-vendorroot/ 后即为 02-vendorroot/files/（去掉顶层目录）
tar -xzf "$VENDOR_TAR" -C "$FW/02-vendorroot"
mv "$FW/02-vendorroot/vendorroot" "$OUT"
echo "=== vendorroot 就绪: $OUT ($(find "$OUT" -type f | wc -l) files) ==="

# 底座未含 mtd-utils 时补充 UBI 工具
if [ -f "$UBI_TAR" ]; then
    mkdir -p "$FW/image/base-artifact/rootfs"
    tar -xzf "$UBI_TAR" -C "$FW/image/base-artifact/rootfs"
    echo "=== UBI 工具已补齐 ==="
fi
