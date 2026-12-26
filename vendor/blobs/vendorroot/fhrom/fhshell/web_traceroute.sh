#!/bin/sh

# /fhrom/fhshell/web_traceroute.sh [ipversion] [wanintf] [ipmode] [dslite_enable] [host]


ipversion="$1"
wanintf="$2"
ipmode="$3"
dsliteflag="$4"
host="$5"

if [ -z "$1" ] || [ -z "$2" ] || [ -z "$3" ] || [ -z "$4" ] || [ -z "$5" ]
then
	echo "$0 usage"
	echo "$0 [ipversion] [wanintf] [ipmode] [dslite_enable] [host]"
	exit 0
fi

webping_log="/var/webtraceroute_log"
date > $webping_log
echo $* >> $webping_log

wanintf_tmp=${wanintf//./_}
echo "wanintf_tmp is $wanintf_tmp" >> $webping_log
echo "wan ipmode is $ipmode" >> $webping_log
echo "wan dsliteflag is $dsliteflag" >> $webping_log

if [ "$1" == "4" ]
then
	if [ $dsliteflag -eq 1 ]\
		&& [ "$ipmode" == "2" ]; then
		/fhrom/bin/traceroute -i ip6tnl1 -u $wanintf_tmp -I -q 1 $host 2>&1
	else
	
		srcip=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."ip".value 2>/dev/null`
		echo "srcip is $srcip" >> $webping_log
		srcintf=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."intf".value 2>/dev/null`
		echo "srcintf is $srcintf" >> $webping_log

		if [ -n $srcip ] && [ -n $srcintf ] 
		then
			/fhrom/bin/traceroute -4 -k $ipmode -i $srcintf -s $srcip -u $wanintf_tmp -I -q 1 $host 2>&1
		else
			echo "v4 srcip get failed" >> $webping_log
		fi
	fi
elif [ "$1" == "6" ]
then
	srcip=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."ip6".value 2>/dev/null`
	echo "srcip is $srcip" >> $webping_log
	srcintf=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."intf".value 2>/dev/null`
	echo "srcintf is $srcintf" >> $webping_log
	newsrcip=$(echo "${srcip}" | cut -d '/' -f 1 2>&1)
	if [ -n $newsrcip ]
	then
		/fhrom/bin/traceroute -6 -k $ipmode -s $newsrcip -i $srcintf -u $wanintf_tmp -I -q 1 $host 2>&1
	else
		echo "v6 srcip get failed" >> $webping_log
	fi
	
fi

