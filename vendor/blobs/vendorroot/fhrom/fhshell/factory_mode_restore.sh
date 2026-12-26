#!/bin/sh

rm -f /usr/local/*.log
rm -rf /usr/local/db/*

if [ $1 -eq 0 ];
then
        rm -f /fhconf/register_config_ok
fi
sync
sleep 1

exit 0

