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

# 仅为注入到宿主机 rootfs 的本类模块生成 modules.dep / modules.alias 索引。
# /vendorroot 官方模块固定，索引与加载方式由 chroot 内原厂链维护，不纳入此处 depmod。
command -v depmod >/dev/null 2>&1 || { echo "ERROR: 宿主缺少 depmod（需 kmod 包）" >&2; exit 1; }
MODDIR="$R/lib/modules/6.6.23"
# 仓库里原有的 modules.builtin 为裸文件名列表（非内核标准 kernel/... 路径，会触发 depmod
# Invalid modules.builtin line），且误列可外置模块。本目录只装外置 ko，清空为标准空表，
# 内核内建模块由内核自身解析，无需在此声明。
: > "$MODDIR/modules.builtin"
: > "$MODDIR/modules.order"
rm -f "$MODDIR/modules.builtin.modinfo"
dep_err=$(depmod -b "$R" 6.6.23 2>&1 >/dev/null || true)
[ -z "$dep_err" ] || echo "$dep_err" >&2
echo "$dep_err" | grep -q "ERROR" && { echo "ERROR: depmod 报错" >&2; exit 1; }
for idx in modules.dep modules.dep.bin modules.alias modules.alias.bin; do
    [ -s "$MODDIR/$idx" ] || { echo "ERROR: depmod 未生成 $idx" >&2; exit 1; }
done
# 构建期自测索引可用（-C /dev/null 忽略宿主 /etc/modprobe.d 干扰）
modprobe -C /dev/null -S 6.6.23 -d "$R" --show nft-expr-redir 2>/dev/null | grep -q "nft_redir.ko" \
    || { echo "ERROR: modprobe 无法通过 alias nft-expr-redir 定位 nft_redir.ko" >&2; exit 1; }

# 最小 /etc/modules.d 列表：nft_redir（fw4 redirect/DNS 劫持依赖）与 socket diag。
# tproxy/socket/shim 9 个模块依赖 insmod 命令行参数注入符号地址，禁止放入 modules.d，
# 由 /etc/init.d/onu-nft-extra 调用 /etc/rc.d/onu_nft_extra.sh 显式加载。
mkdir -p "$R/etc/modules.d"
cat > "$R/etc/modules.d/30-onu-6.6.23" <<'EOF'
nft_redir
inet_diag
tcp_diag
udp_diag
raw_diag
EOF
echo "=== 内核模块已注入 $R/lib/modules/6.6.23（$(ls "$R/lib/modules/6.6.23"/*.ko | wc -l) 个 ko，depmod 索引 + 30-onu-6.6.23 已生成） ==="
