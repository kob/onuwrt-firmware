#!/bin/sh

waitcount=0
maxwaitcount=30
until [ -f /var/wifi_rcS_init_end ] || [ $waitcount -ge $maxwaitcount ]
do
	sleep 1
	let waitcount++
	echo "wait for /var/wifi_rcS_init_end $waitcount second"
done

#wifi默认配置
mt7993=`cat /proc/bus/pci/devices |grep 14c37993|wc -l`
mt7992=`cat /proc/bus/pci/devices |grep 14c37992|wc -l`
mt7916_ax3000=`cat /proc/bus/pci/devices |grep 14c37906|wc -l`
mt7915_ax1800=`cat /proc/bus/pci/devices |grep 14c37915|wc -l`
mt7963=`cat /proc/bus/pci/devices |grep 14c37663|wc -l`
mt7903=`cat /proc/bus/pci/devices |grep 14c37603|wc -l`
mt7990=`cat /proc/bus/pci/devices |grep 14c37990|wc -l`

default_sw_2g=1
default_sw_5g=1
default_channel_2g=6
default_channel_5g=149
default_ssid_2g="factory_test_2g"
default_ssid_5g="factory_test_5g"
default_HT_BW_2g=0 #0 20M, 1 40M
default_HT_BSSCoex_2g=1
default_HT_BW_5g=1 #1 80M
default_VHT_BW_5g=1 #1 80M
default_Stream_Num=2


#频段
BAND_2G=0
BAND_5G=1

#是否有WiFi/是否支持双频/是否支持WiFi6/CPU类型
wifi_support=0
band_support=0
wifi6_support=0
wifi2_value=0
wifi5_value=0
wifi_cap_value=0
wifi5_cap_value=0
AX3000=0
AX3000_2g_cfg=""
AX3000_5g_cfg=""
cpu_type=""
device_type=""
main_iface_2g="ra0"
main_iface_5g="rai0"
SSID_FREQ_VARIABLE_PLAN=1

#获取wifi开关

tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_enable_2g.value)
if [ "$tmp" != "" ]; then
	default_sw_2g=$tmp
fi

tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_enable_5g.value)
if [ "$tmp" != "" ]; then
	default_sw_5g=$tmp
fi


#获取wifi信道
tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_channel_2g.value)
if [ "$tmp" != "" ]; then
    default_channel_2g=$tmp
fi
tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_channel_5g.value)
if [ "$tmp" != "" ]; then
    default_channel_5g=$tmp
fi

#获取wifi名称
tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_name_2g.value)
if [ "$tmp" != "" ]; then
    default_ssid_2g=$tmp
fi
tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_name_5g.value)
if [ "$tmp" != "" ]; then
    default_ssid_5g=$tmp
fi

#获取wifi频宽
tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_bandwidth_2g.value)
if [ "$tmp" == "20" ]; then
    default_HT_BW_2g=0
    default_HT_BSSCoex_2g=1
elif [ "$tmp" == "40" ]; then
	default_HT_BW_2g=1
    default_HT_BSSCoex_2g=0
fi

tmp=$(uci -q -c /fhconf get wifi_cli_conf.ssid_bandwidth_5g.value)
if [ "$tmp" == "20" ]; then
    default_HT_BW_5g=0
    default_VHT_BW_5g=0
elif [ "$tmp" == "40" ]; then
	default_HT_BW_5g=1
    default_VHT_BW_5g=0
elif [ "$tmp" == "80" ]; then
	default_HT_BW_5g=1
    default_VHT_BW_5g=1
fi

device_type=$(uci -c /var get deviceinfo.devicetype.value)
cpu_type=$(uci -c /var get deviceinfo.cpu_type.value)
wifi2_value=$(uci -c /var get deviceinfo.wifi.value)
wifi5_value=$(uci -c /var get deviceinfo.wifi5.value)


tmp=`uci -q -c /var get deviceinfo.wifi_cap.value`
if [ "$tmp" != "" ]; then
	wifi_cap_value=$tmp
fi

tmp=`uci -q -c /var get deviceinfo.wifi5_cap.value`
if [ "$tmp" != "" ]; then
	wifi5_cap_value=$tmp
fi

