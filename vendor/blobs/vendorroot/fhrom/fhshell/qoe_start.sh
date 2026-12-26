#!/bin/sh

area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`
echo "area_code is $area_code"

if [ -e "/var/qoe_flag" ]
then
	echo "$area_code need qoe"
	if [ $area_code = "Jiangsu" ] || [ $area_code = "Yunnan" ]
	then
		/fhrom/bin/qoe INTERNET &
	else
		/fhrom/bin/qoe TR069 &
	fi
else
	ubus call sysmgr process_ready '{"name":"qoe"}'
fi
