#!/bin/sh


#log enable
logmgr -m 1
logmgr -n igmp -l 7
logmgr -n igmp -e 1

if [ -f "/fhconf/log_disable" ]; then 
    rm /fhconf/log_disable
fi

##send ubus to renew log
ubus call igmpMgr set_wan_process
sleep 3

##log
if [ -f "/var/log/igmp.log" ]; then 
    cat /var/log/igmp.log > /var/log/igmp_debug.log
elif [ -f "/var/igmp_modelog" ]; then
    cat /var/igmp_modelog > /var/log/igmp_debug.log
fi

echo "" >> /var/log/igmp_debug.log

##cputype
CPU_TYPE=`uci -c /var get deviceinfo.cpu_type.value`
echo "CPU_TYPE=$CPU_TYPE" >> /var/log/igmp_debug.log
if [ ${CPU_TYPE:0:2} == EN ] || [ ${CPU_TYPE:0:3} == MTK ] || [ ${CPU_TYPE} == FSL61167P ]; then 
    dmesg -c
    echo "cat /proc/fhdrv_net_forward/mcast_list" >> /var/log/igmp_debug.log
    cat /proc/fhdrv_net_forward/mcast_list >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
    echo "cat /proc/tc3162/mtk_mc_fwd_entry" >> /var/log/igmp_debug.log
    cat /proc/tc3162/mtk_mc_fwd_entry >> /var/log/igmp_debug.log
elif [ ${CPU_TYPE:0:3} == BCM ]; then
    dmesg -c
    echo "bs /b/e iptv" >> /var/log/igmp_debug.log
    bs /b/e iptv >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
    echo "bs /b/e gem" >> /var/log/igmp_debug.log
    bs /b/e gem >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
    echo "bs /b/e wlan_mcast" >> /var/log/igmp_debug.log
    bs /b/e wlan_mcast >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
elif [ ${CPU_TYPE:0:2} == Hi ]; then
    dmesg -c
    echo "cli /home/cli/hal/mc/mc_dump" >> /var/log/igmp_debug.log
    cli /home/cli/hal/mc/mc_dump >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
    echo "cli /home/cli/hal/sec/sec_vlan_dump" >> /var/log/igmp_debug.log
    cli /home/cli/hal/sec/sec_vlan_dump >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
elif [ ${CPU_TYPE:0:3} == RTL ]; then
    dmesg -c
    echo "cat /proc/fhdrv_net_forward/mcast_list" >> /var/log/igmp_debug.log
    cat /proc/fhdrv_net_forward/mcast_list >> /var/log/igmp_debug.log
    dmesg -c >> /var/log/igmp_debug.log
fi
echo "" >> /var/log/igmp_debug.log

##igmp mode
OPERATORS_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operators_code.value`
if [ "$OPERATORS_CODE" == "CT" ]; then 
    echo "cfg_cmd showvalue InternetGatewayDevice.Services.X_CT-COM_IPTV. 1" >> /var/log/igmp_debug.log
    cfg_cmd showvalue InternetGatewayDevice.Services.X_CT-COM_IPTV. 1 >> /var/log/igmp_debug.log
elif [ "$OPERATORS_CODE" == "CM" ]; then 
    echo "cfg_cmd showvalue InternetGatewayDevice.Services.X_CMCC_IPTV. 1" >> /var/log/igmp_debug.log
    cfg_cmd showvalue InternetGatewayDevice.Services.X_CMCC_IPTV. 1 >> /var/log/igmp_debug.log
elif [ "$OPERATORS_CODE" == "CU" ]; then
    echo "cfg_cmd showvalue InternetGatewayDevice.Services.X_CU_IPTV. 1" >> /var/log/igmp_debug.log
    cfg_cmd showvalue InternetGatewayDevice.Services.X_CU_IPTV. 1 >> /var/log/igmp_debug.log
elif [ "$OPERATORS_CODE" == "INTL" ]; then
    echo "cfg_cmd showvalue InternetGatewayDevice.Services.X_FH_IPTV. 1" >> /var/log/igmp_debug.log
    cfg_cmd showvalue InternetGatewayDevice.Services.X_FH_IPTV. 1 >> /var/log/igmp_debug.log
fi
echo "" >> /var/log/igmp_debug.log

##ubus
ubus call igmp fh_debug '{"igmp_debug":1}'
cat /var/log/igmp_debug_tmp.log >> /var/log/igmp_debug.log
rm -rf /var/log/igmp_debug_tmp.log
