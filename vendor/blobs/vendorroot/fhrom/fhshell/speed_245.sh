#5min
#1850*0.65+720*0.35
#1202+252=1454
#252*5/10/2=63
#
#5min
#1850*0.64+920*0.36
#1184+331=1515
#342*5/10/2=82.8

#1.5min
#140*1.5/10/4=5.25

#2.4G
export PATH='/fhrom/fhshell:/userfs/bin/:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin'



#get sta info
#24g
test_init(){

	bandmacs1=`cat /proc/tc3162/hwnat_bandwidth |awk -F ',' '{print $4}'`
	for bandmac1 in $bandmacs1
	do
		blapi_cmd traffic set_dev_ratelimit 1 $bandmac1 0 0
	done
	
	bandmacs=`cat /proc/tc3162/hwnat_bandwidth |grep 0,0|awk -F ',' '{print $4}'|awk 'BEGIN{FS=""} {print $1$2":"$3$4":"$5$6":"$7$8":"$9$10":"$11$12}'`
	for bandmac in $bandmacs
	do
		echo del bandwidth $bandmac >>/var/wifitestlog
		echo 2 $bandmac > /proc/tc3162/hwnat_bandwidth
	done
	
	stamac24s=`dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109 |grep :|awk '{print $1}'`
	for stamac24 in $stamac24s
	do
		echo add bandwidth $stamac24 >>/var/wifitestlog
		echo 1 $stamac24 > /proc/tc3162/hwnat_bandwidth
		
		sta24=`echo $stamac24|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
		echo clear ratelimit $sta24 >>/var/wifitestlog
		blapi_cmd traffic set_dev_ratelimit 1 $sta24 0 0
		
	done
	
	stamac5s=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109 |grep :|awk '{print $1}'`
	for stamac5 in $stamac5s
	do
		echo add bandwidth $stamac5 >>/var/wifitestlog
		echo 1 $stamac5 > /proc/tc3162/hwnat_bandwidth
		
		sta5=`echo $stamac5|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
		echo clear ratelimit $sta5 >>/var/wifitestlog
		blapi_cmd traffic set_dev_ratelimit 1 $sta5 0 0
		
	done
	hw_nat -N 1
	hw_nat -!
}

bandwidth_clear(){
	bandmacs1=`cat /proc/tc3162/hwnat_bandwidth |awk -F ',' '{print $4}'`
	for bandmac1 in $bandmacs1
	do
		blapi_cmd traffic set_dev_ratelimit 1 $bandmac1 0 0
	done
}

wificfgchange(){
	if [ ! -e /var/wificfgchangedown ] ;then
		touch /var/wificfgchangedown
		touch /var/wificfging
		sleep 3
		echo wificfgchange >>/var/wifitestlog
		SSID3=`cat /var/wlan/apcfg_5|grep ^SSID1|cut -d "=" -f 2`
		WPAPSK3=`cat /var/wlan/apcfg_5|grep WPAPSK1|cut -d "=" -f 2`
		sed -i "s/^SSID3=.*/SSID3=$SSID3/g" /var/wlan/apcfg
		sed -i "s/^EnableSSID=.*/EnableSSID=1;0;1;0/g" /var/wlan/apcfg
		#sed -i "s/^HideSSID=.*/HideSSID=0;0;1;0/g" /var/wlan/apcfg
		sed -i "s/^AuthMode=.*/AuthMode=WPAPSKWPA2PSK;WPAPSKWPA2PSK;WPAPSKWPA2PSK;WPAPSKWPA2PSK/g" /var/wlan/apcfg
		sed -i "s/^EncrypType=.*/EncrypType=AES;AES;AES;AES/g" /var/wlan/apcfg
		sed -i "s/^WPAPSK3=.*/WPAPSK3=$WPAPSK3/g" /var/wlan/apcfg
		sed -i "s/^HT_BW=.*/HT_BW=1/g" /var/wlan/apcfg
		sed -i "s/^HT_BSSCoexistence=.*/HT_BSSCoexistence=0/g" /var/wlan/apcfg
		#sed -i "s/^HideSSID=.*/HideSSID=1;0;0;0/g" /var/wlan/apcfg_5

		ifconfig ra0 down
		sleep 1
		ifconfig ra2 down
		ifconfig ra8 down
		sleep 2
		ifconfig ra0 up;sleep 1;ifconfig ra2 up;sleep 1;ifconfig ra8 up
		
		sleep 1
		brctl addif br0 ra2
		iwpriv ra2 set AccessPolicy=2
		iwpriv ra2 set ACLClearAll=1
		#iwpriv ra2 set ACLAddEntry=$mac_ac_5_2
		iwpriv ra2 set ACLAddEntry=$mac_ax80_5_1
		iwpriv ra2 set ACLAddEntry=$mac_ax80_5_2
		iwpriv ra2 set ACLAddEntry=$mac_ax160_5_1
		iwpriv ra2 set ACLAddEntry=$mac_ax160_5_2
		#iwpriv ra2 set ACLShowAll=1
		
		#sleep 5
		#ifconfig ra8 up
		iwpriv ra8 set HideSSID=1
		iwpriv ra8 set AccessPolicy=2
		iwpriv ra8 set ACLClearAll=1
		iwpriv ra8 set ACLAddEntry=$mac_ac_5_1
		iwpriv ra8 set ACLAddEntry=$mac_ac_5_2
		#iwpriv ra8 set ACLShowAll=1
		sleep 2
		echo wificfgchange down>>/var/wifitestlog
		rm -rf /var/wificfging
		exit
	fi
}

savestainfo(){
if [ ! -e /var/allstainfo ];then
	echo "savestainfo" >>/var/wifitestlog
	echo >/var/allstainfo
	echo mac_n_24_1 $mac_n_24_1 >>/var/allstainfo
	echo mac_n_24_2 $mac_n_24_2 >>/var/allstainfo
	echo mac_n_24_3 $mac_n_24_3 >>/var/allstainfo
	echo mac_n_24_4 $mac_n_24_4 >>/var/allstainfo
	echo mac_ax_24_1 $mac_ax_24_1 >>/var/allstainfo
	echo mac_ax_24_2 $mac_ax_24_2 >>/var/allstainfo

	echo mac_ac_5_1 $mac_ac_5_1 >>/var/allstainfo
	echo mac_ac_5_2 $mac_ac_5_2 >>/var/allstainfo
	echo mac_ax80_5_1 $mac_ax80_5_1 >>/var/allstainfo
	echo mac_ax80_5_2 $mac_ax80_5_2 >>/var/allstainfo
	echo mac_ax160_5_1 $mac_ax160_5_1 >>/var/allstainfo
	echo mac_ax160_5_2 $mac_ax160_5_2 >>/var/allstainfo
	
	echo b_n_24_1 $n_24_1 >>/var/allstainfo
	echo b_n_24_2 $n_24_2 >>/var/allstainfo
	echo b_n_24_3 $n_24_3 >>/var/allstainfo
	echo b_n_24_4 $n_24_4 >>/var/allstainfo
	echo b_ax_24_1 $ax_24_1 >>/var/allstainfo
	echo b_ax_24_2 $ax_24_2 >>/var/allstainfo

	echo b_ac_5_1 $ac_5_1 >>/var/allstainfo
	echo b_ac_5_2 $ac_5_2 >>/var/allstainfo
	echo b_ax80_5_1 $ax80_5_1 >>/var/allstainfo
	echo b_ax80_5_2 $ax80_5_2 >>/var/allstainfo
	echo b_ax160_5_1 $ax160_5_1 >>/var/allstainfo
	echo b_ax160_5_2 $ax160_5_2 >>/var/allstainfo

fi
}
getstainfoallfromfile(){
	mac_n_24_1=`cat /var/allstainfo|grep mac_n_24_1|awk '{print $2}'`
	mac_n_24_2=`cat /var/allstainfo|grep mac_n_24_2|awk '{print $2}'`
	mac_n_24_3=`cat /var/allstainfo|grep mac_n_24_3|awk '{print $2}'`
	mac_n_24_4=`cat /var/allstainfo|grep mac_n_24_4|awk '{print $2}'`
	mac_ax_24_1=`cat /var/allstainfo|grep mac_ax_24_1|awk '{print $2}'`
	mac_ax_24_2=`cat /var/allstainfo|grep mac_ax_24_2|awk '{print $2}'`

	mac_ac_5_1=`cat /var/allstainfo|grep mac_ac_5_1|awk '{print $2}'`
	mac_ac_5_2=`cat /var/allstainfo|grep mac_ac_5_2|awk '{print $2}'`
	mac_ax80_5_1=`cat /var/allstainfo|grep mac_ax80_5_1|awk '{print $2}'`
	mac_ax80_5_2=`cat /var/allstainfo|grep mac_ax80_5_2|awk '{print $2}'`
	mac_ax160_5_1=`cat /var/allstainfo|grep mac_ax160_5_1|awk '{print $2}'`
	mac_ax160_5_2=`cat /var/allstainfo|grep mac_ax160_5_2|awk '{print $2}'`
	
	n_24_1=`cat /var/allstainfo|grep b_n_24_1|awk '{print $2}'`
	n_24_2=`cat /var/allstainfo|grep b_n_24_2|awk '{print $2}'`
	n_24_3=`cat /var/allstainfo|grep b_n_24_3|awk '{print $2}'`
	n_24_4=`cat /var/allstainfo|grep b_n_24_4|awk '{print $2}'`
	ax_24_1=`cat /var/allstainfo|grep b_ax_24_1|awk '{print $2}'`
	ax_24_2=`cat /var/allstainfo|grep b_ax_24_2|awk '{print $2}'`

	ac_5_1=`cat /var/allstainfo|grep b_ac_5_1|awk '{print $2}'`
	ac_5_2=`cat /var/allstainfo|grep b_ac_5_2|awk '{print $2}'`
	ax80_5_1=`cat /var/allstainfo|grep b_ax80_5_1|awk '{print $2}'`
	ax80_5_2=`cat /var/allstainfo|grep b_ax80_5_2|awk '{print $2}'`
	ax160_5_1=`cat /var/allstainfo|grep b_ax160_5_1|awk '{print $2}'`
	ax160_5_2=`cat /var/allstainfo|grep b_ax160_5_2|awk '{print $2}'`
}

getstainfoall(){
	if [ -e /var/allstainfo ];then
		echo "get frome savestainfo"
		getstainfoallfromfile
		echo 24_11nsta:$mac_n_24_1 $mac_n_24_2 $mac_n_24_3 $mac_n_24_4
		echo 24_11axsta:$mac_ax_24_1 $mac_ax_24_2
		echo 24_11nstalimit:$n_24_1 $n_24_2 $n_24_3 $n_24_4
		echo 24_axstalimit:$ax_24_1 $ax_24_2
		
		echo 5_acsta:$mac_ac_5_1 $mac_ac_5_2
		echo 5_axsta:$mac_ax80_5_1 $mac_ax80_5_2
		echo 5_ax160sta:$mac_ax160_5_1 $mac_ax160_5_2
		echo 5_acstalimit:$ac_5_1 $ac_5_2
		echo 5_axstalimit:$ax80_5_1 $ax80_5_2
		echo 5_ax160stalimit:$ax160_5_1 $ax160_5_2
		
	else
	dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfo24
	mac_n_24_1=`cat /var/stainfo24|grep HT_MM|awk 'NR==1 {print $1}'`
	mac_n_24_2=`cat /var/stainfo24|grep HT_MM|awk 'NR==2 {print $1}'`
	mac_n_24_3=`cat /var/stainfo24|grep HT_MM|awk 'NR==3 {print $1}'`
	mac_n_24_4=`cat /var/stainfo24|grep HT_MM|awk 'NR==4 {print $1}'`
	mac_ax_24_1=`cat /var/stainfo24|grep HE_SU|awk 'NR==1 {print $1}'`
	mac_ax_24_2=`cat /var/stainfo24|grep HE_SU|awk 'NR==2 {print $1}'`

	n_24_1=`echo $mac_n_24_1|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	n_24_2=`echo $mac_n_24_2|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	n_24_3=`echo $mac_n_24_3|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	n_24_4=`echo $mac_n_24_4|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax_24_1=`echo $mac_ax_24_1|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax_24_2=`echo $mac_ax_24_2|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`

	echo 24_11nsta:$mac_n_24_1 $mac_n_24_2 $mac_n_24_3 $mac_n_24_4
	echo 24_11axsta:$mac_ax_24_1 $mac_ax_24_2
	echo 24_11nstalimit:$n_24_1 $n_24_2 $n_24_3 $n_24_4
	echo 24_axstalimit:$ax_24_1 $ax_24_2

	#5G
	dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfo5
	mac_ac_5_1=`cat /var/stainfo5|grep VHT|grep -v HE_SU|awk 'NR==1 {print $1}'`
	mac_ac_5_2=`cat /var/stainfo5|grep VHT|grep -v HE_SU|awk 'NR==2 {print $1}'`
	mac_ax80_5_1=`cat /var/stainfo5|grep HE_SU|grep 80M|awk 'NR==1 {print $1}'`
	mac_ax80_5_2=`cat /var/stainfo5|grep HE_SU|grep 80M|awk 'NR==2 {print $1}'`
	mac_ax160_5_1=`cat /var/stainfo5|grep HE_SU|grep 160M|awk 'NR==1 {print $1}'`
	mac_ax160_5_2=`cat /var/stainfo5|grep HE_SU|grep 160M|awk 'NR==2 {print $1}'`

	ac_5_1=`echo $mac_ac_5_1|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ac_5_2=`echo $mac_ac_5_2|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax80_5_1=`echo $mac_ax80_5_1|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax80_5_2=`echo $mac_ax80_5_2|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax160_5_1=`echo $mac_ax160_5_1|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`
	ax160_5_2=`echo $mac_ax160_5_2|cut -b 1,2,4,5,7,8,10,11,13,14,16,17`

	echo 5_acsta:$mac_ac_5_1 $mac_ac_5_2
	echo 5_axsta:$mac_ax80_5_1 $mac_ax80_5_2
	echo 5_ax160sta:$mac_ax160_5_1 $mac_ax160_5_2
	echo 5_acstalimit:$ac_5_1 $ac_5_2
	echo 5_axstalimit:$ax80_5_1 $ax80_5_2
	echo 5_ax160stalimit:$ax160_5_1 $ax160_5_2
	
	stanum_24g=`cat /var/stainfo24|wc -l`
	stanum_24g_n=`cat /var/stainfo24|grep HT_MM|wc -l`
	stanum_24g_ax=`cat /var/stainfo24|grep HE_SU|wc -l`
	stanum_55g=`cat /var/stainfo5|wc -l`
	stanum_55g_ac=`cat /var/stainfo5|grep VHT|grep -v HE_SU|wc -l`
	stanum_55g_ax80=`cat /var/stainfo5|grep HE_SU|grep 80M|wc -l`
	stanum_55g_ax160=`cat /var/stainfo5|grep HE_SU|grep 160M|wc -l`
	echo stanum $stanum_24g $stanum_24g_n $stanum_24g_ax $stanum_55g $stanum_55g_ac $stanum_55g_ax80 $stanum_55g_ax160  >>/var/wifitestlog
	if [ $stanum_24g -eq 6 ] && [ $stanum_24g_n -eq 4 ] && [ $stanum_24g_ax -eq 2 ] && [ $stanum_55g -eq 6 ] && [ $stanum_55g_ac -eq 2 ] && [ $stanum_55g_ax80 -eq 2 ] && [ $stanum_55g_ax160 -eq 2 ];then
		savestainfo
		wificfgchange
	fi
	fi
}


