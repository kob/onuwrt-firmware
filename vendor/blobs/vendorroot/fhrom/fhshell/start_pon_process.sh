#！/bin/sh
ponmode=`uci -c /var get deviceinfo.pon_mode.value`

if [ -f /fhconf/register_config_ok ];then
cp /fhconf/register_config_ok /var/loid_info
fi

#ponmode = 7代表拔插式的上联模式，目前POL fttr主网关是这种情况，重启生效
if [ $ponmode = "7" ];then
    uplinkmode=`uci -c /var get deviceinfo.uplink_mode.value`
    if [ $uplinkmode = "0" -o $uplinkmode = "2"  -o $uplinkmode = "3" ];then
        /fhrom/bin/fhoam &
    elif [ $uplinkmode = "1" -o $uplinkmode = "4"  -o $uplinkmode = "5" ];then
        /fhrom/bin/fhomci &
    else
        #uplinkmode 6-10不需要启fhomci/fhoam,需要开启gpio54 来打开txpower
        kdrv_debug gpio write 54 0
    fi
elif [ $ponmode = "-1" ];then
	echo "LAN not need fhomci and fhoam" > /var/process.log
	return;
elif [ $ponmode = "0" -o $ponmode = "2"  -o $ponmode = "3" ];then
/fhrom/bin/fhoam &
else
/fhrom/bin/fhomci &
fi
