#!/bin/sh

AREA_CODE=`uci -c /fhrom/fhconf get sysinfo_conf.operators_code.value`

if [ $1 -eq "0" -o $1 -eq "1" ] && [ $2 -eq "104142" -o $2 -eq "104143" ]
then
	echo "action=$1 no=$2"
	curtime=`date`
	echo "$curtime [received] $1 $2" >> /var/ddns_alarm.log
	if [ $1 -eq "0" ]
	then
		if [ "$AREA_CODE" == "CM" ]
		then
			cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CMCC_Alarm.X_FH_AlarmReport "CLEAR:$2"
		else
			cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CMCC_Alarm.X_FIB_COM_AlarmReport "CLEAR:$2"
		fi
	else
		if [ "$AREA_CODE" == "CM" ]
		then
			cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CMCC_Alarm.X_FH_AlarmReport "ALARM:$2"
		else
			cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CMCC_Alarm.X_FIB_COM_AlarmReport "ALARM:$2"
		fi
	fi
fi
