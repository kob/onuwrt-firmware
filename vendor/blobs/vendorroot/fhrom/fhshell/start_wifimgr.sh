#!/bin/sh


main()
{
	is_wifi_support=0
	wifi2_value=`uci -c /var get deviceinfo.wifi.value`
	wifi5_value=`uci -c /var get deviceinfo.wifi5.value`
	mesh_value=`uci -c /fhrom/fhconf  get sysinfo_conf.supporteasymesh.value`
	
	if wifi_output=$(uci -c /fhrom/fhconf  get sysinfo_conf.supporteasymesh 2>&1); then 
		echo "supporteasymesh is exist"   
	else        
		echo "supporteasymesh is not exist"   
		mesh_value=1
	fi	
	
	if [ $wifi2_value -eq 1 ] || [ $wifi5_value -eq 1 ] || [ $mesh_value -eq 1 ]; then
		is_wifi_support=1
	fi

	if [ $is_wifi_support -eq 1 ]; then
		/fhrom/bin/wifimgr >/dev/null 2>&1 &
	fi

}

main

