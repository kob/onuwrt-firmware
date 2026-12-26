#!/bin/sh
PID=`pidof tcwdog`
if test -z $PID 
then
/usr/bin/tcwdog -t 1 /dev/watchdog &
fi
/userfs/bin/tcapi commit deviceAccount_Entry

/userfs/bin/tcapi commit Accesslimit

/bin/echo 120 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_time_wait
/bin/echo 120 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_fin_wait
/bin/echo 60 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close_wait
/bin/echo 10 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close
/bin/echo 60 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_syn_recv
/bin/echo 432000 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_established
/bin/echo 7304 >/sys/module/nf_conntrack/parameters/hashsize
/bin/echo 8192 > /proc/sys/net/nf_conntrack_max
/bin/echo 512 > /sys/class/net/br0/bridge/hash_max

/userfs/bin/qdmamgr_lan set rxratelimit config Enable packet
/userfs/bin/qdmamgr_wan set rxratelimit config Enable packet

/userfs/bin/hw_nat -T 3
/userfs/bin/hw_nat -N 30
/userfs/bin/hw_nat -U 15 15 15 15

/usr/bin/sys memwl 1fb50e08 000f000f
/usr/bin/sys memwl 1fb50e1c 8bc0ffb4
/usr/bin/sys memwl 1fb50e2c 0fa00fa0
/usr/bin/sys memwl 1fb50e30 00011f40
/usr/bin/sys memwl 1fb50e8c 1b
/usr/bin/sys memwl 1fb50ff0 ffffffff

/usr/bin/sys memwl 1fb51e08 000f000f
/usr/bin/sys memwl 1fb51e1c 8bc0ffb5
/usr/bin/sys memwl 1fb51e2c 0fa00fa0
/usr/bin/sys memwl 1fb51e30 00011f40
/usr/bin/sys memwl 1fb51e8c 1b
/usr/bin/sys memwl 1fb51ff0 ffffffff

/usr/bin/sys memwl 1fb50e50 30001101
/usr/bin/sys memwl 1fb51e50 00001101

/sbin/rmmod swnat.ko

/bin/echo reinit > /proc/ifc_debug

insmod /lib/modules/soft_rate_limit.ko

/userfs/bin/tcapi set Globalstate_common dbdcrxtest 0

/userfs/bin/lanhostmgr_ng &
/userfs/bin/trafficvpninfo &
/userfs/bin/dlna_dmsTcApp &

