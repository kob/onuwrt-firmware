#!/bin/sh

VOICELOGDIR=/var/log/voice_debug.log
touch $VOICELOGDIR

if [ -f /bin/tcpdump ] || [ -f /sbin/tcpdump ]
then
	TCPDUMPDIR=tcpdump
else
	TCPDUMPDIR=/var/tcpdump
fi

#VOICELOGEXITFLAG=false
maxsize=$((1024*1024*10))
voice_maxsize=$((1024*1024*10))
voice_time_count=0
voice_trace_flag=0
voice_tcpdump_flag=0
voice_largelog_flag=0
voice_polllog_flag=0

VOIPWAN=0
MASTERIP=0
POLL_TIME=10
USBDIR=/var/

echo VOIPWAN=$VOIPWAN TCPDUMPDIR=$TCPDUMPDIR
	
#语音日志级别调整到最高，所有模块都开日志
enbale_voicelog()
{
	date
	cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_SWITCH.Enable 1 	
	cfg_cmd set InternetGatewayDevice.DeviceInfo.X_FH_MODULE_LOG.X_FH_LOG_MANAGE.voice.Level 7
	cfg_cmd set InternetGatewayDevice.X_FH_VOICE.voice_public.LogModule ALL
}

#语音日志级别调整成正常
disbale_voicelog()
{ 	
	cfg_cmd set InternetGatewayDevice.X_FH_VOICE.voice_public.LogModule none
}

#获取语音所有节点值和通用信息
voice_info()
{	
	cfg_cmd showvalueall InternetGatewayDevice.Services.VoiceService.1. 1 >> $VOICELOGDIR
	cfg_cmd showvalueall InternetGatewayDevice.X_FH_VOICE. 1 >> $VOICELOGDIR

##show voice process status
	echo "----------------------------- sip info ----------------------------" >> $VOICELOGDIR
	ps | grep sip >> $VOICELOGDIR
	cat /proc/`pidof sip`/status >> $VOICELOGDIR
	awk '{print $1,$2,$14,$15 | "sort -r -n -k4";}' /proc/`pidof sip`/task/*/stat >> $VOICELOGDIR
	
	
	echo "----------------------------- h248 info ----------------------------" >> $VOICELOGDIR
	ps | grep h248 >> $VOICELOGDIR
	cat /proc/`pidof h248`/status >> $VOICELOGDIR
	awk '{print $1,$2,$14,$15 | "sort -r -n -k4";}' /proc/`pidof h248`/task/*/stat >> $VOICELOGDIR

}

#获取U盘路径
get_usbdir()
{
	USBDIR=`find /mnt/ -name "usb1*" |  head -n 1`
	resulttmp=`echo $USBDIR|grep usb1`
	echo resulttmp $resulttmp

	if [[ "$resulttmp" != "" ]]
	then
		echo "USBDIR is $USBDIR"
	else
		USBDIR=/var
		echo "not find USBDIR,change to /var/"
	fi	
}


