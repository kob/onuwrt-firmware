#!/bin/sh
echo -e "Content-type: text/plain\n"

#FILENAME1=`ls /var/fiberweb_session/ | grep "session_"`
#if [ -z "$FILENAME1" ]; then
	#exit 0
#fi

#echo "REQUEST_METHOD $REQUEST_METHOD QUERY_STRING $QUERY_STRING" >> /www/a.log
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

/bin/sh ./refresh_session.cgi 2>/dev/null

PLUGINLOG="/tmp/plugin.log"
TEMPFILE="/var/smartapp.temp"
CMD="dbus-send --system --print-reply --dest=com.ctc.cloudclient1 /com/ctc/cloudclient1 com.ctc.cloudclient1.GetPlatformServers"
RET=`$CMD > ${TEMPFILE} 2>/dev/null`

smartNameStr1=`cat /var/smartapp.temp | grep "BSS" | sed -e 's/\"//g' | sed 's/}//g' | awk -F ',' '{print $1}'| awk -F 'Server' '{print $2}'`
smartNameStr2=`cat /var/smartapp.temp | grep "BSS" | sed -e "s/\"//g" | sed 's/}//g' | awk -F ',' '{print $2}' | awk -F 'Status' '{print $2}' | awk -F ':' '{print $2}'`
smartNameStr3=`cat /var/smartapp.temp | grep "BSS" | sed -e "s/\"//g" | sed 's/}//g' | awk -F ',' '{print $3}'| awk -F 'Server' '{print $2}'`
smartNameStr4=`cat /var/smartapp.temp | grep "BSS" | sed -e "s/\"//g" | sed 's/}//g' | awk -F ',' '{print $4}' | awk -F 'Status' '{print $2}' | awk -F ':' '{print $2}'`

smartNameStr1=${smartNameStr1:1}
smartNameStr3=${smartNameStr3:1}

echo "
{\"RETURN\":
  {\"success\": true},
   \"smartNameStr1\":\"$smartNameStr1\",
   \"smartNameStr2\":\"$smartNameStr2\",
   \"smartNameStr3\":\"$smartNameStr3\",
   \"smartNameStr4\":\"$smartNameStr4\"
}"
