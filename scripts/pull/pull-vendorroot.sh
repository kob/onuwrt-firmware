#!/bin/bash
# pull-vendorroot.sh — 校验仓库内原厂 vendorroot 源码（vendor/blobs/vendorroot），并补齐 UBI 工具到 out/rootfs
# 说明：vendorroot 已作为源码目录直接随仓库分发（修正直接落在 vendor/blobs/vendorroot 内），
#       compile 阶段由 xbuild/Makefile 直接从 vendor/blobs/vendorroot 同步到 staging /vendorroot，不再经 out/vendorroot 中转。
# 使用顺序：需在 pull-base.sh 之后运行（UBI 工具直接补进 out/rootfs）。
set -e
FW=$(cd "$(dirname "$0")/../.." && pwd)
VR="$FW/vendor/blobs/vendorroot"
UBI_TAR="$FW/vendor/blobs/ubi-tools-xg040.tar.gz"

[ -d "$VR/lib/modules" ] || { echo "ERROR: 缺少 vendorroot 源码目录: $VR"; exit 1; }
echo "=== vendorroot 源码就绪: $VR ($(find "$VR" -type f | wc -l) files) ==="

# 底座未含 mtd-utils 时补充 UBI 工具
if [ -f "$UBI_TAR" ]; then
    mkdir -p "$FW/out/rootfs"
    tar -xzf "$UBI_TAR" -C "$FW/out/rootfs"
    echo "=== UBI 工具已补齐 ==="
fi
