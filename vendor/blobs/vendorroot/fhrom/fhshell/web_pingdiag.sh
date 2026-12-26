#!/bin/sh

# /fhrom/fhshell/web_pingdiag.sh [ipversion] [wantype] [wanintf] [ipmode] [dslite_enable] [count] [host]

 
ipversion="$1"
wantype="$2"
wanintf="$3"
ipmode="$4"
dsliteflag="$5"
count="$6"
host="$7"


if [ -z "$1" ] || [ -z "$2" ] || [ -z "$3" ] || [ -z "$4" ] || [ -z "$5" ] || [ -z "$6" ] || [ -z "$7" ]
then
	echo "$0 usage"
	echo "$0 [ipversion] [wantype] [wanintf] [ipmode] [dslite_enable] [count] [host]"
	exit 0
fi

#电信要求诊断次数校验，需满足1-10，小于1设置为1，大于10设置为10
if [ $6 -gt 10 ]
then
	echo "The maximum number of ping is 10"
	count=10
elif [ $6 -lt 1 ]
then
	echo "The minimum number of ping is 1"
	count=1
fi


webping_log="/var/webping_log"
date > $webping_log
echo $* >> $webping_log

wanintf_tmp=${wanintf//./_}
echo "This is IPv$ipversion ping" >> $webping_log
echo "wanintf_tmp is $wanintf_tmp" >> $webping_log
echo "wan ipmode is $ipmode" >> $webping_log
echo "wan dsliteflag is $dsliteflag" >> $webping_log
echo "Ping $count times" >> $webping_log

#------------------------------------IPv4 Ping------------------------------------#
if [ "$1" == "4" ]
then
	if [ $dsliteflag -eq 1 ]\
		&& [ "$ipmode" == "2" ]; then
		#ping -c $count $host 2>&1
		/fhrom/bin/pingdiag -4 -k $ipmode -X $wantype -c $count -I ip6tnl1 -e ${wanintf_tmp} $host  2>&1
	else
		srcip=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."ip".value 2>/dev/null`
		echo "srcip is $srcip" >> $webping_log

		if [ -n $srcip ] && [ "$srcip" == "0.0.0.0" ]
		then
			srcip="NULL"
			echo "new srcip is $srcip" >> $webping_log
		fi

		if [ -n $srcip ]
		then
			/fhrom/bin/pingdiag -4 -k $ipmode -X $wantype -c $count -I $srcip -e ${wanintf_tmp} $host 2>&1
		else
			echo "v4 srcip get failed" >> $webping_log
		fi
	fi
#------------------------------------IPv6 Ping------------------------------------#	
elif [ "$1" == "6" ]
then
	srcip6_tmp=`uci -c /var/wanconf/ get "${wanintf_tmp}_wan_conf"."ip6".value 2>/dev/null`
	
	# remove the "/64" if exists
	srcip6=${srcip6_tmp%/*}
	echo "srcip6 is $srcip6" >> $webping_log

	if [ -n $srcip6 ]
	then
		/fhrom/bin/pingdiag -6 -k $ipmode -X $wantype -c $count -I $srcip6 -e ${wanintf_tmp} $host 2>&1
	else
		echo "v6 srcip get failed" >> $webping_log
	fi

fi


