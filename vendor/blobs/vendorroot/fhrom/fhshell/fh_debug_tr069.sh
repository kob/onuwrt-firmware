#!/bin/sh

##################### 原始配置获取 ##############################
##### 获取配置日志总开关
#LOG_SWITCH_ENABLE=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable|grep "value="|awk -F "value=" '{print $2}'`
##### 获取cfgmgr模块日志配置
#CMI_LOG_ENABLE=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Enable|grep "value="|awk -F "value=" '{print $2}'`
#CMI_LOG_SIZE=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Size|grep "value="|awk -F "value=" '{print $2}'`
#CMI_LOG_LEVEL=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Level|grep "value="|awk -F "value=" '{print $2}'`
##### 获取tr069模块日志配置
#TR069_LOG_ENABLE=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Enable|grep "value="|awk -F "value=" '{print $2}'`
#TR069_LOG_SIZE=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Size|grep "value="|awk -F "value=" '{print $2}'`
#TR069_LOG_LEVEL=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Level|grep "value="|awk -F "value=" '{print $2}'`
#
##################### 定义日志配置的默认值 ##############################
#DEFAULT_LOG_ENABLE="1"
#DEFAULT_LOG_SIZE="2048"
#DEFAULT_LOG_LEVEL="7"

#################### 定义其它环境变量 ##############################
OUTPUT_PATH=/var/log/tr069


set_log_enable()
{
    echo "set_log_enable Enter"

#    #################### 显示当前日志配置 ###############################
#    echo "LOG_SWITCH_ENABLE=$LOG_SWITCH_ENABLE"
#    echo "CMI_LOG_ENABLE=$CMI_LOG_ENABLE"
#    echo "CMI_LOG_SIZE=$CMI_LOG_SIZE"
#    echo "CMI_LOG_LEVEL=$CMI_LOG_LEVEL"
#    echo "TR069_LOG_ENABLE=$TR069_LOG_ENABLE"
#    echo "TR069_LOG_SIZE=$TR069_LOG_SIZE"
#    echo "TR069_LOG_LEVEL=$TR069_LOG_LEVEL"
#
#    #################### 打开日志开关 ###############################
#    #### 修改配置日志总开关
#    if [ $LOG_SWITCH_ENABLE != "1" ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable "1"
#    fi
#
#    #### 修改cfgmgr模块日志配置
#    if [ $DEFAULT_LOG_ENABLE != $CMI_LOG_ENABLE ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Enable $DEFAULT_LOG_ENABLE
#    fi
#    
#    if [ $DEFAULT_LOG_SIZE != $CMI_LOG_SIZE ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Size $DEFAULT_LOG_SIZE
#    fi
#    
#    if [ $DEFAULT_LOG_LEVEL != $CMI_LOG_LEVEL ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Level $DEFAULT_LOG_LEVEL
#    fi
#
#    #### 修改tr069模块日志配置
#    if [ $DEFAULT_LOG_ENABLE != $CMI_LOG_ENABLE ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Enable $DEFAULT_LOG_ENABLE
#    fi
#    
#    if [ $DEFAULT_LOG_SIZE != $CMI_LOG_SIZE ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Size $DEFAULT_LOG_SIZE
#    fi
#    
#    if [ $DEFAULT_LOG_LEVEL != $CMI_LOG_LEVEL ]
#    then
#        cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Level $DEFAULT_LOG_LEVEL
#    fi


    echo "set_log_enable Leave"
}

reset_all_config()
{
    echo "reset_all_config Enter"

    #################### 重置日志开关 ###############################
    #### 重置配置日志总开关
    #LOG_SWITCH_ENABLE_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $LOG_SWITCH_ENABLE_CURR != $LOG_SWITCH_ENABLE ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable $LOG_SWITCH_ENABLE
    #fi

    #### 重置cfgmgr模块日志配置
    #cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Enable 0
    #CMI_LOG_ENABLE_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Enable|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $CMI_LOG_ENABLE_CURR != $CMI_LOG_ENABLE ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Enable $CMI_LOG_ENABLE
    #fi
    #CMI_LOG_SIZE_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Size|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $CMI_LOG_SIZE_CURR != $CMI_LOG_SIZE ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Size $CMI_LOG_SIZE
    #fi
    #CMI_LOG_LEVEL_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Level|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $CMI_LOG_LEVEL_CURR != $CMI_LOG_LEVEL ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.cfgmgr.Level $CMI_LOG_LEVEL
    #fi

    #### 重置tr069模块日志配置
    #cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Enable 0
    #TR069_LOG_ENABLE_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Enable|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $TR069_LOG_ENABLE_CURR != $TR069_LOG_ENABLE ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Enable $TR069_LOG_ENABLE
    #fi
    #TR069_LOG_SIZE_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Size|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $TR069_LOG_SIZE_CURR != $TR069_LOG_SIZE ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Size $TR069_LOG_SIZE
    #fi
    #TR069_LOG_LEVEL_CURR=`cfg_cmd get InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Level|grep "value="|awk -F "value=" '{print $2}'`
    #if [ $TR069_LOG_LEVEL_CURR != $TR069_LOG_LEVEL ]
    #then
    #    cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.tr069.Level $TR069_LOG_LEVEL
    #fi

    echo "reset_all_config Leave"
}

