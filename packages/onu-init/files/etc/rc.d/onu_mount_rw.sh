#!/bin/sh
# [reserve-v1] XG-040 7-partition UBI mount map
# DTB top-level partitions:
#   mtd0 bootloader / mtd1 romfile / mtd2 KernelA / mtd3 RootfsA
#   mtd4 rootfs_data / mtd5 reserve / mtd6 factory
# Volume map:
#   rootfs_data: full-volume overlay; /opt/upt/apps -> /overlay/apps
#   reserve:     userdata -> /fhconf, fhbak -> /fhbak
#   factory:     fhdata/first volume -> /fhdata (ro)
# First boot: if /fhconf or /fhbak is empty, seed from
#   /usr/share/onu/reserve-seed/{fhconf,fhbak} (scrubbed from real device).

mount_rw() {
    d="$1"
    mkdir -p "$d"
    if ! touch "$d/.rwprobe" 2>/dev/null; then
        mount -t tmpfs -o size=4m,mode=0777 tmpfs "$d" 2>/dev/null \
            || logger -t onu-66 "WARN tmpfs $d failed"
    fi
    rm -f "$d/.rwprobe"
}
for d in /overlay; do
    mount_rw "$d"
done
mkdir -p /var/log /var/run /var/lock /tmp /dev/pts /dev/shm

UBIATTACH=/usr/sbin/ubiattach
UBIMKVOL=/usr/sbin/ubimkvol
[ -x "$UBIATTACH" ] || UBIATTACH=ubiattach
[ -x "$UBIMKVOL" ] || UBIMKVOL=ubimkvol

mtd_no_by_label() {
    awk -v L="$1" '
        index($0, "\"" L "\"") {
            n=$1; sub(/^mtd/,"",n); sub(/:$/,"",n); print n; exit
        }
    ' /proc/mtd 2>/dev/null
}

ubi_by_mtd() {
    n="$1"
    for d in /sys/class/ubi/ubi*; do
        [ -f "$d/mtd_num" ] || continue
        [ "$(cat "$d/mtd_num" 2>/dev/null)" = "$n" ] && {
            basename "$d" | sed 's/^ubi//'
            return
        }
    done
}

ensure_mtd_node() {
    n="$1"
    [ -e "/dev/mtd$n" ] || mknod "/dev/mtd$n" c 90 $((n * 2)) 2>/dev/null
}

ensure_ubi_node() {
    u="$1"
    maj=$(awk '$2=="ubi"{print $1; exit}' /proc/devices 2>/dev/null)
    [ -n "$maj" ] || maj=254
    [ -e "/dev/ubi$u" ] || mknod "/dev/ubi$u" c "$maj" $((u * 2)) 2>/dev/null
}

attach_label() {
    label="$1"
    n=$(mtd_no_by_label "$label")
    [ -n "$n" ] || { logger -t onu-66 "no mtd partition labelled $label"; return 1; }
    ensure_mtd_node "$n"
    [ -e /dev/ubi_ctrl ] || mknod /dev/ubi_ctrl c 10 127 2>/dev/null
    u=$(ubi_by_mtd "$n")
    if [ -z "$u" ]; then
        $UBIATTACH /dev/ubi_ctrl -m "$n" >/dev/null 2>&1
        u=$(ubi_by_mtd "$n")
    fi
    [ -n "$u" ] || { logger -t onu-66 "attach $label(mtd$n) failed"; return 1; }
    ensure_ubi_node "$u"
    echo "$u"
}

vol_index_by_name() {
    u="$1"; want="$2"
    for d in /sys/class/ubi/ubi${u}_*; do
        [ -f "$d/name" ] || continue
        [ "$(cat "$d/name" 2>/dev/null)" = "$want" ] && {
            basename "$d" | sed "s/^ubi${u}_//"
            return
        }
    done
}

vol_name_by_index() {
    u="$1"; idx="$2"
    cat "/sys/class/ubi/ubi${u}_${idx}/name" 2>/dev/null
}

ensure_volume() {
    u="$1"; name="$2"; size="$3"
    idx=$(vol_index_by_name "$u" "$name")
    [ -n "$idx" ] && return 0
    if [ -n "$size" ]; then
        $UBIMKVOL "/dev/ubi$u" -N "$name" -s "$size" >/dev/null 2>&1
    else
        $UBIMKVOL "/dev/ubi$u" -N "$name" -m >/dev/null 2>&1
    fi
}

