#!/bin/sh

if [ -f "/var/klogd_enable" ]
then
	echo "start klogd"
	klogd &
fi
