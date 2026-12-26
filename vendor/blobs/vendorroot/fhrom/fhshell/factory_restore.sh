#!/bin/sh

rm -f /usr/local/*.log
rm -rf /usr/local/db/*
#rm -rf /usr/local/fh/logbak/*
#rm -rf /usr/local/fh/switch/*
#rm -f /usr/wrifh/mf/factory_mode

mount -o remount,rw /fhdata
rm -rf /fhdata/factorymodeflag
mount -o remount,ro /fhdata

if [ $1 -ne 0 ];
then
        rm -f /fhconf/register_config_ok
fi
sync
sleep 1

exit 0

