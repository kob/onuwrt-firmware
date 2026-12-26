#!/bin/sh

if [ -z "$1" ]; then
    exit 0
fi

OPERATORS_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operators_code.value`
CPU_TYPE=`uci -c /var get deviceinfo.cpu_type.value`
PON_MODE=`uci -c /var get deviceinfo.pon_mode.value`
PONMGR_LOGDIR=/var/log/ponmanage_debug.log
PONMGR_PM_LOGDIR=/var/log/ponmanage_pm_debug.log
touch $PONMGR_LOGDIR

enable_log()
{
    logmgr -m 1
    logmgr -n fhomci -l 7
    logmgr -n fhomci -e 1
}

modLog_run()
{
    #fhomci，fhoam，cfgcmp，ponhw，pricom各模块日志文件都在/var/log下，无需额外操作
    #cfgcmp模块的xml文件需要拷贝到/var/log/目录下
    if [ -f "/fhconf/omci_cfg.xml" ]; then
        cp /fhconf/omci_cfg.xml /var/log/
    fi
}

regLog_run()
{
    #fhomci和fhoam进程信息
    if [ $PON_MODE = "1" ] || [ $PON_MODE = "4" ] || [ $PON_MODE = "5" ]; then
        echo "===ps | grep fhomci===" >> $PONMGR_LOGDIR
        ps | grep fhomci >> $PONMGR_LOGDIR
    else
        echo "===ps | grep fhoam===" >> $PONMGR_LOGDIR
        ps | grep fhoam >> $PONMGR_LOGDIR
    fi
    echo "" >> $PONMGR_LOGDIR
    
    #光功率
    echo "===kdrv_debug i2c showopt 0===" >> $PONMGR_LOGDIR
    kdrv_debug i2c showopt 0 >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
    
    if [ ${CPU_TYPE:0:3} == BCM ]; then
        echo "===bs /b/e gpon===" >> $PONMGR_LOGDIR
        bs /b/e gpon >> $PONMGR_LOGDIR
    fi
    
    #show regstate,fiberstate
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.pon_reg_state===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.pon_reg_state >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.loid_reg_state===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.loid_reg_state >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.fiber_state===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.fiber_state >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.legal_loid===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.legal_loid >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.legal_password===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.legal_password >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.reg_period===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.reg_period >> $PONMGR_LOGDIR
    echo "===cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.loid_reg_ok===" >> $PONMGR_LOGDIR
    cfg_cmd get InternetGatewayDevice.X_FH_PON_MANAGE.reginfo.loid_reg_ok >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
    
    #show logid,logpassword
    if [ "$OPERATORS_CODE" == "CT" ]; then
        echo "===cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.UserName===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.UserName >> $PONMGR_LOGDIR
        echo "===cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.UserId===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.UserId >> $PONMGR_LOGDIR
    elif [ "$OPERATORS_CODE" == "CM" ]; then
        echo "===cfg_cmd get InternetGatewayDevice.X_CMCC_UserInfo.UserName===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CMCC_UserInfo.UserName >> $PONMGR_LOGDIR
        echo "===cfg_cmd get InternetGatewayDevice.X_CMCC_UserInfo.UserId===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CMCC_UserInfo.UserId >> $PONMGR_LOGDIR
    elif [ "$OPERATORS_CODE" == "CU" ]; then
        echo "===cfg_cmd get InternetGatewayDevice.X_CU_UserInfo.UserName===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CU_UserInfo.UserName >> $PONMGR_LOGDIR
        echo "===cfg_cmd get InternetGatewayDevice.X_CU_UserInfo.UserId===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_CU_UserInfo.UserId >> $PONMGR_LOGDIR
    elif [ "$OPERATORS_CODE" == "INTL" ]; then
        echo "===cfg_cmd get InternetGatewayDevice.X_FH_UserInfo.UserName===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_FH_UserInfo.UserName >> $PONMGR_LOGDIR
        echo "===cfg_cmd get InternetGatewayDevice.X_FH_UserInfo.UserId===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.X_FH_UserInfo.UserId >> $PONMGR_LOGDIR
    fi
    echo "" >> $PONMGR_LOGDIR
	
	#show port mode:0-L2;1-L3
    if [ "$OPERATORS_CODE" == "INTL" ]; then
        echo "===cfg_cmd get InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.1.X_FH_LanMode===" >> $PONMGR_LOGDIR
        cfg_cmd get InternetGatewayDevice.LANDevice.1.LANEthernetInterfaceConfig.1.X_FH_LanMode >> $PONMGR_LOGDIR
        echo "" >> $PONMGR_LOGDIR
    fi
    
    #通过omci命令行显示的信息，用ubus消息发送，omci模块接收对应ubus消息进行处理
    #涉及到的命令行有，这两个命令也可以考虑放到业务信息排查里面去：
    #show mode
    #show onu_ability
    if [ $PON_MODE = "1" ] || [ $PON_MODE = "4" ] || [ $PON_MODE = "5" ]; then
        ubus call fhomci fh_debug '{"logtype":"regLog"}'
    fi
}

ponsrvLog_run()
{
    #show pon service
    dmesg -c
    echo "===echo show uni va >/dev/fhdrv_pon_dev===" >> $PONMGR_LOGDIR
    echo show uni va >/dev/fhdrv_pon_dev
    dmesg -c >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
	
    echo "===echo show ani va >/dev/fhdrv_pon_dev===" >> $PONMGR_LOGDIR
    echo show ani va >/dev/fhdrv_pon_dev
    dmesg -c >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
	
    echo "===echo show ani gm >/dev/fhdrv_pon_dev===" >> $PONMGR_LOGDIR
    echo show ani gm >/dev/fhdrv_pon_dev
    dmesg -c >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
    
    #show vlan, gem, tcont info
    if [ ${CPU_TYPE:0:2} = EN ] || [ ${CPU_TYPE:0:3} == MTK ] || [ ${CPU_TYPE:0:8} == FSL61167 ]; then
        #需要驱动提供相关命令
        if [ $PON_MODE = "1" ]; then
            echo "===echo show gem >/proc/gpon/debug===" >> $PONMGR_LOGDIR
            echo show gem >/proc/gpon/debug
        elif [ $PON_MODE = "4" ] || [ $PON_MODE = "5" ]; then
            echo "===echo show gem >/proc/xgpon/debug===" >> $PONMGR_LOGDIR
            echo show gem >/proc/xgpon/debug
        fi
        dmesg -c >> $PONMGR_LOGDIR 
        echo "" >> $PONMGR_LOGDIR 
    elif [ ${CPU_TYPE:0:3} == BCM ]; then
        echo "===bs /b/e gpon===" >> $PONMGR_LOGDIR
        bs /b/e gem >> $PONMGR_LOGDIR
        echo "===bs /b/e vlan_action===" >> $PONMGR_LOGDIR
        bs /b/e gem >> $PONMGR_LOGDIR
        echo "===bs /b/e gem===" >> $PONMGR_LOGDIR
        bs /b/e gem >> $PONMGR_LOGDIR
        echo "" >> $PONMGR_LOGDIR
    elif [ ${CPU_TYPE:0:2} == Hi ]; then
        #需要驱动提供相关命令
        echo "" >> $PONMGR_LOGDIR
    fi
    
    #show pon L2 attributes：mac limit；port isolate；port dhcp ctrl
    dmesg -c
    echo "===cat /proc/fhdrv_net_forward/config===" >> $PONMGR_LOGDIR
    cat /proc/fhdrv_net_forward/config
    dmesg -c >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR
	
    echo "===cat /proc/fhdrv_net_fdb/fdb_config===" >> $PONMGR_LOGDIR
    cat /proc/fhdrv_net_fdb/fdb_config
    dmesg -c >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR

    #show mac table
    echo "===brctl showmacs br0===" >> $PONMGR_LOGDIR
    brctl showmacs br0 >> $PONMGR_LOGDIR
    echo "" >> $PONMGR_LOGDIR

}

omcisrvLog_run()
{
    #通过omci命令行显示的信息，用ubus消息发送，omci模块接收对应ubus消息进行处理
    #写文件的路径为/var/log/fhomci_srv_debug.log,代码中调用模块日志接口
    #标准omci涉及到的命令行有：
    #show interval
    #show lan_port_mode 
    #show veip_service
    #show unicast_service
    #show multicast_vlan
    #show service_analyze
    #show service_analyze manual
    #omciget meid 262 instance 65534
    #omciget meid 266 instance 65534
    #omciget meid 268 instance 65534
    
    #私有omci里面涉及到的命令
    #omciget meid 171 instanceid 0
    #omciget meid 171 instanceid 1
    #omciget meid 171 instanceid 2
    #omciget meid 171 instanceid 3
    #show private_veip

    ubus call fhomci fh_debug '{"logtype":"srvLog"}'
}

pmLog_run()
{
    #将pm开关开启，通过ubus消息发送，fhomci代码里开启轮训打印开关写文件
    #写文件的路径为/var/log/fhomci_pm_debug.log,代码中调用模块日志接口
    ubus call fhomci fh_debug '{"logtype":"pmLog"}'
}

msgLog_run()
{
    #将fhomci抓包日志开关开启，通过ubus消息设置抓包的全局开关即可
    ubus call fhomci fh_debug '{"logtype":"msgLog"}'
}

close_run()
{
    #关闭日志，不能关闭模块日志总开关
    #logmgr -m 0
    
    #通过ubus开启开关的功能也需要通过ubus发送close消息，关闭开关
    ubus call fhomci fh_debug '{"logtype":"close"}'
    
    #将抓取的omci报文拷贝到/var/log/目录下
    if [ -f "/var/me_log.txt" ]; then
        cp /var/me_log.txt /var/log/
    fi
}

clear_run()
{
    #清除日志，模块日志不清除，只清除新增的日志文件
    
    if [ -f "$PONMGR_PM_LOGDIR" ]; then
        rm $PONMGR_PM_LOGDIR
    fi
    
    if [ -f "$PONMGR_LOGDIR" ]; then
        rm $PONMGR_LOGDIR
    fi
    
    if [ -f "/var/log/me_log.txt" ]; then
        rm /var/log/me_log.txt
    fi
}

doFunc()
{
    #打开日志开关
    enable_log

    #模块日志
    if [ "$1" = "all" ] || [ "$1" = "modLog" ]; then
        modLog_run
    fi

    #注册信息排查
    if [ "$1" = "all" ] || [ "$1" = "regLog" ]; then
        regLog_run  
    fi
 
    #GPON OMCI才有这些命令行等功能
    if [ $PON_MODE = "1" ] || [ $PON_MODE = "4" ] || [ $PON_MODE = "5" ]; then
        #业务信息排查
        if [ "$1" = "all" ] || [ "$1" = "srvLog" ]; then
            #ponsrvLog_run
            omcisrvLog_run			
        fi
  
        #轮询日志
        if [ "$1" = "all" ] || [ "$1" = "pmLog" ]; then
            pmLog_run
        fi
  
        #报文日志抓取
        if [ "$1" = "all" ] || [ "$1" = "msgLog" ]; then
            msgLog_run
        fi
    fi

    #关闭日志开关
    if [ "$1" = "close" ]; then
        close_run
    fi
  
    #清除日志
    if [ "$1" = "clear" ]; then
        clear_run   
    fi
}

for arg in $*
do
    doFunc $arg
done
