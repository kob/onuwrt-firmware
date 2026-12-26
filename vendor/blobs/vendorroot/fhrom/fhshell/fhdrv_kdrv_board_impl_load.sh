#!/bin/sh
# [方向 E / v3] 替换 5585F 原版：
#   原版在 hwcfg=0x40000012 分支里执行 5 条 `sys modifybit 0x1fa20218/1fa2021c ...`
#   和 `sys memwl 1fbf0200 54015454` —— 那是 5585F 的板级 pinmux 真值。
#   XG040 同 SoC 但 GPIO 分配不同（GPIO38 是 en7572 的 tx-disable），
#   照搬会误关光模块 TX / 抢 LED 引脚，必须跳过。
export PATH=/fhrom/fhshell:/userfs/bin:/fhrom/bin:/usr/bin:/bin:/sbin

#--- xg040 hwcfg fix: force g_fh_hwcfg_in_kernel=0x40000012 before board_impl reads it ---
_hsym=$(grep -i g_fh_hwcfg_in_kernel /proc/kallsyms 2>/dev/null | awk '{print $1}')
if [ -n "$_hsym" ]; then
    _hphys=${_hsym#ffffffc0}
    printf '\x12\x00\x00\x40' | dd of=/dev/mem bs=1 seek=$((0x$_hphys)) conv=notrunc 2>/dev/null
    logger -t onu-66 "hwcfg fixed: sym=$_hsym phys=$_hphys -> $(cat /proc/driver/fh_hw_cfg 2>/dev/null)"
fi

insmod /fhrom/lib/fhdrv_kdrv_board_impl.ko $* \
    || logger -t onu-66 "WARN board_impl load failed"
insmod /fhrom/lib/fhdrv_kdrv_board_impl2.ko 2>/dev/null \
    || logger -t onu-66 "WARN board_impl2 load failed"

# 保留原厂 /var/.bosa_chipid 契约（fhdrv_kdrv_get_opt_chipid 读它）
if [ ! -f /var/.bosa_chipid ]; then
    CHIPID=$(i2c_debug getchipid 2>/dev/null)
    CHIPID_UP=$(i2c_debug getchipid 2>/dev/null)
    CHIPID_DOWN=$(i2c_debug getchipid_down 2>/dev/null)
    CHIPID_DOWN=$(echo $CHIPID_DOWN | awk '{print $NF}')
    echo "${CHIPID:-0xff}:${CHIPID_UP:-0xff}:${CHIPID_DOWN:-0xff}" > /var/.bosa_chipid
fi
logger -t onu-66 "board_impl: chipid=$(cat /var/.bosa_chipid 2>/dev/null)"
