#!/bin/sh

if [ ! -f "/tmp/app_preinstall_done" ]
then
	echo "app_preinstall_done not exist,exit"
	exit
fi

TEMPFILE="/var/plugin_dev"
CMD="dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.List"
RET=`$CMD > ${TEMPFILE} 2>/dev/null`

PlugNum=`grep "dict entry" ${TEMPFILE} | wc -l`
PlugNameStr=""
PlugVersionStr=""
PlugStatusStr=""
PlugUp=""

i=1
while [ $i -le $PlugNum ]; do
	TempNumber=`expr $i \* 3`
	TempNameNumber=`expr $TempNumber - 2`
	TempVerNumber=`expr $TempNumber`
	
	PlugNameStr="$PlugNameStr"`grep "string" ${TEMPFILE} | sed -n "${TempNameNumber}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	PlugVersionStr="$PlugVersionStr"`grep "string" ${TEMPFILE} | sed -n "${TempVerNumber}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	PlugStatusStr="$PlugStatusStr"`grep "uint32" ${TEMPFILE} | sed -n "${i}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	i=$((i+1))
done

PlugUp=`echo $PlugStatusStr | grep -o '1' | wc -l`

if [ $PlugNum == 0 ]
then
	echo "plugin not exist,exit"
	exit
fi

#echo -e "PlugNum=$PlugNum\nPlugUp=$PlugUp\nPlugNameStr=$PlugNameStr\nPlugStatusStr=$PlugStatusStr" > "/var/plugin.txt"
echo -e "config key 'PlugNum'\n\toption value '$PlugNum'\n\
config key 'PlugUp'\n\toption value '$PlugUp'\n\
config key 'PlugNameStr'\n\toption value '$PlugNameStr'\n\
config key 'PlugVersionStr'\n\toption value '$PlugVersionStr'\n\
config key 'PlugStatusStr'\n\toption value '$PlugStatusStr'" > "/var/plugin_txt"