mount_volume() {
    u="$1"; name="$2"; dir="$3"; opts="$4"
    mkdir -p "$dir"
    mount -t ubifs $opts "ubi${u}:${name}" "$dir" >/dev/null 2>&1
}

seed_volume() {
    dir="$1"; src="$2"; marker="$3"
    # 只在卷为空（首次）时灌入脱敏预置数据，绝不覆盖正常配置
    [ -e "$marker" ] && return 0
    [ -d "$src" ] || return 0
    _cnt=$(ls -A "$dir" 2>/dev/null | wc -l)
    [ "$_cnt" -gt 0 ] && { touch "$marker"; return 0; }
    cp -a "$src"/. "$dir"/ 2>/dev/null
    sync
    touch "$marker" 2>/dev/null
    logger -t onu-66 "seeded $dir from $src"
}

mount_six_partition_ubi() {
    for d in /fhdata /fhconf /fhbak; do
        mountpoint -q "$d" 2>/dev/null && umount "$d" 2>/dev/null
    done
    mkdir -p /opt/upt /fhconf /fhbak /fhdata

    RD_U=$(attach_label rootfs_data)
    RS_U=$(attach_label reserve)
    FA_U=$(attach_label factory)

    # apps volume removed: /opt/upt/apps is a symlink into rootfs_data (overlay)
    if touch /overlay/.apps_rwtest 2>/dev/null; then
        rm -f /overlay/.apps_rwtest
        mkdir -p /overlay/apps 2>/dev/null
        if [ ! -L /opt/upt/apps ]; then
            rm -rf /opt/upt/apps 2>/dev/null
            ln -s /overlay/apps /opt/upt/apps 2>/dev/null
        fi
    else
        logger -t onu-66 "overlay not writable; apps symlink skipped"
    fi

    # reserve(mtd5, 5MB) 承载 userdata/fhbak：从 rootfs_data 迁出，物理隔离
    if [ -n "$RS_U" ]; then
        ensure_volume "$RS_U" userdata 2400KiB
        ensure_volume "$RS_U" fhbak 2400KiB
        mount_volume "$RS_U" userdata /fhconf ""
        mount_volume "$RS_U" fhbak /fhbak ""
        SEED=/usr/share/onu/reserve-seed
        seed_volume /fhconf "$SEED/fhconf" /fhconf/.reserve-seeded
        seed_volume /fhbak  "$SEED/fhbak"  /fhbak/.reserve-seeded
        chmod 700 /fhbak 2>/dev/null
    fi

    # factory(mtd6) keeps the old mtd9 fhdata UBI volume.
    if [ -n "$FA_U" ]; then
        FV=$(vol_index_by_name "$FA_U" fhdata)
        if [ -n "$FV" ]; then
            mount_volume "$FA_U" fhdata /fhdata "-o ro"
        else
            FVNAME=$(vol_name_by_index "$FA_U" 0)
            [ -n "$FVNAME" ] && mount_volume "$FA_U" "$FVNAME" /fhdata "-o ro"
        fi
    fi
    logger -t onu-66 "ubi mount: rootfs_data=ubi${RD_U} reserve=ubi${RS_U} factory=ubi${FA_U}"
}
mount_single_container_ubi() {
    # [chainloader 5分区] mtd5 label=data 单 UBI 容器: fhconf /fhconf, fhbak /fhbak, fhdata /fhdata(rw)
    for d in /fhdata /fhconf /fhbak; do
        mountpoint -q "$d" 2>/dev/null && umount "$d" 2>/dev/null
    done
    mkdir -p /opt/upt /fhconf /fhbak /fhdata
    CONT_LABEL=${1:-data}
    D_U=$(attach_label "$CONT_LABEL")
    [ -n "$D_U" ] || { logger -t onu-66 "single-container attach $CONT_LABEL failed"; return 1; }

    # apps volume removed: /opt/upt/apps is a symlink into rootfs_data (overlay)
    if touch /overlay/.apps_rwtest 2>/dev/null; then
        rm -f /overlay/.apps_rwtest
        mkdir -p /overlay/apps 2>/dev/null
        if [ ! -L /opt/upt/apps ]; then
            rm -rf /opt/upt/apps 2>/dev/null
            ln -s /overlay/apps /opt/upt/apps 2>/dev/null
        fi
    else
        logger -t onu-66 "overlay not writable; apps symlink skipped"
    fi

    mount_volume "$D_U" fhconf /fhconf ""
    mount_volume "$D_U" fhbak /fhbak ""
    mount_volume "$D_U" fhdata /fhdata ""
    SEED=/usr/share/onu/reserve-seed
    seed_volume /fhconf "$SEED/fhconf" /fhconf/.reserve-seeded
    seed_volume /fhbak  "$SEED/fhbak"  /fhbak/.reserve-seeded
    chmod 700 /fhbak 2>/dev/null
    logger -t onu-66 "ubi mount: single container ubi${D_U} (fhconf/fhbak/fhdata/rootfs_data)"
}

