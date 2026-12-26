#!/bin/sh

framework=`df -h | grep framework -l | wc -l`
if [ $framework != "0" ]; then
dbus-send --system --type=method_call --print-reply --dest=com.ctc.saf1 /com/ctc/saf1 com.ctc.saf1.framework.Pause uint32:10
fi

area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`

if [ $area_code == "Jiangxi" ] || [ $area_code == "Guangdong" ] || [ $area_code == "Fujian" ]; then
	ubus call ppu handle_ppu_mode '{"ppumode": "1","action": "1"}'
fi
