#!/bin/sh

if [ "$1" != "log" ] && [ "$1" != "debug" ]; then
	echo "please input log/debug"
	exit 0
fi

if [ "$1" == "log" ]; then

#删除上一次结果
rm -rf /var/log/lancc_debug.log 

#开启日志总开关
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable 1

#开启日志开关
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.lancc.Enable 1

#设置打印级别
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.lancc.Level 7

#创建调试日志
touch /var/log/lancc_debug.log 

fi

if [ "$1" == "debug" ]; then

#获取xml节点信息
cfg_cmd showvalue InternetGatewayDevice.LANDevice.1.Hosts. 1 >> /var/log/lancc_debug.log

#获取lancc日志
cat /var/log/lancc.log >> /var/log/lancc_debug.log

#获取libfhlancc日志
#cat /var/log/libfhlancc.log >> /var/log/lancc_debug.log

fi