mixsgiset(){
	#HT_MM
	dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile_224
	stas_2g=`cat /var/stainfofile_224|grep HT_MM|grep -v HE_|awk '{print $1}'`
	echo sgi 2g set:$stas_2g >>/var/wifitestlog
	for sta2g in $stas_2g
	do
			echo sta:$sta2g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_224|grep $sta2g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra0 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done

	#CCK/VHT
	dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile_255
	stas_5g=`cat /var/stainfofile_255|grep VHT|grep -v HE_|awk '{print $1}'`
	echo sgi 5g ac set: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
			echo sta:$sta5g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_255|grep $sta5g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra8 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done
	
	stas_5g=`cat /var/stainfofile_255|grep HE_|awk '{print $1}'`
	echo sgi 5g ax set: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
			echo sta:$sta5g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_255|grep $sta5g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra8 set FixedGi=$wcid-0
			echo >>/var/wifitestlog
	done
	
	#iwpriv ra0 set mec_ctrl=1-65535-1
	stas_5g=`cat /var/stainfofile_255|grep HE_|grep 160M|awk '{print $1}'`
	echo set ax160M aggamsdu: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
		echo sta:$sta5g >>/var/wifitestlog
		wcid=`cat /var/stainfofile_255|grep $sta5g|awk '{print $4}'`
		echo wcid $wcid >>/var/wifitestlog
		iwpriv ra0 set mec_ctrl=1-$wcid-0
		iwpriv ra0 set mec_ctrl=2-$wcid-1-6-46
		echo >>/var/wifitestlog
	done
	#iwpriv ra0 set mec_ctrl=2-65535-1-6-46
}



