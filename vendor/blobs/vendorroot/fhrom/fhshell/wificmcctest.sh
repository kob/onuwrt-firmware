#同频		6/36	1sta	3lan	lan-wifi	pon_down
#邻频		6/40	1sta	3lan	lan-wifi	pon_down

#穿墙		auto		1sta	2lan	lan-wifi	pon_down
#混合多终端	auto		6+6sta	2lan	lan-wifi	pon_down	mtk

#多用户吞吐	auto	5/40sta	1lan	pon-wifi	pon_up		mtk
#多用户时延	auto	16sta	1lan	lan-wifi	pon_up		mtk

#覆盖		auto	1sta	3lan	lan-wifi	pon_down
#稳定性		auto	1sta	1lan	lan-wifi	pon_down

#功耗		auto	1sta	4lan	lan-wifi	pon_up
#流量统计	auto	1sta	xlan	lan-wifi	pon_up


killpromax(){
	echo "kill all" >>/var/wifitestlog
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
	killall -9 firewalld
	killall -9 protocolmgr
	killall -9 klogd
	killall -9 adaptmgr
	killall -9 sip
	killall -9 softprober
	killall -9 xl2tpd
	killall -9 xl2tpd6
	killall -9 wifi_traffic_mgr

	killall -9 omdiag
	killall -9 fhomci
	killall -9 ponmgr_cfg


	#killall -9 eventmgr
	#killall -9 wifimgr
	#killall -9 wifictl
	#killall -9 udhcpd
	#killall -9 local_cmd_server
}

killpromin(){
	echo "kill min" >>/var/wifitestlog
	killall -9 process_check.sh
	killall -9 monitor_java.sh
	killall -9 java
	killall -9 fh_bsp_led_act
}

interference_check=1
late_check=0
muti_check=0
distance_check=1
wall_check=1
stability_check=1
mix_check=1

interference_test_func(){
	if [ $interference_check -eq 0 ] ;then
		echo "interference check disable" >>/var/wifitestlog
		exit
	fi
	if [  -e /fhconf/c50_interf.sh ];then
		sh /fhconf/c50_interf.sh
	elif [  -e /fhrom/fhshell/c50_interf.sh ];then
		sh /fhrom/fhshell/c50_interf.sh
	fi
}
late_test_func(){
	if [ $late_check -eq 0 ] ;then
		echo "late check disable" >>/var/wifitestlog
		exit
	fi
	touch /var/wifitest_latetest
	if [  -e /fhconf/c50_late.sh ];then
		sh /fhconf/c50_late.sh $cputype
	elif [  -e /fhrom/fhshell/c50_late.sh ];then
		sh /fhrom/fhshell/c50_late.sh $cputype
	fi
}
muti_test_func(){
	if [ $muti_check -eq 0 ] ;then
		echo "muti check disable" >>/var/wifitestlog
		exit
	fi
	pid_mutis=`ps|grep c50_muti|grep -v grep|awk '{print $1}'`
	for pid_muti in $pid_mutis
	do
		if [ $pid_muti ] ;then
			echo kill mutish $pid_muti >>/var/wifitestlog
			kill -9 $pid_muti
		fi
	done
	#touch /var/wifitest_mutitest
	if [  -e /fhconf/c50_muti.sh ];then
		sh /fhconf/c50_muti.sh $cputype
	elif [  -e /fhrom/fhshell/c50_muti.sh ];then
		sh /fhrom/fhshell/c50_muti.sh $cputype
	fi
}
distance_test_func(){
	if [ $distance_check -eq 0 ] ;then
		echo "distance check disable" >>/var/wifitestlog
		exit
	fi
	touch /var/wifitest_distancetest
	if [  -e /fhconf/distance.sh ];then
		sh /fhconf/distance.sh $cputype
	elif [  -e /fhrom/fhshell/distance.sh ];then
		sh /fhrom/fhshell/distance.sh $cputype
	fi
}
wall_test_func(){
	if [ $wall_check -eq 0 ] ;then
		echo "wall check disable" >>/var/wifitestlog
		exit
	fi
	touch /var/wifitest_walltest
	if [  -e /fhconf/wall.sh ];then
		sh /fhconf/wall.sh $cputype
	elif [  -e /fhrom/fhshell/wall.sh ];then
		sh /fhrom/fhshell/wall.sh $cputype
	fi
}
stability_test_func(){
	if [ $stability_check -eq 0 ] ;then
		echo "stability check disable" >>/var/wifitestlog
		exit
	fi
	touch /var/wifitest_stabilitytest
	if [  -e /fhconf/stability.sh ];then
		sh /fhconf/stability.sh $cputype
	elif [  -e /fhrom/fhshell/stability.sh ];then
		sh /fhrom/fhshell/stability.sh $cputype
	fi
}

