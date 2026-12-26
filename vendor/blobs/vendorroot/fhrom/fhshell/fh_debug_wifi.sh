#!/bin/sh

###############################################
DEBUG_LOG="/var/log/wifi_debug.log"

set_log_enable()
{
    echo "set_log_enable Enter" >> ${DEBUG_LOG}
	#清空wifi_debug.log
	:>${DEBUG_LOG}
	 #log enable
	logmgr -m 1
	logmgr -n wifimgr -s 5120
	logmgr -n wifimgr -l 7
	logmgr -n wifimgr -e 1
	

	##send ubus to renew log
	#ubus call wifi_mgr_ubus_config fh_debug '{"debug_enable":"1"}'
	sleep 3

	##log
	if [ -f "/var/log/wifimgr.log" ]; then 
		echo "cat /var/log/wifimgr.log" >> ${DEBUG_LOG}
		cat /var/log/wifimgr.log >> ${DEBUG_LOG}
	fi
	if [ -f "/var/libwifi.log" ]; then
		echo "cat /var/log/libwifi.log" >> ${DEBUG_LOG}
		cat /var/log/libwifi.log >> ${DEBUG_LOG}
	fi

	echo "" >> ${DEBUG_LOG}


	##wifi model
	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.Radio. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.Radio. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.SSID. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.SSID. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.AccessPoint. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.AccessPoint. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.MultiAP. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.MultiAP. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.WifiBandSteering. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.WifiBandSteering. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.EndPoint. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.EndPoint. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.MACBlackList. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.MACBlackList. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.WiFi.MACWhiteList. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.WiFi.MACWhiteList. 1 >> ${DEBUG_LOG}

	echo "cfg_cmd showvalueall InternetGatewayDevice.LANDevice.1.WLANConfiguration. 1" >> ${DEBUG_LOG}
	cfg_cmd showvalueall InternetGatewayDevice.LANDevice.1.WLANConfiguration. 1 >> ${DEBUG_LOG}



	echo "" >> ${DEBUG_LOG}



    echo "set_log_enable Leave" >> ${DEBUG_LOG}
}

set_log_disable()
{
    echo "set_log_disable Enter" >> ${DEBUG_LOG}
    #wifilog disable
	logmgr -n wifimgr -e 0

    echo "set_log_disable Leave" >> ${DEBUG_LOG}
	logmgr -n wifimgr -l 6 
}

##############获取芯片类型################
#1表示MTK，2表示BCM，3表示HiSi，4表示RTL
get_wifi_type()
{
	WIFI_TYPE=`uci get -c /var deviceinfo.cpu_type.value`
	echo "WIFI_TYPE=$WIFI_TYPE" >> ${DEBUG_LOG}
	if [ ${WIFI_TYPE:0:2} == EN ] || [ ${WIFI_TYPE:0:3} == MTK ] || [ ${WIFI_TYPE:0:3} == FSL ]; then 
		return 1 
	elif [ ${WIFI_TYPE:0:3} == BCM ]; then
		return 2
	elif [ ${WIFI_TYPE:0:2} == HiSi ]; then
		return 3
	elif [ ${WIFI_TYPE:0:3} == RTL ]; then
		return 4
	fi
}

show_sdk_log()
{
    ############## 收集芯片相关的日志 ##############
	get_wifi_type
	get_sdk_debug_info $?
}

stop_sdk_log()
{
    ############## 停止收集芯片相关的日志 ##############
	 get_wifi_type
	stop_sdk_debug_info $?
	
}

