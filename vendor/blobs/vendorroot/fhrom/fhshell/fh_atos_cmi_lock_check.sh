#!/bin/sh

TARGET_FILE=$1
LOG_FILE=$2
DATE=`date`
UPTIME=`uptime`

#获取消息发送端的信号量信息，用于排查消息发送卡住的问题
get_send_sem_status()
{	
	#获取ipcs的时间信息
	IPCS_TIME=`ipcs -t`	
	#获取最后一次操作sempore的进程的pid
	LAST_PID=`cfg_cmd ipcs`
	#获取系统进程列表信息
	PROCESS_LIST=`ps -T`

	echo -e "\n============= get_send_sem_status start =====================" >> $LOG_FILE

	echo "IPCS_TIME=[$IPCS_TIME]" >> $LOG_FILE
	echo "LAST_PID=[$LAST_PID]" >> $LOG_FILE
	echo "PROCESS_LIST=[$PROCESS_LIST]" >> $LOG_FILE
	
	echo -e "============= get_send_sem_status end =====================\n" >> $LOG_FILE
}

get_pinfo_by_file()
{	
	PROCESS_INFO_LIST=`busybox lsof |grep $TARGET_FILE`
	PID_LIST=`busybox lsof |grep $TARGET_FILE | busybox awk -F ' ' '{print $1}'`
	
	echo -e "\n============= start =====================" >> $LOG_FILE
	echo "DATE=$DATE" >> $LOG_FILE
	echo "UPTIME=$UPTIME" >> $LOG_FILE
	echo "TARGET_FILE=$TARGET_FILE" >> $LOG_FILE
	if [ -z "$PROCESS_INFO_LIST" ]
	then		
		echo "PROCESS_INFO_LIST is empty" >> $LOG_FILE
	else		
		echo $PROCESS_INFO_LIST >> $LOG_FILE
		for pid in $PID_LIST
		do
			FD_LIST=`find /proc/$pid/fd -type l|xargs ls -l |grep $TARGET_FILE|awk -F '/fd/' '{print $2}'|awk -F ' ' '{print $1}'`
			for fd in $FD_LIST
			do
				echo -e "\ncmdline=[" >> $LOG_FILE
				cat /proc/$pid/cmdline >> $LOG_FILE
				echo -e "\n]" >> $LOG_FILE
				echo "cat /proc/$pid/fdinfo/$fd" >> $LOG_FILE
				cat /proc/$pid/fdinfo/$fd >> $LOG_FILE
			done
		done
	fi
	
	echo -e "============= end =====================\n" >> $LOG_FILE
}

main()
{
	if [ -z "$TARGET_FILE" ]
	then
		TARGET_FILE="/tmp/InternetGatewayDevice/"
	fi
	
	if [ -z "$LOG_FILE" ]
	then
		LOG_FILE="/var/log/cmi_lock_check.log"
	fi
	
	get_pinfo_by_file

	get_send_sem_status
}

main 