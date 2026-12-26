#!/bin/sh


CHECKRECORD_FLAG=$1


cpfile_record()
{	
	if [ "$CHECKRECORD_FLAG" == "1" ]
	then
		echo "dst:[$2];src:[$1]" >> /var/fhconf_prerecord_check_file
	fi
}


##########################list=/fhconf_install, they must exist##############################
#log_disable:do not install, creat or config by parm, restore by other(creat by preconfig or restoredefault,or sync xml when logmanage start ), not here

#copy from templete
arrayFhromFile="attrconfig_conf
cfgmgr_restore_flag_conf
factory_reset_conf
fiberweb_conf
usrconfig_conf
factory_reboot
wifi_cli_conf
apt_status
baseinfo_conf
ping_response_whitelist_conf"

arrayFhromDir="gdecms/"

#copy from fhdata then templete
arrayFhdataFile="voice_digitmap_conf"

#file cannot del, but if not exist, cp from templete when not facmode
arrayFhromSpecFile="u_config_conf"

#dir cannot del, but if not exist, creat it when not facmode
arrayFhromSpecDir="fh_key_conf/
customize/"



##########################cp and recored##############################
########after restore, file must same to templete  
for varrom in $arrayFhromFile
do
	if [ ! -f "/fhconf/$varrom" ] && [ -f "/fhrom/fhconf/$varrom" ]
	then
		cp -fp "/fhrom/fhconf/$varrom" "/fhconf/$varrom"
	fi
	
	cpfile_record "/fhrom/fhconf/$varrom" "/fhconf/$varrom"
done

for vardir in $arrayFhromDir
do
	if [ ! -d "/fhconf/$vardir" ] && [ -d "/fhrom/fhconf/$vardir" ]
	then
		cp -rfp "/fhrom/fhconf/$vardir" "/fhconf/$vardir"
	fi
	
	cpfile_record "/fhrom/fhconf/$vardir" "/fhconf/$vardir"
done


#######after restore, file must same to fhdata(if exist), or same to templete
for vardata in $arrayFhdataFile
do
	if [ ! -f "/fhconf/$vardata" ]
	then
		if [ -f "/fhdata/$vardata" ]
		then
			cp -fp "/fhdata/$vardata" "/fhconf/$vardata"
		elif [ -f "/fhrom/fhconf/$vardata" ]
		then
			cp -fp "/fhrom/fhconf/$vardata" "/fhconf/$vardata"
		fi
	fi
	
	if [ -f "/fhdata/$vardata" ]
	then
		cpfile_record "/fhdata/$vardata" "/fhconf/$vardata"
	else
		cpfile_record "/fhrom/fhconf/$vardata" "/fhconf/$vardata"
	fi
done


#######file or dir cannot del, if it is not exist, restore when no need check
if [ "$CHECKRECORD_FLAG" != "1" ]
then
	#######file cannot del,cp
	for varspecfile in $arrayFhromSpecFile
	do
		if [ ! -f "/fhconf/$varspecfile" ]
		then
			if [ -f "/fhrom/fhconf/$varspecfile" ]
			then
				cp -fp "/fhrom/fhconf/$varspecfile" "/fhconf/$varspecfile"
			fi
		fi
	done

	#######dir cannot del, creat
	for varspecdir in $arrayFhromSpecDir
	do
		if [ ! -d "/fhconf/$varspecdir" ]
		then
			mkdir /fhconf/$varspecdir
			chmod 777 /fhconf/$varspecdir
		fi
	done
fi

sync
