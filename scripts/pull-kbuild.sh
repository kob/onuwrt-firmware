#!/bin/bash
# pull-kbuild.sh — 从 onuwrt-kbuild Release 拉取 pinned 外编模块并注入 rootfs
# 默认按 kbuild.lock 固定版本；KBUILD_RELEASE_OVERRIDE 用于上游 kbuild 发布联动
set -e
FW=$(cd "$(dirname "$0")/.." && pwd)
source "$FW/kbuild.lock"
OUT="$FW/image/base-artifact"
R="$OUT/rootfs"
GH_REPO=${KBUILD_REPO#https://github.com/}

SHA="$KBUILD_MODULE_SHA256"
if [ -n "${KBUILD_RELEASE_OVERRIDE:-}" ]; then
    KBUILD_RELEASE="$KBUILD_RELEASE_OVERRIDE"
    MANIFEST_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
        -H "Accept: application/vnd.github+json" \
        "https://api.github.com/repos/${GH_REPO}/releases/tags/${KBUILD_RELEASE}" \
      | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]=="KBUILD-MANIFEST.txt"))')
    curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
        -H "Accept: application/octet-stream" -o "$OUT/KBUILD-MANIFEST.txt" \
        "https://api.github.com/repos/${GH_REPO}/releases/assets/${MANIFEST_ID}"
    MANIFEST_SHA=$(awk -F= -v k="MODULE_SHA256_${KBUILD_MODULE}" '$1==k{print $2}' "$OUT/KBUILD-MANIFEST.txt")
    [ -n "$MANIFEST_SHA" ] && SHA="$MANIFEST_SHA"
fi

echo "=== 拉取外编模块 $KBUILD_MODULE @ $KBUILD_RELEASE ==="
ASSET_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${GH_REPO}/releases/tags/${KBUILD_RELEASE}" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]==sys.argv[1]))' "$KBUILD_MODULE")
curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/octet-stream" -o "$OUT/$KBUILD_MODULE" \
    "https://api.github.com/repos/${GH_REPO}/releases/assets/${ASSET_ID}"
echo "$SHA  $OUT/$KBUILD_MODULE" | sha256sum -c -

# 注入本仓库 files/lib/modules/6.6.23（设备厂商 6.6.23 内核 ABI 对齐的 ko 包），
# 并清掉底座 rootfs 里上游 6.12 kmod，避免混入不兼容 vermagic。
MODSRC="$FW/files/lib/modules/6.6.23"
[ -d "$MODSRC" ] || { echo "ERROR: 缺少内核模块目录: $MODSRC"; exit 1; }
rm -rf "$R/lib/modules"/6.*
mkdir -p "$R/lib/modules/6.6.23"
cp -a "$MODSRC/." "$R/lib/modules/6.6.23/"
cp -f "$OUT/$KBUILD_MODULE" "$R/lib/modules/6.6.23/$KBUILD_MODULE"
echo "=== 内核模块已注入 $R/lib/modules/6.6.23（$(ls "$R/lib/modules/6.6.23"/*.ko | wc -l) 个 ko） ==="
