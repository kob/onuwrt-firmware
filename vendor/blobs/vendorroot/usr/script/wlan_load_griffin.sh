#!/bin/sh
PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi

###########################################################################################
#		Function:do_band0_op
#		Description:
#					do some band0 operation (interface up)
###########################################################################################
do_band0_op()
{
	isAPON=0
	index=0
	#for future,name need to change
	prefixname=ra
	CONFFILE=/etc/Wireless/WLAN_APOn
	if [ -f $CONFFILE ]; then
		chmod 777 $CONFFILE
		. $CONFFILE
		case "$APOn" in
			"1" )
				isAPON=1
				##########################
				##	interface setup 	##
				##########################
				while [ "$index" -lt "$Bssid_num" ];do
					ssidswitch=ssid$index
					eval ssidswitchtmp=\$$ssidswitch
					interfacename=$prefixname$index
					if [ "$index" = "0" ]; then
						ifconfig $interfacename 0.0.0.0 up
						if [ "$ssidswitchtmp" = "0" ]; then
							ifconfig $interfacename down
						else
							/usr/sbin/hostapd_cli -i global raw ADD bss_config=phy0:/var/run/hostapd/hostapd-$interfacename.conf
						fi
					else
						if [ "$ssidswitchtmp" = "1" ]; then
							/usr/sbin/hostapd_cli -i global raw ADD bss_config=phy0:/var/run/hostapd/hostapd-$interfacename.conf
						fi
					fi
					index=`expr $index + 1`
				done
			;;
			"0" )
			##need here??? i think these code need to be removed
				index=0
				interfacename=$prefixname$index
				ifconfig $interfacename 0.0.0.0 up
				brctl addif br0 $interfacename
				ifconfig $interfacename 0.0.0.0 down		
			;;
		esac
	fi
}

###########################################################################################
#		Function:do_band0_op
#		Description:
#					do some band1 operation (interface up)
###########################################################################################
do_band1_op()
{	
	isAPON=0
	index=0
	#for future,name need to change
	prefixname=rai
	CONFFILE=/etc/Wireless/WLAN_APOn_AC
	if [ -f $CONFFILE ] ;then
		chmod 777 $CONFFILE
		. $CONFFILE
		case "$APOn" in
			"1" )
				isAPON=1
				#interface up
				while [ "$index" -lt "$Bssid_num" ];do
					ssidswitch=ssid$index
					eval ssidswitchtmp=\$$ssidswitch
					interfacename=$prefixname$index		
					if [ "$index" = "0" ]; then
						ifconfig $interfacename 0.0.0.0 up
						if [ "$ssidswitchtmp" = "0" ]; then
							ifconfig $interfacename down
						else
							/usr/sbin/hostapd_cli -i global raw ADD bss_config=phy1:/var/run/hostapd/hostapd-$interfacename.conf
						fi
					else
					if [ "$ssidswitchtmp" = "1" ]; then
						/usr/sbin/hostapd_cli -i global raw ADD bss_config=phy1:/var/run/hostapd/hostapd-$interfacename.conf
					fi
					fi
					index=`expr $index + 1`
				done
			;;
			"0" )
			##need here??? i think these code need to be removed
				index=0
				interfacename=$prefixname$index	
				ifconfig $interfacename 0.0.0.0 up
				brctl addif br0 $interfacename
				ifconfig $interfacename 0.0.0.0 down		
			;;
		esac
	fi
}

###########################################################################################
#		Function:do_apcli0_op
#		Description:
#					do apcli0 interface up
###########################################################################################
do_apcli0_op()
{
	CONFFILE=/etc/Wireless/WLAN_APOn
	if [ -f $CONFFILE ]; then
		chmod 777 $CONFFILE
		. $CONFFILE
		case "$APOn" in
			"1" )
				if [ "$apcli_en" = "1" ]; then
					/usr/sbin/wpa_cli -i global interface_add apcli0 /var/run/wpa_supplicant/wpa_supplicant-apcli0.conf
					brctl addif br0 apcli0
				fi
			;;
		esac
	fi
}

###########################################################################################
#		Function:do_apclii0_op
#		Description:
#					do apclii0 interface up
###########################################################################################
do_apclii0_op()
{	
	CONFFILE=/etc/Wireless/WLAN_APOn_AC
	if [ -f $CONFFILE ] ;then
		chmod 777 $CONFFILE
		. $CONFFILE
		case "$APOn" in
			"1" )
				if [ "$apcli_en" = "1" ]; then
					/usr/sbin/wpa_cli -i global interface_add apclii0 /var/run/wpa_supplicant/wpa_supplicant-apclii0.conf
					brctl addif br0 apclii0
				fi
			;;
		esac
	fi
}

###########################################################################################
#		Function:do_modules_load
#		Description:
#					do modules load according  (interface up)
###########################################################################################
do_modules_load()
{
	echo -n /etc/wireless > /sys/module/firmware_class/parameters/path
	insmod /lib/modules/compat.ko
	insmod /lib/modules/cfg80211.ko
	insmod /lib/modules/mt_wifi_osal.ko
	insmod /lib/modules/mt_wifi.ko
	insmod /lib/modules/mtk_hwifi.ko
	insmod /lib/modules/connac_if.ko
	insmod /lib/modules/mtk_pci.ko
	insmod /lib/modules/en_npu.ko
	insmod /lib/modules/mt7993.ko option_type=1 rro_mode=5 intr_option_set=4
	insmod /lib/modules/mt799b.ko
if [ "$TCSUPPORT_WLAN_SW_BLOCK_TX" != "" ] ;then
	insmod /lib/modules/sw_block_tx_for_wifi.ko
fi
}
		
if [ "$TCSUPPORT_WLAN" != "" ]; then
echo "TCSUPPORT_WLAN"
	#wlan init protection lock, used by check_reboot_need_delay.sh
	echo 1 > /tmp/wlan_init_protection
	
	do_modules_load
	
	do_band0_op
	
	do_band1_op
	
	do_apcli0_op
	
	do_apclii0_op
		
	#wlan init protection unlock, used by check_reboot_need_delay.sh
	echo 0 > /tmp/wlan_init_protection
fi
