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

#创建一个标志, 防止快速重入；（lancc可能瞬间调用两次）
if [ -f /var/macquickreport_run_pid ]; then
	exit -1
else
	touch /var/macquickreport_run_pid
fi

macquickreportlog="/var/macquickreport.log"
date > $macquickreportlog

post()
{
        local challange=$1
        local token=""
        local mactab=$2

        if [ "$challange" != "" ]; then
                echo "$KEY$challange" > /var/fh_mac_first1
                /usr/bin/sha1sum /var/fh_mac_first1 > /var/fhmac_second1
                token=$(cat /var/fhmac_second1 | awk '{print $1}')

        fi
        /fhrom/bin/wget -T 5 -q -O /var/fh_outfile_result  "$Protocol://$IP:$Port/ipmac/report" --header="Content-Type: application/json" \
         --post-data "{ \"challange\": \"$challange\", \"token\": \"$token\", \"mac\": { $mactab } }"
}

if [ -f /var/fh_outfile_result ]; then
	sleep 0
else
	touch /var/fh_outfile_result
fi


if [ ! -f "/var/xinj_newmac_tmp" ]
then
	touch /var/xinj_newmac_tmp
fi

lastIPseg1=$(cfg_cmd get InternetGatewayDevice.LANDevice.1.LANHostConfigManagement.MinAddress | grep "value=" | cut -d "=" -f 2 2>/dev/null)
echo "lastIPseg1: ${lastIPseg1}" >> $macquickreportlog

lastIPseg1=$(echo $lastIPseg1 | awk -F "." '{print $4}')
echo "lastIPseg1 last session: ${lastIPseg1}" >> $macquickreportlog

sleep 2 #sleep 2s，不然arp表中没有新上线设备；

awk '{ if ($NF == "br0") { if ($4 != "00:00:00:00:00:00") { printf(""$1" \t "$4"\n")} } }' /proc/net/arp > /var/xinj_newmac1
echo "/var/xinj_newmac1" >> $macquickreportlog
echo `cat /var/xinj_newmac1` >> $macquickreportlog

linec=$(awk 'END{print NR}' /var/xinj_newmac1)
echo "linecount : ${linec} " >> $macquickreportlog

while :
do
	if [ $linec -gt 0 ]
	then
		linecontent=$(awk "NR==$linec{print}" /var/xinj_newmac1)
		lastIPseg2=$(echo $linecontent | awk -F " " '{print $1}' | awk -F "." '{print $4}')
		linec=$((linec-1))
		if [ $lastIPseg1 -gt  $lastIPseg2 ]
		then
			continue
		else
			echo $linecontent >> /var/xinj_newmac_tmp
		fi
	else
		break
	fi
done

mv 	/var/xinj_newmac_tmp /var/xinj_newmac1
echo "-------------------------------------------" >> $macquickreportlog
echo "/var/xinj_newmac1 " >> $macquickreportlog
echo `cat /var/xinj_newmac1` >> $macquickreportlog
		

if [ ! -f "/var/xinj_oldmac1" ]
then
	touch /var/xinj_oldmac1
fi

echo "/var/xinj_oldmac1 " >> $macquickreportlog
echo `cat /var/xinj_oldmac1` >> $macquickreportlog

maclist=$(awk '{printf(""$2" \t")}' /var/xinj_oldmac1)
echo "maclist ${maclist} " >> $macquickreportlog

for mac_n in ${maclist}
do
	sed -n "/$mac_n/p" /var/xinj_newmac1 > /var/xinj_mac_n1
	linenum=$(awk 'END{print NR}' /var/xinj_mac_n1)
	if [ ${linenum} -gt 1 ]
	then
		oldmacline=$(sed -n "/$mac_n/p" /var/xinj_oldmac1 | head -n 1)
		sed -n "/$oldmacline/!p" -i /var/xinj_newmac
	fi
done

mv /var/xinj_newmac1 /var/xinj_oldmac1
echo "-------------------------------------------" >> $macquickreportlog
echo "/var/xinj_oldmac1 " >> $macquickreportlog
echo `cat /var/xinj_oldmac1` >> $macquickreportlog

arps=`awk '{ if (x) printf(","); printf("\"" $1 "\":\"" $2 "\""); x = 1 }' /var/xinj_oldmac1`
echo "arps : ${arps} " >> $macquickreportlog

output=`post $CHALLANGE $arps`
echo "output : ${output}" >> $macquickreportlog

CHALLANGE=$(cat /var/fh_outfile_result | awk -F '"' '{print $6}')
echo "CHALLANGE : ${CHALLANGE}" >> $macquickreportlog

if [ "x$challange" != "x" ]; then
    CHALLANGE1=$CHALLANGE
else
	  CHALLANGE=$CHALLANGE1
fi

rm /var/macquickreport_run_pid
exit 0

		