set_tr069_log_direction()
{
    ############## tr069日志重定向到telnet ##############
    logmgr -n tr069 -d 2
}

do_debug_process()
{
    echo "do_debug_process Enter"

    #### 开始抓包
    ############## TODO ##############

    #### 执行tr069主动上报
    ubus call tr069 period_inform '{}'
    
    #### 终止抓包
    ############## TODO ##############

    echo "do_debug_process Leave"
}

get_debug_info_tr069()
{
    echo "get_debug_info_tr069 Enter: $1"

    case $1 in
    before)
        #### 创建目录
        mkdir -p $OUTPUT_PATH

        #### 清除旧的信息
        rm -rf $OUTPUT_PATH/tr069_cfg_before.tar.gz $OUTPUT_PATH/tr069_wan_status_before.log $OUTPUT_PATH/tr069_iptables_info_before.log
        
        #### 收集wan状态信息和路由表信息
        echo -e "############# ip addr #############\n" >> $OUTPUT_PATH/tr069_wan_status_before.log
        ip addr >> $OUTPUT_PATH/tr069_wan_status_before.log
        echo -e "############# ip ru #############\n" >> $OUTPUT_PATH/tr069_wan_status_before.log
        ip ru >> $OUTPUT_PATH/tr069_wan_status_before.log
        ip ru > /var/ip_ru_tr069
        while read line
        do
            #echo $line
            tableid=`echo $line | awk -F ":" '{printf $1}'`
            #echo $tableid
            echo -e "############# tableid: $tableid #############\n" >> $OUTPUT_PATH/tr069_wan_status_before.log
            ip ro show table $tableid >> $OUTPUT_PATH/tr069_wan_status_before.log
        done < /var/ip_ru_tr069
        rm /var/ip_ru_tr069

        #### 收集防火墙信息
        echo -e "############# iptables filter #############\n" >> $OUTPUT_PATH/tr069_iptables_info_before.log
        iptables -nvL >> $OUTPUT_PATH/tr069_iptables_info_before.log
        echo -e "############# iptables nat #############\n" >> $OUTPUT_PATH/tr069_iptables_info_before.log
        iptables -t nat -nvL >> $OUTPUT_PATH/tr069_iptables_info_before.log
        echo -e "############# iptables mangle #############\n" >> $OUTPUT_PATH/tr069_iptables_info_before.log
        iptables -t mangle -nvL >> $OUTPUT_PATH/tr069_iptables_info_before.log        
        echo -e "############# ip6tables filter #############\n" >> $OUTPUT_PATH/tr069_iptables_info_before.log
        ip6tables -nvL >> $OUTPUT_PATH/tr069_iptables_info_before.log
        echo -e "############# ebtables #############\n" >> $OUTPUT_PATH/tr069_iptables_info_before.log
        ebtables -L --Lc >> $OUTPUT_PATH/tr069_iptables_info_before.log

        #### 收集tr069日志和配置文件
        tar czpf $OUTPUT_PATH/tr069_cfg_before.tar.gz /var/log/tr069.log /fhconf/factory_reset_conf /fhconf/.events /fhconf/.tasks /fhconf/.requests

        ;;
    after)
        #### 清除旧的信息
        rm -rf $OUTPUT_PATH/tr069_cfg_after.tar.gz $OUTPUT_PATH/tr069_wan_status_after.log $OUTPUT_PATH/tr069_iptables_info_after.log

        #### 收集wan状态信息和路由表信息
        echo -e "############# ip addr #############\n" >> $OUTPUT_PATH/tr069_wan_status_after.log
        ip addr >> $OUTPUT_PATH/tr069_wan_status_after.log
        echo -e "############# ip ru #############\n" >> $OUTPUT_PATH/tr069_wan_status_after.log
        ip ru >> $OUTPUT_PATH/tr069_wan_status_after.log
        ip ru > /var/ip_ru_tr069
        while read line
        do
            #echo $line
            tableid=`echo $line | awk -F ":" '{printf $1}'`
            #echo $tableid
            echo -e "############# tableid: $tableid #############\n" >> $OUTPUT_PATH/tr069_wan_status_after.log
            ip ro show table $tableid >> $OUTPUT_PATH/tr069_wan_status_after.log
        done < /var/ip_ru_tr069
        rm /var/ip_ru_tr069

        #### 收集防火墙信息
        echo -e "############# iptables filter #############\n" >> $OUTPUT_PATH/tr069_iptables_info_after.log
        iptables -nvL >> $OUTPUT_PATH/tr069_iptables_info_after.log
        echo -e "############# iptables nat #############\n" >> $OUTPUT_PATH/tr069_iptables_info_after.log
        iptables -t nat -nvL >> $OUTPUT_PATH/tr069_iptables_info_after.log
        echo -e "############# iptables mangle #############\n" >> $OUTPUT_PATH/tr069_iptables_info_after.log
        iptables -t mangle -nvL >> $OUTPUT_PATH/tr069_iptables_info_after.log        
        echo -e "############# ip6tables filter #############\n" >> $OUTPUT_PATH/tr069_iptables_info_after.log
        ip6tables -nvL >> $OUTPUT_PATH/tr069_iptables_info_after.log
        echo -e "############# ebtables #############\n" >> $OUTPUT_PATH/tr069_iptables_info_after.log
        ebtables -L --Lc >> $OUTPUT_PATH/tr069_iptables_info_after.log

        #### 收集抓包数据
        ############## TODO ##############

        #### 收集tr069日志和配置文件
        tar czpf $OUTPUT_PATH/tr069_cfg_after.tar.gz /var/log/tr069.log /fhconf/factory_reset_conf /fhconf/.events /fhconf/.tasks /fhconf/.requests

        ;;
    esac

    echo "get_debug_info_tr069 Leave"
}


