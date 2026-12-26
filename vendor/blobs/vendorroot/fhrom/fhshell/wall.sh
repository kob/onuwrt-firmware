if [  -e /fhconf/distance_disable ];then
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

iwpriv ra0 set PercentageCtrl=1
iwpriv ra0 set PowerDropCtrl=60

iwpriv ra0 set ThermalDbgCmd=1:0
iwpriv ra8 set ThermalDbgCmd=1:0

#iwpriv ra0 set mec_ctrl=1-65535-0
#iwpriv ra0 set mec_ctrl=2-65535-1-7-31

pid_5sh=`ps|grep speed_245|grep -v grep|awk '{print $1}'`
if [ $pid_5sh ] ;then
	echo kill5sh
	kill -9 $pid_5sh
fi

pid_curls=`ps|grep curl.sh|grep -v grep|awk '{print $1}'`
for pid_curl in $pid_curls
do
	if [ $pid_curl ] ;then
		echo kill curl $pid_curl >>/var/wifitestlog
		kill -9 $pid_curl
	fi
done
if [  -e /fhconf/curl.sh ];then
	sh /fhconf/curl.sh &
else
	sh /fhrom/fhshell/curl.sh &
fi

