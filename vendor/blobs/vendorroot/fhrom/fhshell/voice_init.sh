#!/bin/sh
#Program:call the shell use 2 parmas to start and stop the hgcsip/hgcmegaco. example:hgcsip_init.sh stop hgcsip
#	start: first kill hgcsip/hgcmegaco then start the hgcsip/hgcmegaco
#	stop:  kill the hgcsip/hgcmegaco
#Histrory:
#2013-2-2    lichh update

kill_count=0

voice_init_flag_remove()
{		
	rm -rf /var/voice_init_flag
	while [ -f /var/voice_init_flag ]
	do
		echo "voice_init.sh:remove_voice_init_flag failed,remove_again!" 
		rm -rf /var/voice_init_flag
		sleep 1
		if [ -f /var/voice_init_flag ]
		then		
			echo "voice_init.sh:remove_voice_init_flag success !!"  
			break
		
		fi	
	done			
}

voice_init_flag_create()
{
	while true;	
	do
		if [ -f /var/voice_init_flag ]
		then
			sleep 13
		else
			touch /var/voice_init_flag
			if [ -f /var/voice_init_flag ]
			then
				break
			else
				echo "voice_init.sh:create_voice_init_flag failed,create_again!" 
			fi				
		fi	
	done	
}

kill_voice_proc()
{
	PROC_SIP_ID=`pidof sip` 
	PROC_H248_ID=`pidof h248` 

	while [ "x$PROC_SIP_ID" != "x" ] || [ "x$PROC_H248_ID" != "x" ] 
	do
		killall sip
		killall h248

		sleep 3
		PROC_SIP_ID=`pidof sip`
		PROC_H248_ID=`pidof h248`
	
		if [ "x$PROC_SIP_ID" == "x" ] && [ "x$PROC_H248_ID" == "x" ]
		then
			break
		fi	
		
		kill_count=$((kill_count+1))
		if test $kill_count -ge 3	
		then
			echo "voice_init.sh killall_sip_h248" 
			killall -9 sip
			killall -9 h248
			break
		fi
	done
	rm -f /var/voip_start_sip
	rm -f  /var/voip_runing_flag
}
kill_proc()
{   
	PROC_ID=`pidof $1` 
	if [ -z "$PROC_ID" ]
	then    
		echo "there is no $1 process."     
		rm -f /var/switch_voip_proc_flag
		return
	else
		touch /var/kill_voip_proc_flag
		killall $1
		sleep 3
		count=0
		while [ "x$PROC_ID" != "x" ]
		do
			PROC_ID=`pidof $1`
			if [ "x$PROC_ID" == "x" ];
			then
				break
			else
				if test $count -ge 5
				then
					killall -9 $1
					count=0
					break
				fi
			fi
			
			killall $1	
			
			sleep 1
			count=$((count+1))
			PROC_ID=`pidof $1`
		done
		sleep 5
		rm -f /var/kill_voip_proc_flag
		rm -f /var/switch_voip_proc_flag
		rm -f /var/voip_start_sip
		rm -f /var/voip_runing_flag
	fi
}

VOICE_PROC="none"