if [ "$wifi2_value" -eq 0 ] && [ "$wifi5_value" -eq 0 ]; then
	wifi_support=0
else
	wifi_support=1
fi
if [ "$wifi_cap_value" -eq 1 ] || [ "$wifi5_cap_value" -eq 1 ]; then
	wifi6_support=1
else
	wifi6_support=0
fi	
if [ "$wifi5_value" -eq 1 ]; then
	band_support=1
else
	band_support=0
fi


# 无频设备，无需配置WiFi，直接退出
if [ $wifi_support -eq 0 ];then
	exit
fi


#驱动会读取该目录，不创建会出现calltrace
if [ ! -d "/var/ctcwifi" ];then
    mkdir -p /var/ctcwifi
fi

#加载wifi驱动ko
insmod /fhrom/lib/fh_kcrypto.ko

if [ $mt7915_ax1800 -eq 1 ]
then
    wireless_mode_2g=16
	wireless_mode_5g=17
	whnat_sw=1
	cal_filename_2g="RT30xxEEPROM_5.bin"
	cal_filename_5g="RT30xxEEPROM_5.bin"
fi

if [ $mt7916_ax3000 -eq 1 ]
then
    wireless_mode_2g=16
    wireless_mode_5g=17
	whnat_sw=1
    cal_filename_2g="AX3000_RT30xxEEPROM_5.bin"
    cal_filename_5g="AX3000_RT30xxEEPROM_5.bin"
    AX3000=1
    AX3000_2g_cfg="MaxRuOfdma=8
    MaxDLMuMimo=2
    MaxULMuMimo=2
    Vht1024QamSupport=0"
    AX3000_5g_cfg="ETxBfIncapable=0
    SHORTGIFLAG=0
    HeraStbcPriority=0
    MaxRuOfdma=8
    MaxDLMuMimo=2
    MaxULMuMimo=2
    Vht1024QamSupport=0"
fi

if [ $mt7993 -eq 1 ]
then
    wireless_mode_2g=22
    wireless_mode_5g=23
    SSID_FREQ_VARIABLE_PLAN=0
    default_Stream_Num=2
    cal_filename_2g="MT7993_EEPROM.bin"
    cal_filename_5g="MT7993_EEPROM.bin"
    AX3000_2g_cfg="RROSupport=1"
    AX3000_5g_cfg="RROSupport=1"
fi

if [ $mt7992 -eq 1 ]
then
    wireless_mode_2g=22
    wireless_mode_5g=23
    SSID_FREQ_VARIABLE_PLAN=0
    default_Stream_Num=4
    cal_filename_2g="MT7992_EEPROM.bin"
    cal_filename_5g="MT7992_EEPROM.bin"
    AX3000_2g_cfg="RROSupport=1"
    AX3000_5g_cfg="RROSupport=1"
fi

if [ $mt7963 -eq 1 ]
then
	wireless_mode_5g=14
	whnat_sw=0
	cal_filename_5g="WIFI5_RT30xxEEPROM_5.bin"
fi

if [ $mt7903 -eq 1 ]
then
    wireless_mode_2g=9
    whnat_sw=0
	cal_filename_2g="WIFI5_RT30xxEEPROM.bin"
fi

if [ $mt7990 -eq 1 ]
then
    wireless_mode_2g=22
    wireless_mode_5g=23
    SSID_FREQ_VARIABLE_PLAN=0
    cal_filename_2g="e2p"
    cal_filename_5g="e2p"
    default_Stream_Num=4
fi

#获取默认配置文件BssidNum 保持一致
bssidnum2g=8
bssidnum5g=8
if [ -f /fhrom/fhconf/apcfg ];then
	bssidnum2g=`cat /fhrom/fhconf/apcfg|grep BssidNum|tr -cd [0-9]`
fi
echo "2G BssidNum = $bssidnum2g"
if [ -f /fhrom/fhconf/apcfg_5 ];then
	bssidnum5g=`cat /fhrom/fhconf/apcfg_5|grep BssidNum|tr -cd [0-9]`
fi
echo "5G BssidNum = $bssidnum5g"

#获取brmac
brmac=46:48:54:54:00:00
if [ -f /fhdata/factory_conf ];then
	brmac=`uci get /fhdata/factory_conf.brmac.value`
