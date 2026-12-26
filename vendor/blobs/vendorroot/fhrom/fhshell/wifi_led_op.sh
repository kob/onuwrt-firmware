#!/bin/sh

##脚本入参 0: WIFICLI_LED_NORMAL,  1:WIFICLI_LED_LIGHT, 2:WIFICLI_LED_DARK
led_state=$1
##wifitype
WIFI_TYPE=`uci -c /var get deviceinfo.cpu_type.value`
#echo "WIFI_TYPE=$WIFI_TYPE, led_state=$led_state"

#根据硬件配置字判断设备能力
is_wifi_support=1
wifi2_value=$(uci -c /var get deviceinfo.wifi.value)
wifi5_value=$(uci -c /var get deviceinfo.wifi5.value)
wifi_cap_value=$(uci -c /var get deviceinfo.wifi_cap.value)
wifi5_cap_value=$(uci -c /var get deviceinfo.wifi5_cap.value)

#是否有WiFi/是否支持双频/是否支持WiFi6
wifi_support=0
dualband_support=0
wifi6_support=0
wifi7_support=0

if [ "$wifi2_value" -eq 0 ] && [ "$wifi5_value" -eq 0 ]; then
	wifi_support=0
else
	wifi_support=1
fi
if [ "$wifi_cap_value" -eq 1 ] || [ "$wifi5_cap_value" -eq 1 ]; then
	wifi6_support=1;
else
	wifi6_support=0;
fi
if [ "$wifi_cap_value" -eq 2 ] || [ "$wifi5_cap_value" -eq 2 ]; then
	wifi7_support=1;
else
	wifi7_support=0;
fi		
if [ "$wifi5_value" -eq 1 ]; then
	dualband_support=1;
else
	dualband_support=0;
fi

#echo "is_wifi_support is $wifi_support
#dualband_support is $dualband_support
#wifi6_support is $wifi6_support"

# 无频设备直接退出
if [ $is_wifi_support -eq 0 ];then
    exit
fi

if [ ${WIFI_TYPE:0:2} = EN ] || [ ${WIFI_TYPE:0:3} == MTK ] || [ ${WIFI_TYPE:0:3} == FSL ]; then 
    #echo "MTK"
    if [ $led_state == 0 ]; then 
        echo 7 > /proc/tc3162/led_wlan
    elif [ $led_state == 1 ]; then 
        echo 6 > /proc/tc3162/led_wlan
    elif [ $led_state == 2 ]; then 
        echo 5 > /proc/tc3162/led_wlan
    fi
    
    if [ $wifi7_support == 1 ]; then
        if [ $led_state == 1 ]; then 
            kdrv_debug gpio write 15 0
        elif [ $led_state == 2 ]; then 
            kdrv_debug gpio write 15 1
        fi
    fi
elif [ ${WIFI_TYPE:0:3} == BCM ]; then
    #echo "BCM"
    if [ $led_state == 0 ]; then 
        wl led_mode 0
        wl -i wl0 ledbh 0 8
        if [ $dualband_support -eq 1 ];then
            wl -i wl1 ledbh 8 8
        fi 
    elif [ $led_state == 1 ]; then 
        wl led_mode 1
        wl -i wl0 ledbh 0 1
        if [ $dualband_support -eq 1 ];then
            wl -i wl1 ledbh 8 1
        fi
    elif [ $led_state == 2 ]; then 
        wl led_mode 2
        wl -i wl0 ledbh 0 0
        if [ $dualband_support -eq 1 ];then
            wl -i wl1 ledbh 8 0
        fi
    fi
elif echo "$WIFI_TYPE" | grep -qi "Hi"; then
    #echo "Hi"
    if [ $led_state == 1 ]; then 
        kdrv_debug gpio write 76 0
    elif [ $led_state == 2 ]; then 
        kdrv_debug gpio write 76 1
    fi
#elif [ ${WIFI_TYPE:0:3} == RTL ]; then
#echo "RTL"
fi