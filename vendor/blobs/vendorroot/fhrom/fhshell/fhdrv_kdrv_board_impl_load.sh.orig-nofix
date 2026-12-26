#!/bin/sh



# define
module="fhdrv_kdrv_board_impl.ko"

# insmod
insmod /fhrom/lib/$module $* || exit 1
insmod /fhrom/lib/fhdrv_kdrv_board_impl2.ko

hwcfg_get=`cat /proc/driver/fh_hw_cfg | cut -d ' ' -f3`
if [ "$hwcfg_get" = "0x40000012" ]||[ "$hwcfg_get" == "0x40000013" ]||[ "$hwcfg_get" == "0x40000015" ]||[ "$hwcfg_get" == "0x40000016" ]||[ "$hwcfg_get" == "0x40000017" ];then
	sys modifybit 1fa20218 16 1
	sys modifybit 1fa20218 17 1
	sys modifybit 1fa20218 0 0
	sys modifybit 1fa20218 1 0
	sys modifybit 1fa2021c 8 0
	sys memwl 1fbf0200 54015454
	#insmod /fhrom/lib/fhdrv_kdrv_board_impl3.ko     #move to rcS
	#insmod /fhrom/lib/fh_wdt.ko             #move to start_fhwdt.sh 
	
	#get bosa chip id save file for API:fhdrv_kdrv_get_opt_chipid
	CHIPID=`i2c_debug getchipid`
	CHIPID_UP=`i2c_debug getchipid`
	CHIPID_DOWN=`i2c_debug getchipid_down`
	#getchipid_down has other output info, filter it here
	CHIPID_DOWN=`echo $CHIPID_DOWN|awk '{print $NF}'` 
	echo "$CHIPID:$CHIPID_UP:$CHIPID_DOWN" > /var/.bosa_chipid
fi

if [ ! -f /var/.bosa_chipid ]; then
	#get bosa chip id save file for API:fhdrv_kdrv_get_opt_chipid
	CHIPID=`i2c_debug getchipid`
	echo "$CHIPID:0xff:0xff" > /var/.bosa_chipid
fi


#insmod /lib/modules/4.1.*/extra/i2c_bcm6xxx.ko
