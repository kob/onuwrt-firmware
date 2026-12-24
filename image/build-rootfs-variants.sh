#!/bin/bash
# Build xg040 rootfs squashfs variants (xepon/xgpon) from staging rootfs.
# Staging rootfs default = xepon; xgpon variant changes onu.poncfg.mode + vendor fhconf/poninfo seed.
# Usage: build-rootfs-variants.sh [both|xgpon|xepon]   (default: both, backward compatible)
set -e
cd "$(dirname "$0")/base-artifact"
R=rootfs
# 2026-12-24: 阻止原厂 wancc/protocolmgr/gdecms/fhshell 杀掉 OpenWrt dnsmasq（DHCPv4）
bash "$(dirname "$0")/fix-vendorroot-dnsmasq.sh" "$PWD/$R"
VARIANT=${1:-both}
case "$VARIANT" in
    both)   MODES="xepon xgpon" ;;
    xgpon)  MODES="xgpon" ;;
    xepon)  MODES="xepon" ;;
    *)      echo "ERROR: unknown variant '$VARIANT' (use both|xgpon|xepon)"; exit 2 ;;
esac
cp -p "$R/etc/config/onu" /tmp/onu.variant.bak
cp -p "$R/vendorroot/fhconf/poninfo" /tmp/poninfo.variant.bak
trap 'cp -p /tmp/onu.variant.bak "$R/etc/config/onu"; cp -p /tmp/poninfo.variant.bak "$R/vendorroot/fhconf/poninfo"; rm -f /tmp/onu.variant.bak /tmp/poninfo.variant.bak' EXIT
build() {
    mode="$1"; pm="$2"; out="rootfs-ponfix-$mode.sqfs"
    sed "s/option mode '[^']*'/option mode '$mode'/" /tmp/onu.variant.bak > "$R/etc/config/onu"
    sed "/config key 'pon_mode'/,/^\$/ s/option value '[0-9]*'/option value '$pm'/" /tmp/poninfo.variant.bak > "$R/vendorroot/fhconf/poninfo"
    touch -r /tmp/onu.variant.bak "$R/etc/config/onu"
    touch -r /tmp/poninfo.variant.bak "$R/vendorroot/fhconf/poninfo"
    rm -f "$out"
    mksquashfs "$R" "$out" -comp xz -b 131072 -all-root -noappend -mkfs-time 0 -quiet
    echo "$out size=$(stat -c%s "$out") md5=$(md5sum "$out" | cut -d' ' -f1)"
}
for m in $MODES; do
    [ "$m" = "xgpon" ] && build xgpon 4 || build xepon 2
done
