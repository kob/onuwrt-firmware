#!/bin/sh
smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
wifi=`uci -c /var get deviceinfo.wifi.value`
wifi5=`uci -c /var get deviceinfo.wifi5.value`

count=0
countforapp=0

if [ ! -e "/fhdata/factorymodeflag" ]; then
	if [ "$wifi" == "1" ] || [ "$wifi5" == "1" ]; then
		echo "will wait wifiinit_end"
		while [ ! -f "/var/wifiinit_end" ];
		do
			sleep 1s
			echo "please wait wifiinit"
			count=$(($count+1))
			if [ $count == 30 ]; then
				echo "wifiinit Timeout"
				break
			fi	
		done
	fi
fi

if [ "$smart_switch" != "0" ]; then
	if [ "$cpu_type" == "EN7529CU" ] || [ "$cpu_type" == "EN7523GU" ] || [ "$cpu_type" == "EN7529CT" ] || [ "$cpu_type" == "EN7529" ]; then
		kerver=`uname -r`
		if [ "$kerver" == "6.6.23" ]; then	
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 7 8 6 &
		else
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 11 12 10 &
		fi
	elif [ "$cpu_type" == "BCM68560" ] || [ "$cpu_type" == "FSL61167P" ] || [ "$cpu_type" == "FSL61167D" ] || [ "$cpu_type" == "FSL61168D" ]; then
		kerver=`uname -r`
		if [ "$kerver" == "6.6.23" ]; then	
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 7 8 6 &
		else
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 11 12 10 &
		fi
	elif [[ "$cpu_type" == "HI5662*" ]] || [[ "$cpu_type" == "HI5682*" ]]; then
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 11 12 13 &
	else
: # [xg040 2026-12-22] disabled probe of non-existent mtdblock6/7: saf service 6 7 5 &
	fi
	sleep 10s
	if [ -f "/fhconf/app_preinstall_restore" ]; then
		dbus-send --system --print-reply --dest=com.ctc.saf1 /com/ctc/saf1 com.ctc.saf1.framework.Restore
		sleep 20s
		while [ ! -f "/tmp/app_preinstall_done" ];
		do
			sleep 10s
			countforapp=$(($countforapp+1))
			echo "please wait app_preinstall_done"
			if [ $countforapp == 10 ]; then
				echo "wait Timeout"
				break
			fi
		done
		rm -f "/fhconf/app_preinstall_restore"
		echo "rm app_preinstall_restore"
	fi			
fi
