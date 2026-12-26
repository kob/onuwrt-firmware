#! /bin/sh
echo muti set start >>/var/wifitestlog
export PATH='/fhrom/fhshell:/userfs/bin/:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin'
#配置qdma参数
#boot下qdma_init=38
#修改idle帧的上报机制
#sys memwl 1fb50148 220

#4.修改total和channel的drop thr 改大
#sys memwl 1fb570a4 ffffa000
#sys memwl 1FB570a8 a0000400

#kill
killall -9 process_check.sh
killall -9 sysmgr
killall -9 ponmgr_cfg
killall -9 cfgmgr
killall -9 eventmgr
killall -9 wifimgr
killall -9 wifictl
killall -9 peripheral
#killall -9 firewalld
killall -9 lancc
killall -9 onu_igmpv3
killall -9 wancc
#killall -9 fhomci
killall -9 sip
killall -9 rastatus
killall -9 protocolmgr
killall -9 gdecms
#killall -9 webs
killall -9 tr069
killall -9 dnsmasX
killall -9 adaptmgr
killall -9 dbuscheck
killall -9 dbus-daemon
killall -9 ufwmg
killall -9 procd
#killall -9 ubusd
killall -9 rpcd
killall -9 log
killall -9 proxy
killall -9 uappd
killall -9 taskd
killall -9 CuInform-inner CuInformLoader CuInform
killall -9 jvm_monitor
killall -9 bundle_monitor
killall -9 monitor_java.sh
killall -9 java
killall -9 wifiguest
killall -9 fh_bsp_led_act
killall -9 loop
#killall -9 xl2tpd
#killall -9 xl2tpd6
#killall -9 cpumem_monitor
#killall -9 softprober
#killall -9 dhcpl2
#killall -9 vpnmain
#killall -9 smartagent
#killall -9 dhcp_uni_info
#killall -9 servicemgr
#killall -9 detectHwEvent
#killall -9 fh_bsp_led_act
#killall -9 sysproxy
#killall -9 syslogd
killall -9 ntpdate

#iptables -D FWD_FIREWALL 2

cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
echo "cpu_type=$cpu_type"

echo 10000 >/proc/sys/net/netfilter/nf_conntrack_udp_timeout
echo 10000 >/proc/sys/net/netfilter/nf_conntrack_udp_timeout_stream
echo 0 >/proc/sys/kernel/printk


#wifi
# 关闭 MuOfdmaDlEnable
#sed -i "s/^MuOfdmaDlEnable=./MuOfdmaDlEnable=0/g" /var/wlan/apcfg
#sed -i "s/^MuOfdmaDlEnable=./MuOfdmaDlEnable=0/g" /var/wlan/apcfg_5

# 关闭 MuOfdmaUlEnable
#sed -i "s/^MuOfdmaUlEnable=./MuOfdmaUlEnable=0/g" /var/wlan/apcfg
#sed -i "s/^MuOfdmaUlEnable=./MuOfdmaUlEnable=0/g" /var/wlan/apcfg_5


# 关闭 MuMimoDlEnable
sed -i "s/^MuMimoDlEnable=./MuMimoDlEnable=0/g" /var/wlan/apcfg
sed -i "s/^MuMimoDlEnable=./MuMimoDlEnable=0/g" /var/wlan/apcfg_5

# 关闭 MuMimoUlEnable
sed -i "s/^MuMimoUlEnable=./MuMimoUlEnable=0/g" /var/wlan/apcfg
sed -i "s/^MuMimoUlEnable=./MuMimoUlEnable=0/g" /var/wlan/apcfg_5


# 关闭 ETxBfEnCond
sed -i "s/^ETxBfEnCond=./ETxBfEnCond=0/g" /var/wlan/apcfg
sed -i "s/^ETxBfEnCond=./ETxBfEnCond=0/g" /var/wlan/apcfg_5
	
# 关闭 IEEE80211H	
sed -i "s/^IEEE80211H=./IEEE80211H=0/g" /var/wlan/apcfg
sed -i "s/^IEEE80211H=./IEEE80211H=0/g" /var/wlan/apcfg_5

#wmm
sed -i "s/^BSSAifsn=./BSSAifsn=3/g" /var/wlan/apcfg_5
sed -i "s/^BSSCwmin=./BSSCwmin=4/g" /var/wlan/apcfg_5
sed -i "s/^BSSCwmax=.*\<10/BSSCwmax=10;10/g" /var/wlan/apcfg_5

#add
#sed -i "s/^APSDCapable=./APSDCapable=0/g" /var/wlan/apcfg_5
sed -i "s/^TWTSupport=./TWTSupport=0/g" /var/wlan/apcfg
sed -i "s/^SREnable=./SREnable=0/g" /var/wlan/apcfg
sed -i "s/^SRSDEnable=./SRSDEnable=0/g" /var/wlan/apcfg
sed -i "s/^TWTSupport=./TWTSupport=0/g" /var/wlan/apcfg_5
sed -i "s/^SREnable=./SREnable=0/g" /var/wlan/apcfg_5
sed -i "s/^SRSDEnable=./SRSDEnable=0/g" /var/wlan/apcfg_5
#sed -i "s/^RRMEnable=./RRMEnable=0/g" /var/wlan/apcfg_5
#sed -i "s/^MboSupport=./MboSupport=0/g" /var/wlan/apcfg_5
#sed -i "s/^APAifsn=./APAifsn=1/g" /var/wlan/apcfg_5
#sed -i "s/^APCwmin=./APCwmin=2/g" /var/wlan/apcfg_5
#sed -i "s/^APCwmax=./APCwmax=3/g" /var/wlan/apcfg_5

