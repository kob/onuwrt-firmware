pon_mode=`uci -c /var get deviceinfo.pon_mode.value`

LINUX_VERSION=`uname -r`
if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	insmod /fhrom/lib/fhdrv_net_dev.ko g_fhdrv_net_dev_major=277 #7583,6.6.23,set to 277
else
	insmod /fhrom/lib/fhdrv_net_dev.ko g_fhdrv_net_dev_major=267
fi

rm -f /dev/fhdrv_net_dev
major=`cat /proc/devices | awk "\\$2==\"fhdrv_net_dev\" {print \\$1}"`
mknod /dev/fhdrv_net_dev c $major 0
#chmod 664  /dev/fhdrv_net_dev
area_code=`uci -c /fhdata/ get sysinfo_conf.area_code.value`
insmod /fhrom/lib/fhdrv_net_forward.ko area_code=$area_code
insmod /fhrom/lib/fhdrv_net_flow.ko
insmod /fhrom/lib/fhdrv_net_ondemand.ko
insmod /fhrom/lib/fhdrv_net_mtkadp.ko
insmod /fhrom/lib/fhdrv_net_userlimit.ko 
insmod /fhrom/lib/fhdrv_net_fdb.ko area_code=$area_code

#PON_MODE=7 表示POL产品
if [ "$pon_mode" = "7" ]; then
    insmod /fhrom/lib/fhdrv_net_roam.ko
fi
