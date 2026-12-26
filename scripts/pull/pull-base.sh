#!/bin/bash
# pull-base.sh — 按 base.lock 拉取底座 rootfs 并校验 SHA256，解包到 out/rootfs
# 用法：
#   bash scripts/pull/pull-base.sh local <base-rootfs-<ver>.tar.gz 路径>
#   bash scripts/pull/pull-base.sh release   # 从 onuwrt-baserootfs Release 下载（CI 标准路径）
# 产物落点：out/downloads/（tar 包与 BASE-MANIFEST.txt）、out/rootfs/（解包后的底座 rootfs）
set -e
FW=$(cd "$(dirname "$0")/../.." && pwd)
source "$FW/base.lock"
DL="$FW/out/downloads"
RDIR="$FW/out/rootfs"
mkdir -p "$DL" "$RDIR"

# 联动入口：上游底座源发布新版时通过 BASE_VERSION_OVERRIDE 指定 tag，
# 此时从同 Release 的 BASE-MANIFEST.txt 读取对应 SHA256，不依赖本地 base.lock
if [ -n "${BASE_VERSION_OVERRIDE:-}" ]; then
    BASE_VERSION="$BASE_VERSION_OVERRIDE"
    BASE_ROOTFS_NAME="base-rootfs-$BASE_VERSION.tar.gz"
    GH_REPO_OV=${BASE_REPO#https://github.com/}
    MANIFEST_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
        -H "Accept: application/vnd.github+json" \
        "https://api.github.com/repos/${GH_REPO_OV}/releases/tags/${BASE_VERSION}" \
      | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]=="BASE-MANIFEST.txt"))')
    curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
        -H "Accept: application/octet-stream" -o "$DL/BASE-MANIFEST.txt" \
        "https://api.github.com/repos/${GH_REPO_OV}/releases/assets/${MANIFEST_ID}"
    BASE_ROOTFS_SHA256=$(awk -F= '/^BASE_ROOTFS_SHA256=/{print $2}' "$DL/BASE-MANIFEST.txt")
    [ -n "$BASE_ROOTFS_SHA256" ] || { echo "ERROR: BASE-MANIFEST.txt 无 BASE_ROOTFS_SHA256"; exit 1; }
fi

MODE=${1:-release}
if [ "$MODE" = "local" ]; then
    SRC=${2:?用法: pull-base.sh local <本地 base-rootfs.tar.gz>}
elif [ "$MODE" = "release" ]; then
    SRC="$DL/$BASE_ROOTFS_NAME"
    GH_REPO=${BASE_REPO#https://github.com/}
    echo "=== 拉取底座 $BASE_VERSION ==="
    if [ -n "${GH_TOKEN:-}" ]; then
        # 私有仓库 browser_download_url 会返回 404，必须经 API asset 端点 + octet-stream 取签名链接
        ASSET_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/vnd.github+json" \
            "https://api.github.com/repos/${GH_REPO}/releases/tags/${BASE_VERSION}" \
          | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]==sys.argv[1]))' "$BASE_ROOTFS_NAME")
        URL="https://api.github.com/repos/${GH_REPO}/releases/assets/${ASSET_ID}"
        curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/octet-stream" -o "$SRC" "$URL"
        # 同时拉底座 manifest，供 smoke-check 校验补丁清单
        MANIFEST_ID=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/vnd.github+json" \
            "https://api.github.com/repos/${GH_REPO}/releases/tags/${BASE_VERSION}" \
          | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next((a["id"] for a in d["assets"] if a["name"]=="BASE-MANIFEST.txt"), ""))')
        [ -z "$MANIFEST_ID" ] || curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/octet-stream" -o "$DL/BASE-MANIFEST.txt" \
            "https://api.github.com/repos/${GH_REPO}/releases/assets/${MANIFEST_ID}"
    else
        URL="${BASE_REPO}/releases/download/${BASE_VERSION}/${BASE_ROOTFS_NAME}"
        echo "    $URL"
        curl -fsSL -o "$SRC" "$URL"
    fi
else
    echo "ERROR: 未知模式 $MODE (local|release)"; exit 1
fi

echo "校验 SHA256..."
echo "$BASE_ROOTFS_SHA256  $SRC" | sha256sum -c -
rm -rf "$RDIR" && mkdir -p "$RDIR"
# 保留底座 tar 内原始权限位（CI 非 root + umask 会剥掉组/其他写位，导致与 VM 产物不一致）
tar --same-permissions -xzf "$SRC" -C "$RDIR"
echo "=== 底座就绪: $RDIR ==="
