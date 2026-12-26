#!/bin/sh
#------------------------------------------------------------------------------------------
# 
# File: pre_unipon_patch.sh
# Des:  use to upgrade the preconfiguration for mvl, 
#       when make the preconfiguration packages, please contain this file 
#
# History:2012-03-15, rcyu, create 
#------------------------------------------------------------------------------------------

# Inport & Exec the configuration file of fh_common.conf 
source  /fhrom/fhconf/fh_common_conf
source /fhrom/fhshell/framework_recover.sh

OPERATORS_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operators_code.value`
OPERATOR_NAME=`uci -c /fhdata/ get /fhdata/sysinfo_conf.operator_name.value`
AREA_CODE=`uci -c /fhdata/ get /fhdata/sysinfo_conf.area_code.value`
ONU_TYPE=`uci -c /var/ get /var/deviceinfo.onu_type.value`
TMP_PRE_DATA_PATH="/var/pre_unipon_patch/"                #/var/pre_unipon_patch/
BASE_PRE_DATA_PATH=$BASEFILE_PRECONF_PATH              	 #/fhdata/
BASE_CONF_PATH=$BASEFILE_FHCONF_PATH                     #/fhconf/
enter_num=$#
OPERATOR_NAME_AREA_CODE=$1
sys_val=$2

#files-list need to copy from /fhrom/preconfig/xxxx
arrayFhromPreFile="pre_usrconfig_conf
voice_digitmap_conf
tr069_control_conf
tr.conf
pre_attrconfig_conf
sysinfo_conf
precheck_prerepair_conf
default_speedtest.php
fi_json.config"

#dirs-list need to copy from /fhrom/preconfig/xxxx
arrayFhromPreDir="ca/"


# For userdata conf files.
pre_update_conf_file_userdata()
{    
	if [ $enter_num -eq 2 ]
	then
		if [ $FACTORY_MODE == "1" ]
		then
			/fhrom/fhshell/pre_update.sh $sys_val '1'
		else
			/fhrom/fhshell/pre_update.sh $sys_val '0'
		fi
	else
		if [ $FACTORY_MODE == "1" ]
		then
			/fhrom/fhshell/pre_update.sh '1'
		else
			/fhrom/fhshell/pre_update.sh '0'
		fi
	fi
	
}

#------------------------------------------------------------------------------------------
# CT
# Function: pre_clean_conf_file()
# DES:      delete old preconfiguration files into /fhdata/
# 
# History:2020-06-22, djyou, create 
#------------------------------------------------------------------------------------------
pre_clean_conf_file()
{
	for varrom in $arrayFhromPreFile
	do
		if [ -e $BASE_PRE_DATA_PATH$varrom ]
		then
			rm -rf $BASE_PRE_DATA_PATH$varrom
		fi
	done

	for vardir in $arrayFhromPreDir
	do
		if [ -d $BASE_PRE_DATA_PATH$vardir ]
		then
			rm -rf $BASE_PRE_DATA_PATH$vardir
		fi
	done
	
    sync
}

#------------------------------------------------------------------------------------------
# 
# Function: pre_recover_the_pre_configuration()
# DES:      copy the new preconfiguration files into /flash/data/
# 
# History:2012-03-15, rcyu, create 
#------------------------------------------------------------------------------------------
pre_recover_the_pre_configuration()
{

	#对比中cp_prerecord的第二个传参需要用源文件夹路径，TMP_PRE_DATA_PATH会被删除掉
	
	case $ONU_TYPE in
	[4-5])
		BASE_PRE_FILE="/fhrom/preconfig/FH_AP_${OPERATOR_NAME_AREA_CODE}/"
	;;
	*)
		BASE_PRE_FILE="/fhrom/preconfig/FH_HGU_${OPERATOR_NAME_AREA_CODE}/"
	esac
	
	echo "src is $BASE_PRE_FILE, des is $BASE_PRE_DATA_PATH"
    
	#sysinfo_conf 在preconfig_handler里面已经做了处理
	for varrom in $arrayFhromPreFile
	do
		if [ -e $TMP_PRE_DATA_PATH$varrom ]
		then
			cp -rfp $TMP_PRE_DATA_PATH$varrom     $BASE_PRE_DATA_PATH"."     # >/dev/null 2>&1
			cp_fhdata_prerecord $BASE_PRE_DATA_PATH$varrom $BASE_PRE_FILE$varrom
		fi
	done

	for vardir in $arrayFhromPreDir
	do
		if [ -d $TMP_PRE_DATA_PATH$vardir ] ; then
			cp -rfp $TMP_PRE_DATA_PATH$vardir            $BASE_PRE_DATA_PATH"."     # >/dev/null 2>&1
			cp_fhdata_prerecord $BASE_PRE_DATA_PATH$vardir $BASE_PRE_FILE$vardir
		fi
	done

    sync
	
}

# For cleaning the site.
pre_clean_up_the_site()
{
    rm -rf $TMP_PRE_DATA_PATH    # >/dev/null 2>&1 
}


#pre_recover_the_pre_ca()
#{
	# clean /fhdata/default_speedtest.php
#	if [ -d $BASE_PRE_DATA_PATH"ca" ] ; then
#       rm -rf $BASE_PRE_DATA_PATH"ca"    # >/dev/null 2>&1 
#	   rm_prerecord $BASE_PRE_DATA_PATH"ca"
#   fi
	
#	if [ -d $TMP_PRE_DATA_PATH"ca" ] ; then
#       cp -rf $TMP_PRE_DATA_PATH"ca"            $BASE_PRE_DATA_PATH"."     # >/dev/null 2>&1
#			if [ -d $BASE_PRE_DATA_PATH"ca" ] ; then
#				cp -rf $BASE_PRE_DATA_PATH"ca"      $BASE_CONF_PATH"."           # >/dev/null 2>&1	
#			fi
#	else
#		if [ -d $BASE_CONF_PATH"ca" ]; then
#			rm -rf $BASE_CONF_PATH"ca"    # >/dev/null 2>&1 
#			rm_prerecord $BASE_CONF_PATH"ca"
#		fi
#    fi
	
#	sync
#}


#####check list record begin#####

start_prerecord()
{
	echo "enter pre_update_conf_file_userdata"
	echo "" > /var/fhconf_prerecord_check_file
	echo "" > /var/fhdata_prerecord_check_file
	echo "" > /var/other_prerecord_check_file
}

###---1---creat and restore---###
touch_fhconf_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$1];src:[NULL]" >> /var/fhconf_prerecord_check_file
	fi
}

touch_fhdata_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$1];src:[NULL]" >> /var/fhdata_prerecord_check_file
	fi
}

###---2---else remove---###
rm_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[NULL];src:[$1]" >> /var/other_prerecord_check_file
	fi
}

###---3---copy and restore---###
cp_fhconf_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$1];src:[$2]" >> /var/fhconf_prerecord_check_file
	fi
}

cp_fhdata_prerecord()
{
	if [ $FACTORY_MODE == "1" ]
	then
		echo "dst:[$1];src:[$2]" >> /var/fhdata_prerecord_check_file
	fi
}

#####check list record end#####

#------------------------------------------------------------------------------------------
# 
# Function: pre_main()
# DES:      the entries of the preconfiguration modules upgrade shell.
# 
# History:2012-03-15, rcyu, create 
#------------------------------------------------------------------------------------------
pre_main()
{
    echo "this is preconf modules upgrade....."
    # Remout /data to be rw.
    #mount -o remount,rw /dev/mtdblock7 /data
    #mount -o remount,rw /
    #if [ "$OPERATORS_CODE" == "CM" ]; then
        #mount -o remount,rw /rom
    #else
        #mount -o remount,rw $BASE_PRE_DATA_PATH
    #fi
	
	FACTORY_MODE=0
	
    if [ -e "/fhdata/factorymodeflag" ]; then
        # 停止配置管理服务
        #pre_stop_cmi_service
		
		start_prerecord
		
		FACTORY_MODE=1
    fi

    if [ -e "/fhdata/factorymodeflag" ] || [ -e "/var/tmpfactorymode" ]; then
        #noreboot
        echo "factorymode no mount"
    fi
	
	pre_clean_conf_file

    pre_recover_the_pre_configuration
	
	pre_update_conf_file_userdata 
    
	#/etc/rc.d/fhconf_init.sh		###
	if [ $FACTORY_MODE == "1" ]
	then
		/fhrom/fhshell/fhconf_init.sh '1'
	else
		/fhrom/fhshell/fhconf_init.sh
	fi

    pre_clean_up_the_site
	
    if [ -e "/fhdata/factorymodeflag" ] || [ -e "/var/tmpfactorymode" ]; then
        #noreboot
        echo "factorymode no mount"
    fi
	
    sync

    #if [ -e "/fhdata/factorymodeflag" ]; then
		# 重新执行creat_fhsys_info.sh
		#/fhrom/fhshell/creat_fhsys_info.sh

        # 启动配置管理服务
    #   pre_start_cmi_service
    #fi

    sleep 2

    #if [ "$OPERATORS_CODE" == "CM" ]; then
	#update for cm 20180628,in factorymode not reboot for next testcase
	#if [ -e "/fhdata/factorymodeflag" ] || [ -e "/var/tmpfactorymode" ]; then
        #noreboot
	#	echo "factorymode noreboot"
	#else
	#	reboot
	#fi
    #fi
}

pre_main
