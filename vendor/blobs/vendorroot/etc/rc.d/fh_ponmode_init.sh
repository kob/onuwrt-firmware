#! /bin/sh

#no factory modeflag
if [ ! -f /fhdata/factorymodeflag ]; then
	if [ ! -f /fhconf/apt_status ]; then
		if [ -f /fhrom/fhconf/apt_status ]; then
			cp -f /fhrom/fhconf/apt_status /fhconf/
		else
			touch /fhconf/apt_status
			uci -c /fhconf set apt_status.status=key
			uci -c /fhconf set apt_status.status.value="0"
			uci -c /fhconf set apt_status.status.encryflag=0
			
			uci -c /fhconf set apt_status.times=key
			uci -c /fhconf set apt_status.times.value="0"
			uci -c /fhconf set apt_status.times.encryflag=0
			uci -c /fhconf/ commit apt_status
		fi
	else
		APT_STATUS=`uci -c /fhconf get apt_status.status.value`
		APT_TIMES=`uci -c /fhconf get apt_status.times.value`
		APT_TIMES_IS_NUM=0
		if [ $APT_TIMES -ge 0 ] 2>/dev/null; then
			APT_TIMES_IS_NUM=1
		else
			APT_TIMES_IS_NUM=0
		fi		
		if ( [ $APT_STATUS -ne  0 ] && [ $APT_STATUS -ne 1 ] ) || [ $APT_TIMES_IS_NUM -eq 0 ]; then
			if [ -f /fhrom/fhconf/apt_status ]; then
				cp -f /fhrom/fhconf/apt_status /fhconf/
			else
				rm -f /fhconf/apt_status
				touch /fhconf/apt_status
				uci -c /fhconf set apt_status.status=key
				uci -c /fhconf set apt_status.status.value="0"
				uci -c /fhconf set apt_status.status.encryflag=0
				
				uci -c /fhconf set apt_status.times=key
				uci -c /fhconf set apt_status.times.value="0"
				uci -c /fhconf set apt_status.times.encryflag=0
				uci -c /fhconf/ commit apt_status
			fi			
		fi
		
		APT_STATUS=`uci -c /fhconf get apt_status.status.value`
		if [ $APT_STATUS -eq 1 ];then
			touch /var/noapt
		fi
		
		APT_TIMES=`uci -c /fhconf get apt_status.times.value`
		if [ $APT_TIMES -ge 50 ];then
			touch /var/noapt
		fi
	fi
fi


##bosa合一功能
PON_MODE=`uci -c /var get deviceinfo.pon_mode.value`
uci -c /var set deviceinfo.bosa_mode=key
uci -c /var set deviceinfo.bosa_mode.value=$PON_MODE
uci -c /var set deviceinfo.bosa_mode.encryflag=0
uci -c /var/ commit deviceinfo

if [ $PON_MODE -eq 6 ];then
	BOSA_MODE=`uci -q -c /fhconf get poninfo.pon_mode.value`
	##当BOSA_MODE没有取到时，根据factory_conf设置默认值
	if [ -z "$BOSA_MODE" ];then
		BOSA_MODE=`uci -q -c /fhdata get factory_conf.pon_mode.value`
		
		##当BOSA_MODE没有取到时，根据cpu_type设置默认值
		if [ -z "$BOSA_MODE" ];then
			CPU_TYPE=`uci -c /var get deviceinfo.cpu_type.value`
			if [ "$CPU_TYPE" == "Hi5682T" -o "$CPU_TYPE" == "BCM68560" ];then
				BOSA_MODE=4
			else
				BOSA_MODE=1
			fi	
		fi
		
	else
		##如果当前pon模式不在设备能力对应的pon模式范围内,默认1G写入GPON（1），10G写入XGPON（4）
		PON_MODE_DEFAULT=`uci -q -c /fhdata get factory_conf.pon_mode.value`
		if [ ! -z "$PON_MODE_DEFAULT" ]; then
			if [ "$PON_MODE_DEFAULT" -le 1 ]; then
				##1G
				if [ "$BOSA_MODE" -ne 1 -a "$BOSA_MODE" -ne 0 ]; then
					BOSA_MODE=1
				fi
			else
				##10G
				if [ "$BOSA_MODE" -ne 2 -a "$BOSA_MODE" -ne 4 ]; then
					BOSA_MODE=4
				fi
			fi
		fi
	fi
	uci -c /var set deviceinfo.pon_mode.value=$BOSA_MODE
	uci -c /var/ commit deviceinfo
fi