# 分支决策(2026-12-03)：不只看 "data" label。
# 新布局把 fhconf/fhbak/fhdata 全装进 mtd4(rootfs_data) 单容器(data-ubi.img 4卷)，
# 而 DTB 的 mtd4 label 仍是 rootfs_data(无 data label)，旧判断会误走 six_partition
# 去找独立 reserve/factory 分区 -> /fhconf /fhbak /fhdata 全挂不出来。
# 新判断：先探测 rootfs_data 容器里是否有 fhconf 卷，有就走 single_container。
single_container_label=""
for L in data rootfs_data; do
    N=$(mtd_no_by_label "$L")
    [ -n "$N" ] || continue
    ensure_mtd_node "$N"
    [ -e /dev/ubi_ctrl ] || mknod /dev/ubi_ctrl c 10 127 2>/dev/null
    U=$(ubi_by_mtd "$N")
    if [ -z "$U" ]; then
        $UBIATTACH /dev/ubi_ctrl -m "$N" >/dev/null 2>&1
        U=$(ubi_by_mtd "$N")
    fi
    [ -n "$U" ] || continue
    if [ -n "$(vol_index_by_name "$U" fhconf)" ]; then
        single_container_label="$L"
        break
    fi
done
if [ -n "$single_container_label" ]; then
    logger -t onu-66 "single-container detected on label=$single_container_label"
    mount_single_container_ubi "$single_container_label"
else
    mount_six_partition_ubi
fi

# BOSA table: read-only template can be hidden by tmpfs; restore when absent.
if [ ! -s /fhdata/table ] && [ -s /opt/vendor/6.6/bosa/fhdata/table ]; then
    cp -f /opt/vendor/6.6/bosa/fhdata/table /fhdata/table
    logger -t onu-66 "BOSA table restored from read-only template"
fi
# Vendor default config templates used by fh_ponmode_init / fhdata_init.
for f in factory_conf sysinfo_conf apt_status register_config_ok; do
    if [ ! -e "/fhconf/$f" ] && [ -e "/fhrom/fhconf/$f" ]; then
        cp -f "/fhrom/fhconf/$f" "/fhconf/$f"
    fi
done
# 040 per-device calibration seeds on first boot.
if [ ! -s /fhdata/bosa_calib.bin ] && [ -s /opt/vendor/6.6/bosa/xg040_bob_512.bin ]; then
    cp -f /opt/vendor/6.6/bosa/xg040_bob_512.bin /fhdata/bosa_calib.bin
    logger -t onu-66 "bosa_calib seeded to /fhdata"
fi
# en7572.ko reads /etc/lddla/bob.conf (512B seed derived from /fhdata/table).
# /configs was a 5.4/040 legacy path and is intentionally absent on 5855F.
# [v7] RI: 不写 flash。首启从厂商种子解析成文本快照 /etc/lddla/ri.conf（+ uci）。
if [ ! -s /etc/lddla/ri.conf ] && [ -s /opt/vendor/6.6/bosa/xg040_ri_512.bin ] && [ -x /usr/script/gen_ri_conf.sh ]; then
    /usr/script/gen_ri_conf.sh /opt/vendor/6.6/bosa/xg040_ri_512.bin >/tmp/xg040_ri_boot.log 2>&1 || true
fi
# libfhsysmgr.so reads /fhdata/{factory_conf,sysinfo_conf} directly.
for f in factory_conf sysinfo_conf apt_status register_config_ok; do
    if [ ! -e "/fhdata/$f" ]; then
        if [ -e "/opt/vendor/6.6/bosa/fhdata/$f" ]; then
            cp -f "/opt/vendor/6.6/bosa/fhdata/$f" "/fhdata/$f"
        elif [ -e "/fhrom/fhconf/$f" ]; then
            cp -f "/fhrom/fhconf/$f" "/fhdata/$f"
        fi
    fi
done
chmod 0777 /fhdata /fhconf 2>/dev/null

