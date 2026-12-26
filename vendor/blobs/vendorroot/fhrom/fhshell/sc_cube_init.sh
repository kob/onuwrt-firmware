#!/bin/sh
# /init.d/cube

area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`
comd=`md5sum /opt/upt/apps/cube/commclient |awk '{print $1}'`
coms=`md5sum /usr/sbin/cube/commclient |awk '{print $1}'`

if [ "$area_code" = "Sichuan" ] 
then
	mkdir -p /opt/upt/apps/cube
	
	if [ ! -f /opt/upt/apps/cube/plug.conf ]; then
		cp -f /fhrom/bin/Plugin /opt/upt/apps/cube/.
		cp -f /fhrom/fhconf/plug.conf /opt/upt/apps/cube/.
		cp -f /fhrom/fhshell/server_check.sh /opt/upt/apps/cube/.
		cp -rf /usr/sbin/cube/* /opt/upt/apps/cube/.
	fi

	if [ "$comd" != "$coms" ]; then
		cp -f /usr/sbin/cube/commclient /opt/upt/apps/cube/.
	fi
	
	/opt/upt/apps/cube/Plugin -f /opt/upt/apps/cube/plug.conf &
	/opt/upt/apps/cube/server_check.sh &
	
	CUBE_AGENT="/opt/upt/apps/cube/commclient"	
	PROC_ID=`pidof commclient`

	if [ -x "$CUBE_AGENT" ]; then
		if [ -z "$PROC_ID" ]; then
			/opt/upt/apps/cube/commclient &
			echo "start cube agent"
		fi
	else
		echo "cube agent not exist"
	fi
fi


