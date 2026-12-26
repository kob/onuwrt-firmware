#!/bin/sh
#ÎÞ²ÎÊý

ubus send "sys_threshold_alarm" '{"MemControl":'$1',"value":'$2'}'

exit 0
