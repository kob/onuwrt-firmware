#!/bin/sh

#wlan driver

mt7992=`cat /proc/bus/pci/devices |grep 14c37992|wc -l`
wifi7_profile_path="/etc/wireless/mediatek/mt7992.1.dat"
mt7916_ax3000=`cat /proc/bus/pci/devices |grep 14c37906|wc -l`
mt7915_ax1800=`cat /proc/bus/pci/devices |grep 14c37915|wc -l`
mt7963=`cat /proc/bus/pci/devices |grep 14c37663|wc -l`
mt7903=`cat /proc/bus/pci/devices |grep 14c37603|wc -l`

is_support_2g=0
is_support_5g=0

echo "fhdrv wifi init begin"

#在加载ko之前需要先加载安全模块的解密ko
insmod /fhrom/lib/fh_kcrypto.ko

#apcfg目录
mkdir /var/wlan

#电信wifi诊断目录
if [ ! -d "/var/ctcwifi" ];then
    mkdir -p /var/ctcwifi
fi

if [ $mt7915_ax1800 -eq 1 ]
then
    insmod /lib/modules/mt7915_ap.ko
    insmod /lib/modules/mt_whnat_7915.ko
    is_support_2g=1
    is_support_5g=1
fi

if [ $mt7916_ax3000 -eq 1 ]
then
    insmod /fhrom/lib/power_ctrl.ko
    insmod /lib/modules/mt7916_ap.ko
    insmod /lib/modules/mt_whnat_7916.ko
    is_support_2g=1
    is_support_5g=1
fi


generate_mtk_wifi7_set_intface_mac()
{
#MT7992需要在加载ko前将预期无线接口mac生成并写入/etc/wireless/mediatek/mt7992.1.dat 
    if [ -f /fhdata/factory_conf ];then
        brmac=`uci get /fhdata/factory_conf.brmac.value`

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
        
        if grep -q "MacAddress" ${wifi7_profile_path}; then
            sed -i "/^"MacAddress="/ s/=.*/=${ra0_mac}/" ${wifi7_profile_path}	
            sed -i "/^"MacAddress1="/ s/=.*/=${rai0_mac}/" ${wifi7_profile_path}	
        else
            echo "MacAddress=${ra0_mac}
MacAddress1=${rai0_mac}" >> ${wifi7_profile_path}
        fi
    fi
}

if [ $mt7992 -eq 1 ]
then
    generate_mtk_wifi7_set_intface_mac

    echo -n /etc/wireless > /sys/module/firmware_class/parameters/path
    
    insmod /lib/modules/compat.ko
    insmod /lib/modules/cfg80211.ko

    insmod /lib/modules/mt_wifi_cmn.ko
    insmod /lib/modules/mt_wifi.ko
    sleep 1
    insmod /lib/modules/mtk_hwifi.ko
    insmod /lib/modules/connac_if.ko
    insmod /lib/modules/mtk_pci.ko 
    insmod /lib/modules/mt7992.ko option_type=1 rro_mode=4 intr_option_set=4
    sleep 1
    insmod /lib/modules/mt799a.ko
    
    cd /var/run
    mkdir hostapd
    cp -rf /fhrom/fhconf/hostapd-ra0.conf /var/run/hostapd/hostapd-ra0.conf
    cp -rf /fhrom/fhconf/hostapd-rai0.conf /var/run/hostapd/hostapd-rai0.conf
    
    /usr/sbin/hostapd -g /var/run/hostapd/global &
fi

if [ $mt7963 -eq 1 ]
then
    insmod /lib/modules/mt7663_ap.ko
    is_support_5g=1
fi

if [ $mt7903 -eq 1 ]
then
    insmod /lib/modules/mt7603eap.ko
    is_support_2g=1
fi

if [ $is_support_5g -eq 1 ]
then
    cp -rf /fhrom/fhconf/apcfg_5 /var/wlan/apcfg_5
fi

if [ $is_support_2g -eq 1 ]
then
    cp -rf /fhrom/fhconf/apcfg /var/wlan/apcfg
fi

touch /var/wifi_rcS_init_end

echo "fhdrv wifi init end"