#获取语音网卡名
get_interfacename()
{
	VOIPSERVICE="VOIP"
	for i in $( seq 1 8 )
	do 
		SERVICELIST=`cfg_cmd get InternetGatewayDevice.WANDevice.1.WANConnectionDevice.${i}.WANIPConnection.1.X_CT-COM_ServiceList`
		result=$(echo $SERVICELIST | grep "${VOIPSERVICE}")
		if [[ "$result" != "" ]]; then 
			tmp=`cfg_cmd get InternetGatewayDevice.WANDevice.1.WANConnectionDevice.${i}.X_FH_InterfaceName`
			VOIPWAN=${tmp##*=}
			break
		fi
	done
}


#进行tcpdump操作
voice_tcpdump_func()
{
	LOGSAVEDIR=$USBDIR/
	
	echo LOGSAVEDIR=$USBDIR TCPDUMPDIR=$TCPDUMPDIR  VOIPWAN=$VOIPWAN
	if [ "$VOIPWAN" == "0" ]; then
		echo "voipwan doesn't exsit!"
		return
	fi
	
	if [ -f ${LOGSAVEDIR}voice.pcap ]
	then
		VOICE_PCAP=`ls -l ${LOGSAVEDIR}voice.pcap  | awk '{print $5}'` 
		if [ ${VOICE_PCAP} -gt $maxsize ] 
		then
			killall tcpdump
			mv -f ${LOGSAVEDIR}voice.pcap ${LOGSAVEDIR}voice_bak.pcap
			$TCPDUMPDIR -i $VOIPWAN -vv  -w  ${LOGSAVEDIR}voice.pcap&
		fi	
	else
		killall tcpdump	
		$TCPDUMPDIR -i $VOIPWAN -vv  -w  ${LOGSAVEDIR}voice.pcap&	
	fi	
}

#将语音日志导入到优盘
voice_largelog_func()
{
	LOGSAVEDIR=$USBDIR/
	echo "LOGSAVEDIR=$USBDIR voice_maxsize=$voice_maxsize" 

	VOICE_LOG_SIZE=`ls -l ${LOGSAVEDIR}voicedebug.log  | awk '{print $5}'` 
	if [ ${VOICE_LOG_SIZE} -gt $voice_maxsize ]
	then
		cp -f ${LOGSAVEDIR}voicedebug.log ${LOGSAVEDIR}voicedebugbak.log
		cat /dev/null > ${LOGSAVEDIR}voicedebug.log 
	fi	

	tail -c 204800 /var/log/voice.log  >> ${LOGSAVEDIR}voicedebug.log
	cat /dev/null > /var/log/voice.log		
	
}

#轮询一些进程信息
voice_poll_func()
{
	echo "----------------------------- voice_poll_fun ----------------------------" >> $VOICELOGDIR
	free >> $VOICELOGDIR
	cat /proc/`pidof sip`/status >> $VOICELOGDIR
#	top -n 3 -d 1 >> $VOICELOGDIR	
}

voice_debug_func()
{
	if [ -f /var/voice_exit_flag ]; then
		sleep 2
		rm -f /var/voice_exit_flag
		exit
	fi
	
	enbale_voicelog
	voice_info
	get_usbdir

		
	count_tmp=0
	
	if [ "$VOIPWAN" == "0" ]; then
		get_interfacename
	fi
	
	echo VOIPWAN=$VOIPWAN TCPDUMPDIR=$TCPDUMPDIR
	
	if [ $voice_trace_flag -eq 1 ]; then
		insmod /lib/modules/pcmDump.ko
		echo "0 2 1 15 $MASTERIP 30000" > /proc/vdsp/debug/pcmdump		
	fi
	
	while true;	
	do
		sleep 1
		
		count_tmp=$(( ${voice_time_count}%60 ))
		if [ ${count_tmp} -eq 0 ]	
		then
				
			if [ $voice_tcpdump_flag -eq 1 ]; then
				voice_tcpdump_func 
			fi	
				
			if [ $voice_largelog_flag -eq 1 ]; then
				voice_largelog_func
			fi	
		fi


		count_tmp=$(( ${voice_time_count}%${POLL_TIME} ))		
		if [ ${count_tmp} -eq 0 ]	
		then
			if [ $voice_polllog_flag -eq 1 ]; then
				voice_poll_func
			fi
		fi		

					
		if [ -f /var/voice_exit_flag ]; then
		    sleep 2
		    rm -f /var/voice_exit_flag
			exit
		fi
		voice_time_count=$((voice_time_count+1))		
	
		#echo count_tmp=$count_tmp
		
	done	
}


#获取入参值
get_func_flag()
{ 
	if [ "$1" = "tcpdump" ]; then
		voice_tcpdump_flag=1
		#if [ $2 -gt 4000 ]; then

		VOIPWAN=$2					
	fi

	if [ "$1" = "trace" ]; then
		voice_trace_flag=1
		MASTERIP=$2		
	fi
	
	if [ "$1" = "polllog" ]; then
		voice_polllog_flag=1
		POLL_TIME=$2
	fi	
	
	if [ "$1" = "largelog" ]; then
		voice_largelog_flag=1
		voice_maxsize=$((1024*1024*$2))
	fi	
}

#解析入参
get_func_params()
{
#	params_list="tcpdump_10,largelog_10"
	params1=$1
	params_name1=`echo $params1 | cut -d "_" -f1`	
	params_value1=`echo $params1 | cut -d "_" -f2`

	echo "get_func_flag" $params_name1 $params_value1 
	get_func_flag $params_name1 $params_value1

}


doFunc()
{
	if [ "$1" = "close" ]; then
		disbale_voicelog
		touch /var/voice_exit_flag
		voice_time_count=0
		voice_trace_flag=0
		voice_tcpdump_flag=0
		voice_largelog_flag=0
		voice_polllog_flag=0
		
		#关闭pcmdump
		echo "0 0 1 15 $MASTERIP 30000" > /proc/vdsp/debug/pcmdump
		killall tcpdump
		killall tail
		get_usbdir	
		cp -f /var/log/voice.log $USBDIR/voicedebug.log
	elif [ "$1" = "clear" ]; then
		touch /var/voice_exit_flag
		get_usbdir
		rm -f $VOICELOGDIR
		rm -f $USBDIR/voicedebug.log
		rm -f $USBDIR/voicedebugbak.log
		rm -f $USBDIR/voice.pcap 
		rm -f $USBDIR/voice_bak.pcap	
		echo "0 0 1 15 $MASTERIP 30000" > /proc/vdsp/debug/pcmdump
		killall tcpdump
		killall tail

	else
		get_func_params $1
	fi
}

for arg in $*
do
  doFunc $arg
done

voice_debug_func



