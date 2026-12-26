#!/bin/sh
# This script using fsck.fat to check mounts USB mass storage devices which its fat fs
#
# the error U check info like this:
#      Seek to 31453150720:Invalid argument
#      fsck.fat 3.0.27 (2014-11-12)
#
# the normal check info like this:
#     fsck.fat 3.0.27 (2014-11-12)
#     0x41: Dirty bit is set. Fs was not properly unmounted and some data may be corrupt.
#     Automatically removing dirty bit.
#     Leaving filesystem unchanged.
#     /dev/sda1: 4 files, 5/1913730 clusters
#

#echo "start check usb fs"
mountinfo="`mount|grep usb`"
#echo "mountinf[$mountinfo]"
if [ -n "$mountinfo" ];then
        devname="`mount|grep usb|awk -F " " '{print $1}'`"
        fstype="`mount|grep usb|awk -F " " '{print $5}'`"
        #echo "fstype=$fstype devname=$devname"
        if [ "$fstype"=="vfat" ];then
		checkinfo="`fsck.fat -n ${devname} 2>&1`"
		#echo "fsck checkinfo[$checkinfo]"

		result="`echo "${checkinfo}"|grep 'Seek to'|grep 'Invalid argument' `"
		#echo "result=$result"
		if [ -n "${result}" ];then
                	echo "check fat fs error"
                	echo "failed1"
		else
                	#fsck check,can't find error return msg, set pass
                	echo "pass1" 
		fi
        else
		#not fat fs, set pass
		echo "pass2"
        fi

else
        #can't find usb mount point, set failed
        echo "failed2"
fi
