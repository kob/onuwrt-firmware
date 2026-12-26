#!/bin/sh
echo -e "Content-type: text/plain\n"

/bin/sh ./refresh_session.cgi 2>/dev/null

#echo "REQUEST_METHOD2 $REQUEST_METHOD QUERY_STRING2 $QUERY_STRING" >> /www/a.log
if [ "${REQUEST_METHOD}" == "GET" -a "x$QUERY_STRING" != "x" ]; then
	CONTENTSTRING=$(echo $QUERY_STRING | busybox tr '[a-z]' '[A-Z]') 
	gstr1=$(echo $CONTENTSTRING | grep "%3C")
	gstr2=$(echo $CONTENTSTRING | grep "%3E")
	gstr3=$(echo $CONTENTSTRING | grep "SCRIPT")
	gstr4=$(echo $CONTENTSTRING | grep "ALERT")
	gstr5=$(echo $CONTENTSTRING | grep "\`")
	gstr6=$(echo $CONTENTSTRING | grep "'")
	gstr7=$(echo $CONTENTSTRING | grep "%27")
	gstr8=$(echo $CONTENTSTRING | grep "+AND+")
	gstr9=$(echo $CONTENTSTRING | grep "+OR+")
	gstr10=$(echo $CONTENTSTRING | grep "\"")
	if [ -n "$gstr1" ] || [ -n "$gstr2" ] || [ -n "$gstr3" ] || [ -n "$gstr4" ] || [ -n "$gstr5" ] || [ -n "$gstr6" ] || [ -n "$gstr7" ] || [ -n "$gstr8" ] || [ -n "$gstr9" ] || [ -n "$gstr10" ]; then
		exit 0
	fi	  
fi

PLUGINLOG="/tmp/plugin.log"
TEMPFILE="/var/plugin.temp.web"
CMD="dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.List"
RET=`$CMD > ${TEMPFILE} 2>/dev/null`

PlugNum=`grep "dict entry" ${TEMPFILE} | wc -l`
PlugNameStr=""
PlugStatusStr=""
PlugVersionStr=""

i=1
while [ $i -le $PlugNum ]; do
	TempNumber=`expr $i \* 3`
	TempNumber=`expr $TempNumber - 1`
	
	PlugName=`grep "string" ${TEMPFILE} | sed -n "${TempNumber}p"  | awk '{print $2}' | sed -e "s/\"//g"`
	PlugNameStr="$PlugNameStr"`grep "string" ${TEMPFILE} | sed -n "${TempNumber}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	
	TempNumber=`expr $i \* 3`
	PlugVersionStr="$PlugVersionStr"`grep "string" ${TEMPFILE} | sed -n "${TempNumber}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	
	TempNumber=`grep -n "$PlugName" ${TEMPFILE} | awk '{print $1}' | sed -e "s/\://g"`
	TempNumber=`expr $TempNumber + 2`
	PlugStatusStr="$PlugStatusStr"`sed -n "${TempNumber}p" ${TEMPFILE}|grep "uint32" | awk '{print $2}' | sed -e "s/\"//g"`"&"
	#PlugStatusStr="$PlugStatusStr"`grep "uint32" ${TEMPFILE} | sed -n "${i}p"  | awk '{print $2}' | sed -e "s/\"//g"`"&"
	i=$((i+1))
done


if [ -f ${PLUGINLOG} ]; then
	while read line
	do
		if [ "$line" != "" ]; then
			PlugLogStr="${PlugLogStr}""${line}""&"
		fi
	done < ${PLUGINLOG}
fi

echo "{
\"PlugNum\": \"$PlugNum\",
\"PlugNameStr\": \"$PlugNameStr\",
\"PlugVersionStr\": \"$PlugVersionStr\",
\"PlugStatusStr\": \"$PlugStatusStr\",
\"PlugLogStr\": \"$PlugLogStr\"
}"
