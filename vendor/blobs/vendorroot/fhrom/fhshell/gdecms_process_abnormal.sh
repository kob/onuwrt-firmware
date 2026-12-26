#!/bin/sh
#$1:AppName
#$2:Time
#$3:Reason

ubus send "process_info" '{"AppName":'$1',"Time":'$2',"Reason":'$3',"Logs":'$4'}'
exit 0