#!/bin/sh

# you must redefine three environment variables
bak_file="/opt/upt/apps/cube/plug_bak"
program_file="/opt/upt/apps/cube/Plugin"
CONFFILE="-f /opt/upt/apps/cube/plug.conf"
# restart time: mim=15 (5 minutes: 5x60s/20s), max=90 (30 minutes: 30x60s/20s)
# default: 10minutes, restarttime=30
restarttime=30

FILENAME="/tmp/plugstatus"
download_file="/tmp/plug_download"

state_log_null=0
state_log_init=1
state_log_regist=2
state_log_login=3
state_log_update=4
state_log_forcequit=5
state_log_init_err=101
state_log_regist_err=102
state_log_login_err=103
state_log_update_err=104

state=0
counttime=0
countDay=0
restartDay=4320

read_line(){
	cat "${FILENAME}" | while read LINE
	do
		state1=$LINE
		return ${state1}
	done
}

judge_is_run(){
	count=`ps |grep Plugin|grep -v grep`
  	if [ "$?" != "0" ]; then
		echo ">>>>no plug,run it"
		killall -9 Plugin
		sleep 1
		counttime=0
		${program_file} ${CONFFILE} &
		sleep 1
	else
		echo ">>>plug is runing..."
	fi
}

check_to_restart(){
#	counttime=$[$counttime+1]
	counttime=$(($counttime+1))
#	echo $counttime
	if [ $counttime -gt ${restarttime} ]; then
		echo "[ running error restart plugin ......]"
		killall -9 Plugin
		sleep 1
		echo 000 > $FILENAME
		counttime=0
		${program_file} ${CONFFILE} &
		echo "Start Plugin..."
		sleep 15
	fi
}

restart_after_a_day(){
	countDay=$(($countDay+1))
	if [ $countDay -gt ${restartDay} ]; then
		echo "[ Restart plugin after day. ]"
		killall -9 Plugin
		sleep 1
		echo 000 > $FILENAME
		countDay=0
		${program_file} ${CONFFILE} &
		sleep 15
	fi
}

count=`ps | grep Plugin | grep -v grep`
if [ "$?" != "0" ]; then
	echo 000 > ${FILENAME}
	killall -9 Plugin
	sleep 1
	counttime=0
	${program_file} ${CONFFILE} &
	echo "Start Plugin..."
	sleep 15
fi

while true; do
	read_line
	state=$?

	if [ "${state}" = "${state_log_update}" ]; then
		echo 000 > ${FILENAME}
		sleep 1
		chmod 777 ${download_file}
		killall -9 Plugin
		
		sleep 1
		if [ -e ${bak_file} ]; then
			echo "[ Bak file exist. ]"
		else
			echo "[ Bak file not exist. First copy plugin to bak file... ]"
			cp -f ${program_file} ${bak_file}
			sleep 1
		fi
		
		echo "[ Update plugin, copy downloadfile to programfile. ]"
		cp -f ${download_file} ${program_file}
		sleep 1
		counttime=0
		${program_file} ${CONFFILE} &
		
		sleep 20
		read_line
		state=$?
		if [ "${state}" = "${state_log_login}" ]; then
#			killall -9 Plugin
			echo "[ Login down, copy programfile to backfile. ]"
#			sleep 1
			cp -f ${program_file} ${bak_file}
			sleep 1
#			echo 000 > ${FILENAME}
#			sleep 1
#			${program_file} ${CONFFILE} &
		else
			echo "[ Login failed, recover Plugin !!! ]"
			killall -9 Plugin
			sleep 1
			cp -f ${bak_file} ${program_file}
			sleep 1
			counttime=0
			${program_file} ${CONFFILE} &
		fi
	fi

	if [ "${state}" = "${state_log_forcequit}" ]; then
		echo "[ Force plugin quit !!! ]"
	else
		if [ "${state}" != "${state_log_login}" ]; then
			echo "[ Plugin offline !!! ]"
			check_to_restart
		fi
		
		judge_is_run
	fi

# a day restart
#	restart_after_a_day

	sleep 20
done

