#!/bin/sh

trap "" HUP INT QUIT TSTP

export LD_LIBRARY_PATH=/fhrom/lib:$LD_LIBRARY_PATH

PATH=/fhrom/bin:$PATH

#port=`ps | grep telnetd | grep -v grep | awk '{ print $NF }'`

lan_port=`ps | grep telnetd | grep "\-L" | awk -F "-L" '{ print $2 }' | awk '{print $1}' | awk 'NR==1{print}'`
wan_port=`ps | grep telnetd | grep "\-W" | awk -F "-W" '{ print $2 }' | awk '{print $1}' | awk 'NR==1{print}'`
port=`ps | grep telnetd | grep "\-p" | awk -F "-p" '{ print $2 }' | awk '{print $1}' | awk 'NR==1{print}'`

if [ -z "$port" ];then
	port=23
fi

if [ -z "$lan_port" ]\
	&& [ -n "$port" ]; then
	lan_port=$port
fi

if [ -z "$wan_port" ]\
	&& [ -n "$port" ]; then
	wan_port=$port
fi

if [ "$lan_port" = "$wan_port" ];then
	iptables -I INPUT -p tcp --dport $lan_port -j DROP 2>/dev/null

	sleep 60

	iptables -D INPUT -p tcp --dport $lan_port -j DROP 2>/dev/null
else
	iptables -I INPUT -i br0 -p tcp --dport $lan_port -j DROP 2>/dev/null
	iptables -I INPUT ! -i br0 -p tcp --dport $wan_port -j DROP 2>/dev/null

	sleep 60

	iptables -D INPUT -i br0 -p tcp --dport $lan_port -j DROP 2>/dev/null
	iptables -D INPUT ! -i br0 -p tcp --dport $wan_port -j DROP 2>/dev/null
fi

exit 0
