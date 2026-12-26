#!/bin/sh

#   sambaserver $1 is rule.
#	rule = 0 本地、远程均不开放
#	rule = 1 本地开放、远程不开放
#	rule = 2 本地关闭、远程开放
#	rule = 3 本地远程均开放
#  	rule = 4 配置黑名单
echo "the rule is $1"
iptables -t filter -L CHAIN_SERVICE > /dev/null  2>&1 
x="$?"
echo "Flushing Nat Tables CHAIN_SERVICE  $x(0-exist)..."
if [ $x -eq 0 ]     
then
	iptables -t filter -F CHAIN_SERVICE
else
	iptables -t filter -N CHAIN_SERVICE
	iptables -t filter -I INPUT -j CHAIN_SERVICE
fi
mode=$1
if [ "$1" == "4" ]; then
	mode=`cfg_cmd get InternetGatewayDevice.X_FIB_COM_SambaServiceManage.SambaEnable | grep success | cut -d "=" -f 2`
fi
if [ "$mode" == "0" ]; then
		iptables -A CHAIN_SERVICE -i br-lan -p tcp --dport 445 -j REJECT --reject-with tcp-reset 2>/dev/zero
        iptables -A CHAIN_SERVICE ! -i br-lan -p tcp --dport 445 -j REJECT --reject-with tcp-reset 2>/dev/zero
		
elif [ "$mode" = "1" ]; then
CNT=1
	while [ $CNT -le 6 ]
	do
		MAC_D=`getcfgx /var/black_smbmac.conf mac$CNT`
		if [ "x$MAC_D" != "xdisable" ];then
			iptables -I CHAIN_SERVICE -i br-lan -p tcp --dport 445 -m mac --mac-source  $MAC_D -j REJECT --reject-with tcp-reset  2>/dev/zero
        fi
		CNT=$(($CNT+1))
	done

		iptables -A CHAIN_SERVICE -i br-lan -p tcp --dport 445 -j ACCEPT 2>/dev/zero
        iptables -A CHAIN_SERVICE ! -i br-lan -p tcp --dport 445   -j REJECT --reject-with tcp-reset 2>/dev/zero
		
elif [ "$mode" = "2" ]; then
		iptables -A CHAIN_SERVICE -i br-lan -p tcp --dport 445 -j REJECT --reject-with tcp-reset 2>/dev/zero
        iptables -A CHAIN_SERVICE ! -i br-lan -p tcp --dport 445 -j ACCEPT 2>/dev/zero

elif [ "$mode" = "3" ]; then
		iptables -A CHAIN_SERVICE -i br-lan -p tcp --dport 445 -j ACCEPT 2>/dev/zero
        iptables -A CHAIN_SERVICE ! -i br-lan -p tcp --dport 445 -j ACCEPT 2>/dev/zero
else
	echo "error !"
fi

exit 0