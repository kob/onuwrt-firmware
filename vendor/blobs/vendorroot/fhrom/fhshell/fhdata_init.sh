#!/bin/sh

if [ ! -f /fhdata/factory_conf ]; then
	mount -o remount,sync,rw /fhdata
	touch /fhdata/factorymodeflag
	cp -rf /fhrom/fhconf/factory_conf /fhdata/
	touch /fhconf/first_powerup_flag
	sync
fi

if [ -f /fhdata/factorymodeflag ]; then
	mount -o remount,sync,rw /fhdata
	touch /var/noapt
	reboot_num=`uci -c /fhconf/ get factory_reboot.reboot_num.value`
	reboot_num=`expr $reboot_num + 1`
	uci -c /fhconf/ set factory_reboot.reboot_num.value=$reboot_num
	uci -c /fhconf/ commit factory_reboot
fi

if [ ! -f /fhdata/sysinfo_conf ]; then
	if [ -e "/fhdata/factorymodeflag" ]; then
		cp -f /fhrom/fhconf/sysinfo_conf /fhdata
		sync
	else
		echo "not exist the /fhdata/sysinfo_conf file"
	fi
fi

area_code=`uci -q -c /fhdata get sysinfo_conf.area_code.value`

if [ X$area_code != X"UCI_NULL" ] && [ X$area_code != X ] && [ X$area_code != X"Temp" ] && [ -f /fhdata/factorymodeflag ]; then
        rm -rf /fhdata/factorymodeflag
        rm /var/noapt
fi

sync
