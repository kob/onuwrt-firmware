#!/bin/sh

SECMGRLOGDIR=/var/log/secmgr_debug.log

if [ -z "$1" ]; then
	#参数错误
	exit 0
fi

if [ -f "/var/log/secmgr_debug.log" ]; then 
    rm -f $SECMGRLOGDIR
fi

enable_secmgr_log()
{
	date
	logmgr -m 1
	logmgr -n secmgr -l 7
	logmgr -n secmgr -e 1
}

disable_secmgr_log()
{
	logmgr -n secmgr -e 0
}

secmgr_loginfo()
{
	echo -e "\n\nshow secmgr log!\n" >> $SECMGRLOGDIR
	cat /var/log/secmgr.log >> $SECMGRLOGDIR
}

iptables_info()
{
	echo -e "iptable -nvL\n" >> $SECMGRLOGDIR
	iptables -nvL >> $SECMGRLOGDIR
	echo -e "\n\nip6tables -nvL\n" >> $SECMGRLOGDIR
	ip6tables -nvL >> $SECMGRLOGDIR
}

secmgr_xml_info()
{
	cfg_cmd showvalueall InternetGatewayDevice.X_FH_FireWall. 1 >> $SECMGRLOGDIR
}

doFunc()
{
	if [ "$1" = "all" ] || [ "$1" = "firewalld_log" ]; then
		enable_secmgr_log
		secmgr_loginfo
	fi

	if [ "$1" = "all" ] || [ "$1" = "iptables_rules" ]; then
		iptables_info
	fi

	if [ "$1" = "all" ] || [ "$1" = "xml_value" ]; then
		secmgr_xml_info
	fi

	if [ "$1" = "close" ]; then
		disable_secmgr_log
	fi

	if [ "$1" = "clear" ]; then
		rm -f $SECMGRLOGDIR
	fi
}

for arg in $*
do
	doFunc $arg
done





