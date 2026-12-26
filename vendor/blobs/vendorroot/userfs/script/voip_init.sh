#!/bin/bash

echo "Init VoIP"

#check in /fhrom/fhshell/voice_init.sh for wait all ko insmod complete
touch -f /var/ko_insmod_flag

PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi

if [ "$TCSUPPORT_VOIP" != "" ] ;then
echo "MTK DSP support"
if [ -f /fhrom/bin/voip_loader ] ;then
/fhrom/bin/voip_loader start pcm1 IB
VOIP_LOADER_SUCCESS=yes
fi

if [ "$VOIP_LOADER_SUCCESS" != "yes" ] ;then
insmod /lib/modules/sys_mod.ko
insmod /lib/modules/DSPCore.ko
insmod /lib/modules/pcm1.ko
insmod /lib/modules/lec.ko
insmod /lib/modules/spi.ko
insmod /lib/modules/fxs3.ko  
insmod /lib/modules/slic3.ko type=ZSI slic="le9642" 
insmod /lib/modules/ksocket.ko
insmod /lib/modules/ortp.ko
insmod /lib/modules/acodec_x.ko
insmod /lib/modules/foip.ko
insmod /lib/modules/ovdsp.ko
fi #end of VOIP_LOADER_SUCCESS

. /usr/script/lib_voip
#taskset -p 0x2 `pidof vtspr`

sleep 1
#taskset -p 0x2 `pidof ORTP_TASK`
HID=`cat /proc/tc3162/hid`
if [ "$HID" = "c" ] || [ "$HID" = "10" ] || [ "$HID" = "f" ]; then
CPUIDX=0x2
else
CPUIDX=0x8
fi
taskset -p $CPUIDX `pidof fxs_task`
taskset -p $CPUIDX `pidof pcmreinit_task`

POTS_NUM=`uci -c /var get deviceinfo.pots_num.value`
echo "The value of POTS_NUM eq is : $POTS_NUM"
if [ $POTS_NUM -eq 4 ];then
taskset -p 0x1 `pidof fxs_task`
taskset -p 0x1 `pidof pcmreinit_task`
fi

#taskset -p 0x8 `pidof slicint_task`
#taskset -p 0x2 `pidof DSPProc`
#taskset -p 0x2 `pidof DspDlTask`
#taskset -p 0x2 `pidof DspUlTask`
#taskset -p 0x8 `pidof cid_task`

#SLICTYPE=`cat /proc/fxs/slicType`
#if [ "$SLICTYPE" != "2" ]; then
#echo "1" >/proc/DSPCore/pcmreset
#fi

fi

rm -f /var/ko_insmod_flag