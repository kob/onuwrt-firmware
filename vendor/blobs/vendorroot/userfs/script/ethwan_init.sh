#!/bin/bash

PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi


hwcfg="0x0"
if [ -f /proc/driver/fhdrv_kdrv/hwcfg ] && [ -r /proc/driver/fhdrv_kdrv/hwcfg ]
then
    hwcfg=`awk '{print $1}' /proc/driver/fhdrv_kdrv/hwcfg`
fi

if [ $hwcfg == "0x21110001" ];then
    insmod /lib/modules/xpon_int.ko
    insmod /lib/modules/phy.ko
    insmod /lib/modules/xpon.ko
fi

if [ "$TCSUPPORT_IS_CF_PON" != "" ] ;then
echo Enable Yes > /proc/tc3162/eth1_stats

ifconfig wan0 up

fi

#ipsec.ko depend on xpon_int.ko
if [ "$TCSUPPORT_SOE" != "" ] ;then
insmod /lib/modules/xpon_int.ko
fi

