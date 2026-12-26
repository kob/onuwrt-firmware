#!/bin/sh
#------------------------------------------------------------------------------------------
# 
# File: framework_recover.sh
# Des:  use to upgrade the preconfiguration for intelligent, 
#       when make the preconfiguration packages, please contain this file 
#
# History:2022-02-15, shdu, create 
#------------------------------------------------------------------------------------------

function framework_recover() {
	BASE_CONF_PATH="/fhconf/"
	CT_APP_RESTORE=$BASE_CONF_PATH"app_preinstall_restore"
	if [[ $5 == 0 ]] || [[ $5 == 2 ]] ;then
		if [[ "$1" == "INTL" ]] && [[ $6 == 4 ]] && [[ "$2" == "CH_CT" ]] ;then
			echo "ubus call ctcapd.initd restore"
			ubus call ctcapd.initd restore
			echo "ctcapd intelligent OK"
			let framework=1
		fi
		if [ "$1" == "CM" ] ;then
			echo "run /etc/restore_java.sh"
			/etc/restore_java.sh
			echo "dst:[/osgi];src:[NULL]" >> /var/prerecord_check_file
			echo "osgi intelligent OK"
			let framework=1
		fi
		if [ "$1" == "CT" ] ;then
			smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
			if [ "$smart_switch" != "0" ]
			then
				if [ "$3" != "Temp" ]
				then
					dbus-send --system --print-reply --dest=com.ctc.saf1 /com/ctc/saf1 com.ctc.saf1.framework.Pause uint32:"10" >/dev/null 2>&1     # need get output and check
					touch $BASE_CONF_PATH"app_preinstall_restore"
					echo "dst:["$CT_APP_RESTORE"];src:[NULL]" >> /var/fhconf_prerecord_check_file
				fi
				echo "gdecms intelligent OK"
				let framework=1
			fi
		fi
	elif [ $5 == 1 ] ;then
		if [ "$1" == "CM" ] ;then
			echo "run /etc/restore_java.sh"
			/etc/restore_java.sh
			echo "dst:[/osgi];src:[NULL]" >> /var/prerecord_check_file
			echo "osgi intelligent OK"
			let framework=1
		elif [ "$1" == "CT" ] ;then
                        smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
                        if [ "$smart_switch" != "0" ]
                        then
                                if [ "$3" != "Temp" ]
                                then
                                        touch $BASE_CONF_PATH"app_preinstall_restore"
                                        echo "dst:["$CT_APP_RESTORE"];src:[NULL]" >> /var/fhconf_prerecord_check_file
                                fi
                                echo "gdecms intelligent OK"
                                let framework=1
                        fi
		else
			echo "No intelligent"
			let framework=0
		fi
	else
		if [ "$1" == "CM" ] ;then
			echo "run /etc/restore_java.sh"
			/etc/restore_java.sh
			echo "dst:[/osgi];src:[NULL]" >> /var/prerecord_check_file
			echo "osgi intelligent OK"
			let framework=1
		else
			echo "intelligent init failed"
			let framework=-1
		fi
	fi  
	return $framework
}
