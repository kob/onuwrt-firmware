#!/bin/sh

cd /

echo enable > /var/fs_watcher_conf
diff /var/fs_watcher_conf /fhconf/fs_watcher_enable >/dev/null 2>/dev/null
if [ $? -ne 0 ]
then
	exit 0
fi


if [ -r /fhconf/fs_watcher_conf ]
then
	DIRS=`cat /fhconf/fs_watcher_conf`
else
	DIRS="/osgi /fhconf /fhdata /ctcap /opt/upt/apps /usr/local /opt/cu/apps"
fi




find $DIRS -type d > /var/fs_watcher_conf 2>/dev/null

/fhrom/bin/fhdrv_kdrv_fs_watcher /var/fs_watcher_conf
