#!/bin/sh

Province=`uci -c /fhdata get sysinfo_conf.area_code.value`
Chip=`uci -c /var get deviceinfo.cpu_type.value`
DeviceType=`uci -c /var get deviceinfo.devicetype.value`
NewDeviceType=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_CT-COM_DeviceType |grep success|awk -F'=' '{print $2}'`
Operate=$1;

#yuwei
area_code=`uci -c /fhconf get sysinfo_conf.area_code.value`

if [ $Province = "Anhui" ] || [ $Province = "Shan_xi" ] || [ $Province = "Guangxi" ]; then
        /fhrom/bin/mpa &
fi

if [ "$Province" = "Chongqing" ]
then
	/fhrom/fhshell/qoe_cqct.sh &
fi

if [ "$Province" = "Xinjiang" ]
then
	if  [ "$Chip" == "EN7529" ] || [ "$Chip" == "EN7523" ] || [ "$Chip" == "BCM68461" ]
	then
		/fhrom/fhshell/xrobotd_iot_start.sh &
	fi	
fi

if [ "$Province" = "Sichuan" ] || [ "$Province" = "Neimeng" ] || [ "$Province" = "Tianjin" ]
then
	mkdir /opt/upt/apps/files 
	cp -rf /usr/sbin/files_Sichuan/* /opt/upt/apps/files/
	/opt/upt/apps/files/msecprobe &
	touch /var/msecprobe
fi

if [ "$Province" = "Shanghai" ]
then
	if [ "$NewDeviceType" = "13" ]
	then
		/fhrom/fhshell/fh_ap_init.sh &
	fi
fi

if [ "$Operate" = "start" ]; then
	if [ "$Province" = "Sichuan" ]; then
		PROC_ID=`pidof usm`
		USM_PLUG="/usr/sbin/usm"
		if [ -x "$USM_PLUG" ]; then
			if [ -z "$PROC_ID" ]; then
				iptables -I PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
				#iptables -I INPUT_LANHOST_ACC -i br0 -p tcp --dport 6100 -j ACCEPT
				/usr/sbin/usm /opt/upt/apps &
				echo "start usm plugin"
			fi
		else
			echo "USM_PLUG not exist"
		fi
	fi
elif [ "$Operate" = "stop" ]; then
	if [ "$Province" = "Sichuan" ]; then
		killall -9 usm
		iptables -D PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
		#iptables -D INPUT_LANHOST_ACC -i br0 -p tcp --dport 6100 -j ACCEPT
		echo "stop usm plugin"
	fi
elif [ "$Operate" = "reset" ]; then
	if [ "$Province" = "Sichuan" ]; then
		killall -9 usm
		rm -rf /opt/upt/apps/Sctele
		sync
		echo "reset usm plugin"
	fi
else
	echo "province_plugs wrong operation!"
fi

		

if [ "$Chip" != "Hi5681T" ]; then
	echo "5662 & 5663 exit"
	exit 0
fi

if [ "$Operate" = "start" ]; then
	if [ "$Province" = "Sichuan" ]; then
	PROC_ID=`pidof usm`
	USM_PLUG="/usr/sbin/usm"
	PROC_ID_10GFB=`pidof FB10GphonePlugin`
	FB10G_PLUG="/usr/sbin/FB10GphonePlugin"
	PROC_ID_1GFB=`pidof FBphonePlugin`
	FB1G_PLUG="/usr/sbin/FBphonePlugin"
		if [ -x "$USM_PLUG" ]; then
			if [ -z "$PROC_ID" ]
			then
				iptables -I PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
				#iptables -I INPUT_LANHOST_ACC -i br0 -p tcp --dport 6100 -j ACCEPT
				/usr/sbin/usm /opt/upt/apps &
				echo "start usm plugin"
			fi
		else
			echo "USM_PLUG not exist"
		fi
	elif [ "$Province" = "Guangdong" ] || [ $Province = "Gansu" ] || [ $Province = "Hainan" ] || [ $Province = "Zhejiang" ] || [ "$Province" = "Xinjiang" ]; then
	PROC_ID=`pidof FBphonePlugin`
	FBP_PLUG="/usr/sbin/FBphonePlugin"
	PROC_ID_10GFB=`pidof FB10GphonePlugin`
	FB10G_PLUG="/usr/sbin/FB10GphonePlugin"
		if [ -x "$FBP_PLUG" ]; then
			if [ -z "$PROC_ID" ]
			then
				iptables -I PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
				/usr/sbin/FBphonePlugin &
			fi
		else
			echo "FBP_PLUG not exist"
		fi
		if [ -x "$FB10G_PLUG" ]; then
			if [ -z "$PROC_ID_10GFB" ]
			then
				iptables -I PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
				/usr/sbin/FB10GphonePlugin &
				echo "start FB10GphonePlugin"
			fi
		else
			echo "FB10G_PLUG not exist"
		fi
	fi
elif [ "$Operate" = "stop" ]; then
	if [ "$Province" = "Sichuan" ]; then
		killall -9 usm
		iptables -D PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
		#iptables -D INPUT_LANHOST_ACC -i br0 -p tcp --dport 6100 -j ACCEPT
		echo "stop usm plugin"
	elif [ "$Province" = "Guangdong" ] || [ $Province = "Gansu" ] || [ $Province = "Hainan" ] || [ $Province = "Zhejiang" ]; then
		iptables -D PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
		killall -9 FBphonePlugin
		echo "stop FBphonePlugin plugin"
	elif [ "$Province" = "Xinjiang" ]; then
		iptables -D PLUGIN_PORT -i br0 -p tcp --dport 10001 -j ACCEPT
		killall -9 FBphonePlugin
		echo "stop Xinjiang plugin"
	fi
elif [ "$Operate" = "reset" ]; then
	if [ "$Province" = "Sichuan" ]; then
		killall -9 usm
		rm -rf /opt/upt/apps/Sctele
		sync
		echo "reset usm plugin"
	elif [ "$Province" = "Guangdong" ] || [ $Province = "Gansu" ] || [ $Province = "Hainan" ] || [ $Province = "Zhejiang" ]; then
		killall -9 FBphonePlugin
		killall -9 FB10GphonePlugin
		rm -rf /opt/upt/apps/private_plug
		sync
		echo "reset FBphonePlugin plugin"
	elif [ "$Province" = "Xinjiang" ]; then
		killall -9 FBphonePlugin
		killall -9 FB10GphonePlugin
		rm -rf /opt/upt/apps/private_plug
		sync
		echo "reset Xinjiang plugin"
	fi
else
	echo "province_plugs wrong operation!"
fi
