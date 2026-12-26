#!/bin/sh

#import default configure from rom files to ovsdb


i=0
while [ $i -le 15 ]
do
        /fhrom/ovs/bin/ovs-vsctl show |grep true > /var/ovs_controller_connection
        echo "connecting controller"
        sleep 1
        if [ -s /var/ovs_controller_connection ];then
				/fhrom/fhshell/default_flows_conf.sh &
				echo "connected"
                break
        fi

        i=$((i + 1))
done
