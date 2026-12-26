#!/bin/sh
# /init.d/mpa


while :
do
	PROC_ID=`pidof mpa_common`
	if [ -z "$PROC_ID" ] 
	then
		MPA_ENABLE=`cfg_cmd get InternetGatewayDevice.X_FH_MPA_COMMON.mpa_common_enable |grep success|awk -F'=' '{print $2}'`
		if [ "$MPA_ENABLE" == "1" ] 
		then	
			echo "mpa_common_init"
			/fhrom/bin/mpa_common &
		fi
	else
		MPA_ENABLE=`cfg_cmd get InternetGatewayDevice.X_FH_MPA_COMMON.mpa_common_enable |grep success|awk -F'=' '{print $2}'`
		if [ "$MPA_ENABLE" == "0" ] 
		then
			echo "mpa_common_down"
			iptables -D PLUGIN_PORT -i br0 -p tcp --dport 17999 -j ACCEPT
			ps | grep mpa_common | grep -v grep |grep -v mpa_common_init | awk '{print $1}' | xargs kill -9
		fi
	fi
	sleep 15
done


