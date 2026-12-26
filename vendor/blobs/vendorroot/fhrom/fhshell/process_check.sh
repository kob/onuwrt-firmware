#!/bin/sh

export PATH=/fhrom/fhshell:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin
export LD_LIBRARY_PATH=/lib:/usr/lib:/fhrom/lib:/usr/lib/glib-2.0

hgcsip_count=0
hgcmegaco_count=0
gdecms_count=0
saf_count=0
oam_omci_count=0
mockacs_count=0

smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`

hgcsip_check()
{
	if [ -f /var/voip_0 ] || [ -f /var/voip_1 ]
	then
		
		PROC_ID=$sip_flag
		if [ "$PROC_ID" == "0" ] && [ -f /var/VOIP_RUN ] && ( [ -f /var/voip_0 ]  ||  [ -f /var/voip_1 ] ); then
			hgcsip_count=$((hgcsip_count+1))
			echo "hgcsip apprently not Exist,[${hgcsip_count}] at:`date`,Will Restart Auto."
			if test $hgcsip_count -ge 2
			then

				if [ -f /home/cli/voice/voip/kdeinitial ] 
				then
						/usr/bin/cli /home/cli/voice/voip/kdeinitial
				fi

				if [ -f /home/cli/voip/kdeinitial ] 
				then
						/usr/bin/cli /home/cli/voip/kdeinitial
				fi

				sh /fhrom/fhshell/voice_init.sh start sip &
				hgcsip_count=0
			fi
		else
			hgcsip_count=0
					
		fi

	else
		hgcsip_count=0
	fi
}

hgcmegaco_check()
{
	if [ -f /var/voip_2 ]
	then
		PROC_ID=$h248_flag

		if [ "$PROC_ID" == "0" ] && [ -f /var/VOIP_RUN ] && [ -f /var/voip_2 ]; then
			PROC_ID_THREE=`pidof h248`
			hgcmegaco_count=$((hgcmegaco_count+1))
			echo "h248 apprently not Exist,[${hgcmegaco_count}] at:`date`,Will Restart Auto."
			if test $hgcmegaco_count -ge 2
			then

				if [ -f /home/cli/voice/voip/kdeinitial ] 
				then
						/usr/bin/cli /home/cli/voice/voip/kdeinitial
				fi

				if [ -f /home/cli/voip/kdeinitial ] 
				then
						/usr/bin/cli /home/cli/voip/kdeinitial
				fi

				sh /fhrom/fhshell/voice_init.sh start h248 &
				hgcmegaco_count=0
			fi
		else
			hgcmegaco_count=0
		fi
	else
		hgcmegaco_count=0
	fi
}


mockacs_check()
{
	BIN_MOCKACS="/fhrom/bin/mockacs"
	if [ -f "$BIN_MOCKACS" ]
	then
		echo "$BIN_MOCKACS exists.run now..." >> /var/process.log
		$BIN_MOCKACS &
	fi
}

tr069_check()
{
	PROC_ID=$tr069_flag

	if [ "$PROC_ID" == "0" ]
	then
		echo "tr069 not exist" >> /var/process.log
#		/fhrom/bin/tr069 -F /fhconf/ -M 1 -L 5 -S 2000 -X 1 >/dev/null 2>&1 &
		/fhrom/bin/tr069 -d /fhconf/ >/dev/null 2>&1 &	
		
		mockacs_count=0
	else
		#echo "tr069 is running" > /var/process.log
		if test $mockacs_count -ge 120
		then											
			mockacs_check
			mockacs_count=0
		else
			mockacs_count=$((mockacs_count+1))
		fi
	fi
	
	
}


wifi_check()
{
	file="/fhdata/factorymodeflag"
	if [ -f "$file" ]
	then
		echo "$file found."
	else
		PROC_ID=$wifi_flag
		if [ "$PROC_ID" == "0" ]
		then
			echo "wifimgr not exist" >> /var/process.log
			/fhrom/bin/wifimgr >/dev/null 2>&1 &
		fi
	fi
}

# [xg040 2026-12-22] 本机只有 mtd0~mtd5; 原厂 saf service 引用的 mtdblock6/7/8 等
# 不存在时会反复探测并刷日志。按设备实际存在的块设备做保护, 其它机型行为不变。
saf_service_guarded()
{
	for _sn in "$@"; do
		[ -e "/dev/mtdblock$_sn" ] || return 0
	done
	command -v saf >/dev/null 2>&1 || return 0
	saf service "$@" &
}

daemon_check()
{
	PROC_ID=$dbusdaemon_flag
	#cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
	if [ "$PROC_ID" == "0" ]; then
		killall dbus-daemon
		killall gdecms
		ps | grep saf | grep -v grep | awk '{print $1}' | xargs kill -9
		#ps | grep dbuscheck | grep -v grep | awk '{print $1}' | xargs kill -9
		echo "dbuscheck_pid=$dbuscheck_pid"
		kill -9 $dbuscheck_pid
		rm -f /var/run/dbus.pid
		mkdir -m 0755 -p /var/lib/dbus
		mkdir -m 0755 -p /var/run/dbus
		[ -x /usr/bin/dbus-uuidgen ] && /usr/bin/dbus-uuidgen --ensure
		/usr/sbin/dbus-daemon --system
		sleep 2
		/fhrom/bin/gdecms &
		sleep 1
		if [ "$smart_switch" != "0" ]; then
			if [ "$cpu_type" == "EN7529CU" ] || [ "$cpu_type" == "EN7523GU" ] || [ "$cpu_type" == "EN7529CT" ] || [ "$cpu_type" == "EN7529" ] || [ "$cpu_type" == "FSL61167P" ] || [ "$cpu_type" == "FSL61167D" ] || [ "$cpu_type" == "FSL61168D" ];then
				kerver=`uname -r`
				if [ "$kerver" == "6.6.23" ]; then	
					saf_service_guarded 7 8 6
				else
					saf_service_guarded 11 12 10
				fi
			elif [ "$cpu_type" == "BCM68560" ] || [ "$cpu_type" == "HG5585F" ] || [ "$cpu_type" == "HG5582A" ]; then
				saf_service_guarded 11 12 10
			elif [[ "$cpu_type" == "HI5662*" ]] || [[ "$cpu_type" == "HI5682*" ]]; then
				saf_service_guarded 11 12 13
			else
				saf_service_guarded 6 7 5
			fi
		fi
		/fhrom/bin/dbuscheck &
	fi
}

gdecms_check()
{
	PROC_ID=$gdecms_flag
	DBUS_PROC=$dbusdaemon_flag
	
	if [ "$PROC_ID" == "0" ] && [ "$DBUS_PROC" == "1" ]; then
		if test $gdecms_count -ge 3
		then
			killall gdecms
			/fhrom/bin/gdecms &
			gdecms_count=0
			sleep 1
		else
			gdecms_count=$((gdecms_count+1))			
		fi
	else
		gdecms_count=0
	fi
}

dbus_check_check()
{
	PROC_ID=$dbuscheck_flag
	if [ "$PROC_ID" == "0" ]; then
		killall dbuscheck
		/fhrom/bin/dbuscheck &
	fi
}

qoe_check()
{
	if [ ! -e "/var/qoe_flag" ]
	then
		return
	else
		QOE_ID=$qoe_flag
		if [ ! -e "/var/qoe_file" ]
		then
			if [ "$QOE_ID" == "1" ]
			then
				killall -9 monitor.wan.bin
				cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CT-COM_Qoe.MonitorStatus Stop
			fi
			return
		fi
		
		if [ "$QOE_ID" == "0" ]
		then
			/tmp/monitor.wan.bin &
			cfg_cmd set InternetGatewayDevice.DeviceInfo.X_CT-COM_Qoe.MonitorStatus Runing
		fi
	fi
}

dns_check()
{
	PROC_ID=$dns_flag
	if [ "$PROC_ID" == "0" ]; then
		special_user=`cat /etc/passwd | grep ctuser`
		
		if [ "x$special_user" != "x" ]
			then
			# xg040: vendor dnsmasq start disabled -u ctuser &
			else
			# xg040: vendor dnsmasq start disabled -u root &
		fi
	fi
}

udhcpd_check()
{
	udhcpd_daemon_dir=/var/wancc/udhcpd_daemon

	cmd=`uci -c $udhcpd_daemon_dir get udhcpd_cmd_file.udhcpd_process_cmd.value`
	if [ -n "$cmd" ] && [ "$cmd" != "UCI_NULL" ]
	then
		 PROC_ID=$udhcpd_flag
		if [ "$PROC_ID" == "0" ]
		then
			$cmd &
		fi
	fi
}

udhcpc_check()
{
	udhcpc_daemon_dir=/var/wancc/udhcpc_daemon

	for file in $udhcpc_daemon_dir/*
	do
	if [ -f "$file" ];
	then
		temp_file=`echo $file | cut -d "/" -f 5`
		stack_id=`uci -c $udhcpc_daemon_dir get $temp_file.stack_id.value`
		PROC_UDHCPC_ID=`ps -w | grep udhcpc | grep -w $stack_id | grep -v grep | awk '{print $1}'`
		if [ -z "$PROC_UDHCPC_ID" ];
		then
			udhcpc_daemon_cmd=`uci -c $udhcpc_daemon_dir get $temp_file.udhcpc_daemon_cmd.value`
			$udhcpc_daemon_cmd &
		fi
	fi
	done
}

sysproxy_check()
{
	file="/fhrom/bin/sysproxy"
	if [ -x "$file" ]; then
		PROC_ID=$sysproxy_flag
		if [ "$PROC_ID" == "0" ]; then
			/fhrom/fhshell/sysproxy_init.sh &
		fi
	fi
}

oam_omci_check()
{
	# [2026-12-22] 无重启重注册护栏: onu-ctl 会短时 kill fhoam/fhomci 重拉,
	#   期间不能因 "no oam and omci" 计数到 2 就整机 reboot。
	#   文件内容是 onu-ctl 写入的 unix 时间戳, 超过 180s 自动失效。
	if [ -f /tmp/onu_reregister_active ]; then
		_rr_ts=$(cat /tmp/onu_reregister_active 2>/dev/null)
		case "$_rr_ts" in ''|*[!0-9]*) _rr_ts=0;; esac
		_rr_now=$(date +%s)
		if [ $((_rr_now - _rr_ts)) -lt 180 ]; then
			oam_omci_count=0
			return
		fi
	fi
	PROC_ID_FHOAM=$fhoam_flag
	PROC_ID_FHOMCI=$fhomci_flag
	if [ "$PROC_ID_FHOAM" == "0" ] && [ "$PROC_ID_FHOMCI" == "0" ]; then
		if test $oam_omci_count -ge 2
		then
			echo "no oam and omci $oam_omci_count, reboot"
			reboot
		else
			oam_omci_count=$((oam_omci_count+1))
			echo "no oam and omci $oam_omci_count"
		fi
	else
		oam_omci_count=0
	fi
}

subont_check()
{
    if [ -f /fhrom/bin/subont_manager ]; then
        PROC_ID=$subont_flag
        if [ "$PROC_ID" == "0" ]
        then
            echo "no subont_manager then reboot"
            reboot
        fi
     fi
}

web_check()
{
	 PROC_NGINX_ID=$nginx_flag
	if [ "$PROC_NGINX_ID" == "0" ]
	then
		echo "nginx not exist" >> /var/process.log
		/fhrom/fhshell/start_webserver.sh 'restart_nginx'
	fi

	PROC_WEBS_ID=$webs_flag
	if [ "$PROC_WEBS_ID" == "0" ]
	then
		echo "webs not exist" >> /var/process.log
		/fhrom/fhshell/start_webserver.sh 'restart_webs'
	fi

	PROC_THTTPD_ID=$thttpd_flag
	if [ "$PROC_THTTPD_ID" == "0" ]
	then
		echo "thttpd not exist" >> /var/process.log
		/fhrom/fhshell/start_webserver.sh 'restart_thttpd'
	fi
}

igmp_check()
{
	PROC_ID=$igmp_flag
	if [ "$PROC_ID" == "0" ]; then
		killall onu_igmpv3
		/fhrom/bin/onu_igmpv3 &
	fi
}

keysys_check()
{
	PROC_ID=$keysys_flag
	if [ "$PROC_ID" == "0" ]; then
			keysys &
	fi
}

#为防止channel被配置为enable&&限速为0情况出现，对TX方向 channel 0到channel 31进行disable
#为防止channel被配置为enable&&限速为0情况出现，对TX方向 channel 0到channel 31进行disable
#构造出问题场景命令如下：(cbs:disable byte fast,pbs:enable byte fast)
#1).qdmamgr_wan set general_tx_trtcm value  0 0 0
#2).qdmamgr_wan set general_tx_trtcm config 0 disable byte fast enable byte fast
oam_general_tx_trtcm16_check()
{
	for i in `seq 0 31`
		do
			#取cbs和pbs行的第二列，去掉最后一个字符逗号
			cbs_switch=`/userfs/bin/qdmamgr_wan get general_tx_trtcm $i | grep cbs | awk '{print $2}' | head -c -2`
			pbs_switch=`/userfs/bin/qdmamgr_wan get general_tx_trtcm $i | grep pbs | awk '{print $2}' | head -c -2`
			cbs_value=`/userfs/bin/qdmamgr_wan get general_tx_trtcm $i | grep cbs | awk '{print $14}'` 
			if [ "$cbs_switch" == "ENABLE" ] && [ "$cbs_value" == "0kbps" ]; then
				/userfs/bin/qdmamgr_wan set general_tx_trtcm config $i disable byte  fast $pbs_switch byte fast > dev/null
			fi
			pbs_value=`/userfs/bin/qdmamgr_wan get general_tx_trtcm $i | grep pbs | awk '{print $14}'`
			cbs_switch=`/userfs/bin/qdmamgr_wan get general_tx_trtcm $i | grep cbs | awk '{print $2}' | head -c -2`
			if [ "$pbs_switch" == "ENABLE" ] && [ "$pbs_value" == "0kbps" ]; then
				/userfs/bin/qdmamgr_wan set general_tx_trtcm config $i $cbs_switch byte  fast disable byte fast > dev/null
			fi
		done
}

sip_flag=0
h248_flag=0
dbusdaemon_flag=0
tr069_flag=0
wifi_flag=0
gdecms_flag=0
dbuscheck_flag=0
qoe_flag=0
dns_flag=0
udhcpd_flag=0
udhcpc_flag=0
sysproxy_flag=0
fhoam_flag=0
fhomci_flag=0
subont_flag=0
nginx_flag=0
webs_flag=0
thttpd_flag=0
igmp_flag=0
keysys_flag=0

comms='sip h248 dbus-daemon tr069 wifimgr gdecms dbuscheck monitor.wan.bin sysproxy fhoam fhomci subont_manager onu_igmpv3 keysys'

clean_flags()
{
	sip_flag=0
	h248_flag=0
	dbusdaemon_flag=0
	tr069_flag=0
	wifi_flag=0
	gdecms_flag=0
	dbuscheck_flag=0
	qoe_flag=0
	dns_flag=0
	udhcpd_flag=0
	udhcpc_flag=0
	sysproxy_flag=0
	fhoam_flag=0
	fhomci_flag=0
	subont_flag=0
	nginx_flag=0
	webs_flag=0
	thttpd_flag=0
	igmp_flag=0
	keysys_flag=0
	dbuscheck_pid=0
}
main()
{
	#根据硬件配置字判断设备是否带wifi
	wifi_output=0
	is_wifi_support=0
	support_easymesh=1
	checkreg_count=1
	mesh_ability=1
	cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
	wifi2_value=`uci -c /var get deviceinfo.wifi.value`
	wifi5_value=`uci -c /var get deviceinfo.wifi5.value`
	mesh_ability=`uci -c /fhrom/fhconf  get sysinfo_conf.supporteasymesh.value`


	#if uci -c /fhrom/fhconf  -q get sysinfo_conf.supporteasymesh > /dev/null; then 
	if wifi_output=$(uci -c /fhrom/fhconf  get sysinfo_conf.supporteasymesh 2>&1); then 
		echo "supporteasymesh is exist"
	else
		echo "supporteasymesh is not exist"
		mesh_ability=1
	fi
    if [ $wifi2_value -eq 1 ] || [ $wifi5_value -eq 1 ]; then
		is_wifi_support=1
	fi

	sleep 100
	while :
	do
		sleep 13
		##get pids for all userspace process
		for pid in /proc/[1-9]*; do
			line=
			line_t=
			[[ -e ${pid}/cmdline ]] && while IFS= read -d '' line_t; do line="${line} ${line_t}"; done < ${pid}/cmdline
			if [[ "${line}" == "" ]]; then
				continue
			fi
			set -- ${line}
			for comm in ${comms}; do
				if [[ "${1##*/}" == "*${comm}*" || "${2##*/}" == "*${comm}*" ]]; then
					#echo "do what you want for ${pid##*/} ${comm}"
					if [ "${comm}" == "dbus-daemon" ] && [ "$dbusdaemon_flag" == "0" ];then
						dbusdaemon_flag=1
					elif [ "${comm}" == "sip" ] && [ "$sip_flag" == "0" ];then
						sip_flag=1
					elif [ "${comm}" == "h248" ] && [ "$h248_flag" == "0" ];then
						h248_flag=1
					elif [ "${comm}" == "tr069" ] && [ "$tr069_flag" == "0" ];then
						tr069_flag=1
					elif [ "${comm}" == "wifimgr" ] && [ "$wifi_flag" == "0" ];then
						wifi_flag=1
					elif [ "${comm}" == "gdecms" ] && [ "$gdecms_flag" == "0" ];then
						gdecms_flag=1
					elif [ "${comm}" == "dbuscheck" ] && [ "$dbuscheck_flag" == "0" ];then
						dbuscheck_flag=1
						dbuscheck_pid=${pid##*/}
						#echo "do what you want for ${dbuscheck_pid}"
					elif [ "${comm}" == "monitor.wan.bin" ] && [ "$qoe_flag" == "0" ];then
						qoe_flag=1
					elif [ "${comm}" == "dnsmasq" ] && [ "$dns_flag" == "0" ];then
						dns_flag=1
					elif [ "${comm}" == "udhcpd" ] && [ "$udhcpd_flag" == "0" ];then
						udhcpd_flag=1
					elif [ "${comm}" == "sysproxy" ] && [ "$sysproxy_flag" == "0" ];then
						sysproxy_flag=1
					elif [ "${comm}" == "fhoam" ] && [ "$fhoam_flag" == "0" ];then
						fhoam_flag=1
					elif [ "${comm}" == "fhomci" ] && [ "$fhomci_flag" == "0" ];then
						fhomci_flag=1
					elif [ "${comm}" == "subont_manager" ] && [ "$subont_flag" == "0" ];then
						subont_flag=1
					elif [ "${comm}" == "nginx" ] && [ "$nginx_flag" == "0" ];then
						nginx_flag=1
					elif [ "${comm}" == "webs" ] && [ "$webs_flag" == "0" ];then
						webs_flag=1
					elif [ "${comm}" == "thttpd" ] && [ "$thttpd_flag" == "0" ];then
						thttpd_flag=1
					elif [ "${comm}" == "onu_igmpv3" ] && [ "$igmp_flag" == "0" ];then
						igmp_flag=1
					elif [ "${comm}" == "keysys" ] && [ "$keysys_flag" == "0" ];then
						keysys_flag=1
					fi
				fi
			done
			line=
		done
		##end get all process pid
		daemon_check
		tr069_check
        if [ $is_wifi_support -eq 1 ]; then
            wifi_check
        fi
		hgcsip_check
		hgcmegaco_check
		gdecms_check
		dbus_check_check
		qoe_check
		# dns_check disabled: OpenWrt dnsmasq/DHCP takes over (M2)
		# udhcpd_check disabled: OpenWrt dnsmasq/DHCP takes over (M2)
		udhcpc_check
		sysproxy_check
		oam_omci_check
		subont_check
		# web_check disabled (M3: 8080 web off)
		igmp_check
		keysys_check
		if [ "$cpu_type" == "EN7529" ] || [ "$cpu_type" == "EN7523" ] || [ "$cpu_type" == "EN7529CT" ] || [ "$cpu_type" == "MTK7529CT" ]; then
			#前5分钟内做做注册不上的检测13*23=299约等于300
			if [ $checkreg_count -le 23 ]; then
				#echo $checkreg_count
				oam_general_tx_trtcm16_check
				checkreg_count=$(($checkreg_count + 1))
			fi
		fi
		clean_flags
	done
}

main

