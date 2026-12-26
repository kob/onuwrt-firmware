#!/bin/sh

rm /var/telnet_cip_tmp 2>/dev/null
rm /var/telnet_disable* 2>/dev/null

telnetenable="$1"

[ -z "$telnetenable" ] && exit 0

	iptables -w -D CHAIN_SERVICE -i br0 -p tcp --dport 23 -j ACCEPT 2>/dev/null
	iptables -w -D CHAIN_SERVICE -i br0 -p tcp --dport 23 -j DROP 2>/dev/null
	
if [ "$telnetenable" = "off" ]
then    
	killall telnetd >/dev/null 2>&1
fi


if [ "$telnetenable" = "on" ]
then
	iptables -w -I CHAIN_SERVICE -i br0 -p tcp --dport 23 -j ACCEPT 2>/dev/null
	telnetd -L 23 -q 1440 >/dev/null 2>&1 
fi

exit 0