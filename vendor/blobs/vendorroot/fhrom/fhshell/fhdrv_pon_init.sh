
LINUX_VERSION=`uname -r`
if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	insmod /fhrom/lib/fhdrv_pon_dev.ko g_fh_pon_ioctl_dev_major=276 #7583,6.6.23,set to 276
	rm -f /dev/fhdrv_pon_dev
	mknod /dev/fhdrv_pon_dev c 276 0
else
	insmod /fhrom/lib/fhdrv_pon_dev.ko g_fh_pon_ioctl_dev_major=266
	rm -f /dev/fhdrv_pon_dev
	mknod /dev/fhdrv_pon_dev c 266 0
fi


insmod /fhrom/lib/fhdrv_pon_service.ko
insmod /fhrom/lib/fhdrv_eth_hook.ko

insmod /fhrom/lib/fhdrv_lan_drv.ko
insmod /fhrom/lib/fhdrv_eth_drv.ko
insmod /fhrom/lib/fhdrv_pon_drv.ko