get_debug_info_cmi()
{
    echo "get_debug_info_cmi Enter: $1"

    case $1 in
    before)
        #### 创建目录
        midir -p $OUTPUT_PATH

        #### 清除旧的信息
        rm -rf $OUTPUT_PATH/cmi_tree_before.tar.gz $OUTPUT_PATH/cmi_cfg_before.tar.gz $OUTPUT_PATH/cmi_log_before.tar.gz

        #### 收集内存目录树
        tar czpf $OUTPUT_PATH/cmi_tree_before.tar.gz /var/InternetGatewayDevice/
		rm /var/shm.bin;cfg_cmd dumpshm /var/shm.bin;tar czpf $OUTPUT_PATH/cmi_shm_before.tar.gz /var/shm.bin;rm /var/shm.bin

        #### 收集预配置、用户配置、产测配置、硬件配置字
        tar czpf $OUTPUT_PATH/cmi_cfg_before.tar.gz /fhdata/* /fhconf/usrconfig_conf* /fhconf/attrconfig_conf /fhconf/voice_digitmap_conf /fhconf/status_version_flag /fhconf/tr.conf /var/deviceinfo

        #### 收集配置管理日志
        tar czpf $OUTPUT_PATH/cmi_log_before.tar.gz /var/log/su_tool.log /var/log/cfgmgr.log /var/log/fhapi.log /var/log/fhapiadapter.log /var/log/fhcfg.log /var/log/fhfile.log /var/log/fhnoti.log /var/log/devfunc.log /var/log/fhcfgcustz.log 

        ;;
    after)        
        #### 清除旧的信息
        rm -rf $OUTPUT_PATH/cmi_tree_after.tar.gz $OUTPUT_PATH/cmi_cfg_after.tar.gz $OUTPUT_PATH/cmi_log_after.tar.gz

        #### 收集内存目录树
        tar czpf $OUTPUT_PATH/cmi_tree_after.tar.gz /var/InternetGatewayDevice/
		rm /var/shm.bin;cfg_cmd dumpshm /var/shm.bin;tar czpf $OUTPUT_PATH/cmi_shm_after.tar.gz /var/shm.bin;rm /var/shm.bin

        #### 收集预配置、用户配置、产测配置、硬件配置字
        tar czpf $OUTPUT_PATH/cmi_cfg_after.tar.gz /fhdata/* /fhconf/usrconfig_conf* /fhconf/attrconfig_conf /fhconf/voice_digitmap_conf /fhconf/status_version_flag /fhconf/tr.conf /var/deviceinfo

        #### 收集配置管理日志
        tar czpf $OUTPUT_PATH/cmi_log_after.tar.gz /var/log/su_tool.log /var/log/cfgmgr.log /var/log/fhapi.log /var/log/fhapiadapter.log /var/log/fhcfg.log /var/log/fhfile.log /var/log/fhnoti.log /var/log/devfunc.log /var/log/fhcfgcustz.log 

        ;;
    esac

    echo "get_debug_info_cmi Leave"
}





main()
{
    case "$1" in
        start)   
        #### 1. 首先收集既有的信息
            get_debug_info_tr069 before
            get_debug_info_cmi before

        #### 2. 若日志未打开，则打开日志
            set_log_enable

        ;; # end of start)

        redirect)   
        #### 1. 首先收集既有的信息
            get_debug_info_tr069 before
            get_debug_info_cmi before

        #### 2. 若日志未打开，则打开日志
            set_log_enable

        #### 3. tr069日志重定向到telnet
            set_tr069_log_direction

        ;; # end of redirect)

        stop)   
        #### 3. 执行调试动作
            do_debug_process

        #### 4. 重新收集信息
            get_debug_info_tr069 after
            get_debug_info_cmi after

        #### 5. 恢复日志配置
            reset_all_config
            
        ;; # end of stop)

        *)   
        echo "unknown argument [$1] ! Exit."
        ;; # end of *)
    esac

}

main $1