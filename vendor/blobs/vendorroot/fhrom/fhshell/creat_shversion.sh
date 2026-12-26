#!/bin/sh
#####创建/var/fhsys.info文件
SYS_INFO_FILE=/var/fhsys_info
if [ ! -f $SYS_INFO_FILE ]; then  
	touch $SYS_INFO_FILE
fi

##读取area_code
AREA_CODE=`uci -c /fhdata get sysinfo_conf.area_code.value`

##读取operators_name
OPERATORS_NAME=`uci -c /fhdata get sysinfo_conf.operator_name.value`

##读取ExtCode
EXT_CODE=`uci -c /fhdata get sysinfo_conf.ExtCode.value`

VERSION_KEY=$1

FILE_PATH=/fhrom/fhconf/softvtable/
SWTC_NAME=SoftwareVersionTable_conf

if [ ! ${VERSION_KEY} ]; then
	SUB_SV=`uci -c ${FILE_PATH} get ${SWTC_NAME}.${OPERATORS_NAME}_${AREA_CODE}.value`
else
	if [ -f ${FILE_PATH}${SWTC_NAME}_${VERSION_KEY} ]; then
		SUB_SV=`uci -c ${FILE_PATH} get ${SWTC_NAME}_${VERSION_KEY}.${OPERATORS_NAME}_${AREA_CODE}.value`
	else
		SUB_SV=`uci -c ${FILE_PATH} get ${SWTC_NAME}.${OPERATORS_NAME}_${AREA_CODE}.value`
	fi
fi

##组装软件版本号
if [ "$AREA_CODE" == "Sichuan" ];then

	##根据pon_mode区分1g、10g设备
	PON_MODE=`uci -c /var get deviceinfo.pon_mode.value`
	DEV_TYPE_SC=`uci -c /var get deviceinfo.devicetype.value`
	
	if [ "$DEV_TYPE_SC" == "HG6022HT" ];then
		DEFAULT_SV="11FHF4"
	elif [ "$DEV_TYPE_SC" == "HG3146HT" ];then
		DEFAULT_SV="11FHF3"
	else 
		##(1).版本号+厂家代号+设备型号
		if [ $PON_MODE -le 1 ];then
			##1g
			DEFAULT_SV="24FHT4"
		else
			##10g
			DEFAULT_SV="24FHW4"
		fi
	fi
	##(3).四川版本号
	SW_VERSION=$DEFAULT_SV$SUB_SV
