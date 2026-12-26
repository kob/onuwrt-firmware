#!/bin/sh

source  /fhrom/fhconf/fh_common_conf
source /fhrom/fhshell/framework_recover.sh

OPERATORS_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operators_code.value`
OPERATOR_NAME=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operator_name.value`
AREA_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.area_code.value`
ONU_TYPE=`uci -c /var/ get /var/deviceinfo.onu_type.value`
CPU_TYPE=`uci -c /var/ get /var/deviceinfo.cpu_type.value`
SYS_SPEC=`uci -c /fhdata/ -q get /fhdata/sysinfo_conf.sys_spec.value`
BASE_CONF_PATH=$BASEFILE_FHCONF_PATH                     #/fhconf/
PRECONFIG_FILE="/var/preconfig.log"
enter_num=$#
TMP1=$1
TMP2=$2

mydate=$(date)
maxsize=$((1024*100))

pre_update_conf_file_userdata()
{
	result=$(echo "$CPU_TYPE"|grep "BCM")
	if [[ "$result" != "" ]];
	then
		echo "include bcm"
		find $BASE_CONF_PATH -path $BASE_CONF_PATH"fh_key_conf" -prune -o -path $BASE_CONF_PATH"data" -prune -o -path $BASE_CONF_PATH"u_config_conf" -prune -o -path $BASE_CONF_PATH"message_syslog" -prune -o -print | grep -xv $BASE_CONF_PATH |xargs rm -rf
		
		touch_fhconf_prerecord $BASE_CONF_PATH"fh_key_conf/"
		touch_fhconf_prerecord $BASE_CONF_PATH"data/"
		touch_fhconf_prerecord $BASE_CONF_PATH"u_config_conf"
	else
		echo "not bcm"
		find $BASE_CONF_PATH -path $BASE_CONF_PATH"fh_key_conf" -prune -o -path $BASE_CONF_PATH"u_config_conf" -prune -o -path $BASE_CONF_PATH"message_syslog" -prune -o -print | grep -xv $BASE_CONF_PATH | xargs rm -rf
		
		touch_fhconf_prerecord $BASE_CONF_PATH"fh_key_conf/"
		touch_fhconf_prerecord $BASE_CONF_PATH"u_config_conf"
	fi
	
	#删除系统日志文件专用命令，系统日志文件做了限制，rm命令无法删除
	logmgr -remove
	
	#清除备份配置分区的备份配置文件
	if [ -e "/fhbak/usrconfig_conf_bak" ]
	then
		rm -rf "/fhbak/usrconfig_conf_bak"
		rm_prerecord "/fhbak/usrconfig_conf_bak"
	fi
	
	if [ -e "/fhrom/fhconf/log_disable" ]
	then
		cp -fp /fhrom/fhconf/log_disable $BASE_CONF_PATH"log_disable"
		cpfile_record "/fhrom/fhconf/log_disable" "/fhconf/log_disable"
	else
		touch $BASE_CONF_PATH"log_disable"
		touch_fhconf_prerecord $BASE_CONF_PATH"log_disable"
	fi
	
	if [ "$OPERATORS_CODE" == "CT" ];then
		
		#if [ -e "/usr/local/ct/poninfo" ]
		#then
		#	rm -rf "/usr/local/ct/poninfo"
		#fi
		
		if [ -e "/opt/upt/apps/appfilter" ]
		then
			rm -rf "/opt/upt/apps/appfilter"
		fi
		rm_prerecord "/opt/upt/apps/appfilter"
		
		if [ -e "/opt/upt/apps/route_app" ]
		then
			rm -rf "/opt/upt/apps/route_app"
		fi
		rm_prerecord "/opt/upt/apps/route_app"
	fi
	
	if [ -e "/fhdata/factorymodeflag" ]
	then
		CHANCE_SYMBOL=1
	elif [ -e "/var/tmpfactorymode" ]
	then
		CHANCE_SYMBOL=2
	else
		CHANCE_SYMBOL=0
	fi
	
	if [ $enter_num -eq 2 ]
	then
		sys_spec=$TMP1
	else
		if [ $SYS_SPEC"x" == "x" ]
		then
			sys_spec=NULL
		else
			sys_spec=$SYS_SPEC
		fi
	fi
	
	
	#产测模式：0代表非产测；1代表产测模式；2代表抽检模式
	#sys_spec: NULL代表值为空
	
	framework_recover $OPERATORS_CODE $OPERATOR_NAME $AREA_CODE $sys_spec $CHANCE_SYMBOL $ONU_TYPE
	
	if [ $framework == 0 ]
	then
		echo "framework deal ok"
	else
		echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:pre_update.sh]:framework restore fail, return $framework" >> $PRECONFIG_FILE
		exit 1
	fi
	
    sync
	
}

smooth_upgrade_init_flag_file()
{
	if [ -f $SU_TOOL_BIN_PATH_SU_TOOL ] ; then
		echo "su_tool --init"
    	$SU_TOOL_BIN_PATH_SU_TOOL --init
		
		if [ ! -f $BASE_CONF_PATH"status_version_flag" ]
		then
			echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:pre_update.sh]:smooth upgrade init fail!" >> $PRECONFIG_FILE
			exit 1
		fi
		
    	touch_fhconf_prerecord $BASE_CONF_PATH"status_version_flag"
	fi
}

touch_fhconf_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$1];src:[NULL]" >> /var/fhconf_prerecord_check_file
	fi
}

rm_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[NULL];src:[$1]" >> /var/other_prerecord_check_file
	fi
}

cpfile_record()
{	
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$2];src:[$1]" >> /var/fhconf_prerecord_check_file
	fi
}

main()
{
	if [ -f $PRECONFIG_FILE ]
	then
		filesize=`ls -l $PRECONFIG_FILE | awk '{ print $5 }'`
		if [ $filesize -gt $maxsize ]  
		then
			rm -rf $PRECONFIG_FILE
		fi
	fi
	
	FACTORY_MODE=0
	
	if [ $enter_num -eq 1 ]
	then
		FACTORY_MODE=$TMP1
	fi
	
	if [ $enter_num -eq 2 ]
	then
		FACTORY_MODE=$TMP2
	fi
	
	pre_update_conf_file_userdata
	
	smooth_upgrade_init_flag_file
}

main
