#!/bin/sh
#$1:AppName
#$2:Time
#$3:Reason

ubus send "sys_threshold_alarm" '{"key":'$1',"value":'$2'}'
exit 0