#0表示MTK，1表示BCM，2表示HiSi，3表示RTL
get_sdk_debug_info()
{
    echo "get_sdk_debug_info Enter: $1" >> ${DEBUG_LOG}

    case $1 in
    1)
		#开启打印
		echo "MTK LOG" >> ${DEBUG_LOG}
		echo "iwpriv ra0 set DebugCat=FFFEFBFF" >> ${DEBUG_LOG}
		echo "iwpriv ra0 set Debug=3" >> ${DEBUG_LOG}
		iwpriv ra0 set DebugCat=FFFEFBFF >> ${DEBUG_LOG}
		iwpriv ra0 set Debug=3 ${DEBUG_LOG}
		dmesg -c

		#2.4G状态
		echo "iwconfig ra0" >> ${DEBUG_LOG}
		iwconfig ra0 >> ${DEBUG_LOG}
		echo "ifconfig ra0" >> ${DEBUG_LOG}
		ifconfig ra0 >> ${DEBUG_LOG}

		echo "iwpriv ra0 show driverinfo" >> ${DEBUG_LOG}
		iwpriv ra0 show driverinfo;dmesg -c >> ${DEBUG_LOG}
		echo "iwpriv ra0 show devinfo" >> ${DEBUG_LOG}
		iwpriv ra0 show devinfo;dmesg -c >> ${DEBUG_LOG}
		echo "iwpriv ra0 show stainfo" >> ${DEBUG_LOG}
		iwpriv ra0 show stainfo;dmesg -c >> ${DEBUG_LOG}
		echo "iwpriv ra0 stat" >> ${DEBUG_LOG}
		iwpriv ra0 stat;dmesg -c >> ${DEBUG_LOG}

		echo "cat /var/wlan/apcfg" >> ${DEBUG_LOG}
		cat /var/wlan/apcfg >> ${DEBUG_LOG}

		#5G状态
		echo "iwconfig ra8" >> ${DEBUG_LOG}
		iwconfig ra8 >> ${DEBUG_LOG}
		echo "ifconfig ra8" >> ${DEBUG_LOG}
		ifconfig ra8 >> ${DEBUG_LOG}

		echo "iwpriv ra8 stat" >> ${DEBUG_LOG}
		iwpriv ra8 stat;dmesg -c >> ${DEBUG_LOG}

		echo "cat /var/wlan/apcfg_5" >> ${DEBUG_LOG}
		cat /var/wlan/apcfg_5 >> ${DEBUG_LOG}
        ;;
    2)
		echo "BCM LOG" >> ${DEBUG_LOG}
		
		#2.4G
		echo "wl -i wl0 ver" >> ${DEBUG_LOG}
		wl -i wl0 ver >> ${DEBUG_LOG}
		echo "wl -i wl0 status" >> ${DEBUG_LOG}
		wl -i wl0 status >> ${DEBUG_LOG}
		echo "wl -i wl0 assoclist" >> ${DEBUG_LOG}
		wl -i wl0 assoclist >> ${DEBUG_LOG}
		echo "wl -i wl0 rate" >> ${DEBUG_LOG}
		wl -i wl0 rate >> ${DEBUG_LOG}
		echo "wl -i wl0 country" >> ${DEBUG_LOG}
		wl -i wl0 country >> ${DEBUG_LOG}
		echo "wl -i wl0 dump rssi" >> ${DEBUG_LOG}
		wl -i wl0 dump rssi >> ${DEBUG_LOG}
		echo "wl -i wl0 curpower" >> ${DEBUG_LOG}
		wl -i wl0 curpower >> ${DEBUG_LOG}
		echo "wl -i wl0 pwr_percent" >> ${DEBUG_LOG}
		wl -i wl0 pwr_percent >> ${DEBUG_LOG}
		echo "wl -i wl0 closed" >> ${DEBUG_LOG}
		wl -i wl0 closed >> ${DEBUG_LOG}
		echo "wl -i wl0 bw_cap 2g" >> ${DEBUG_LOG}
		wl -i wl0 bw_cap 2g >> ${DEBUG_LOG}
		echo "wl -i wl0 chanspec" >> ${DEBUG_LOG}
		wl -i wl0 chanspec >> ${DEBUG_LOG}
		echo "wl -i wl0 chanspecs" >> ${DEBUG_LOG}
		wl -i wl0 chanspecs >> ${DEBUG_LOG}
		
		#5G
		echo "wl -i wl1 ver" >> ${DEBUG_LOG}
		wl -i wl1 ver >> ${DEBUG_LOG}
		echo "wl -i wl1 status" >> ${DEBUG_LOG}
		wl -i wl1 status >> ${DEBUG_LOG}
		echo "wl -i wl1 assoclist" >> ${DEBUG_LOG}
		wl -i wl1 assoclist >> ${DEBUG_LOG}
		echo "wl -i wl1 rate" >> ${DEBUG_LOG}
		wl -i wl1 rate >> ${DEBUG_LOG}
		echo "wl -i wl1 country" >> ${DEBUG_LOG}
		wl -i wl1 country >> ${DEBUG_LOG}
		echo "wl -i wl1 dump rssi" >> ${DEBUG_LOG}
		wl -i wl1 dump rssi >> ${DEBUG_LOG}
		echo "wl -i wl1 curpower" >> ${DEBUG_LOG}
		wl -i wl1 curpower >> ${DEBUG_LOG}
		echo "wl -i wl1 pwr_percent" >> ${DEBUG_LOG}
		wl -i wl1 pwr_percent >> ${DEBUG_LOG}
		echo "wl -i wl1 closed" >> ${DEBUG_LOG}
		wl -i wl1 closed >> ${DEBUG_LOG}
		echo "wl -i wl1 bw_cap 2g" >> ${DEBUG_LOG}
		wl -i wl1 bw_cap 5g >> ${DEBUG_LOG}
		echo "wl -i wl1 chanspec" >> ${DEBUG_LOG}
		wl -i wl1 chanspec >> ${DEBUG_LOG}
		echo "wl -i wl1 chanspecs" >> ${DEBUG_LOG}
		wl -i wl1 chanspecs >> ${DEBUG_LOG}
		
		#nvram数据
		echo "nvram show" >> ${DEBUG_LOG}
		nvram show >> ${DEBUG_LOG}
	    ;;
    3)
		echo "HiSi LOG" >> ${DEBUG_LOG}
	    ;;
    4)
		echo "RTL LOG" >> ${DEBUG_LOG}
        ;;
    esac

    echo "get_sdk_debug_info Leave" >> ${DEBUG_LOG}
}

stop_sdk_debug_info()
{
    echo "stop_sdk_debug_info Enter: $1" >> ${DEBUG_LOG}

    case $1 in
    1)
		echo "MTK LOG STOP" >> ${DEBUG_LOG}
		echo "iwpriv ra0 set Debug=0" >> ${DEBUG_LOG}
		iwpriv ra0 set Debug=0
        ;;
    2)
		echo "BCM LOG STOP" >> ${DEBUG_LOG}
	    ;;
    3)
		echo "HiSi LOG STOP" >> ${DEBUG_LOG}
	    ;;
    4)
		echo "RTL LOG STOP" >> ${DEBUG_LOG}
        ;;
    esac

    echo "stop_sdk_debug_info Leave" >> ${DEBUG_LOG}
}


main()
{
    case "$1" in
        start)   
        #### 1. 打开日志
            set_log_enable
			
		#### 2. 根据芯片方案收集信息
			show_sdk_log
        ;; # end of start)

        stop)   
        #### 1. 关闭cbb日志
            set_log_disable
			
		#### 2. 关闭驱动日志
			stop_sdk_log
        ;; # end of stop)

        *)   
        echo "unknown command,excute start" >> ${DEBUG_LOG}
		#### 1. 打开日志
            set_log_enable
			
		#### 2. 根据芯片方案收集信息
			show_sdk_log
        ;; # end of *)
    esac

}

main $1