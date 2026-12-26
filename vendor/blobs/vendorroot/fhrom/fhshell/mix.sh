if [  -e /fhconf/mix_disable ];then
	exit
fi
export PATH='/fhrom/fhshell:/userfs/bin/:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin'
killall -9 process_check.sh
killall -9 monitor_java.sh
killall -9 java
killall -9 wifiguest
killall -9 cfgmgr
killall -9 syslogd
killall -9 sysproxy
killall -9 dhcpl2
killall -9 cpumem_monitor
killall -9 vpnmain
killall -9 rastatus
killall -9 loop
killall -9 smartagent
killall -9 wancc
killall -9 dhcp_uni_info
killall -9 onu_igmpv3
killall -9 redirectd
killall -9 dnsmasX
killall -9 lancc
killall -9 servicemgr
killall -9 fh_bsp_led_act
killall -9 detectHwEvent
killall -9 tr069
killall -9 sysmgr
killall -9 peripheral
#killall -9 firewalld
killall -9 protocolmgr
killall -9 klogd
killall -9 adaptmgr
killall -9 sip
killall -9 softprober
killall -9 xl2tpd
killall -9 xl2tpd6
#killall -9 wifi_traffic_mgr

killall -9 omdiag
killall -9 fhomci
killall -9 ponmgr_cfg

#killall -9 eventmgr
#killall -9 wifimgr
#killall -9 wifictl
#killall -9 udhcpd
#killall -9 local_cmd_server

#ebtables  -t broute -L --Lc
ebtables -t broute -D BROUTING -i eth3 -j mark --mark-set 0x10
ebtables -t broute -A BROUTING -i eth3 -j mark --mark-set 0x10

#exit
#pid_5sh=`ps|grep speed_245|grep -v grep|awk '{print $1}'`
#if [ $pid_5sh ] ;then
#	echo kill5sh
#	kill -9 $pid_5sh
#fi
#sh /fhconf/speed_245.sh &


pid_5shs=`ps|grep speed_245|grep -v grep|awk '{print $1}'`
for pid_5sh in $pid_5shs
do
	if [ $pid_5sh ] ;then
		if [  -e /var/wificfging ];then
			echo "wificfg ing exit" >>/var/wifitestlog
			exit
		fi
		if [  -e /var/throughputing ];then
			echo "throughput ing exit" >>/var/wifitestlog
			exit
		fi
		echo kill5sh $pid_5sh >>/var/wifitestlog
		kill -9 $pid_5sh
	fi
done

pid_curls=`ps|grep curl.sh|grep -v grep|awk '{print $1}'`
for pid_curl in $pid_curls
do
	if [ $pid_curl ] ;then
		echo kill curl $pid_curl >>/var/wifitestlog
		kill -9 $pid_curl
	fi
done

if [  -e /fhconf/speed_245.sh ];then
	sh /fhconf/speed_245.sh &
else
	sh /fhrom/fhshell/speed_245.sh &
fi
exit

iwpriv ra0 set PercentageCtrl=1
iwpriv ra0 set PowerDropCtrl=30
iwpriv ra8 set PercentageCtrl=1
iwpriv ra8 set PowerDropCtrl=30
iwpriv  ra0 set isForceToCpuTxBand=1
iwpriv  ra0 set isForceToCpuTx=1

iwpriv ra0 set ThermalDbgCmd=1:0
iwpriv ra8 set ThermalDbgCmd=1:0
#iwpriv ra0 set mec_ctrl=2-65535-1-6-46



iwpriv ra0 set mgmrateset=1-2-7
iwpriv ra8 set mgmrateset=1-2-7
iwpriv ra8 set BeaconPeriod=500
iwpriv ra0 set BeaconPeriod=500
iwpriv ra0 set UBACtrl=5

iwpriv ra8 set UBACtrl=5
ebtables -t broute -D BROUTING -i eth0.4 -j mark --mark-set 0x10
ebtables -t broute -A BROUTING -i eth0.4 -j mark --mark-set 0x10

