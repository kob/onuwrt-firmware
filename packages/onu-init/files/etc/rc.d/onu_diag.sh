#!/bin/sh
# [方向 E / v3] 开机自检快照。首刷串口直接 `cat /var/xg040-boot-status`
# 即可按验收顺序看到 MTD / ko / 板型 / BOSA / 网络设备 / 进程，不必逐条敲。
OUT=/var/xg040-boot-status
{
    echo "=== XG040 6.6.23 boot status ==="
    echo "kernel   : $(uname -r)"
    echo "-- /proc/mtd (期望 10 个分区) --"; cat /proc/mtd 2>/dev/null
    echo "-- 已加载主链 ko --"
    lsmod 2>/dev/null | grep -E 'module_sel|tccicmd|fhdrv|xpon|en7572|phy_10g|ponvlan|pon_dev' \
        || echo '(none)'
    echo "-- 板型 --"; cat /proc/driver/fh_hw_cfg 2>/dev/null || echo missing
    echo "-- PON 模式 --"; cat /proc/tc3162/sys_xpon_mode 2>/dev/null || echo missing
    echo "-- BOSA --"; ls -l /fhdata/table 2>/dev/null
    md5sum /fhdata/table 2>/dev/null
    ls -l /etc/lddla/ 2>/dev/null
    echo "-- 网络设备 --"; sed -n '1,14p' /proc/net/dev 2>/dev/null
    echo "-- 关键 /dev 节点 --"
    for d in /dev/pon /dev/fhdrv_pon_dev /dev/fhdrv_kdrv_board /dev/qdma_lan /dev/qdma_wan /dev/i2c-0; do
        [ -e "$d" ] && echo "  OK   $d" || echo "  MISS $d"
    done
    echo "-- OMCI/OAM 进程 --"
    ps 2>/dev/null | grep -E 'fhomci|fhoam|cfgmgr' | grep -v grep || echo '(none)'
    echo "-- 厂商链日志 --"; logread 2>/dev/null | grep onu-66 | tail -30
} > "$OUT" 2>&1
logger -t onu-66 "boot status -> $OUT"
