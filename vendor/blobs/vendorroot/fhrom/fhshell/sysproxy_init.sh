#!/bin/sh
#sysproxy start

file="/fhrom/bin/sysproxy"

if [ -x "$file" ]
then
	echo "ty4 sysproxy start！"
	/fhrom/bin/sysproxy &
else
	echo "no ty4 sysproxy not find！"
fi



