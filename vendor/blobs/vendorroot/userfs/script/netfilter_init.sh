#!/bin/sh
PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    chmod 777 $PROFILE_CFG
    . $PROFILE_CFG
fi

if [ "$TCSUPPORT_2_6_36_KERNEL" != "" ] ;then
	KERNEL_DIR=/lib/modules/2.6.36
else
if [ "$TCSUPPORT_3_18_21_KERNEL" != "" ] ;then
	KERNEL_DIR=/lib/modules/3.18.21
else
if [ "$TCSUPPORT_4_4_KERNEL" != "" ] ;then
	KERNEL_DIR=/lib/modules/4.4.115
else
if [ "$TCSUPPORT_5_4_KERNEL" != "" ] ;then
	KERNEL_DIR=/lib/modules/5.4.55
else
if [ "$TCSUPPORT_6_6_KERNEL" != "" ] ;then
	KERNEL_DIR=/lib/modules/6.6.23
else
	KERNEL_DIR=/lib/modules/2.6.22.15
fi
fi
fi
fi

insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebtables.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebtable_filter.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_ip.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_ip6.ko
insmod $KERNEL_DIR/kernel/net/netfilter/xt_layer7.ko
insmod $KERNEL_DIR/kernel/net/ipv4/netfilter/iptable_filter.ko
if [ "$TCSUPPORT_IPV6" != "" ] ;then
insmod $KERNEL_DIR/kernel/net/ipv6/netfilter/ip6table_filter.ko
insmod $KERNEL_DIR/kernel/net/ipv6/netfilter/ip6table_mangle.ko
fi
if [ "$TCSUPPORT_CT_VLAN_BIND" != "" ] ||  [ "$TCSUPPORT_QOS" != "" ] ;then
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebtable_broute.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_mark.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_vlan.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_tc.ko
insmod $KERNEL_DIR/kernel/net/bridge/netfilter/ebt_ftos.ko
fi
