#!/bin/bash

if [ $# != 2 ] ; then
	echo "usage: $0 [ori_dts_file] [new_dts_file]"
	exit 0
fi

DTS_FILE=$1
NEW_DTS_FILE=$2

if [ "$TCSUPPORT_CPU_ARMV8" != "" ]; then

	if [ "$NPU_TEST_CODE" != "" ] || [ "$TCSUPPORT_AUTOBENCH" != "" ];then
		if [ "$TCSUPPORT_CPU_ARMV8_64" != "" ];then
			echo "modify $DTS_FILE for NPU TEST_CODE or AUTOBENCH on arm64"
			SEDCMD="$SEDCMD -e 's/<0x0 0x84000000 0x0 0x100000>/<0x0 0x84000000 0x0 0xA00000>/'"
		else
			echo "modify $DTS_FILE for NPU TEST_CODE or AUTOBENCH on arm32"
			SEDCMD="$SEDCMD -e 's/<0x84000000 0x100000>/<0x84000000 0xA00000>/'"
		fi
		
		echo "sed $SEDCMD"
		gen="sed $SEDCMD $DTS_FILE"
		eval $gen > $NEW_DTS_FILE
		
	else
		echo "no need to modify dts file"
	fi
fi

