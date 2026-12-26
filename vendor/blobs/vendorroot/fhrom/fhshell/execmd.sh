#!/bin/sh

COMMON_CONF=/fhconf/fh_common_conf
DATA_FACTORY_CONF=/fhdata/factory_conf
DATA_FACTORY_CONF_DIR=/fhdata
DATA_FACTORY_CONF_FILE=factory_conf
PRECONFIG_FILE=pre_usrconfig_conf
#aWiFi_Br_PATH=`grep "AWIFI_CONF_PATH_AWIFI=" $COMMON_CONF | cut -d = -f 2`
#aWiFi_Br_FILE=`grep "AWIFI_CONF_PATH_AWIFI=" $COMMON_CONF | cut -d = -f 2`
WIFI_CFG_FOR_CHONGQING=/fhconf/fh_wifi/chongqiSecurityReview_wificfg
WIFI_CFG_FOR_CHONGQING_DIR=/fhconf/fh_wifi
WIFI_CFG_FOR_CHONGQING_FILE=chongqiSecurityReview_wificfg

BeaconType=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType | grep value | awk -F '=' '{print $2}'`
EncrypType=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.WPAEncryptionModes | grep value | awk -F '=' '{print $2}'`
PreSharedKey=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.PreSharedKey.1.PreSharedKey | grep value | awk -F '=' '{print $2}'`

#放装时BeaconType和EncrypType使用预配置，PreSharedKey使用产测文件中的配置
CONF_BeaconType=`uci -c ${DATA_FACTORY_CONF_DIR} get ${PRECONFIG_FILE}.InternetGatewayDevice__LANDevice__1__WLANConfiguration__1__.BeaconType`
CONF_EncrypType=`uci -c ${DATA_FACTORY_CONF_DIR} get ${PRECONFIG_FILE}.InternetGatewayDevice__LANDevice__1__WLANConfiguration__1__.WPAEncryptionModes`
CONF_PreSharedKey=`uci -c ${DATA_FACTORY_CONF_DIR} get ${DATA_FACTORY_CONF_FILE}.PreSharedKey_2G.value`

BINDBR=""
RA0BINDBR=""
wifi_restart_flag="0"
#aWiFi_Br_Name=`getcfgx ${aWiFi_Br_FILE} brName`
#aWiFi_Br_Port=`getcfgx ${aWiFi_Br_FILE} bindport`

touch /var/execmd_flag
echo "`date` command execmd ${1} ${2} " >> /var/execmd.log

#确定ssid1绑定在哪个桥上

info=`uci -c /fhconf get device_wifi.1.value`
br0_info=`brctl show br0 | grep $info`

echo "br0_info=$br0_info" >> /var/execmd.log

if [ "$br0_info" != "" ]; then
	RA0BINDBR="br0"
else
	RA0BINDBR="br-lan"
fi

#echo "`date` command execmd ${1} ${2} be done" >> /var/execmd.log


# 输入参数为 execmd ssid1 bindbrlan时
# 1. 检查SSID1 的配置，如果绑定了br-lan，并且为open状态，则不修改SSID的状态，如果不是，要改成这种情况；

if [ "${1}" == "ssid1" ] && [ "${2}" == "bindbrlan" ]; then
	BINDBR="br-lan"
elif [ "${1}" == "ssid1" ] && [ "${2}" == "unbindbrlan" ]; then
	BINDBR="br0"
else
	echo "should add param \"ssid1 [bindbrlan/unbindbrlan]\"" >> /var/execmd.log
fi

echo "RA0BINDBR=${RA0BINDBR}  BINDBR=${BINDBR}" >> /var/execmd.log

if [ "${RA0BINDBR}" != "${BINDBR}" ] && [ "x${BINDBR}" != "x" ]; then
	echo "ssid1 need to bind with ${BINDBR}" >> /var/execmd.log
	if [ "${BINDBR}" == "br0" ]; then
		echo "cfg_cmd set InternetGatewayDevice.X_CT-COM_aWiFi.DHCP.LanInterface 0" >> /var/execmd.log
		cfg_cmd set InternetGatewayDevice.X_CT-COM_aWiFi.DHCP.LanInterface 0
	elif [ "${BINDBR}" == "br-lan" ]; then
		echo "cfg_cmd set InternetGatewayDevice.X_CT-COM_aWiFi.DHCP.LanInterface 17" >> /var/execmd.log
		cfg_cmd set InternetGatewayDevice.X_CT-COM_aWiFi.DHCP.LanInterface 17
	fi

	wifi_restart_flag="1"
	#send 5
fi

if [ "${1}" == "ssid1" ] && [ "${BINDBR}" == "br-lan" ]; then
	if [ ! -f ${WIFI_CFG_FOR_CHONGQING} ]; then
		if [ ! -d ${WIFI_CFG_FOR_CHONGQING_DIR} ]; then
			mkdir -p ${WIFI_CFG_FOR_CHONGQING_DIR}
		fi	
		touch ${WIFI_CFG_FOR_CHONGQING}
		chmod 755 ${WIFI_CFG_FOR_CHONGQING}
	fi
		
	if [ "${BeaconType}" != "None" ]; then
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.BeaconType=key	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.BeaconType.value=${BeaconType}
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.BeaconType.encryflag=0	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.EncrypType=key	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.EncrypType.value=${EncrypType}
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.EncrypType.encryflag=0	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.PreSharedKey=key	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.PreSharedKey.value=${PreSharedKey}
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} set ${WIFI_CFG_FOR_CHONGQING_FILE}.PreSharedKey.encryflag=0	
		uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} commit ${WIFI_CFG_FOR_CHONGQING_FILE}
		
		echo "ssid1 is Encrypt! need to set open" >> /var/execmd.log
		cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType None
		cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BasicAuthenticationMode OpenSystem
		wifi_restart_flag="0"
	fi
fi

# 输入参数 execmd ssid1 bindbrlan时
# 2. 检查SSID1 的配置，如果绑定了br0，并且为加密状态（与预配置内的保持一致），则不修改SSID的状态，如果不是，要改成这种情况；
if [ "${1}" == "ssid1" ] && [ "${BINDBR}" == "br0" ]; then
	PRE_BeaconType=`uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} get ${WIFI_CFG_FOR_CHONGQING_FILE}.BeaconType.value`
	PRE_EncrypType=`uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} get ${WIFI_CFG_FOR_CHONGQING_FILE}.EncrypType.value`
	PRE_PreSharedKey=`uci -c ${WIFI_CFG_FOR_CHONGQING_DIR} get ${WIFI_CFG_FOR_CHONGQING_FILE}.PreSharedKey.value`
	if [ "${BeaconType}" != "${PRE_BeaconType}" ] || [ "${EncrypType}" != "${PRE_EncrypType}&" ] || [ "${PreSharedKey}" != "${PRE_PreSharedKey}" ]; then
		echo "ssid1 encrypt param is different from last time! need to set with backup param" >> /var/execmd.log

		if [ -f ${WIFI_CFG_FOR_CHONGQING} ]; then
			if [ "$PRE_BeaconType" != "" ]; then
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType ${PRE_BeaconType}
				wifi_restart_flag="0"
			else
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.BeaconType ${CONF_BeaconType}
			fi

			if [ "$PRE_EncrypType" != "" ]; then
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.WPAEncryptionModes ${PRE_EncrypType}
				wifi_restart_flag="0"
			else
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.WPAEncryptionModes ${CONF_EncrypType}
			fi

			if [ "$PRE_PreSharedKey" != "" ]; then
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.PreSharedKey.1.PreSharedKey ${PRE_PreSharedKey}
				wifi_restart_flag="0"
			else
				cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.PreSharedKey.1.PreSharedKey ${CONF_PreSharedKey}
			fi
			rm -rf ${WIFI_CFG_FOR_CHONGQING}
		fi
	fi	
fi

if [ "x$wifi_restart_flag" == "x1" ]; then
	echo "=1===${wifi_restart_flag}" >> /var/execmd.log
	ssid1_enable=`cfg_cmd get InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable | grep value | awk -F '=' '{print $2}'`
	if [ ${ssid1_enable} -eq 1  ]; then	
		cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable 0
		cfg_cmd set InternetGatewayDevice.LANDevice.1.WLANConfiguration.1.Enable 1
	fi	
else
	echo "=0===${wifi_restart_flag}" >> /var/execmd.log
fi

#DHCPDPID=`ps | grep udhcpd_lan_wifi | grep -v grep | awk -F " " {'print $1'}`
#echo "get udhcpd_lan_wifi DHCPDPID=${DHCPDPID}  kill -9 ${DHCPDPID} " >> /var/execmd.log
		
#kill -9 ${DHCPDPID}

for i in $(seq 0 3)  
do 
cli /home/cli/hal/port/port_eth_workmode_set -v port $i enable 0 &
echo "cli /home/cli/hal/port/port_eth_workmode_set -v port $i enable 0" >> /var/execmd.log
done  

sleep 1

for i in $(seq 0 3)  
do 
cli /home/cli/hal/port/port_eth_workmode_set -v port $i enable 1 &
echo "cli /home/cli/hal/port/port_eth_workmode_set -v port $i enable 1" >> /var/execmd.log
done 

