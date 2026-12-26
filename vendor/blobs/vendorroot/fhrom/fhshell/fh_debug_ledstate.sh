#!/bin/sh

if [ "$1" != "log" ] && [ "$1" != "debug" ]; then
	echo "please input log/debug"
	exit 0
fi

if [ "$1" == "log" ]; then

#删除上一次结果
rm -rf /var/log/upgrade_debug.log 

#开启日志总开关
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable 1

#开启日志开关
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.upgrade.Enable 1

#设置打印级别
cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.upgrade.Level 7

#创建调试日志
touch /var/log/upgrade_debug.log 

fi

if [ "$1" == "debug" ]; then

#获取u_config_conf信息
cat /fhconf/u_config_conf >> /var/log/upgrade_debug.log

#获取u_status_info信息
cat /var/u_status_info >> /var/log/upgrade_debug.log

#获取日志
cat /var/log/upgrade.log >> /var/log/upgrade_debug.log

fi

