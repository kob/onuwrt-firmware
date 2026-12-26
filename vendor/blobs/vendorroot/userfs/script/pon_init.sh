#!/bin/bash

PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi


#for 7571
hwcfg=`cat /proc/driver/fhdrv_kdrv/hwcfg`
if [ $hwcfg == "0x143" ];then
if [ ! -f /fhdata/table ]; then
	mount -o remount,sync,rw /fhdata
	echo "cp default en7571 calibration data to /fhdata"
	cp /etc/7570_bob.conf /fhdata/table -f
fi

cp /fhdata/table /tmp/7570_bob.conf -f
fi

#for 7570 bob for epon/gpon
# if [ -f "/userfs/7570_bob.conf" ] ;then
# 	cp -rf /userfs/7570_bob.conf /tmp/7570_bob.conf 
# else
# 	/userfs/bin/mtd readflash /tmp/7570_bob.conf 160 1536 reservearea
# fi
insmod /lib/modules/xpon_int.ko
if [ "$TCSUPPORT_MT7572" != "" ] ;then
	echo "INSMOD EN7572"
	insmod /lib/modules/en7572.ko
fi

if [ "$TCSUPPORT_CPU_AN7583" != "" ] ;then
if [ "$TCSUPPORT_MT7570" != "" ] ;then
	echo "INSMOD EN7571"
	insmod /lib/modules/en7571.ko
fi
fi

### for MT7520 modules install
if [ "$TCSUPPORT_CPU_AN7583" != "" ] || [ "$TCSUPPORT_CPU_EN7581" != "" ] || [ "$TCSUPPORT_CPU_MT7520" != "" ] || [ "$TCSUPPORT_CPU_EN7521" != "" ]  || [ "$TCSUPPORT_CPU_EN7523" != "" ] || [ "$TCSUPPORT_CPU_EN7580" != "" ] || [ "$TCSUPPORT_CPU_EN7527" != "" ] || [ "$TCSUPPORT_CPU_EN7528" != "" ] || [ "$TCSUPPORT_CPU_AN7552" != "" ];then
if [ "$TCSUPPORT_CPU_AN7583" != "" ] || [ "$TCSUPPORT_CPU_EN7581" != "" ] || [ "$TCSUPPORT_CPU_EN7580" != "" ] ;then
insmod /lib/modules/phy_10g.ko
	BBF247_FLAG_PROC="/proc/xgpon/bbf247Flag"
else
insmod /lib/modules/phy.ko
fi
if [ "$TCSUPPORT_CPU_AN7583" != "" ] || [ "$TCSUPPORT_CPU_EN7581" != "" ] || [ "$TCSUPPORT_CPU_EN7580" != "" ] ;then
XPONMODE=`cat /proc/tc3162/sys_xpon_mode`
echo "$XPONMODE"
if [ "$XPONMODE" = "1" ] ;then
	insmod /lib/modules/xpon.ko
else
	insmod /lib/modules/xpon_10g.ko
	BBF247_FLAG_PROC="/proc/xgpon/bbf247Flag"
if [ "TCSUPPORT_XPON_HAL_API_EXT" != "" ] ;then
	insmod /lib/modules/xpon_custom_fh.ko
fi
fi
else
insmod /lib/modules/xpon.ko
fi

if [ "$TCSUPPORT_IS_CF_PON" != "" ] ;then
ifconfig pon0 up
else
ifconfig pon up
fi

if [ "$TCSUPPORT_WAN_GPON" != "" ] ;then
ifconfig omci up
fi
if [ "$TCSUPPORT_WAN_EPON" != "" ] ;then
ifconfig oam up
fi
if [ "$TCSUPPORT_GPON_MAPPING" != "" ] || [ "$TCSUPPORT_EPON_MAPPING" != "" ] ;then
insmod /lib/modules/xponmap.ko
fi
fi

insmod /lib/modules/gpon_flow.ko
if [ "$TCSUPPORT_IS_CF_PON" = "" ] ;then
#pon vlan 
if [ "$TCSUPPORT_PON_VLAN" != "" ] ;then
insmod /lib/modules/ponvlan.ko
fi

#pon igmp snooping
if [ "$TCSUPPORT_XPON_IGMP" != "" ] ;then
insmod /lib/modules/xpon_igmp.ko
fi

#pon mac filter
if [ "$TCSUPPORT_PON_MAC_FILTER" != "" ] ;then
insmod /lib/modules/ponmacfilter.ko
fi
fi

if [ "$TCSUPPORT_CPU_EN7580" != "" ] ;then
echo "for en7580 delay 10 seconds !"
sleep 10
fi

if [ "$TCSUPPORT_DYING_GASP" != "" ] || [ "$TCSUPPORT_DYING_GASP_OPTIMIZATION" != "" ] ;then
insmod /lib/modules/dying_gasp.ko
fi

