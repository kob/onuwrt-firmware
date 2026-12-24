#!/bin/bash
# pull-vendorroot.sh — 从底座源 Release 拉取原厂 vendorroot 归档到 02-vendorroot/files
# CI 环境使用：原厂 vendorroot 不入 git，使用方需自行从合法来源获取并发布到私有 Release。
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
source "$FW/base.lock"
OUT="$FW/02-vendorroot/files"

GH_REPO=${BASE_REPO#https://github.com/}
BASE_VERSION=${BASE_VERSION_OVERRIDE:-$BASE_VERSION}
ASSET_NAME=${VENDORROOT_ASSET_NAME:-vendorroot-xg040g.tar.gz}
echo "=== 拉取原厂 vendorroot: $BASE_VERSION/$ASSET_NAME ==="
ASSET_ID=$(curl -fsSL -H "Authorization: Bearer ${GH_TOKEN:?需要 GH_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${GH_REPO}/releases/tags/${BASE_VERSION}" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]==sys.argv[1]))' "$ASSET_NAME")
TMP="$FW/02-vendorroot.tar.gz"
curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/octet-stream" -o "$TMP" \
    "https://api.github.com/repos/${GH_REPO}/releases/assets/${ASSET_ID}"
rm -rf "$FW/02-vendorroot/files" && mkdir -p "$FW/02-vendorroot"
# 归档内顶层为 vendorroot/，解包到 02-vendorroot/ 后即为 02-vendorroot/files/（去掉顶层目录）
tar -xzf "$TMP" -C "$FW/02-vendorroot"
mv "$FW/02-vendorroot/vendorroot" "$OUT"
rm -f "$TMP"
echo "=== vendorroot 就绪: $OUT ($(find "$OUT" -type f | wc -l) files) ==="

# 可选：底座未含 mtd-utils 时补充 UBI 工具（新底座 seed 已含 CONFIG_PACKAGE_mtd-utils=y）
UBI_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${GH_REPO}/releases/tags/${BASE_VERSION}" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next((a["id"] for a in d["assets"] if a["name"]=="ubi-tools-xg040.tar.gz"), ""))')
if [ -n "$UBI_ID" ]; then
    curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
        -H "Accept: application/octet-stream" -o "$TMP" \
        "https://api.github.com/repos/${GH_REPO}/releases/assets/${UBI_ID}"
    tar -xzf "$TMP" -C "$FW/image/base-artifact/rootfs"
    rm -f "$TMP"
    echo "=== UBI 工具已补齐 ==="
fi
