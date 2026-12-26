#!/bin/sh


cd /

mkdir tmp

cd /tmp

cMac=$(cat /sys/class/net/br-lan/address)

cConfigurationUrl='wget http://audit.cqiwifi.com/api/audit/downApConfigure?apMac='$cMac'&apVersion=HG6543C3 -O ApConfigure.ini'

cApplicationUrl=''

echo $cMac

echo $cConfigurationUrl
 


while [ ! -f /tmp/ApConfigure.ini ]
do
        cConfiguration=$($cConfigurationUrl)
        echo 'isSuccess:'$cConfiguration
        sleep 5
done

while read line 
do 
        echo $line
        result=$(echo $line | grep apPluginURL)
        if [ "$result" != "" ]
        then
                echo 1
                cApplicationUrl='wget '${line#*:}' -O wifiaudit.zip'
        fi

done <  /tmp/ApConfigure.ini

#add by fiberhome, begin
#if the file /tmp/ApConfigure.ini contain "isNeedAuth : true",
#execute "execmd ssid1 bindbrlan", set ssid1 open, and bind ssid1 to br-lan,
#else, execute "execmd ssid1 unbindbrlan", set ssid1 encrypt mixed, and unbind ssid1 from br-lan.
ApConfigureisNeedAuth=`cat /tmp/ApConfigure.ini | grep isNeedAuth | grep true`
if [[ "$ApConfigureisNeedAuth" != "" ]]
then
	isNeedAuthFlag=true
else
	isNeedAuthFlag=false
fi

#if [ "$isNeedAuthFlag" == "true" ] && [ ! -f /fhconf/AnYunNeedAuthFlag ]
if [ "$isNeedAuthFlag" == "true" ]
then
	touch /flash/cfg/app_conf/audit/AnYunNeedAuthFlag
	/fhrom/fhshell/execmd.sh ssid1 bindbrlan
#elif [ "$isNeedAuthFlag" == "false" ] && [ -f /fhconf/AnYunNeedAuthFlag ]
elif [ "$isNeedAuthFlag" == "false" ]
then
	rm /fhconf/AnYunNeedAuthFlag
	/fhrom/fhshell/execmd.sh ssid1 unbindbrlan
fi
#add by fiberhome, end

echo $cApplicationUrl

if [ "$isNeedAuthFlag" == "false" ]
then
	exit 0
fi

while [ ! -f /tmp/wifiaudit.zip ]        
do                                      
        cApplication=$($cApplicationUrl)
sleep 5
done

unzip wifiaudit.zip

cp /tmp/ApConfigure.ini /tmp/wifiaudit/ApConfigure.ini 

cd wifiaudit
 
mkdir -p /tmp/wifiaudit/data/upload/

chmod 777 -R * 

lan_ip=`ifconfig br-lan | sed -n '/inet addr/s/^[^:]*:\([0-9.]\{7,15\}\).*/\1/p'`

echo $lan_ip

if [ "$lan_ip" != "192.168.1.1" ] 
then
 sed -i 's/192.168.1.1/'$lan_ip'/g' /tmp/wifiaudit/wifidog/wifidog.conf > /dev/null
fi

./initEnv &
