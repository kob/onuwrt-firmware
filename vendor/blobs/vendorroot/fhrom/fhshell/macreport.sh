#!/bin/sh

IP=$(cfg_cmd get InternetGatewayDevice.DeviceInfo.X_SXF_IpMacReport.ServerUrl | grep "value=" | cut -d '=' -f 2 2>/dev/null)
if [ -z "$IP" ]; then
	IP="1.1.1.3"	
fi

KEY=$(cfg_cmd get InternetGatewayDevice.DeviceInfo.X_SXF_IpMacReport.SharedKey  | grep "value=" | cut -d '=' -f 2 2>/dev/null)
if [ -z "$KEY" ]; then
	KEY="xinjiang_ctcc"	
fi

PORT=$(cfg_cmd get InternetGatewayDevice.DeviceInfo.X_SXF_IpMacReport.Port | grep "value=" | cut -d '=' -f 2 2>/dev/null)
if [ -z "$PORT" ]; then
	PORT="80"	
fi

Protocol=$(cfg_cmd get InternetGatewayDevice.DeviceInfo.X_SXF_IpMacReport.Protocol  | grep "value=" | cut -d '=' -f 2 2>/dev/null)
if [ -z "$Protocol" ]; then
	Protocol="http"	
fi

CHALLANGE="fiberhome"
CHALLANGE1="fiberhome"

post()
{
        local challange=$1
        local token=""
        local mactab=$2

        if [ "$challange" != "" ]; then
                echo "$KEY$challange" > /var/fh_mac_first
                /usr/bin/sha1sum /var/fh_mac_first > /var/fhmac_second
                token=$(cat /var/fhmac_second | awk '{print $1}')
                echo "token=$token" > /var/aaaa

        fi
		
        /fhrom/bin/wget -T 5 -q -O /var/fh_aaa  "$Protocol://$IP:$PORT/ipmac/report" --header="Content-Type: application/json" \
         --post-data "{ \"challange\": \"$challange\", \"token\": \"$token\", \"mac\": { $mactab } }"
}

touch /var/fh_aaa


while :
do

if [ ! -f "/var/xinj_newmac_bak" ]
then
	touch /var/xinj_newmac_bak
fi

#读取节点MinAddress，获取lan侧地址池最小地址
lastIPseg1=$(cfg_cmd get InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.MinAddress | grep "value=" | cut -d "=" -f 2 2>/dev/null)
lastIPseg1=$(echo $lastIPseg1 | awk -F "." '{print $4}')
#读取arp表，获取lan侧下挂设备mac
awk '{ if ($NF == "br0") { if ($4 != "00:00:00:00:00:00") { printf(""$1" \t "$4"\n")} } }' /proc/net/arp > /var/xinj_newmac
linec=$(awk 'END{print NR}' /var/xinj_newmac)
while :
do
	if [ $linec -gt 0 ]
	then
		linecontent=$(awk "NR==$linec{print}" /var/xinj_newmac)
		lastIPseg2=$(echo $linecontent | awk -F " " '{print $1}' | awk -F "." '{print $4}')
		linec=$((linec-1))
		if [ $lastIPseg1 -gt  $lastIPseg2 ] #比较ipv4 地址的最后一个字段
		then
			continue
		else
			echo $linecontent >> /var/xinj_newmac_bak
		fi
	else
		break
	fi
done

mv 	/var/xinj_newmac_bak /var/xinj_newmac
		

if [ ! -f "/var/xinj_oldmac" ]
then
	touch /var/xinj_oldmac
fi

#去重复
maclist=$(awk '{printf(""$2" \t")}' /var/xinj_oldmac)
for mac_n in ${maclist}
do
	sed -n "/$mac_n/p" /var/xinj_newmac > /var/xinj_mac_n
	linenum=$(awk 'END{print NR}' /var/xinj_mac_n)
	if [ ${linenum} -gt 1 ]
	then
		oldmacline=$(sed -n "/$mac_n/p" /var/xinj_oldmac | head -n 1)
		sed -n "/$oldmacline/!p" -i /var/xinj_newmac
	fi
done

mv /var/xinj_newmac /var/xinj_oldmac

arps=`awk '{ if (x) printf(","); printf("\"" $1 "\":\"" $2 "\""); x = 1 }' /var/xinj_oldmac`
output=`post $CHALLANGE $arps`
CHALLANGE=$(cat /var/fh_aaa | awk -F '"' '{print $6}')

if [ "x$challange" != "x" ]; then
    CHALLANGE1=$CHALLANGE
else
	  CHALLANGE=$CHALLANGE1
fi
		
sleep 15
done