fi


tmp=`uci -q get /fhrom/fhconf/device_wifi.mainiface_2g.value`
if [ "$tmp" != "" ]; then
	main_iface_2g=$tmp
fi

tmp=`uci -q get /fhrom/fhconf/device_wifi.mainiface_5g.value`
if [ "$tmp" != "" ]; then
	main_iface_5g=$tmp
fi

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


generate_mtk_2g_wifi_file()
{
	echo "# cat /etc/Wireless/RT2860AP/RT2860AP.dat
Default
CountryCode=CN
BGProtection=0
TxBurst=1
PktAggregate=0
TurboRate=0
NoForwardingBTNBSSID=0
ShortSlot=1
PMKCachePeriod=10
APAifsn=3;7;1;1
APCwmin=4;4;3;2
APCwmax=6;10;4;3
APTxop=0;0;94;47
APACM=0;0;0;0
BSSAifsn=3;7;2;2
BSSCwmin=4;4;3;2
BSSCwmax=10;10;4;3
BSSTxop=0;0;94;47
BSSACM=0;0;0;0
AckPolicy=0;0;0;0
APSDCapable=0
HT_HTC=1
HT_RDG=0
HT_PROTECT=1
HT_BAWinSize=256
WirelessEvent=1
HT_LinkAdapt=0
ShortSlot=1
HT_STBC=1
DisableOLBC=0
HT_AutoBA=1
HT_MpduDensity=5
HT_AMSDU=1
HT_TxStream=${default_Stream_Num}
HT_RxStream=${default_Stream_Num}
ITxBfEn=0
ETxBfEnCond=1
MUTxRxEnable=0
DBDC_MODE=1
G_BAND_256QAM=1
VOW_Airtime_Fairness_En=1
RED_Enable=1
PERCENTAGEenable=0
EAPifname=br-lan
PreAuthifname=br-lan
HT_BADecline=0
HT_DisallowTKIP=1
IEEE80211H=1
CountryRegion=1
AutoChannelSelect=0
AutoChannelSkipList=
BssidNum=${bssidnum2g}
BeaconPeriod=100
RTSThreshold=2347
FragThreshold=2346
DtimPeriod=1
TxPower=100
TxPreamble=1
BasicRate=15
HT_GI=1
HT_BW=${default_HT_BW_2g}
HT_BSSCoexistence=${default_HT_BSSCoex_2g}
HT_EXTCHA=0
HT_OpMode=0
EfuseBufferMode=1
IgmpSnEnable=1;1;1;1;1;1;1;1
HT_LDPC=1
NoForwarding=0;0;0;0
PreAuth=0;0;0;0
PMFMFPC=0
PMFMFPR=0
PMFSHA256=0
BandSteering=0;0;0;0
MbssMaxStaNum=32;32;32;32;32;32;32;32
SSID1=${default_ssid_2g}
SSID2=fh_45ef29_ssid2
SSID3=fh_45ef29_ssid3
SSID4=fh_45ef29_ssid4
SSID5=fh_45ef29_ssid5
SSID6=fh_45ef29_ssid6
SSID7=fh_45ef29_ssid7
SSID8=fh_45ef29_ssid8
WPAPSK1=1234567890
WPAPSK2=wlanba10d6
WPAPSK3=wlanba10d6
WPAPSK4=wlanba10d6
WPAPSK5=wlanba10d6
WPAPSK6=wlanba10d6
WPAPSK7=wlanba10d6
WPAPSK8=wlanba10d6
Key1Str1=12345
Key2Str1=12345
Key3Str1=12345
Key4Str1=12345
Key1Str2=12345
Key2Str2=12345
Key3Str2=12345
Key4Str2=12345
Key1Str3=12345
Key2Str3=12345
Key3Str3=12345
Key4Str3=12345
Key1Str4=12345
Key2Str4=12345
Key3Str4=12345
Key4Str4=12345
Key1Str5=12345
Key2Str5=12345
Key3Str5=12345
Key4Str5=12345
Key1Str6=12345
Key2Str6=12345
Key3Str6=12345
Key4Str6=12345
Key1Str7=12345
Key2Str7=12345
Key3Str7=12345
Key4Str7=12345
Key1Str8=12345
Key2Str8=12345
Key3Str8=12345
Key4Str8=12345
EnableSSID=1;0;0;0;0;0;0;0
HideSSID=0;0;0;0;0;0;0;0
AuthMode=OPEN;OPEN;OPEN;OPEN;OPEN;OPEN;OPEN;OPEN
EncrypType=NONE;NONE;NONE;NONE;NONE;NONE;NONE;NONE
DefaultKeyID=1;1;1;1;1;1;1;1
Key1Type=1;1;1;1
Key2Type=1;1;1;1
Key3Type=1;1;1;1
Key4Type=1;1;1;1
WmmCapable=1;1;1;1;1;1;1;1
HT_MCS=33;33;33;33;33;33;33;33
FixedTxMode=0;0;0;0;0;0;0;0
WscConfMode=0;0;0;0
WscConfStatus=2;1;1;1
WscKeyASCII=8;8;8;8
WscV2Support=0;0;0;0
WscMaxPinAttack=10;10;10;10
WscSetupLockTime=60;60;60;60
RekeyInterval=0;0;0;0;0;0;0;0
RekeyMethod=DISABLE;TIME;TIME;TIME;TIME;TIME;TIME;TIME
AccessPolicy0=0
AccessControlList0=
AccessPolicy1=0
AccessControlList1=
AccessPolicy2=0
AccessControlList2=
AccessPolicy3=0
AccessControlList3=
AccessPolicy4=0
AccessControlList4=
AccessPolicy5=0
AccessControlList5=
AccessPolicy6=0
AccessControlList6=
AccessPolicy7=0
AccessControlList7=
WscDefaultSSID1=ChinaNet-AP
WscDefaultSSID2=Econet_AP
WscDefaultSSID3=Econet_AP
WscDefaultSSID4=Econet_AP
WscDefaultSSID5=Econet_AP
WscDefaultSSID6=Econet_AP
WscDefaultSSID7=Econet_AP
WscDefaultSSID8=Econet_AP
MacAddress=${ra0_mac}
own_ip_addr=192.168.1.1
RADIUS_Key1=12345678
RADIUS_Key2=12345678
RADIUS_Key3=12345678
RADIUS_Key4=12345678
RADIUS_Key5=12345678
RADIUS_Key6=12345678
RADIUS_Key7=12345678
RADIUS_Key8=12345678
RADIUS_Port=1812;1852;1852;1852
RADIUS_Server=0;192.168.40.253;192.168.40.253;192.168.40.253
IEEE8021X=0;0;0;0
session_timeout_interval=0
WdsEnable=0
WdsList=
WdsEncrypType=NONE
Wds0Key=12345678
Wds1Key=12345678
Wds2Key=12345678
Wds3Key=12345678
WdsPhyMode=0
ReloadFlag=1
RRMEnable=1
ProbeHideSSID=1
VHT_BW=0
VHT_SGI=1
VHT_LDPC=1
VHT_STBC=1
VHT_Sec80_Channel=0
VHT_BW_SIGNAL=0
VOW_RX_En=1
StationKeepAlive=0
TxCmdMode=1
AMSDU_NUM=4
EDCCAEnable=1
CP_SUPPORT=2
MuOfdmaDlEnable=1
MuOfdmaUlEnable=1
MuMimoDlEnable=1
MuMimoUlEnable=1
TWTSupport=1
SREnable=1
SRMode=0
SRSDEnable=1
PPEnable=0
MboSupport=1
FtSupport=0
FtOtd=0
Channel=${default_channel_2g}
WHNAT=${whnat_sw}
WirelessMode=${wireless_mode_2g}
${AX3000_2g_cfg}"> /var/wlan/apcfg
}


