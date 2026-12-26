#!/bin/bash

PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi

#local loopback interface
ifconfig lo 127.0.0.1
route add -net 127.0.0.0 netmask 255.255.0.0 lo

if [ "$TCSUPPORT_CF" != "" ] ;then
#lan port init
brctl addbr br0
brctl addif br0 eth0
brctl addif br0 eth1
brctl addif br0 eth2
if [ "$TCSUPPORT_NP" = "" ] ;then
brctl addif br0 eth3
fi

ifconfig eth 0.0.0.0
ifconfig eth up
ifconfig eth0 up
ifconfig eth1 up
ifconfig eth2 up
if [ "$TCSUPPORT_NP" = "" ] ;then
ifconfig eth3 up
fi

else
#lan port init
brctl addbr br0
brctl addif br0 eth0.1
brctl addif br0 eth0.2
brctl addif br0 eth0.3
brctl addif br0 eth0.4

ifconfig eth0 0.0.0.0
ifconfig eth0 up
ifconfig eth0.1 up
ifconfig eth0.2 up
ifconfig eth0.3 up
ifconfig eth0.4 up
echo 1 >/proc/tc3162/vport_enable
fi

# 2026-12-23: 不再写死 192.168.1.1（会覆盖 netifd 按 /etc/config/network 设的 LAN 地址）。
# br0 的 IPv4 由 netifd 管理；lancc 初始化结束后 /etc/init.d/onu-lanbridge 再按 uci 校正。
ifconfig br0 up


if [ "$TCSUPPORT_XPON_HAL_API_MCST" != "" ] ;then
echo "mtk xpon multicast BSP"
insmod /lib/modules/mtk_xpon_multicast.ko
fi

if [ "$TCSUPPORT_IS_CF_PON" != "" ] ;then
insmod /lib/modules/fh_vlan.ko
fi