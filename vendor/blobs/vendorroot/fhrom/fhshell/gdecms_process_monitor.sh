#!/bin/sh
#$1:Time
#$2:AppName
#$3:Type
#$4:value

ubus send "e8c_cpumem_info" '{"Time":'$1',"AppName":'$2',"Type":'$3',"Percent":'$4'}'

exit 0