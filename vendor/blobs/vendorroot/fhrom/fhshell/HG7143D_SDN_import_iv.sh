#!/bin/sh

	SerialNumber=`uci -c /fhdata/ get factory_conf.SerialNumber.value`
	internetmac=`uci -c /fhdata/ get factory_conf.brmac.value`
	UserPasswd=`uci -c /fhdata/ get factory_conf.UserPasswd.value`
	if [ ! -d "/fhdata/secret" ]
	then
		mkdir -p /fhdata/secret
	fi
	echo SerialNumber is $SerialNumber
	echo internetmac is $internetmac
	echo UserPasswd is $UserPasswd
	ivStr="$SerialNumber"_"$internetmac"_"$UserPasswd"
	echo ivStr is $ivStr

	md5=`code-gen $ivStr`
	echo iv md5 is $md5
	iv-gen $md5
	sync
	secret $md5
	
	