elif [ "$AREA_CODE" == "Jiangsu" ];then
	##(1).版本型号+大版本+JS+定版年月
	DEV_TYPE_JS=`uci -c /var get deviceinfo.devicetype.value`
	SW_VERSION=`uci -c /fhrom/fhconf get sysinfo_conf.SoftwareVersion.value`
	SUB_SV=`uci -c /fhrom/fhconf/softvtable get SoftwareVersionTable_conf.${OPERATORS_NAME}_${AREA_CODE}.value`
	
	##(2).江苏版本号:设备类型_软件版本_江苏定制串
	##版本号过长，截掉软件版本号第一位
	SW_VERSION=${SW_VERSION:1}
	
	#江苏版本号如果后续有“HG6143F (ONU)”这种形态的设备型号，按照空格截断不显示“ (ONU)”
	len=$((${#DEV_TYPE_JS}-6))
	if [ $len -gt 0 ];then
		
		DEV_TYPE_JS_TAIL=${DEV_TYPE_JS:$len}
		
		if [ "$DEV_TYPE_JS_TAIL" == " (ONU)" -o "$DEV_TYPE_JS_TAIL" == " (ONT)" ];then
			DEV_TYPE_JS=${DEV_TYPE_JS:0:$len}
		fi
		
		if [ "$DEV_TYPE_JS_TAIL" == "(ONU1)" ];then
			DEV_TYPE_JS=${DEV_TYPE_JS:0:$len - 1}
		fi
	fi
	
	SW_VERSION=$DEV_TYPE_JS"_"$SW_VERSION"_JS_"$SUB_SV
elif [ "$AREA_CODE" == "Xinjiang" -a $EXT_CODE -eq 1 ];then

	##(1).新疆+深信服:版本号后面增加"SXF"字符串
	if [ "$SUB_SV" == "0" -o -z "$SUB_SV" ];then
		SW_VERSION=`uci -c /fhrom/fhconf get sysinfo_conf.SoftwareVersion.value`
	else
		SW_VERSION=$SUB_SV
	fi
	
	##(2)新疆深信服版本号
	SW_VERSION=$SW_VERSION"SXF"
elif [ "$AREA_CODE" == "Anhui" -a $EXT_CODE -eq 2 ];then
	##(1).安徽普遍服务:在正常软件版本号后加“p”
	if [ "$SUB_SV" == "0" -o -z "$SUB_SV" ];then
		SW_VERSION=`uci -c /fhrom/fhconf get sysinfo_conf.SoftwareVersion.value`
	else
		SW_VERSION=$SUB_SV
	fi
	
	##(2)安徽普遍服务版本号
	SW_VERSION=$SW_VERSION"p"
else
	if [ ! ${VERSION_KEY} ]; then
		if [ -f ${FILE_PATH}${SWTC_NAME} ]; then
			SW_VERSION=`uci -q -c ${FILE_PATH} get ${SWTC_NAME}.${OPERATORS_NAME}_${AREA_CODE}.value`
		fi
	else
		if [ -f ${FILE_PATH}${SWTC_NAME}_${VERSION_KEY} ]; then
			SW_VERSION=`uci -q -c ${FILE_PATH} get ${SWTC_NAME}_${VERSION_KEY}.${OPERATORS_NAME}_${AREA_CODE}.value`
		elif [ -f ${FILE_PATH}${SWTC_NAME} ]; then
			SW_VERSION=`uci -q -c ${FILE_PATH} get ${SWTC_NAME}.${OPERATORS_NAME}_${AREA_CODE}.value`	
		fi	
	fi
	if [ ! ${SW_VERSION} -o ${SW_VERSION} == 0 ]; then
		SW_VERSION=`uci -c /fhrom/fhconf get sysinfo_conf.SoftwareVersion.value`
	fi
fi

# process 5582a here, avoid other type(HG5585F) using Guangdong, SW_VERSION will be NULL
device_model=`uci -c /var get deviceinfo.devicetype.value`
if [ "$device_model" == "HG5582A" ];then
	if [ "$AREA_CODE" == "Guangdong" ];then
		SW_VERSION="V4.20.M5000p"
	fi
fi
# process HG5382A here
if [ "$device_model" == "HG5382A" ];then
	if [ "$AREA_CODE" == "Jiangxi" ];then
		SW_VERSION="V4.20.M5000p"
	fi
fi


##读取硬件版本号
HW_VERSION=`uci -q -c /fhdata get factory_conf.HardwareVersion.value`
if [ -z "$HW_VERSION" ];then
	HW_VERSION=`uci -q -c /fhrom/fhconf get sysinfo_conf.HardwareVersion.value`
	if [ -z "$HW_VERSION" ];then
		HW_VERSION="UCI_NULL"
	fi
fi

##生成软件版本号
SW_SPECIAL_FLAG=/opt/upt/apps/info/u_test_info
if [  -f $SW_SPECIAL_FLAG ]; then  
	SW_VERSION_BAK=`uci -q -c /opt/upt/apps/info get u_test_info.SoftwareVersion.value`
fi

uci -c /var set fhsys_info.SoftwareVersion=key
if [ ! ${SW_VERSION_BAK} ]; then
	uci -c /var set fhsys_info.SoftwareVersion.value=$SW_VERSION	
else
	uci -c /var set fhsys_info.SoftwareVersion.value=$SW_VERSION_BAK	
fi
uci -c /var set fhsys_info.SoftwareVersion.encryflag=0
uci -c /var/ commit fhsys_info

##生成硬件版本号
uci -c /var set fhsys_info.HardwareVersion=key
uci -c /var set fhsys_info.HardwareVersion.value=$HW_VERSION
uci -c /var set fhsys_info.HardwareVersion.encryflag=0
uci -c /var/ commit fhsys_info

##create IOT software version
IOTSUB_SV=`uci -c ${FILE_PATH} get IOTSoftwareVersionTable_conf.${AREA_CODE}.value`
if [ "$IOTSUB_SV" == "0" ] || [ -z "$IOTSUB_SV" ]; then
	IOTSW_VERSION=`uci -c /fhrom/fhconf get sysinfo_conf.SoftwareVersion.value`
else
	IOTSW_VERSION=$IOTSUB_SV
	if [ "$device_model" == "HG3142F2" ];then
		if [ "$AREA_CODE" == "Zhejiang" ] || [ "$AREA_CODE" == "Gansu" ];then
			IOTSW_VERSION="V20main5001"
		fi
	fi
	if [ "$device_model" == "HG6371F1" ];then
		if [ "$AREA_CODE" == "Zhejiang" ] || [ "$AREA_CODE" == "Gansu" ];then
			IOTSW_VERSION="V20sub5001"
		fi
	fi
fi
uci -c /var set fhsys_info.IOTSoftwareVersion=key
uci -c /var set fhsys_info.IOTSoftwareVersion.value="$IOTSW_VERSION"
uci -c /var set fhsys_info.IOTSoftwareVersion.encryflag=0
uci -c /var/ commit fhsys_info

#生成br0ip
FHCONF_BASEINFO_IP=`uci -q -c /fhconf get baseinfo_conf.IPInterfaceIPAddress.value`
FHCONF_BASEINFO_MASK=`uci -q -c /fhconf get baseinfo_conf.IPInterfaceSubnetMask.value`
FHDATA_SYSINFO_IP=`uci -q -c /fhdata get sysinfo_conf.IPInterfaceIPAddress.value`
FHDATA_SYSINFO_MASK=`uci -q -c /fhdata get sysinfo_conf.IPInterfaceSubnetMask.value`
FHROM_FHCONF_SYSINFO_IP=`uci -q -c /fhrom/fhconf get sysinfo_conf.IPInterfaceIPAddress.value`
FHROM_FHCONF_SYSINFO_MASK=`uci -q -c /fhrom/fhconf get sysinfo_conf.IPInterfaceSubnetMask.value`

BR0_IP="192.168.1.1"
BR0_MASK="255.255.255.0"
if [ -f /fhdata/factorymodeflag ]; then
	BR0_IP=$FHROM_FHCONF_SYSINFO_IP
	BR0_MASK=$FHROM_FHCONF_SYSINFO_MASK
else 
	if [ -f /fhconf/baseinfo_conf -a -n $FHCONF_BASEINFO_IP -a -n $FHCONF_BASEINFO_MASK \
		-a $FHCONF_BASEINFO_IP != "0"  -a $FHCONF_BASEINFO_MASK != "0" ];then
		BR0_IP=$FHCONF_BASEINFO_IP
		BR0_MASK=$FHCONF_BASEINFO_MASK
	else 
		if [ -f /fhdata/sysinfo_conf -a -n $FHDATA_SYSINFO_IP -a -n $FHDATA_SYSINFO_MASK \
		-a $FHDATA_SYSINFO_IP != "0" -a $FHDATA_SYSINFO_MASK != "0" ];then
			BR0_IP=$FHDATA_SYSINFO_IP
			BR0_MASK=$FHDATA_SYSINFO_MASK	
		else 
			if [ -f /fhrom/fhconf/sysinfo_conf -a -n $FHROM_FHCONF_SYSINFO_IP -a -n $FHROM_FHCONF_SYSINFO_MASK \
			-a $FHROM_FHCONF_SYSINFO_IP != "0" -a $FHROM_FHCONF_SYSINFO_MASK != "0" ];then
				BR0_IP=$FHROM_FHCONF_SYSINFO_IP
				BR0_MASK=$FHROM_FHCONF_SYSINFO_MASK
			fi
		fi
	fi
fi

##生成br0ip地址
uci -c /var set fhsys_info.IPInterfaceIPAddress=key
uci -c /var set fhsys_info.IPInterfaceIPAddress.value=$BR0_IP
uci -c /var set fhsys_info.IPInterfaceIPAddress.encryflag=0
uci -c /var/ commit fhsys_info

##生成br0mask地址
uci -c /var set fhsys_info.IPInterfaceSubnetMask=key
uci -c /var set fhsys_info.IPInterfaceSubnetMask.value=$BR0_MASK
uci -c /var set fhsys_info.IPInterfaceSubnetMask.encryflag=0
uci -c /var/ commit fhsys_info

FHROM_FHCONF_SYSINFO_WlanLedRule=`uci -q -c /fhrom/fhconf get sysinfo_conf.WlanLedRule.value`
uci -c /var set fhsys_info.WlanLedRule=key
uci -c /var set fhsys_info.WlanLedRule.value=$FHROM_FHCONF_SYSINFO_WlanLedRule
uci -c /var set fhsys_info.WlanLedRule.encryflag=0
uci -c /var/ commit fhsys_info
echo "exit creat_shversion_info"
