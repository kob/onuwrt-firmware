#!/bin/bash

PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi



if [ "$TCSUPPORT_QDMA_BUFMGR" != "" ] ;then
#mark this to avoid adding more ic compile options,only mt7525 need the else part and we do not support it now
#if [ "$TCSUPPORT_CPU_EN7512" != "" ] || [ "$TCSUPPORT_CPU_EN7521" != "" ] || [ "$TCSUPPORT_CPU_EN7523" != "" ] || [ "$TCSUPPORT_CPU_EN7580" != "" ] || [ "$TCSUPPORT_CPU_EN7581" != "" ] || [ "$TCSUPPORT_CPU_EN7516" != "" ] || [ "$TCSUPPORT_CPU_EN7527" != "" ] || [ "$TCSUPPORT_CPU_EN7528" != "" ];then
if [ "$TCSUPPORT_NP" != "" ] ;then
echo "=======no need insmod qdma_wan.ko========"
else
if [ "$TCSUPPORT_CPU_AN7581" != "" ] ;then
XPONMODE=`cat /proc/tc3162/sys_xpon_mode`
if [ "$XPONMODE" = "2" ] || [ "$XPONMODE" = "3" ] ||[ "$XPONMODE" = "5" ]  ;then
echo ============qdma wan dscp in DRAM============
insmod /lib/modules/qdma_wan.ko in_dram=1
else
echo ============qdma wan dscp depend on qdmainit in bootloader============
	insmod /lib/modules/qdma_wan.ko
fi
else
insmod /lib/modules/qdma_wan.ko
fi

###########pending discussion start#####################
if [ "$TCSUPPORT_CPU_EN7580" != "" ] ;then
/userfs/bin/qdmamgr_wan set general_rx_ratelimit config 0 enable packet slow
/userfs/bin/qdmamgr_wan set general_rx_ratelimit value 0 4000
/userfs/bin/qdmamgr_wan set general_rx_ratelimit config 1 enable packet fast
/userfs/bin/qdmamgr_wan set general_rx_ratelimit value 1 1000000
if [ "$TCSUPPORT_SISM_HOST" != "" ] ;then
/userfs/bin/qdmamgr_wan set txratelimit 0 Enable 1000000
fi
else
/userfs/bin/qdmamgr_wan set rxratelimit config Enable packet
/userfs/bin/qdmamgr_wan set rxratelimit value 0 6000
/userfs/bin/qdmamgr_wan set rxratelimit value 1 1000000

if [ "$TCSUPPORT_SISM_HOST" != "" ] ;then
/userfs/bin/qdmamgr_wan set txratelimit 0 Enable 1000000
fi
fi
fi
###########pending discussion end#######################
#else
#insmod /lib/modules/qdma.ko
#fi
fi

if [ "$TCSUPPORT_WAN_PTM" != "" ] || [ "$TCSUPPORT_WAN_ATM" != "" ] ;then
insmod /lib/modules/tc3162_dmt.ko
fi

# fh add bosa driver init
echo "bosa driver init"
/fhrom/fhshell/fhdrv_bosa_driver_init.sh

if [ -f /fhconf/multi_lan ] ;then
sh /userfs/script/ethwan_init.sh
else
#load xpon reference
if [ "$TCSUPPORT_WAN_GPON" != "" ] || [ "$TCSUPPORT_WAN_EPON" != "" ] ;then
sh /userfs/script/pon_init.sh
fi
fi
