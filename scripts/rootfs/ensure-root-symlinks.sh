#!/bin/bash
# ensure-root-symlinks.sh — 只读 rootfs 阶段创建并校验 ONU 根目录软链与 /opt 树
# 根目录软链权威清单：fhrom/userfs/fhconf/fhdata/fhbak -> /vendorroot/<name>
# EN8811H 2.5G MD32 固件软链：/lib/firmware/EthMD32.{DSP,dm}.bin ->
#   ../../vendorroot/lib/firmware/EthMD32.{DSP,dm}.bin（与 24.10 黄金可用基线一致；
#   缺失会导致 MD32 退化为内建 23022301、2G5_ADV/LPA 异常、eth0 Down/100M）。
# /opt 树与已验证可用的 20261223 固件保持一致：
#   /opt/upt/apps、/opt/upt/framework 为真实目录（厂商 check_rootkit.ko 的 workqueue
#   以宿主根解析相对路径 opt/upt/；host 侧 onu_mount_rw.sh 也把 /opt/upt/apps 链到 /overlay/apps）
#   /opt/vendor/6.6/lib -> ../../../vendorroot/lib 为软链，指向 chroot 内的 glibc 库与 loader，
#   供 onu-ctl 的 GL_LD/GL_LIB、onu_ponlib.lua 与 luci.onu 的 VLIB_ENV 使用（不是额外的库副本）。
# 不创建 configs（5.4/040 legacy，真机 0 文件且无引用）；lib64/var/run 属 L1 imm 底座。
# 用法：ensure-root-symlinks.sh [--check-only] [rootfs_dir]
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
CFG=${XBUILD_CONFIG:-$SDK/xbuild.config}

cfg_bool() {
    grep -q "^CONFIG_$1=y" "$CFG" 2>/dev/null
}
cfg_get() {
    sed -n 's/^CONFIG_'"$1"'="\(.*\)"$/\1/p' "$CFG" 2>/dev/null | head -1
}

CHECK_ONLY=0
[ "${1:-}" = "--check-only" ] && { CHECK_ONLY=1; shift; }
R="${1:-$SDK/$(cfg_get L1_ARTIFACT || echo out/rootfs)}"
[ -d "$R/vendorroot" ] || { echo "ERROR: vendorroot not found in $R"; exit 1; }

# 从 Config.in 同源清单读取（本文件与 xbuild.py 的 ROOT_LINKS 保持一致）
LINKS="fhrom userfs fhconf fhdata fhbak"
if cfg_bool L3_LEGACY_CONFIGS_LINK; then
    LINKS="$LINKS configs"
fi

OPT_LOADER_LINK="../../../vendorroot/lib"
FW_LINKS="EthMD32.DSP.bin EthMD32.dm.bin"

if [ "$CHECK_ONLY" -eq 0 ]; then
    if ! cfg_bool L3_ROOT_SYMLINKS; then
        echo "[xbuild] L3_ROOT_SYMLINKS=n, skip symlink creation"
        exit 0
    fi
    for n in $LINKS; do
        ln -sfn "/vendorroot/$n" "$R/$n"
    done
    mkdir -p "$R/opt/upt/apps" "$R/opt/upt/framework" "$R/opt/vendor/6.6"
    ln -sfn "$OPT_LOADER_LINK" "$R/opt/vendor/6.6/lib"
    mkdir -p "$R/lib/firmware"
    for f in $FW_LINKS; do
        ln -sfn "../../vendorroot/lib/firmware/$f" "$R/lib/firmware/$f"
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

# EN8811H MD32 固件软链门禁
for f in $FW_LINKS; do
    p="$R/lib/firmware/$f"
    want="../../vendorroot/lib/firmware/$f"
    if [ ! -L "$p" ] || [ "$(readlink "$p")" != "$want" ]; then
        echo "  FAIL /lib/firmware/$f -> $want (actual: $(readlink "$p" 2>/dev/null || echo missing))"
        bad=$((bad+1))
    elif [ ! -f "$R/vendorroot/lib/firmware/$f" ]; then
        echo "  FAIL MD32 firmware target missing: /vendorroot/lib/firmware/$f"
        bad=$((bad+1))
    else
        [ "$CHECK_ONLY" -eq 0 ] && echo "  OK /lib/firmware/$f -> $want"
    fi
done

# /opt 门禁：真实目录 + upt/apps、upt/framework + loader 软链指向 /vendorroot/lib
if [ -L "$R/opt" ]; then
    echo "  FAIL /opt 是软链（厂商 check_rootkit.ko 需宿主根真实目录 opt/upt）"
    bad=$((bad+1))
elif [ ! -d "$R/opt/upt/apps" ] || [ ! -d "$R/opt/upt/framework" ]; then
    echo "  FAIL /opt/upt/{apps,framework} 缺失（与 20261223 可用基线不一致）"
    bad=$((bad+1))
elif [ ! -L "$R/opt/vendor/6.6/lib" ] || [ "$(readlink "$R/opt/vendor/6.6/lib")" != "$OPT_LOADER_LINK" ]; then
    echo "  FAIL /opt/vendor/6.6/lib -> $OPT_LOADER_LINK (actual: $(readlink "$R/opt/vendor/6.6/lib" 2>/dev/null || echo missing))"
    bad=$((bad+1))
elif [ ! -d "$R/vendorroot/lib" ]; then
    echo "  FAIL target dir missing: /vendorroot/lib"
    bad=$((bad+1))
else
    [ "$CHECK_ONLY" -eq 0 ] && echo "  OK /opt tree (upt/apps + upt/framework + vendor/6.6/lib -> $OPT_LOADER_LINK)"
fi

[ "$bad" -eq 0 ] || { echo "ERROR: root symlink gate failed ($bad)"; exit 1; }
echo "[xbuild] root symlink gate OK ($(echo $LINKS $FW_LINKS | wc -w) links + /opt tree)"