tesetmode_1(){
	echo "mix test mode 1" >>/var/wifitestlog
	iwpriv ra0 set vow_watf_en=1
	iwpriv ra0 set vow_watf_add_entry=0-$mac_n_24_1
	iwpriv ra0 set vow_watf_add_entry=0-$mac_n_24_2
	iwpriv ra0 set vow_watf_add_entry=0-$mac_n_24_3
	iwpriv ra0 set vow_watf_add_entry=0-$mac_n_24_4
	iwpriv ra0 set vow_watf_add_entry=1-$mac_ax_24_1
	iwpriv ra0 set vow_watf_add_entry=1-$mac_ax_24_2

	iwpriv ra0 set vow_watf_add_entry=2-$mac_ac_5_1
	iwpriv ra0 set vow_watf_add_entry=2-$mac_ac_5_2
	iwpriv ra0 set vow_watf_add_entry=1-$mac_ax80_5_1
	iwpriv ra0 set vow_watf_add_entry=1-$mac_ax80_5_2
	iwpriv ra0 set vow_watf_add_entry=3-$mac_ax160_5_1
	iwpriv ra0 set vow_watf_add_entry=3-$mac_ax160_5_2

	iwpriv ra0 set vow_watf_q=0-1
	iwpriv ra0 set vow_watf_q=1-1
	iwpriv ra0 set vow_watf_q=2-65
	iwpriv ra0 set vow_watf_q=3-242

	blapi_cmd traffic set_dev_ratelimit 1 $n_24_1 7000 7000
	blapi_cmd traffic set_dev_ratelimit 1 $n_24_2 7000 7000
	blapi_cmd traffic set_dev_ratelimit 1 $n_24_3 7000 7000
	blapi_cmd traffic set_dev_ratelimit 1 $n_24_4 7000 7000
	blapi_cmd traffic set_dev_ratelimit 1 $ax_24_1 25000 25000
	blapi_cmd traffic set_dev_ratelimit 1 $ax_24_2 25000 25000
	blapi_cmd traffic set_dev_ratelimit 1 $ac_5_1 90000 90000
	blapi_cmd traffic set_dev_ratelimit 1 $ac_5_2 90000 90000
	blapi_cmd traffic set_dev_ratelimit 1 $ax80_5_1 93000 93000
	blapi_cmd traffic set_dev_ratelimit 1 $ax80_5_2 93000 93000
	blapi_cmd traffic set_dev_ratelimit 1 $ax160_5_1 0 0
	blapi_cmd traffic set_dev_ratelimit 1 $ax160_5_2 0 0

	hw_nat -N 1
	hw_nat -!
	mixsgiset
	/userfs/bin/iwpriv ra0 set PercentageCtrl=1
	/userfs/bin/iwpriv ra0 set PowerDropCtrl=30
	/userfs/bin/iwpriv ra8 set PercentageCtrl=1
	/userfs/bin/iwpriv ra8 set PowerDropCtrl=30
	/userfs/bin/iwpriv ra0 set ThermalDbgCmd=1:0
	/userfs/bin/iwpriv ra8 set ThermalDbgCmd=1:0
	/userfs/bin/iwpriv ra0 set isForceToCpuTxBand=1
	/userfs/bin/iwpriv ra2 set isForceToCpuTxBand=1


	/userfs/bin/iwpriv ra0 set mgmrateset=1-2-7
	/userfs/bin/iwpriv ra2 set mgmrateset=1-2-7
	/userfs/bin/iwpriv ra8 set mgmrateset=1-2-7

	/userfs/bin/iwpriv ra0 set BeaconPeriod=500
	/userfs/bin/iwpriv ra2 set BeaconPeriod=500
	/userfs/bin/iwpriv ra8 set BeaconPeriod=500

	/userfs/bin/iwpriv ra0 set UBACtrl=5
	/userfs/bin/iwpriv ra2 set UBACtrl=5
	/userfs/bin/iwpriv ra8 set UBACtrl=5

}





