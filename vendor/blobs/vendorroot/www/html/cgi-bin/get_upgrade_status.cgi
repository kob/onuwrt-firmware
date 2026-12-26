#!/bin/sh
echo -e "Content-type: text/plain; charset=utf-8\n\n"

UPDATEINFOFILE="/var/u_status_info"

upgstatus="0"

if [ -f ${UPDATEINFOFILE} ]; then
    upgstatus=`uci -c /var get u_status_info.UPDATE_STATUS.value`
fi


echo "{
\"upgrade_status\": \"$upgstatus\"
}"