stability_or_wall_test_check(){
	echo "stability or wall check" >>/var/wifitestlog
	count=0
	throughput=0
	hithroughput=0
	txbyte1=0
	rxbyte1=0
	txbyte2=0
	rxbyte2=0
	txspeed=0
	rxspeed=0
	sleepcnt=2
	while [ $count -lt 7 ];do 
		let count++
		iwpriv ra8 stat >/var/rastat1
		txbyte1=`cat /var/rastat1|grep "Bytes Sent"|awk '{print $4}'`
		rxbyte1=`cat /var/rastat1|grep "Bytes Received"|awk '{print $4}'`

		sleep $sleepcnt
		iwpriv ra8 stat >/var/rastat2
		txbyte2=`cat /var/rastat2|grep "Bytes Sent"|awk '{print $4}'`
		rxbyte2=`cat /var/rastat2|grep "Bytes Received"|awk '{print $4}'`
		
		#echo txbyte2:$txbyte2 txbyte1:$txbyte1
		#echo rxbyte2:$rxbyte2 rxbyte1:$rxbyte1
		if [ $txbyte2 -gt $txbyte1 ];then
			let "txspeed=($txbyte2-$txbyte1)*8/$sleepcnt/1024/1124"
		fi

		if [ $rxbyte2 -gt $rxbyte1 ];then
			let "rxspeed=($rxbyte2-$rxbyte1)*8/$sleepcnt/1024/1124"
		fi
		
		echo txspeed:$txspeed rxspeed:$rxspeed >>/var/wifitestlog

		#50--150Mbps
		if [ $txspeed -gt 50 ] && [ $txspeed -lt 150 ];then
			let throughput++
			echo "in throughput $throughput" >>/var/wifitestlog
			if [ $throughput -gt 4 ];then
				echo "stability test" >>/var/wifitestlog
				
				stability_test_func
				exit
			fi
		elif [ $txspeed -gt 1300 ] ;then
			let hithroughput++
			echo "in hithroughput $hithroughput" >>/var/wifitestlog
			if [ $hithroughput -gt 2 ];then
				echo "wall test" >>/var/wifitestlog
				
				wall_test_func
				exit
			fi
		else
			throughput=0
			hithroughput=0
		fi
	done
}

mixsgiset(){
	#HT_MM
	dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile
	stas_2g=`cat /var/stainfofile|grep HT_MM|grep -v HE_|awk '{print $1}'`
	echo 2g:$stas_2g >>/var/wifitestlog
	for sta2g in $stas_2g
	do
			echo sta:$sta2g >>/var/wifitestlog
			wcid=`cat /var/stainfofile|grep $sta2g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra0 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done


	#CCK/VHT
	dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile
	stas_5g=`cat /var/stainfofile|grep VHT|grep -v HE_|awk '{print $1}'`
	echo 5g: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
			echo sta:$sta5g >>/var/wifitestlog
			wcid=`cat /var/stainfofile|grep $sta5g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra8 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done
	#iwpriv ra0 set mec_ctrl=2-65535-1-6-46
}


mix_sta_set(){
	echo "mix_sta_set" >>/var/wifitestlog
	bandmacs=`cat /proc/tc3162/hwnat_bandwidth |grep 0,0|awk -F ',' '{print $4}'|awk 'BEGIN{FS=""} {print $1$2":"$3$4":"$5$6":"$7$8":"$9$10":"$11$12}'`
	for bandmac in $bandmacs
	do
		echo del bandwidth $bandmac >>/var/wifitestlog
		echo 2 $bandmac > /proc/tc3162/hwnat_bandwidth
	done


	stas_2g=`dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109|awk '{print $1}'`
	echo $stas_2g >>/var/wifitestlog
	for sta2g in $stas_2g
	do
		echo 2g add bandwidth $sta2g >>/var/wifitestlog
		echo 1 $sta2g>/proc/tc3162/hwnat_bandwidth
	done

	stas_5g=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109|awk '{print $1}'`
	echo $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
		echo 5g add bandwidth $sta5g >>/var/wifitestlog
		echo 1 $sta5g>/proc/tc3162/hwnat_bandwidth
	done
}

mix_bandwidth_check(){
	echo "mix_bandwidth_check" >>/var/wifitestlog
	cat /proc/tc3162/hwnat_bandwidth >/var/hwnat_bandwidth
	
	bandwidth_stas_2g=`dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109|awk '{print $1}'`
	echo $bandwidth_stas_2g >>/var/wifitestlog
	for tmpsta in $bandwidth_stas_2g
	do
		tmpstas=`echo $tmpsta|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
		echo $tmpstas >>/var/wifitestlog
		tmpstass=`cat /var/hwnat_bandwidth|grep $tmpstas|wc -l`
		echo $tmpstass >>/var/wifitestlog
		if [ $tmpstass -eq 0 ];then
			mix_sta_set
			return
		fi
	done
	
	bandwidth_stas_5g=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109|awk '{print $1}'`
	echo $bandwidth_stas_5g >>/var/wifitestlog
	for tmpsta in $bandwidth_stas_5g
	do
		tmpstas=`echo $tmpsta|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
		echo $tmpstas >>/var/wifitestlog
		tmpstass=`cat /var/hwnat_bandwidth|grep $tmpstas|wc -l`
		echo $tmpstass >>/var/wifitestlog
		if [ $tmpstass -eq 0 ];then
			mix_sta_set
			return
		fi
	done
}

