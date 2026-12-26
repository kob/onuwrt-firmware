#!/bin/sh

#some device name is HGXXX (ONU), we get the prefix name, like HGXXX
#some device name is HGXXX, then we get HGXXX
DEVICE_NAME=`uci -c /var get deviceinfo.devicetype.value | awk '{print $1}'`

if [ -n $1 ]
then
	if [ "${1}" == "bak" ]
	then
		/bin/cp -f /fhconf/usrconfig_conf  /var/usrconfig_recover_conf
		cd /var
		tar -czvf usb_middle_conf usrconfig_recover_conf
		openssl enc -e -aes128 -md md5 -salt -k ATOSCONFIG -in usb_middle_conf -out ctce8_"$DEVICE_NAME".cfg
		/bin/rm -f /var/usrconfig_recover_conf
		/bin/rm -f /var/usb_middle_conf
	elif [ "${1}" == "recovery" ]
	then
		if [ -f /fhconf/usb_restore_enable ]
		then
			for usb_path in $(mount | grep usb | awk '{print $3}')
			do
				echo "usb_path=$usb_path"
				if [ -f $usb_path/HG_Config_Backup/ctce8_"$DEVICE_NAME".cfg ]
				then
					echo "ctce8_$DEVICE_NAME.cfg exist"
					cp $usb_path/HG_Config_Backup/ctce8_"$DEVICE_NAME".cfg /var/ -vf
					cd /var
					openssl enc -d -aes128 -md md5 -salt -k ATOSCONFIG -in ctce8_"$DEVICE_NAME".cfg -out usb_middle_conf
					tar -xzvf usb_middle_conf
					if [ -f /var/usrconfig_recover_conf ]; then
						rm -f /var/usb_middle_conf
						touch /var/usrconfig_recover_flag
					fi
					break;
				fi
			done
		fi
	else
		echo "useage: usbbak.sh [bak]|[recovery]"
	fi
else
	echo "useage: usbbak.sh [bak]|[recovery]"
fi
