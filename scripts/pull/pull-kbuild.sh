#!/bin/bash
# pull-kbuild.sh — 从 onuwrt-kbuild Release 拉取 pinned 外编模块并注入 rootfs
# 默认按 kbuild.lock 固定版本；KBUILD_RELEASE_OVERRIDE 用于上游 kbuild 发布联动
# 有 GH_TOKEN 时走 API asset 端点（兼容私有仓库），无 GH_TOKEN 时走公开 browser 下载链接
set -e
FW=$(cd "$(dirname "$0")/../.." && pwd)
source "$FW/kbuild.lock"
DL="$FW/out/downloads"
R="$FW/out/rootfs"
GH_REPO=${KBUILD_REPO#https://github.com/}

download_asset() {
    local tag="$1" name="$2" out="$3"
    mkdir -p "$DL"
    if [ -n "${GH_TOKEN:-}" ]; then
        local asset_id
        asset_id=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/vnd.github+json" \
            "https://api.github.com/repos/${GH_REPO}/releases/tags/${tag}" \
          | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(a["id"] for a in d["assets"] if a["name"]==sys.argv[1]))' "$name")
        curl -fsSL -H "Authorization: Bearer $GH_TOKEN" \
            -H "Accept: application/octet-stream" -o "$out" \
            "https://api.github.com/repos/${GH_REPO}/releases/assets/${asset_id}"
    else
        curl -fsSL --retry 3 -o "$out" \
            "https://github.com/${GH_REPO}/releases/download/${tag}/${name}"
    fi
}

SHA="$KBUILD_MODULE_SHA256"
if [ -n "${KBUILD_RELEASE_OVERRIDE:-}" ]; then
    KBUILD_RELEASE="$KBUILD_RELEASE_OVERRIDE"
    download_asset "$KBUILD_RELEASE" "KBUILD-MANIFEST.txt" "$DL/KBUILD-MANIFEST.txt"
    MANIFEST_SHA=$(awk -F= -v k="MODULE_SHA256_${KBUILD_MODULE}" '$1==k{print $2}' "$DL/KBUILD-MANIFEST.txt")
    [ -n "$MANIFEST_SHA" ] && SHA="$MANIFEST_SHA"
fi

echo "=== 拉取外编模块 $KBUILD_MODULE @ $KBUILD_RELEASE ==="
download_asset "$KBUILD_RELEASE" "$KBUILD_MODULE" "$DL/$KBUILD_MODULE"
echo "$SHA  $DL/$KBUILD_MODULE" | sha256sum -c -

# 注入本仓库 kmods/lib/modules/6.6.23（设备厂商 6.6.23 内核 ABI 对齐的 ko 包），
# 并清掉底座 rootfs 里上游 6.12 kmod，避免混入不兼容 vermagic。
MODSRC="$FW/kmods/lib/modules/6.6.23"
[ -d "$MODSRC" ] || { echo "ERROR: 缺少内核模块目录: $MODSRC"; exit 1; }
rm -rf "$R/lib/modules"/6.*
mkdir -p "$R/lib/modules/6.6.23"
cp -a "$MODSRC/." "$R/lib/modules/6.6.23/"
cp -f "$DL/$KBUILD_MODULE" "$R/lib/modules/6.6.23/$KBUILD_MODULE"

# 仅为注入到宿主机 rootfs 的本类模块生成 modules.dep / modules.alias 索引。
# /vendorroot 官方模块固定，索引与加载方式由 chroot 内原厂链维护，不纳入此处 depmod。
export PATH="$PATH:/usr/sbin:/sbin"
command -v depmod >/dev/null 2>&1 || { echo "ERROR: 宿主缺少 depmod（需 kmod 包）" >&2; exit 1; }
MODDIR="$R/lib/modules/6.6.23"
: > "$MODDIR/modules.builtin"
: > "$MODDIR/modules.order"
rm -f "$MODDIR/modules.builtin.modinfo"
dep_err=$(depmod -b "$R" 6.6.23 2>&1 >/dev/null || true)
[ -z "$dep_err" ] || echo "$dep_err" >&2
echo "$dep_err" | grep -q "ERROR" && { echo "ERROR: depmod 报错" >&2; exit 1; }
for idx in modules.dep modules.dep.bin modules.alias modules.alias.bin; do
    [ -s "$MODDIR/$idx" ] || { echo "ERROR: depmod 未生成 $idx" >&2; exit 1; }
done
modprobe -d "$R" -S 6.6.23 -n -v nft-expr-redir 2>/dev/null | grep -q "nft_redir.ko" \
    || { echo "ERROR: modprobe 无法通过 alias nft-expr-redir 定位 nft_redir.ko" >&2; exit 1; }

