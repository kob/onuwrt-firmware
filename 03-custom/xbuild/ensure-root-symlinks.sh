#!/bin/bash
# ensure-root-symlinks.sh — 只读 rootfs 阶段创建并校验 ONU 根目录软链
# 唯一权威清单：fhrom/userfs/fhconf/fhdata/fhbak -> /vendorroot/<name>
# 不创建 configs（5.4/040 legacy，真机 0 文件且无引用）；lib64/var/run 属 L1 imm 底座。
# 注意：当前架构是 chroot /vendorroot 跑原厂态，厂商根目录视图（/lib、/usr/bin、
# /userfs/bin、/fhrom/bin、/opt/upt）全部在 /vendorroot 内；宿主根不应再有
# 旧 onuwrt-sdk-v2 的 /opt/vendor/6.6/... 目录树。
# 用法：ensure-root-symlinks.sh [--check-only] [rootfs_dir]
set -e
XB=$(cd "$(dirname "$0")" && pwd)
SDK=$(cd "$XB/../.." && pwd)
CFG=${XBUILD_CONFIG:-$SDK/xbuild.config}

cfg_bool() {
    grep -q "^CONFIG_$1=y" "$CFG" 2>/dev/null
}
cfg_get() {
    sed -n 's/^CONFIG_'"$1"'="\(.*\)"$/\1/p' "$CFG" 2>/dev/null | head -1
}

CHECK_ONLY=0
[ "${1:-}" = "--check-only" ] && { CHECK_ONLY=1; shift; }
R="${1:-$SDK/$(cfg_get L1_ARTIFACT || echo image/base-artifact/rootfs)}"
[ -d "$R/vendorroot" ] || { echo "ERROR: vendorroot not found in $R"; exit 1; }

# 从 Config.in 同源清单读取（本文件与 xbuild.py 的 ROOT_LINKS 保持一致）
LINKS="fhrom userfs fhconf fhdata fhbak"
if cfg_bool L3_LEGACY_CONFIGS_LINK; then
    LINKS="$LINKS configs"
fi

if [ "$CHECK_ONLY" -eq 0 ]; then
    if ! cfg_bool L3_ROOT_SYMLINKS; then
        echo "[xbuild] L3_ROOT_SYMLINKS=n, skip symlink creation"
        exit 0
    fi
    for n in $LINKS; do
        ln -sfn "/vendorroot/$n" "$R/$n"
    done
fi

bad=0
for n in $LINKS; do
    p="$R/$n"
    if [ ! -L "$p" ] || [ "$(readlink "$p")" != "/vendorroot/$n" ]; then
        echo "  FAIL $n -> /vendorroot/$n (actual: $(readlink "$p" 2>/dev/null || echo missing))"
        bad=$((bad+1))
    elif [ ! -d "$R/vendorroot/$n" ]; then
        echo "  FAIL target dir missing: /vendorroot/$n"
        bad=$((bad+1))
    else
        [ "$CHECK_ONLY" -eq 0 ] && echo "  OK /$n -> /vendorroot/$n"
    fi
done

# 防旧 SDK (onuwrt-sdk-v2) 残留：宿主根不应出现 /opt/vendor/6.6
if [ -e "$R/opt/vendor" ]; then
    echo "  FAIL 宿主根存在旧 SDK 的 /opt/vendor（当前架构为 chroot /vendorroot，不应有）"
    bad=$((bad+1))
fi

[ "$bad" -eq 0 ] || { echo "ERROR: root symlink gate failed ($bad)"; exit 1; }
echo "[xbuild] root symlink gate OK ($(echo $LINKS | wc -w) links)"