generate_mtk_5g_wifi_file()
{
	echo "# cat /etc/Wireless/RT2860AP/RT2860AP.dat
Default
CountryCode=CN
BGProtection=0
DisableOLBC=0
TxBurst=1
PktAggregate=0
TurboRate=0
NoForwardingBTNBSSID=0
ShortSlot=1
PMKCachePeriod=10
APAifsn=3;7;1;1
APCwmin=4;4;3;2
APCwmax=6;10;4;3
APTxop=0;0;94;47
APACM=0;0;0;0
BSSAifsn=3;7;2;2
BSSCwmin=4;4;3;2
BSSCwmax=10;10;4;3
BSSTxop=0;0;94;47
BSSACM=0;0;0;0
AckPolicy=0;0;0;0
APSDCapable=0
HT_HTC=1
WirelessEvent=1
HT_LinkAdapt=0
HT_AMSDU=1
HT_STBC=1
DisableOLBC=0
HT_AutoBA=1
HT_RDG=0
HT_MpduDensity=5
HT_BAWinSize=256
EAPifname=br-lan
PreAuthifname=br-lan
HT_LDPC=1
VHT_LDPC=1
VHT_STBC=1
VHT_BW_SIGNAL=0
VHT_DisallowNonVHT=0
ETxBfEnCond=1
ITxBfEn=0
MUTxRxEnable=1
VHT_SGI=1
StationKeepAlive=0
RDRegion=0
HT_PROTECT=1
WCNTest=0
VHT_Sec80_Channel=0
DBDC_MODE=1
G_BAND_256QAM=1
CarrierDetect=0
VOW_Airtime_Fairness_En=1
RED_Enable=1
HT_BADecline=0
HT_DisallowTKIP=1
HT_TxStream=${default_Stream_Num}
HT_RxStream=${default_Stream_Num}
IEEE80211H=1
ACSCheckTime=0
BFBACKOFFenable=0
AutoProvisionEn=0
PERCENTAGEenable=0
BW_Enable=0
BW_Root=0
CSPeriod=6
CalCacheApply=0
DebugFlags=0
DfsCalibration=0
DfsZeroWaitCacTime=255
DfsEnable=0
DfsDedicatedZeroWait=0
DfsZeroWait=0
DfsFalseAlarmPrevent=1
DfsTPDutyRatio=0
EtherTrafficBand=0
FineAGC=0
FreqDelta=0
FtSupport=0
GreenAP=0
IcapMode=0
LinkTestSupport=0
PMFMFPC=0
PMFMFPR=0
PMFSHA256=0
PcieAspm=0
PhyRateLimit=0
PowerUpenable=0
PreAntSwitch=
RadioLinkSelection=0
SKUenable=0
TGnWifiTest=0
ThermalRecal=0
VLANID=0
VLANPriority=0
VLANTag=0
VOW_BW_Ctrl=0
VOW_RX_En=1
WiFiTest=0
idle_timeout_interval=0
CountryRegionABand=0
AutoChannelSelect=0
AutoChannelSkipList=
BssidNum=${bssidnum5g}
BeaconPeriod=100
RTSThreshold=2347
FragThreshold=2346
DtimPeriod=1
TxPower=100
TxPreamble=0
BasicRate=15
HT_GI=1
HT_BW=${default_HT_BW_5g}
VHT_BW=${default_VHT_BW_5g}
HT_EXTCHA=0
HT_OpMode=0
EfuseBufferMode=1
IgmpSnEnable=1;1;1;1;1;1;1;1
TxRate=0;0;0;0
NoForwarding=0;0;0;0
PreAuth=0;0;0;0
BandSteering=0;0;0;0
RRMEnable=1
FtSupport=0
FtOtd=0
MbssMaxStaNum=32;32;32;32;32;32;32;32
SSID1=${default_ssid_5g}
SSID2=fh_45ef29_ssid2_5G
SSID3=fh_45ef29_ssid3_5G
SSID4=fh_45ef29_ssid4_5G
SSID5=fh_45ef29_ssid5_5G
SSID6=fh_45ef29_ssid6_5G
SSID7=fh_45ef29_ssid7_5G
SSID8=fh_45ef29_ssid8_5G
WPAPSK1=1234567890
WPAPSK2=wlanba10d6
WPAPSK3=wlanba10d6
WPAPSK4=wlanba10d6
WPAPSK5=wlanba10d6
WPAPSK6=wlanba10d6
WPAPSK7=wlanba10d6
WPAPSK8=wlanba10d6
Key1Str1=12345
Key2Str1=12345
Key3Str1=12345
Key4Str1=12345
Key1Str2=12345
Key2Str2=12345
Key3Str2=12345
Key4Str2=12345
Key1Str3=12345
Key2Str3=12345
Key3Str3=12345
Key4Str3=12345
Key1Str4=12345
Key2Str4=12345
Key3Str4=12345
Key4Str4=12345
Key1Str5=12345
Key2Str5=12345
Key3Str5=12345
Key4Str5=12345
Key1Str6=12345
Key2Str6=12345
Key3Str6=12345
Key4Str6=12345
Key1Str7=12345
Key2Str7=12345
Key3Str7=12345
Key4Str7=12345
Key1Str8=12345
Key2Str8=12345
Key3Str8=12345
Key4Str8=12345
EnableSSID=1;0;0;0;0;0;0;0
HideSSID=0;0;0;0;0;0;0;0
AuthMode=OPEN;OPEN;OPEN;OPEN;OPEN;OPEN;OPEN;OPEN
EncrypType=NONE;NONE;NONE;NONE;NONE;NONE;NONE;NONE
DefaultKeyID=1;1;1;1;1;1;1;1
Key1Type=1;1;1;1
Key2Type=1;1;1;1
Key3Type=1;1;1;1
Key4Type=1;1;1;1
WmmCapable=1;1;1;1;1;1;1;1
HT_MCS=33;33;33;33
FixedTxMode=0;0;0;0
WscConfMode=0;0;0;0
WscConfStatus=2;1;1;1
WscKeyASCII=8;8;8;8
WscV2Support=0;0;0;0
WscMaxPinAttack=10;10;10;10
WscSetupLockTime=60;60;60;60
RekeyInterval=0;0;0;0;0;0;0;0
RekeyMethod=TIME;TIME;TIME;TIME;TIME;TIME;TIME;TIME
AccessPolicy0=0
AccessControlList0=
AccessPolicy1=0
AccessControlList1=
AccessPolicy2=0
AccessControlList2=
AccessPolicy3=0
AccessControlList3=
AccessPolicy4=0
AccessControlList4=
AccessPolicy5=0
AccessControlList5=
AccessPolicy6=0
AccessControlList6=
AccessPolicy7=0
AccessControlList7=
WscDefaultSSID1=ChinaNet_AP_5G
WscDefaultSSID2=Econet_AP
WscDefaultSSID3=Econet_AP
WscDefaultSSID4=Econet_AP
WscDefaultSSID5=Econet_AP
WscDefaultSSID6=Econet_AP
WscDefaultSSID7=Econet_AP
WscDefaultSSID8=Econet_AP
MacAddress=${rai0_mac}
own_ip_addr=192.168.1.1
RADIUS_Key1=12345678
RADIUS_Key2=12345678
RADIUS_Key3=12345678
RADIUS_Key4=12345678
RADIUS_Key5=12345678
RADIUS_Key6=12345678
RADIUS_Key7=12345678
RADIUS_Key8=12345678
RADIUS_Port=1812;1852;1852;1852
RADIUS_Server=192.168.7.203;192.168.40.253;192.168.40.253;192.168.40.253
IEEE8021X=0;0;0;0
session_timeout_interval=0
WdsEnable=0
WdsList=00:00:00:00:00:00;00:00:00:00:00:00;00:00:00:00:00:00;00:00:00:00:00:00
WdsEncrypType=NONE
Wds0Key=12345678
Wds1Key=12345678
Wds2Key=12345678
Wds3Key=12345678
WdsPhyMode=0
RadioON=1
LoadCodeMethod=0
ReloadFlag=1
ProbeHideSSID=1
TxCmdMode=1
EDCCAEnable=1
CP_SUPPORT=2
AMSDU_NUM=4
MuOfdmaDlEnable=1
MuOfdmaUlEnable=1
MuMimoDlEnable=1
MuMimoUlEnable=1
TWTSupport=1
SREnable=1
SRMode=0
SRSDEnable=1
PPEnable=1
MboSupport=1
Channel=${default_channel_5g}
WHNAT=${whnat_sw}
WirelessMode=${wireless_mode_5g}
${AX3000_5g_cfg}" > /var/wlan/apcfg_5
}

