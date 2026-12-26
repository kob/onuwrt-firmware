#! /bin/sh

# [xg040-fh-in-rootfs] single rootfs_data volume: fhconf_ro/fhbak_ro/apps_ro
# flags no longer exist; this watchdog would mis-detect and reboot. Disabled.
exit 0


fhconf_ro_error_detect()
{
	UBI_FHCONF_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep fhconf_ro | cut -d = -f 2`
	if [ ${UBI_FHCONF_VOL_RO} == "1" ];then
		UBI_FHBAK_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep fhbak_ro | cut -d = -f 2`
		if [ ${UBI_FHBAK_VOL_RO} == "0" ];then
			UBI0_1_status=`cat /proc/mounts | grep ubi0_1 | awk '{print $4}'`
			if [ ${UBI0_1_status} == "ro,sync,relatime,assert=read-only,ubi=0,vol=1" ];then
				echo "fhconf_ro_error" > /fhbak/ubi_repair_info
				sync
				reboot
			fi
		fi
	fi
}

fhbak_ro_error_detect()
{
	UBI_FHBAK_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep fhbak_ro | cut -d = -f 2`
	if [ ${UBI_FHBAK_VOL_RO} == "1" ];then
		UBI_FHCONF_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep fhconf_ro | cut -d = -f 2`
		if [ ${UBI_FHCONF_VOL_RO} == "0" ];then
			UBI0_2_status=`cat /proc/mounts | grep ubi0_2 | awk '{print $4}'`
			if [ ${UBI0_2_status} == "ro,sync,relatime,assert=read-only,ubi=0,vol=2" ];then
				echo "fhbak_ro_error" > /fhconf/ubi_repair_info
				sync
				reboot
			fi
		fi
	fi
}

apps_ro_error_detect()
{
	UBI_APPS_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep apps_ro | cut -d = -f 2`
	if [ ${UBI_APPS_VOL_RO} == "1" ];then
		UBI_FHCONF_VOL_RO=`cat /proc/ubifs/ubi_ro_vol | grep fhconf_ro | cut -d = -f 2`
		if [ ${UBI_FHCONF_VOL_RO} == "0" ];then
			UBI0_0_status=`cat /proc/mounts | grep ubi0_0 | awk '{print $4}'`
			if [ ${UBI0_0_status} == "ro,sync,relatime,assert=read-only,ubi=0,vol=0" ];then
				echo "apps_ro_error" > /fhconf/ubi_repair_info
				sync
				reboot
			fi
		fi
	fi
}


while true
do
	fhconf_ro_error_detect
	fhbak_ro_error_detect
	apps_ro_error_detect
	sleep 1800
done
