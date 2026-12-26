#!/bin/sh

hwcfg=`cat /proc/driver/fh_hw_cfg | cut -d ' ' -f3`
	
hwlist="0x115,0x116,0x11B,0x11C,0x120,0x121,0x122,0x123"
if [[ $hwlist == *$hwcfg* ]]; then
	echo "do not load Near Link!"
else
	echo "load Near Link!"
	if [ -f /lib/hisilicon/ko/plat_soc.ko ];then
		echo "load plat_soc.ko"
		insmod /lib/hisilicon/ko/plat_soc.ko
	fi
	if [ -f /lib/hisilicon/ko/bp_test.ko ];then
		echo "load bp_test.ko"
		insmod /lib/hisilicon/ko/bp_test.ko
	fi
fi