apcfg_content_to_add=$(cat <<EOF
LpPst=1
LpTpo=1
PbTpo=1
MinTxTpo=1
Lp1RPD_mode=2
Lp1RPD_RSSI_TH=-84
Lp1RPD_DeferTime=5
Lp_tpc_en=1
Lp_tpc_he_th=-40
Lp_tpc_eht_th=-35
Lp_tpc_offset=-8
Lp_temp_th=115
Lp_tpc_temp_th=85
EOF
)

apcfg_5_content_to_add=$(cat <<EOF
LpPst=1
LpTpo=1
PbTpo=1
MinTxTpo=1
Lp1RPD_mode=2
Lp1RPD_RSSI_TH=-84
Lp1RPD_DeferTime=5
Lp_tpc_en=1
Lp_tpc_he_th=-45
Lp_tpc_eht_th=-35
Lp_tpc_offset=-8
Lp_temp_th=115
Lp_tpc_temp_th=85
EOF
)

copy_cal_file()
{
	band=$1
	i=0

	if [ $band -eq $BAND_2G ];then
		cal_filename="${cal_filename_2g}"
	else
		cal_filename="${cal_filename_5g}"
	fi
	
	if [ -f /fhdata/wlan/$cal_filename ]; then
		return 0
	fi
	
	while [ $i -lt 10 ]
	do
		cp -f /etc/${cal_filename} /fhdata/wlan/${cal_filename}
		sync
	
		diff /etc/${cal_filename} /fhdata/wlan/${cal_filename}
		if [ "$?" = "0" ];then
			break
		fi
			
		echo "try copy 2g cal file file times: $i"
			
		let i++
	done
	return 0
}

