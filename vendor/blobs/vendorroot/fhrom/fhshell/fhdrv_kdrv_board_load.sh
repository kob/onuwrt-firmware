#!/bin/sh



# define
module="fhdrv_kdrv_board.ko"
device="fhdrv_kdrv_board"


# insmod
if [ ! -d /sys/module/$device ]
then
    insmod /fhrom/lib/$module $* || exit 1
fi


# remove stale nodes
rm -f /dev/$device


# lookup
major=`cat /proc/devices | awk "\\$2==\"$device\" {print \\$1}"`


#mknod
mknod /dev/$device c $major 0

/fhrom/fhshell/fhdrv_kdrv_fs_watcher.sh