mix_test_func(){
	if [ $mix_check -eq 0 ] ;then
		echo "mix check disable" >>/var/wifitestlog
		exit
	fi
	
	touch /var/wifitest_mixsta
	if [  -e /fhconf/mix.sh ];then
		sh /fhconf/mix.sh $cputype
	elif [  -e /fhrom/fhshell/mix.sh ];then
		sh /fhrom/fhshell/mix.sh $cputype
	fi
}


process_check(){
	ps|grep $0 >/var/processinfo
	process_num=`cat /var/processinfo|grep $0 |wc -l`
	echo process_num:$process_num
	if [ $process_num -ge 3 ] ;then
		echo "already check" >>/var/wifitestlog
		exit
	fi
}


if [  -e /fhconf/wifitest_disable ];then
	echo "check disable" >>/var/wifitestlog
	exit
fi

cpunum=`cat /proc/cpuinfo |grep processor|wc -l`
if [ $cpunum -eq 2 ];then
	cputype=7529
fi
if [ $cpunum -eq 4 ];then
	cputype=7581
fi

process_check
echo "start check $cputype" >>/var/wifitestlog
if [  -e /var/mixteststart ];then
	echo "mix already ing exit" >>/var/wifitestlog
	exit
fi
while true;do 
sleep 5
stanum_24g=`dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109|wc -l`
stanum_5g=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109|wc -l`
channel_24g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Channel|grep  value|cut -d "=" -f 2`
channel_5g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.Channel|grep  value|cut -d "=" -f 2`
autochannel_24g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.AutoChannelEnable|grep  value|cut -d "=" -f 2`
autochannel_5g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.AutoChannelEnable|grep  value|cut -d "=" -f 2`
lanup=`cat /proc/tc3162/gsw_link_st|grep Port|awk 'NR>1&&NR<6'|grep -E 'M|Full'|wc -l`
psk2g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.PreSharedKey.1.PreSharedKey|grep  value|cut -d "=" -f 2`
psk5g=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.PreSharedKey.1.PreSharedKey|grep  value|cut -d "=" -f 2`
let "totalnum=$stanum_24g+$stanum_5g"

## 2 -- los
pon_up=`dmesg -c >/dev/null;echo pon_phy_status >/proc/pon_phy/debug;dmesg -c|grep -E "LOS status = 1|PHY Los|PHY Not Ready"|wc -l`

echo 24chan:$channel_24g-auto:$autochannel_24g 5gchan:$channel_5g-auto:$autochannel_5g psk2g:$psk2g psk5g:$psk5g>>/var/wifitestlog
echo 24g stanum:$stanum_24g 5g stanum:$stanum_5g totalnum $totalnum>>/var/wifitestlog
echo lanup:$lanup pon_up:$pon_up>>/var/wifitestlog  

if [ $stanum_24g -eq 0 ] && [ $stanum_5g -eq 0 ];then
	echo "no sta exit" >>/var/wifitestlog
	exit
fi
if [ $psk2g == 1234567899 ] && [ $stanum_24g -ge 1 ];then
	touch /var/chan11
fi

if [ $psk5g == 1234567899 ] && [ $stanum_5g -ge 1 ];then
	touch /var/chan100
fi

## stanum 6 -- 7
if [ $stanum_5g -ge 4 ] && [ $stanum_5g -le 7 ] && [ $stanum_24g -ge 6 ] && [ $totalnum -ge 12 ] && [ $pon_up -ge 1 ];then
	
	#mixsgiset
	#mix_sta_set
	mix_bandwidth_check
	mix_test_func
	exit
	if [  -e /var/wifitest_mixsta ];then
		echo "already mixsta" >>/var/wifitestlog
		exit
	fi
	echo "mix sta test" >>/var/wifitestlog
	
	mix_test_func
	exit
fi

## stanum 16 -- 18
if [ $stanum_5g -ge 16 ] && [ $stanum_5g -le 18 ] && [ $pon_up -ge 1 ];then
	
	if [  -e /var/wifitest_latetest ];then
		echo "already late test" >>/var/wifitestlog
		exit
	fi
	echo "late test" >>/var/wifitestlog
	
	late_test_func
	exit
fi

## stanum 5
if [ $stanum_5g -eq 5 ] && [ $stanum_24g -le 3 ] &&[ $pon_up -eq 0 ];then
	
	if [  -e /var/wifitest_mutitest ];then
		echo "already muti sta test" >>/var/wifitestlog
		exit
	fi
	echo "muti sta test 5 sta" >>/var/wifitestlog
	
	muti_test_func
	exit
fi

## stanum 40
if [ $stanum_5g -ge 20 ] && [ $pon_up -eq 0 ] ;then
	
	if [  -e /var/wifitest_mutitest ];then
		echo "already muti sta test" >>/var/wifitestlog
		exit
	fi
	echo "muti sta test 40 sta" >>/var/wifitestlog
	
	muti_test_func
	exit
fi

## stanum 1 -- 2
if [ $stanum_5g -ge 1 ] && [ $stanum_5g -le 2 ];then
	if [ $pon_up -eq 0 ] ;then
		echo "pon up" >>/var/wifitestlog
		exit
	fi
	
	if [ $autochannel_5g -eq 0 ] && [ $channel_5g -eq 44 ];then
		
		if [  -e /var/wifitest_walltest ];then
			echo "already Wall penetration test" >>/var/wifitestlog
			exit
		fi
		
		echo "Wall penetration test" >>/var/wifitestlog
		
		wall_test_func
		exit
	fi
	
	if [ $autochannel_5g -eq 0 ] && [ $channel_5g -eq 36 ] ;then
		
		if [  -e /var/wifitest_interferencetest_36 ];then
			echo "already interference 36 test" >>/var/wifitestlog
			exit
		fi
		echo "interference 36 test" >>/var/wifitestlog
		touch /var/wifitest_interferencetest_36
		interference_test_func
		exit
	fi
	
	if [ $autochannel_5g -eq 0 ] && [ $channel_5g -eq 40 ];then
		
		if [  -e /var/wifitest_interferencetest_40 ];then
			echo "already interference 40 test" >>/var/wifitestlog
			exit
		fi
		echo "interference 40 test" >>/var/wifitestlog
		touch /var/wifitest_interferencetest_40
		interference_test_func
		exit
	fi
	
	if [ $autochannel_5g -eq 1 ] && [ $stanum_24g -le 2 ] && [ $lanup -ge 3 ];then
		
		if [  -e /var/wifitest_distancetest ];then
			echo "already distance test" >>/var/wifitestlog
			exit
		fi
		echo "distance test" >>/var/wifitestlog
		
		distance_test_func
		exit
	fi
	
fi

if [ $stanum_24g -ge 1 ] && [ $stanum_24g -le 2 ] && [ $stanum_5g -eq 0 ] && [ $lanup -ge 1 ];then
	if [ $pon_up -eq 0 ] ;then
		echo "pon up" >>/var/wifitestlog
		exit
	fi
	if [ $autochannel_24g -eq 0 ] && [ $channel_24g -eq 5 ] ;then
		
		if [  -e /var/wifitest_interferencetest_5 ];then
			echo "already interference 5 test" >>/var/wifitestlog
			exit
		fi
		echo "interference 5 test" >>/var/wifitestlog
		touch /var/wifitest_interferencetest_5
		interference_test_func
		exit
	fi
	if [ $autochannel_24g -eq 0 ] && [ $channel_24g -eq 6 ] ;then
		
		if [  -e /var/wifitest_interferencetest_6 ];then
			echo "already interference 6 test" >>/var/wifitestlog
			exit
		fi
		echo "interference 6 test" >>/var/wifitestlog
		touch /var/wifitest_interferencetest_6
		interference_test_func
		exit
	fi

fi

echo "check fail" >>/var/wifitestlog

if [  -e /var/wifitest_interferencetest_6 ] || [  -e /var/wifitest_interferencetest_5 ] || [  -e /var/wifitest_interferencetest_36 ] || [  -e /var/wifitest_interferencetest_40 ];then
		echo "already interference test exit" >>/var/wifitestlog
		exit
fi
	
if [ $stanum_5g -ge 1 ] && [ $stanum_5g -le 2 ] && [ $stanum_24g -le 2 ] && [ $pon_up -ge 1 ];then

	echo "check stability or wall" >>/var/wifitestlog
	if [ $autochannel_5g -eq 1 ] && [ $lanup -le 2 ]  ;then
		
		if [  -e /var/wifitest_stabilitytest ];then
			echo "already stability test" >>/var/wifitestlog
			exit
		fi
		stability_or_wall_test_check
		
	fi
fi


echo "continue" >>/var/wifitestlog
done

