#!/bin/sh
smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
while true
do
	PROC_ID=`pidof dbus-daemon`
	smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
	if [ -z "$PROC_ID" ]; then
		killall dbus-daemon
		killall gdecms
		killall saf-hi5681
		killall saf-hi5681
		killall dbuscheck

		mkdir /var/dbus
		rm /var/run/dbus.pid
		/usr/sbin/dbus-daemon --config-file=/etc/dbus-1/system.conf --fork --print-address >/tmp/dbus-address &
		sleep 2
		export DBUS_SYSTEM_BUS_ADDRESS=`cat /tmp/dbus-address`
		sleep 2

		/fhrom/bin/gdecms &
		/fhrom/bin/dbuscheck &

		if [ "$smart_switch" == "1" ]; then
			saf-hi5681 service 6 7 5 &
		fi
		sleep 9
	else
		sleep 13
	fi
done