#
sed -i "s/^TxPreamble=./TxPreamble=1/g" /var/wlan/apcfg
sed -i "s/^HT_MpduDensity=./HT_MpduDensity=0/g" /var/wlan/apcfg_5

if [ $cpu_type == "FSL61167P" ]; then
	DfsEnable=`cat /var/wlan/apcfg|grep DfsEnable|wc -l`
	if [ $DfsEnable -eq 0 ];then
		echo "DfsEnable=0" >>/var/wlan/apcfg
	else
		sed -i "s/^DfsEnable=./DfsEnable=0/g" /var/wlan/apcfg

	fi
	DfsEnable5=`cat /var/wlan/apcfg_5|grep DfsEnable|wc -l`
	if [ $DfsEnable5 -eq 0  ];then
		echo "DfsEnable=0" >>/var/wlan/apcfg_5
	else
		sed -i "s/^DfsEnable=./DfsEnable=0/g" /var/wlan/apcfg_5
	fi
fi

# 重启接口
if [ ! -e /var/downup_flag ]
then
	if [ $cpu_type == "EN7529CT" ]; then
		if [  -e /fhconf/7916_WACPU_RAM_CODE_release_0809.bin ];then
			cp /fhconf/7916_WACPU_RAM_CODE_release_0809.bin /var/7916_WACPU_RAM_CODE_release.bin
		elif [  -e /fhrom/fhshell/7916_WACPU_RAM_CODE_release_0809.bin ];then
			cp /fhrom/fhshell/7916_WACPU_RAM_CODE_release_0809.bin /var/7916_WACPU_RAM_CODE_release.bin
		fi
	fi
	ifconfig ra8 down
	sleep 1
	ifconfig ra0 down
	sleep 6
	ifconfig ra0 up
	sleep 3
	ifconfig ra8 up
	sleep 2
	
	
	if [ -e /fhconf/chan100 ]
	then
		iwpriv ra8 set CountryRegionABand=7
		iwpriv ra8 set Channel=100
		sleep 2
	fi
	touch /var/downup_flag
fi


#2.4G
iwpriv ra0 set ThermalDbgCmd=1:0
#RTS无限重传
iwpriv ra0 mac 820E2068=04001000

#5G
iwpriv ra8 set MBssMaxStaNum=64
iwpriv ra8 set ThermalDbgCmd=1:0
#RTS无限重传
iwpriv ra8 mac 820F2068=04001000

iwpriv ra8 set multiToOne=1
iwpriv ra8 set PercentageCtrl=1

if [ $cpu_type == "EN7529CT" ]; then
echo "test 7529"
echo 1 > /proc/tc3162/npu_wifi_fast
iwpriv ra8 set PowerDropCtrl=5
fi

if [ $cpu_type == "FSL61167P" ]; then
echo "test 7581"
iwpriv ra0 set npu_fast_flag=1
iwpriv ra8 set PowerDropCtrl=30
fi
/userfs/bin/iwpriv ra8 set BeaconPeriod=500
#iwpriv ra8 set skip_ageout=1


hw_nat -N 3
/usr/bin/brctl setageing br0 10000
/userfs/bin/hw_nat -U 9999 9999 9999 9999
sys memwl 1fb570a0 200700fa
sys memwl 1fb550a0 200700fa

#sys memwl 1fb550a4 ffffa000
#sys memwl 1fb550a8 a0000400

#qdmamgr_wan set general_glb_init enable ratelimit 8 125
#qdmamgr_wan set general_glb_ratelimit config enable byte fast
#qdmamgr_wan set general_glb_ratelimit value 1200000

#加载diag
#insmod /lib/modules/diag.ko

#disable ofdma
/userfs/bin/iwpriv ra8 set set_muru_dlul=0:1:3:0
/userfs/bin/iwpriv ra8 set set_muru_dlul=1:1:3:0

/userfs/bin/iwpriv ra8 set TxBurst=0

/userfs/bin/iwpriv ra8 mac 820F30f4=1
/userfs/bin/iwpriv ra8 set mec_ctrl=1-65535-0
/userfs/bin/iwpriv ra8 set mec_ctrl=2-65535-1-7-46

#CTXD
/userfs/bin/iwpriv ra8 mac 180242B4=9c800404
/userfs/bin/iwpriv ra8 mac 18024208=1030bc75
if [ $cpu_type == "FSL61167P" ]; then
/userfs/bin/iwpriv ra8 mac 180242BC=a39E5
fi
if [ $cpu_type == "EN7529CT" ]; then
/userfs/bin/iwpriv ra8 mac 180242BC=a39E5
echo muti set end >>/var/wifitestlog
exit
fi


pid_macs=`ps|grep mac.sh|grep -v grep|awk '{print $1}'`
for pid_mac in $pid_macs
do
	if [ $pid_mac ] ;then
		echo kill mac.sh $pid_mac >>/var/wifitestlog
		kill -9 $pid_mac
	fi
done
sh /fhconf/mac.sh &

iwconfig ra0
iwconfig ra8
echo muti set end >>/var/wifitestlog

