#!/bin/bash
# ensure-root-symlinks.sh — 只读 rootfs 阶段创建并校验 ONU 根目录软链
# 唯一权威清单：fhrom/userfs/fhconf/fhdata/fhbak -> /vendorroot/<name>
# 不创建 configs（5.4/040 legacy，真机 0 文件且无引用）；lib64/var/run 属 L1 imm 底座。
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

# /opt 必须是真实目录（不是软链）：厂商 check_rootkit.ko 等按绝对路径遍历
# opt/upt/...，缺 /opt 会让内核空指针 panic（实测 boot loop）。
# /opt/vendor/6.6/lib 是厂商 glibc loader 路径（onu-ctl glrun、onu_ponlib VLIB 使用），
# 指向 /vendorroot/lib（真机原始布局为相对链 ../../../vendorroot/lib）。
OPT_LOADER_LINK="../../../vendorroot/lib"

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

# /opt 门禁：真实目录 + upt/apps 存在 + loader 软链指向 /vendorroot/lib
if [ -L "$R/opt" ]; then
    echo "  FAIL /opt 是软链（check_rootkit 需要真实目录 opt/upt）"
    bad=$((bad+1))
elif [ ! -d "$R/opt/upt/apps" ]; then
    echo "  FAIL /opt/upt/apps 缺失（厂商 check_rootkit.ko 会内核 panic）"
    bad=$((bad+1))
elif [ ! -L "$R/opt/vendor/6.6/lib" ] || [ "$(readlink "$R/opt/vendor/6.6/lib")" != "$OPT_LOADER_LINK" ]; then
    echo "  FAIL /opt/vendor/6.6/lib -> $OPT_LOADER_LINK (actual: $(readlink "$R/opt/vendor/6.6/lib" 2>/dev/null || echo missing))"
    bad=$((bad+1))
elif [ ! -d "$R/vendorroot/lib" ]; then
    echo "  FAIL target dir missing: /vendorroot/lib"
    bad=$((bad+1))
else
    [ "$CHECK_ONLY" -eq 0 ] && echo "  OK /opt (real dir) + /opt/vendor/6.6/lib -> $OPT_LOADER_LINK"
fi

[ "$bad" -eq 0 ] || { echo "ERROR: root symlink gate failed ($bad)"; exit 1; }
echo "[xbuild] root symlink gate OK ($(echo $LINKS | wc -w) links + /opt tree)"
