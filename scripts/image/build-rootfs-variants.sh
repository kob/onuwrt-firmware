#!/bin/bash
# build-rootfs-variants.sh — 从 out/rootfs staging 生成 XGPON / EPON squashfs 到 out/artifacts/
# Staging 默认 xgpon 配置；变体通过临时改 etc/config/onu 的 mode 与 vendorroot/fhconf/poninfo 生成，退出时恢复。
# 用法: bash scripts/image/build-rootfs-variants.sh [both|xgpon|xepon]   (默认 both)
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
ART="$SDK/out/artifacts"
mkdir -p "$ART"
R="$SDK/out/rootfs"
[ -d "$R" ] || { echo "ERROR: staging rootfs missing: $R"; exit 1; }

VARIANT=${1:-both}
case "$VARIANT" in
    both)   MODES="xepon xgpon" ;;
    xgpon)  MODES="xgpon" ;;
    xepon)  MODES="xepon" ;;
    *)      echo "ERROR: unknown variant '$VARIANT' (use both|xgpon|xepon)"; exit 2 ;;
esac

BAK_ONU=$(mktemp "$SDK/out/.onu.variant.XXXXXX")
BAK_PON=$(mktemp "$SDK/out/.poninfo.variant.XXXXXX")
BAK_BINFO=$(mktemp "$SDK/out/.binfo.variant.XXXXXX")
BAK_BOARD=$(mktemp "$SDK/out/.boardimpl.variant.XXXXXX")
BAK_LED=$(mktemp "$SDK/out/.ledconf.variant.XXXXXX")
cp -p "$R/vendorroot/lib/fhdrv_kdrv_board_impl.ko" "$BAK_BOARD"
cp -p "$R/vendorroot/userfs/led.conf" "$BAK_LED"
XEPON_LED="$SDK/deliverables/overlays/xepon-led"
cp -p "$R/etc/onu-build-info" "$BAK_BINFO"
cp -p "$R/etc/config/onu" "$BAK_ONU"
cp -p "$R/vendorroot/fhconf/poninfo" "$BAK_PON"
trap 'cp -p "$BAK_ONU" "$R/etc/config/onu"; cp -p "$BAK_PON" "$R/vendorroot/fhconf/poninfo"; cp -p "$BAK_BINFO" "$R/etc/onu-build-info"; cp -p "$BAK_BOARD" "$R/vendorroot/lib/fhdrv_kdrv_board_impl.ko"; cp -p "$BAK_LED" "$R/vendorroot/userfs/led.conf"; rm -f "$BAK_ONU" "$BAK_PON" "$BAK_BINFO" "$BAK_BOARD" "$BAK_LED"' EXIT

build() {
    mode="$1"; pm="$2"; out="$ART/rootfs-ponfix-$mode.sqfs"
    sed "s/option mode '[^']*'/option mode '$mode'/" "$BAK_ONU" > "$R/etc/config/onu"
    sed "/config key 'pon_mode'/,/^\$/ s/option value '[0-9]*'/option value '$pm'/" "$BAK_PON" > "$R/vendorroot/fhconf/poninfo"
    touch -r "$BAK_ONU" "$R/etc/config/onu"
    touch -r "$BAK_PON" "$R/vendorroot/fhconf/poninfo"
    if [ "$mode" = "xepon" ] && [ -f "$XEPON_LED/fhdrv_kdrv_board_impl.ko" ]; then
        cp -p "$XEPON_LED/fhdrv_kdrv_board_impl.ko" "$R/vendorroot/lib/fhdrv_kdrv_board_impl.ko"
        cp -p "$XEPON_LED/led.conf" "$R/vendorroot/userfs/led.conf"
    fi
    sed -i "s/^PON_VARIANT=.*/PON_VARIANT='$mode'/" "$R/etc/onu-build-info"
    rm -f "$out"
    mksquashfs "$R" "$out" -comp xz -b 131072 -all-root -noappend -mkfs-time 0 -quiet
    echo "$out size=$(stat -c%s "$out") md5=$(md5sum "$out" | cut -d' ' -f1)"
    cp -p "$BAK_BOARD" "$R/vendorroot/lib/fhdrv_kdrv_board_impl.ko"
    cp -p "$BAK_LED" "$R/vendorroot/userfs/led.conf"
}
for m in $MODES; do
    [ "$m" = "xgpon" ] && build xgpon 4 || build xepon 2
done
