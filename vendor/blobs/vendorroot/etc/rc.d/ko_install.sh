#! /bin/sh

#insmod SDK KO
#insmod usb KO
insmod /lib/modules/`uname -r`/kernel/fs/ntfs3/ntfs3.ko
insmod /lib/modules/usbhost/fuse.ko
insmod /lib/modules/usbhost/nls_utf8.ko
LINUX_VERSION=`uname -r`
if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	insmod /lib/modules/usbhost/scsi_common.ko
fi
insmod /lib/modules/usbhost/scsi_mod.ko
insmod /lib/modules/usbhost/nls_cp936.ko
insmod /lib/modules/usbhost/usb-storage.ko
insmod /lib/modules/usbhost/sd_mod.ko

insmod /lib/modules/`uname -r`/kernel/drivers/net/ppp/ppp_async.ko 2>/dev/null

#xt_webstr补丁
insmod /fhrom/lib/xt_webstr.ko

#approuter appfilter
insmod /lib/modules/app_route_mgr.ko
insmod /lib/modules/app_filter_mgr.ko
mknod /dev/app_route c 245 0
chmod 664 /dev/app_route
mknod /dev/app_filter c 246 0
chmod 664 /dev/app_filter

#guest wifi
insmod /lib/modules/`uname -r`/kernel/net/bridge/netfilter/ebt_redirect.ko