teststart(){
	echo "mix test start" >>/var/wifitestlog
	getstainfoall
	
	count=0
	while [ $count -lt 10 ];do 
		let count++
		stanum_24g=`dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109|wc -l`
		stanum_5g=`dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109|wc -l`

		let "totalnum=$stanum_24g+$stanum_5g"
		echo "stanum check $totalnum" >>/var/wifitestlog
		if [ $totalnum -ge 12 ]; then
			break
		fi
		sleep 1
	done

	tesetmode_1
	sleep 15
	echo "mix test start step 2" >>/var/wifitestlog
}
teststop(){
	echo "mix test stop" >>/var/wifitestlog
	#getstainfoall
	
	bandwidth_clear
	#iwpriv ra2 set ACLClearAll=1
	#iwpriv ra8 set ACLClearAll=1
	#sleep 1
	#ifconfig ra2 down
	#sleep 1
	#iwpriv ra8 set HideSSID=0
	#sh /fhconf/mix_stop.sh
}


echo "mix check" >>/var/wifitestlog
killall -9 wifi_traffic_mgr
#test_init

testflag=0
throughput=0
nothroughput=0
txbyte1=0
rxbyte1=0
txbyte2=0
rxbyte2=0
txspeed=0
rxspeed=0
sleepcnt=1
while true;do 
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

	#500Mbps
	if [ $txspeed -gt 500 ] ;then
		let throughput++
		nothroughput=0
		echo "in throughput $throughput" >>/var/wifitestlog

		if [ $throughput -ge 3 ] && [ $testflag -eq 0 ];then
			testflag=1
			sleepcnt=1
			teststart
		fi
		if [ $throughput -ge 10 ] ;then
			throughput=2
			touch /var/throughputing
		fi
	elif [ $txspeed -lt 10 ] ;then
		throughput=0
		let nothroughput++
		echo "no throughput $nothroughput" >>/var/wifitestlog
		if [ $nothroughput -ge 12 ] && [ $testflag -eq 1 ];then
			testflag=0
			teststop
			sleepcnt=1
			rm -rf /var/throughputing
		fi
	fi
done
