#!/bin/sh
# set wifi7 mac

mt7990=`cat /proc/bus/pci/devices |grep 14c37990|wc -l`
mt7992=`cat /proc/bus/pci/devices |grep 14c37992|wc -l`

if [ $mt7990 -eq 1 ];then
	wifi7_profile_path="/fhdata/wireless/mediatek/mt7990.1.dualband.dat"
fi

if [ $mt7992 -eq 1 ];then
	wifi7_profile_path="/fhdata/wireless/mediatek/mt7992.1.dat"
fi

if [ -f /fhdata/factory_conf ];then
	brmac=`uci get /fhdata/factory_conf.brmac.value`

	mac1=${brmac:0:2}
	mac2=${brmac:3:2}
	mac3=${brmac:6:2}
	mac4=${brmac:9:2}
	mac5=${brmac:12:2}
	mac6=${brmac:15:2}

	mac2="0x${mac2}"
	mac2=$(printf %d ${mac2})
	if [ $mac2 -eq 255 ];then
		mac2=0
	else
		let mac2=${mac2}+1
	fi
	mac2=$(printf %02X ${mac2})

	ra0_mac6=${mac6}

	rai0_mac6="0x${mac6}"
	rai0_mac6=$(printf %d ${rai0_mac6})
	let rai0_mac6=${rai0_mac6}+8

	if [ $rai0_mac6 -gt 255 ];then
		let rai0_mac6=${rai0_mac6}-255
	fi
	rai0_mac6=$(printf %02X ${rai0_mac6})
	ra0_mac="${mac1}:${mac2}:${mac3}:${mac4}:${mac5}:${ra0_mac6}"
	rai0_mac="${mac1}:${mac2}:${mac3}:${mac4}:${mac5}:${rai0_mac6}"

	if grep -q "MacAddress" ${wifi7_profile_path}; then
		mac=$(sed -n 's/.*MacAddress=\(.*\).*/\1/p' "${wifi7_profile_path}")
		mac2=$(sed -n 's/.*MacAddress2=\(.*\).*/\1/p' "${wifi7_profile_path}")
		if [ "$ra0_mac" != "$mac" ];then
			mount -o remount,sync,rw /fhdata
			sed -i "/^"MacAddress="/ s/=.*/=${ra0_mac}/" ${wifi7_profile_path}
			mount -o remount,ro /fhdata
		fi
		if [ "$rai0_mac" != "$mac2" ];then
			mount -o remount,sync,rw /fhdata
			sed -i "/^"MacAddress2="/ s/=.*/=${rai0_mac}/" ${wifi7_profile_path}
			mount -o remount,ro /fhdata
		fi
	else
		mount -o remount,sync,rw /fhdata
		echo "
MacAddress=${ra0_mac}
MacAddress2=${rai0_mac}" >> ${wifi7_profile_path}
		mount -o remount,ro /fhdata
	fi
fi