if [ -f /fhdata/factorymodeflag ];then

	mkdir -p /var/wlan
	
	mount -o remount,sync rw /fhdata
	if [ ! -d "/fhdata/wlan" ];then
		mkdir -p /fhdata/wlan
	fi
	

	if [ -f /var/wlan/apcfg ]; then
		echo "/var/wlan/apcfg is found"
	else
		touch /var/wlan/apcfg
	fi

	#2.4G config
	copy_cal_file $BAND_2G
	
	generate_mtk_2g_wifi_file
	if [ $band_support -eq 1 ];then
		generate_mtk_5g_wifi_file
	fi

	#mtk7990需要增加降功率配置
	if [ $mt7993 -eq 1 ]
	then
		echo "$apcfg_content_to_add" >> /var/wlan/apcfg
		echo "$apcfg_5_content_to_add" >> /var/wlan/apcfg_5
	fi

	#mtk动态ssid方案需要修改接口名称，且使能2.4G接口，生效apcfg，5G接口才会创建
	if [ $SSID_FREQ_VARIABLE_PLAN -eq 1 ];then
		/usr/bin/ip link set ap0 name ${main_iface_2g}
		ifconfig ${main_iface_2g} up
		brctl addif br0 ${main_iface_2g}
        if [ $band_support -eq 1 ];then
            /usr/bin/ip link set api0 name ${main_iface_5g}
        fi
		if [ $default_sw_2g -eq 0 ];then
			ifconfig ${main_iface_2g} down
		fi
	else
		if [ $default_sw_2g -eq 1 ];then
			ifconfig ${main_iface_2g} up
			brctl addif br0 ${main_iface_2g}
		fi
	fi 
	
	
	# 5G config
	if [ $band_support -eq 1 ];then
		copy_cal_file $BAND_5G

		if [ $default_sw_5g -eq 1 ];then
			ifconfig ${main_iface_5g} up
			brctl addif br0 ${main_iface_5g}
		fi
    fi
	
	
    wlan_led_rule=$(uci -q -c /var get fhsys_info.WlanLedRule.value)
    if [ "$wlan_led_rule" -eq 1 ]; then
        wlan_led_num=$(uci -q -c /var get deviceinfo.wlan_led_num.value)
        if [ "$wlan_led_num" -eq 2 ]; then
            dev_mgm_debug gpio 11 0   
            dev_mgm_debug gpio 19 0   
        else
            dev_mgm_debug gpio 11 0   
        fi
    fi
	
else
	exit 0
fi



