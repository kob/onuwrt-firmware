#!/bin/sh

FILE=/fhrom/fhconf/crontab_conf
DIR=/var/spool/cron/crontabs
CROND_FILE=$DIR/root

PROG=/usr/sbin/crond

mkdir -p $DIR

ln -sf $FILE $CROND_FILE

area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`

if [ $area_code = "Sichuan" ]; then
       $PROG -c $DIR 
fi


