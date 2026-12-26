#!/bin/sh

if [ -z "$1" ]; then
  echo "please input all/log/debug"
  exit 0
fi

#删除上一次结果
rm -rf /var/log/wancc_debug.log 

#创建调试日志
touch /var/log/wancc_debug.log 

doFunc()
{
  #使能日志总开关和wancc日志开关
  if [ "$1" = "all" ] || [ "$1" = "modLog" ] || [ "$1" = "enableLog" ]; then
    #开启日志总开关和wancc日志开关
    logmgr -m 1
    logmgr -n wancc -l 7
    logmgr -n wancc -e 1
    rm /fhconf/log_disable
  fi

  ################  wan侧配置信息排查  ################  
  if [ "$1" = "all" ] || [ "$1" = "wanconfigLog" ]; then
    #dhcp、pppoe进程信息排查
    ps | grep dhcp >> /var/log/wancc_debug.log
    ps | grep ppp >> /var/log/wancc_debug.log
	
	echo -e "\n"
	
	#ipv6配置信息排查
	echo -e "\n********** /var/dhcp6c_* **********" >> /var/log/wancc_debug.log
    cat /var/dhcp6c_* >> /var/log/wancc_debug.log
	
	#dns配置信息排查
	echo -e "\n********** /etc/resolv.conf **********" >> /var/log/wancc_debug.log
	cat /etc/resolv.conf >> /var/log/wancc_debug.log
	
	#pppoe用户名和密码配置信息排查
	echo -e "\n********** /var/pppoe* **********" >> /var/log/wancc_debug.log
    cat /var/pppoe* >> /var/log/wancc_debug.log

	#路由信息排查
	echo -e "\n********** ipv4 routing information **********" >> /var/log/wancc_debug.log
	echo "********** ip ro **********" >> /var/log/wancc_debug.log
	ip ro >> /var/log/wancc_debug.log

	echo "********** ip ru **********" >> /var/log/wancc_debug.log
	ip ru >> /var/log/wancc_debug.log

	echo "********** ip r s t **********" >> /var/log/wancc_debug.log
	ip r s t 100 >> /var/log/wancc_debug.log
	ip r s t 101 >> /var/log/wancc_debug.log
	ip r s t 102 >> /var/log/wancc_debug.log
	ip r s t 103 >> /var/log/wancc_debug.log
	ip r s t 104 >> /var/log/wancc_debug.log

    echo -e "\n********** ipv6 routing information **********" >> /var/log/wancc_debug.log
	echo "********** ip -6 ro **********" >> /var/log/wancc_debug.log
	ip -6 ro >> /var/log/lancc_debug.log >> /var/log/wancc_debug.log
    
	echo "********** ip -6 ru **********" >> /var/log/wancc_debug.log
	ip -6 ru >> /var/log/lancc_debug.log >> /var/log/wancc_debug.log
	
	echo "********** ip -6 r s t **********" >> /var/log/wancc_debug.log
	ip -6 r s t 400 >> /var/log/wancc_debug.log
	ip -6 r s t 401 >> /var/log/wancc_debug.log
	ip -6 r s t 402 >> /var/log/wancc_debug.log
	ip -6 r s t 403 >> /var/log/wancc_debug.log
	ip -6 r s t 404 >> /var/log/wancc_debug.log
	
	echo -e "\n"
    
  fi
  
  ################  wan侧接口信息排查  ################  
  if [ "$1" = "all" ] || [ "$1" = "waninterfaceLog" ]; then
	echo "********** show wan interface **********" >> /var/log/wancc_debug.log
	ifconfig >> /var/log/wancc_debug.log
	
	echo -e "\n"
  fi
  
  ################  iptables信息排查  ################  
  if [ "$1" = "all" ] || [ "$1" = "iptablesLog" ]; then
	echo "********** iptables nat **********" >> /var/log/wancc_debug.log
	iptables -t nat -nvL >> /var/log/wancc_debug.log
	
	echo -e "\n********** iptables -nvL* **********" >> /var/log/wancc_debug.log
	iptables -nvL >> /var/log/wancc_debug.log
	
	echo -e "\n********** ip6tables -nvL **********" >> /var/log/wancc_debug.log
	ip6tables -nvL >> /var/log/wancc_debug.log
	
	echo -e "\n********** ebtables -t broute -L **********" >> /var/log/wancc_debug.log
	ebtables -t broute -L >> /var/log/wancc_debug.log
	
    echo -e "\n"
  fi
  
  if [ "$1" = "all" ] || [ "$1" = "lanconfigLog" ]; then
    ################  lan侧配置信息排查  ################
    echo -e "\n********** /var/appconf/radvd.conf **********" >> /var/log/wancc_debug.log 
    cat /var/appconf/radvd.conf >> /var/log/wancc_debug.log 
	
	echo -e "\n********** /var/run/udhcpd.conf **********" >> /var/log/wancc_debug.log 
    cat /var/run/udhcpd.conf >> /var/log/wancc_debug.log 
	
	#获取radvd日志
	echo -e "\n********** show radvd.log **********" >> /var/log/wancc_debug.log 
    cat /var/log/radvd.log >> /var/log/wancc_debug.log 
	
	echo -e "\n"
  fi
  
  #模块日志
  if [ "$1" = "all" ] || [ "$1" = "modLog" ]; then	
    #获取xml节点信息
	echo "********** show  WANDevice value**********" >> /var/log/wancc_debug.log
    cfg_cmd showvalue InternetGatewayDevice.WANDevice.1. 1 >> /var/log/wancc_debug.log

    #获取wancc日志
	echo -e "\n********** show wancc.log**********" >> /var/log/wancc_debug.log
    cat /var/log/wancc.log >> /var/log/wancc_debug.log

  fi
  
  if [ "$1" = "close" ]; then
    #关闭日志
    logmgr -m 0
	
    #通过ubus开启开关的功能也需要通过ubus发送close消息
  fi
  
  if [ "$1" = "clear" ]; then
    #清除日志，模块日志不清除，只清除新增的debug日志文件
    logmgr -m 0
	rm /var/log/wancc_debug.log
	
  fi
  
}

for arg in $*
do
  doFunc $arg
done
