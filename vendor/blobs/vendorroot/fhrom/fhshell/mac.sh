#! /bin/sh
export PATH='/fhrom/fhshell:/userfs/bin/:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin'
cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
stanum_5g=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109|wc -l`
if [ $stanum_5g -ge 4 ] && [ $stanum_5g -le 7 ] ;then
	#echo "stanum $stanum_5g set AutoTriggerFlag 0" >>/var/wifitestlog
	#iwpriv ra8 set AutoTriggerFlag=0

	while true
	do
		iwpriv ra8 mac 820F30f4=1 >/dev/null
		sleep 2
	done
fi

if [ "$cpu_type" = "EN7529CT" ]; then
	echo "7529 set 820F30f4 1" >>/var/wifitestlog
	while true
	do
		iwpriv ra8 mac 820F30f4=1 >/dev/null
		sleep 2
	done
fi
