#!/bin/sh

if [ -f "/fhrom/fhshell/fatcheck.sh" ];
then
	checkreult="`/fhrom/fhshell/fatcheck.sh 2>&1`"
	result="`echo "${checkreult}"|grep 'pass' `"
	if [ -n "${result}" ];then
		echo "check USB success"
		$1 -f $2 &
	else
		echo "check USB fail!!" 
	fi
else
	echo "no usb check srcipt,start ushare by default"
	$1 -f $2 &
fi

