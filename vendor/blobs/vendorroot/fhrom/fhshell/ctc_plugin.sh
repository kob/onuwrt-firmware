#!/bin/sh

property=$1;
plugininfo="/var/plugin_txt";
safpid=`pidof saf`
saf_count=0

if [ -z "$safpid" ]; then
	echo "saf is not start,please try again later"
	exit
fi


while [ ! -f "$plugininfo" ]; do
	/fhrom/fhshell/plugin.sh >/dev/null 2>&1 &
	usleep 500000
done

case "$property" in
    Framework1)
		saf info | grep Framework|grep 1: |awk '{print $3 $4}'
	;;    
	Framework2)
		saf info | grep Framework|grep 2: |awk '{print $3 $4}'
	;;    
	Framework_version)
		saf version |grep Revision |awk '{print $2}'
	;;
	Framework_active)
		saf info |grep active |awk '{print $3}'
	;;
	App_number)
		uci -c /var get plugin_txt.PlugNum.value
	;;
	App1)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $1}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $1}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $1}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App2)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $2}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $2}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $2}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App3)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $3}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $3}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $3};'`
		echo "$appname|$appverison|$appstatus"
	;;
	App4)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $4}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $4}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $4}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App5)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $5}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $5}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $5}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App6)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $6}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $6}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $6}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App7)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $7}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $7}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $7}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App8)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $8}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $8}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $8}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	App9)
		appname=`uci -c /var get plugin_txt.PlugNameStr.value |awk -F "&" '{print $9}'`;
		appverison=`uci -c /var get plugin_txt.PlugVersionStr.value |awk -F "&" '{print $9}'`;
		appstatus=`uci -c /var get plugin_txt.PlugStatusStr.value |awk -F "&" '{print $9}'`;
		echo "$appname|$appverison|$appstatus"
	;;
	*)
		echo "Please Input Right Property Here"
	;;
esac