mkdir -p "$R/etc/modules.d"
cat > "$R/etc/modules.d/30-onu-6.6.23" <<'MODS'
nft_redir
inet_diag
tcp_diag
udp_diag
raw_diag
netlink_diag
MODS
echo "=== 内核模块已注入 $R/lib/modules/6.6.23（$(ls "$R/lib/modules/6.6.23"/*.ko | wc -l) 个 ko，depmod 索引 + 30-onu-6.6.23 已生成） ==="

# 包管理器安装记录：让 apk 识别 kmods/ 下手置 ko 为已安装的 kmod-* 包（含内核内建 kmod-tun）。
# 25.12 底座使用 apk（/lib/apk/db/installed + /etc/apk/world）；24.10/opkg 底座无该库时自动跳过。
APK_FRAG="$FW/kmods/apk/installed.fragment"
APK_WORLD_FRAG="$FW/kmods/apk/world.fragment"
if [ -f "$R/lib/apk/db/installed" ] && [ -f "$APK_FRAG" ]; then
    APK_DB="$R/lib/apk/db/installed"
    # apk v2 DB 字段值不得有前导空格：D:/p:/i: 后多一个空格会产生空依赖 token，
    # 使 apk_blob_pull_deps 失败并把整包标 uninstallable（求解器报 (no such package)）。
    # 上游 clean-kmod.py 曾写出 'D: '，此处兜底归一化，避免坏底座流入固件。
    sed -i 's/^\([Dpi]:\) /\1/' "$APK_DB"
    APK_WORLD="$R/etc/apk/world"
    # 逐包补齐：底座可能已登记部分 kmod-*（如 kmod-inet-diag），不能再按单包标记整体跳过，
    # 否则其余外置 ko 不会写入 apk 数据库。只追加缺失的 stanza，保持幂等。
    missing=$(python3 - "$APK_DB" "$APK_FRAG" <<'PYEOF'
import sys
db, frag = open(sys.argv[1]).read(), open(sys.argv[2]).read()
present = {l[2:] for l in db.splitlines() if l.startswith('P:')}
out = []
for stanza in frag.split('\n\n'):
    pkg = next((l[2:] for l in stanza.splitlines() if l.startswith('P:')), None)
    if pkg and pkg not in present and stanza.strip():
        out.append(stanza.strip())
print('\n\n'.join(out))
PYEOF
)
    if [ -n "$missing" ]; then
        [ -s "$APK_DB" ] && [ "$(tail -c 1 "$APK_DB" | od -An -tx1 | tr -d ' \n')" != "0a" ] && printf '\n' >> "$APK_DB"
        printf '\n%s\n' "$missing" >> "$APK_DB"
        echo "=== apk 安装记录已补齐缺失 kmod stanza: $(printf '%s\n' "$missing" | grep -c '^P:') ==="
    else
        echo "=== apk 安装记录已完整，跳过注入 ==="
    fi
    if [ -f "$APK_WORLD" ] && [ -f "$APK_WORLD_FRAG" ]; then
        while IFS= read -r _kp; do
            [ -n "$_kp" ] || continue
            grep -q "^${_kp}\([=@ ]\|$\)" "$APK_WORLD" || printf '%s\n' "$_kp" >> "$APK_WORLD"
        done < "$APK_WORLD_FRAG"
    fi
    # 生成 apk 文件清单 /lib/apk/packages/<pkg>.list：passwall 等脚本用 `[ -s <pkg>.list ]`
    # 判断 kmod 依赖是否安装（不读 /lib/apk/db/installed）。按 stanza 的 F:/R: 还原绝对路径；
    # 无文件的内置占位包（内核 built-in）写一个空行，保证清单存在且非空。
    mkdir -p "$R/lib/apk/packages"
    python3 - "$APK_FRAG" "$R/lib/apk/packages" <<'PYEOF'
import os, sys
frag, outdir = sys.argv[1], sys.argv[2]
written = 0
for stanza in open(frag, encoding='utf-8').read().split('\n\n'):
    lines = [l for l in stanza.splitlines() if l.strip()]
    pkg = next((l[2:] for l in lines if l.startswith('P:')), None)
    if not pkg:
        continue
    paths, cur = [], ''
    for l in lines:
        if l.startswith('F:'):
            cur = l[2:].strip('/')
        elif l.startswith('R:'):
            paths.append('/' + '/'.join(x for x in (cur, l[2:].split()[0]) if x))
    with open(os.path.join(outdir, pkg + '.list'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(paths) + '\n' if paths else '\n')
    written += 1
print('=== apk 文件清单已生成: %d 个 kmod-*.list ===' % written)
PYEOF
fi
