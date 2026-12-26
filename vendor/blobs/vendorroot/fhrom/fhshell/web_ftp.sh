#!/bin/sh

#-------for cm_beijing
DIR=/var/appconf
FILE=web_ftp_conf
FILENAME=/var/appconf/web_ftp_conf
LOG=/var/web_ftp_log
WGET=/fhrom/bin/wget
#--------

if [ $1 -eq 0 ]
then	
	param="ProcID"
	procid=`uci -c $DIR get $FILE.$param.value`
	if [ -n "`ps | grep "$procid" | grep -v "grep"`" ]
	then
		echo "kill $procid"
		kill -9 $procid
	fi
else
	if [ -f $FILENAME ]
	then
		cfg_cmd setuci $FILENAME State "DOWNLOADING" 0 
		
		HOST=`uci -c $DIR get $FILE.Server.value`
		HOST_PORT=`uci -c $DIR get $FILE.Server_Port.value`
		REMOTE_PATH=`uci -c $DIR get $FILE.Downloadpath.value`
		ANONYMOUS=`uci -c $DIR get $FILE.Anonymouslogin.value`
		USERNAME=`uci -c $DIR get $FILE.Username.value`
		PASSWORD=`cfg_cmd getuci /var/appconf/web_ftp_conf Password 256 | grep value= | cut -d = -f 2`
		LOCAL_PATH=`uci -c $DIR get $FILE.LocalPath.value`
		LOCAL_DIR=`dirname ${LOCAL_PATH}`
		FTP_URI=${HOST}:${HOST_PORT}/${REMOTE_PATH}

		# create save directory, if it not existed.
		if [ ! -d ${LOCAL_DIR} ]; then
			mkdir -p ${LOCAL_DIR}

			if [ $? ! -eq 0 ]; then
				cfg_cmd setuci $FILENAME State "NONEXISTENT_DIR_ERROR" 0
				exit 1;
			fi
		fi

		# Start download
		if [ ${ANONYMOUS} -eq 1 ]; then
			${WGET} -O ${LOCAL_PATH} ${FTP_URI} -d 1 >$LOG 2>&1 &
		else
			${WGET} -O ${LOCAL_PATH} ${FTP_URI} --ftp-user=${USERNAME} --ftp-password=${PASSWORD} -d 1 >$LOG 2>&1 &
		fi

		param="ProcID"
		procid=`ps | grep "${WGET} -O ${LOCAL_PATH} ${FTP_URI}" | grep -v "grep" |awk '{print $1}'`

		cfg_cmd setuci $FILENAME $param "$procid" 0 
		i=1
		while [ 1 ]
		do
			echo "i="$i""
			let i++
			sleep 1
			param="State"
			if [ -n "`cat $LOG | grep "Is a directory"`" ]
			then	
				echo "IS_DIR_ERROR"
				cfg_cmd setuci $FILENAME $param "IS_DIR_ERROR" 0
				break
			elif [ -n "`cat $LOG | grep "No such file or directory"`" ]
			then
				echo "NONEXISTENT_DIR_ERROR"
				cfg_cmd setuci $FILENAME $param "NONEXISTENT_DIR_ERROR" 0
				break	
			elif [ -n "`cat $LOG | grep "Name or service not known"`" ]
			then
				echo "SERVER_ERROR"
				cfg_cmd setuci $FILENAME $param "SERVER_ERROR" 0
				break
			elif [ -z "`cat $LOG | grep -i "connected"`" ]
			then
				echo "CONNECTING"
				cfg_cmd setuci $FILENAME $param "CONNECTING" 0
				continue
			elif [ -n "`cat $LOG | grep "Login incorrect"`" ]
			then
				echo "LOGIN_ERROR"
				cfg_cmd setuci $FILENAME $param "LOGIN_ERROR" 0
				break
			elif [ -n "`cat $LOG | grep -i "No such file"`" ]
			then
				echo "URL_ERROR"
				cfg_cmd setuci $FILENAME $param "URL_ERROR" 0
				break
			elif [ -n "`cat $LOG | grep -i "Transfer complete"`" ]
			then
				echo "COMPLETE"
				cfg_cmd setuci $FILENAME $param "COMPLETE" 0
				break
			elif [ -n "`cat $LOG | grep -i "Successfully transferred"`" ]
			then
				echo "COMPLETE"
				cfg_cmd setuci $FILENAME $param "COMPLETE" 0
				break	
			elif [ -n "`ps | grep "$procid" | grep -v "grep"`" ]
			then
				echo "DOWNLOADING"
				cfg_cmd setuci $FILENAME $param "DOWNLOADING" 0
				continue
			else
				echo "OTHER_ERROR"
				cfg_cmd setuci $FILENAME $param "OTHER_ERROR" 0
				brek
			fi
		done
		# if [ $i -eq 61 ]
		# then
		# 	echo "61"
		# 	cfg_cmd setuci $FILENAME $param "CONNECT_ERROR" 0
		# fi
		echo "done"
		if [ -n "`ps | grep "$procid" | grep -v "grep"`" ]
		then
			kill -9 $procid
		fi
	fi
fi

exit 0