#电信集采判断升级版本切换语音协议类型
voice_service_type=""
function get_softwareversion_type()
{
	SoftwareVersion=`uci -c /var get fhsys_info.SoftwareVersion.value`
	area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`
	operators_code=`uci -c /fhdata get sysinfo_conf.operators_code.value`

	if [ -f /fhconf/upgrade_success ] && [ "x$operators_code" == "xCT" ] && [ "x$area_code" == "xTrunk" ]
	then

		rm -rf /fhconf/upgrade_success			

		if [[ $SoftwareVersion == V*000 ]] || [ "x$SoftwareVersion" == "xV1.0.0" ]
		then
		  voice_service_type="0"
		elif [[ $SoftwareVersion == V*001 ]] || [ "x$SoftwareVersion" == "xV1.0.1" ]
		then
		  voice_service_type="1"	
		elif [[ $SoftwareVersion == V*002 ]] || [ "x$SoftwareVersion" == "xV1.0.2" ]
		then	
		  voice_service_type="2"
		else
			echo "can not match SoftwareVersion"		
		fi
		
		echo "SoftwareVersion=$SoftwareVersion , voice_service_type=$voice_service_type"

		cfg_cmd set_opt 1 InternetGatewayDevice.Services.VoiceService.1.VoiceProfile.1.X_CT-COM_ServerType $voice_service_type
	fi			
}

function check_pots_num()
{
	pots_num=`uci -c /var get deviceinfo.pots_num.value`

	if  [ $pots_num -lt 1 ]
	then	
		voice_service_type="novoice"
		echo "voice_init.sh pots_num is $pots_num, ignore start voice"

	fi
}

function get_voice_type()
{
	operators_code=`uci -c /fhdata get sysinfo_conf.operators_code.value`

	echo "get_voice_type params1 = $1, operators_code=$operators_code"

	if [ "x$1" == "xvoice" ]
	then 
	

		if [ "x$operators_code" == "xCT" ] 
		then
			ServerTypeTmp=X_CT-COM_ServerType						
		elif [ "x$operators_code" == "xCM" ] 
		then	
			ServerTypeTmp=X_CMCC_ServerType
		elif [ "x$operators_code" == "xCU" ] 
		then	
			ServerTypeTmp=X_CU_ServerType
		elif [ "x$operators_code" == "xINTL" ] 
		then	
			ServerTypeTmp=X_FH_ServerType				
		fi
		
		voice_service_type=$(cfg_cmd get InternetGatewayDevice.Services.VoiceService.1.VoiceProfile.1.$ServerTypeTmp | grep value | cut -d '=' -f 2)
			 
		get_softwareversion_type
		
		if [ "x$voice_service_type" == "x0" ] || [ "x$voice_service_type" == "xIMS-SIP" ]
		then	
			VOICE_PROC=sip
			touch /var/voip_0
		elif [ "x$voice_service_type" == "x1" ] || [ "x$voice_service_type" == "xSIP" ]
		then
			VOICE_PROC=sip
			touch /var/voip_1			
		elif [ "x$voice_service_type" == "x2" ]  || [ "x$voice_service_type" == "xH.248" ]
		then
			VOICE_PROC=h248
			touch /var/voip_2			
		fi	
		
		#VOICE_PROC=sip
	elif [ "x$1" == "xvoice_test" ]
	then

		VOICE_PROC=sip
		touch /var/voip_1	
		
	else			
		VOICE_PROC=$1	
	fi
	
	check_pots_num
	
	if [ "x$voice_service_type" == "xnovoice" ]
	then
		VOICE_PROC=novoice
	fi
	echo "VOICE_PROC_type = $VOICE_PROC"
	
}

start_proc()
{
	get_voice_type "$1"
	
	echo "voice proc type is $VOICE_PROC"

	while :
	do
		if [ -f /var/kill_voip_proc_flag ] || [ -f /var/switch_voip_proc_flag ] || [ -f /var/start_voip_proc_flag ] || [ -f /var/ko_insmod_flag ]
		then
			sleep 2
		else
			break
		fi
	done
	
	kill_voice_proc

	touch /var/start_voip_proc_flag

	if [ "x$VOICE_PROC" == "xsip" ] || [ "x$VOICE_PROC" == "xh248" ]
	then
		sh -c "$VOICE_PROC &" 
		touch /var/VOIP_RUN
	fi	
	
	rm /var/start_voip_proc_flag
}

sip_version()
{
	if [ -f /var/softversion ]
	then
		echo "hgcsip=hgcsip.R01.05.build24" >> /var/softversion
	else
		touch /var/softversion
		echo "hgcsip=hgcsip.R01.05.build24" >> /var/softversion
	fi
	chmod +x /var/softversion
}
h248_version()
{
	if [ -f /var/softversion ]
	then
		echo "hgcmegaco=hgcmegaco.R01.01.build01" >> /var/softversion
	else
		touch /var/softversion
		echo "hgcmegaco=hgcmegaco.R01.01.build01" >> /var/softversion
	fi
	chmod +x /var/softversion
}

#if parms are not 2 then exit
if [ $# -ne 2 ] ; then
	echo "arguments wrong!! exit"  
	exit 1
fi

case $1 in 
	"stop")	 
	kill_proc "$2"
	;;
	"start")
	voice_init_flag_create
	start_proc  "$2"
	voice_init_flag_remove
	;;
esac

case $2 in 
	"sip")		
	sip_version 
	;;
	"h248")
	h248_version  
	;;
esac
