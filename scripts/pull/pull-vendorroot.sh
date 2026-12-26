#!/bin/bash
# pull-vendorroot.sh — 从本仓库 vendor/blobs/ 解包原厂 vendorroot 归档到 out/vendorroot/files，并补齐 UBI 工具到 out/rootfs
# 原厂 vendorroot 随本仓库 vendor/blobs/ 分发，不依赖外部 Release；原厂模块与库固定随归档更新。
# 使用顺序：需在 pull-base.sh 之后运行（UBI 工具直接补进 out/rootfs）。
set -e
FW=$(cd "$(dirname "$0")/../.." && pwd)
VSTAGE="$FW/out/vendorroot"
OUT="$VSTAGE/files"
VENDOR_TAR="$FW/vendor/blobs/${VENDORROOT_ASSET_NAME:-vendorroot-xg040g.tar.gz}"
UBI_TAR="$FW/vendor/blobs/ubi-tools-xg040.tar.gz"

echo "=== 解包原厂 vendorroot: $VENDOR_TAR ==="
[ -f "$VENDOR_TAR" ] || { echo "ERROR: 缺少 vendorroot 归档: $VENDOR_TAR"; exit 1; }
rm -rf "$VSTAGE" && mkdir -p "$VSTAGE"
# 归档内顶层为 vendorroot/，解包到 out/vendorroot/ 后改名为 files/
tar -xzf "$VENDOR_TAR" -C "$VSTAGE"
mv "$VSTAGE/vendorroot" "$OUT"
echo "=== vendorroot 就绪: $OUT ($(find "$OUT" -type f | wc -l) files) ==="

# 底座未含 mtd-utils 时补充 UBI 工具
if [ -f "$UBI_TAR" ]; then
    mkdir -p "$FW/out/rootfs"
    tar -xzf "$UBI_TAR" -C "$FW/out/rootfs"
    echo "=== UBI 工具已补齐 ==="
fi
