#!/bin/sh

area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`

if [ $area_code == "Sichuan" ] || [ $area_code == "Jiangsu" ]; then
	/fhrom/bin/stbcheck &
fi
