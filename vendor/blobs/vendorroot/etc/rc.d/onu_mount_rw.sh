#!/bin/sh
# [chroot] attach data UBI (mtd5); fh dirs are in rootfs overlay (no UBI mount)
export PATH=/fhrom/fhshell:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin
LOG() { logger -t onu-mount "$*" 2>/dev/null; }

UBIATTACH=/usr/sbin/ubiattach
[ -x "$UBIATTACH" ] || UBIATTACH=ubiattach

for d in /fhconf /fhbak /fhdata; do mkdir -p "$d" 2>/dev/null; done
[ -e /dev/ubi_ctrl ] || mknod /dev/ubi_ctrl c 10 127 2>/dev/null

mtd_no_by_label() {
    awk -v L="$1" 'index($0, "\"" L "\"") { n=$1; sub(/^mtd/,"",n); sub(/:$/,"",n); print n; exit }' /proc/mtd 2>/dev/null
}
ubi_by_mtd() {
    n="$1"
    for d in /sys/class/ubi/ubi*; do
        [ -f "$d/mtd_num" ] || continue
        [ "$(cat "$d/mtd_num" 2>/dev/null)" = "$n" ] && { basename "$d" | sed 's/^ubi//'; return; }
    done
}

U=""; N=""
for L in data rootfs_data; do
    N=$(mtd_no_by_label "$L")
    [ -n "$N" ] || continue
    [ -e "/dev/mtd$N" ] || mknod "/dev/mtd$N" c 90 $((N*2)) 2>/dev/null
    U=$(ubi_by_mtd "$N")
    if [ -z "$U" ]; then
        $UBIATTACH /dev/ubi_ctrl -m "$N" >/dev/null 2>&1
        U=$(ubi_by_mtd "$N")
    fi
    [ -n "$U" ] && { LOG "attached label=$L mtd=$N ubi$U"; break; }
done

mount_vol() {
    vol="$1"; dir="$2"
    [ -n "$U" ] || return 1
    for vd in /sys/class/ubi/ubi${U}_*; do
        [ -f "$vd/name" ] || continue
        [ "$(cat "$vd/name" 2>/dev/null)" = "$vol" ] || continue
        nm=$(basename "$vd")
        if [ ! -e "/dev/$nm" ]; then
            dv=$(cat "$vd/dev" 2>/dev/null); mai=${dv%%:*}; min=${dv##*:}
            [ -n "$mai" ] && mknod "/dev/$nm" c "$mai" "$min" 2>/dev/null
        fi
        mount -t ubifs "$nm" "$dir" 2>/dev/null || mount -t ubifs "ubi${U}:${vol}" "$dir" 2>/dev/null
        return $?
    done
    return 1
}

# [xg040-fh-in-rootfs] fhconf/fhbak/fhdata seed now live in the squashfs rootfs
# (as plain directories under /vendorroot/). OpenWrt mounts rootfs_data as the
# overlay upperdir, so writes to these dirs copy-up into /overlay/upper/vendorroot/
# and persist in the same UBI volume as /etc/config. Mounting a UBI volume or a
# tmpfs over them here would hide the seed -> do NOT do that anymore.
if [ -n "$U" ]; then
    mkdir -p /opt/upt/apps
    if mount_vol rootfs_data /opt/upt/apps; then
        # [empty-data] data image has no preset files: create runtime dirs for
        # vendor calibration copy (files populated by vendor at first boot)
        mkdir -p /opt/upt/apps/apps /opt/upt/apps/fhdata_offload/wlan /opt/upt/apps/fhdata_offload/cfgtest 2>/dev/null
    else
        LOG "rootfs_data volume mount failed (plain dir under overlay)"
    fi
fi

# keep serial console enabled (factory fhdrv_common_init disables UART if uart_conf missing)
[ -f /fhconf/uart_conf ] || echo 1 > /fhconf/uart_conf 2>/dev/null
