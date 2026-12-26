echo "mix start sh" >>/var/wifitestlog
mixsgiset(){
	#HT_MM
	dmesg -c >/dev/null;iwpriv ra0 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile_22
	stas_2g=`cat /var/stainfofile_22|grep HT_MM|grep -v HE_|awk '{print $1}'`
	echo 2g:$stas_2g >>/var/wifitestlog
	for sta2g in $stas_2g
	do
			echo sta:$sta2g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_22|grep $sta2g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra0 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done


	#CCK/VHT
	dmesg -c >/dev/null;iwpriv ra8 show stainfo;dmesg -c|grep STA|grep 109 >/var/stainfofile_55
	stas_5g=`cat /var/stainfofile_55|grep VHT|grep -v HE_|awk '{print $1}'`
	echo 5g: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
			echo sta:$sta5g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_55|grep $sta5g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra8 set FixedGi=$wcid-31
			echo >>/var/wifitestlog
	done
	
	stas_5g=`cat /var/stainfofile_55|grep HE_|awk '{print $1}'`
	echo 5g: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
			echo sta:$sta5g >>/var/wifitestlog
			wcid=`cat /var/stainfofile_55|grep $sta5g|awk '{print $4}'`
			echo wcid $wcid >>/var/wifitestlog
			iwpriv ra8 set FixedGi=$wcid-0
			echo >>/var/wifitestlog
	done
	
	iwpriv ra0 set mec_ctrl=1-65535-1
	stas_5g=`cat /var/stainfofile_55|grep HE_|grep 160M|awk '{print $1}'`
	echo set ax160M aggamsdu: $stas_5g >>/var/wifitestlog
	for sta5g in $stas_5g
	do
		echo sta:$sta5g >>/var/wifitestlog
		wcid=`cat /var/stainfofile_55|grep $sta5g|awk '{print $4}'`
		echo wcid $wcid >>/var/wifitestlog
		iwpriv ra0 set mec_ctrl=1-$wcid-0
		iwpriv ra0 set mec_ctrl=2-$wcid-1-6-46
		echo >>/var/wifitestlog
	done
	#iwpriv ra0 set mec_ctrl=2-65535-1-6-46
}

mixsgiset
/userfs/bin/iwpriv ra0 set PercentageCtrl=1
/userfs/bin/iwpriv ra0 set PowerDropCtrl=30
/userfs/bin/iwpriv ra8 set PercentageCtrl=1
/userfs/bin/iwpriv ra8 set PowerDropCtrl=30
/userfs/bin/iwpriv ra0 set ThermalDbgCmd=1:0
/userfs/bin/iwpriv ra8 set ThermalDbgCmd=1:0
/userfs/bin/iwpriv ra0 set isForceToCpuTxBand=1

#/userfs/bin/iwpriv ra0 set UBACtrl=8
#exit
/userfs/bin/iwpriv ra0 set mgmrateset=1-2-7
/userfs/bin/iwpriv ra8 set mgmrateset=1-2-7

/userfs/bin/iwpriv ra0 set BeaconPeriod=500
/userfs/bin/iwpriv ra8 set BeaconPeriod=500

iwpriv ra0 set UBACtrl=5
iwpriv ra8 set UBACtrl=5
exit
iwpriv ra0 set mgmrateset=1-2-7
iwpriv ra8 set mgmrateset=1-2-7

iwpriv ra0 set BeaconPeriod=500
iwpriv ra8 set BeaconPeriod=500

iwpriv ra0 set UBACtrl=5
iwpriv ra8 set UBACtrl=5
