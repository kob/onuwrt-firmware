#!/bin/sh
echo


exitfunc()
{
	exit 0
}

if [ "x$QUERY_STRING" != "x" ]; then
	upstr=$(echo $QUERY_STRING | busybox tr '[a-z]' '[A-Z]') 2>/dev/null
	gstr0=$(echo $upstr | grep "+AND+") 2>/dev/null
	gstr1=$(echo $upstr | grep "+and+") 2>/dev/null
	gstr2=$(echo $upstr | grep "+OR+") 2>/dev/null
	gstr3=$(echo $upstr | grep "+or+") 2>/dev/null
	gstr4=$(echo $upstr | grep "+--") 2>/dev/null
	gstr5=$(echo $upstr | grep "++") 2>/dev/null
	gstr6=$(echo $upstr | grep "--") 2>/dev/null
	gstr7=$(echo $upstr | grep "--") 2>/dev/null
	gstr8=$(echo $upstr | grep "<") 2>/dev/null
	gstr9=$(echo $upstr | grep ">") 2>/dev/null

	if [ -n "$gstr0" ] || [ -n "$gstr1" ] || [ -n "$gstr2" ] || [ -n "$gstr3" ] || [ -n "$gstr4" ] || [ -n "$gstr5" ] || [ -n "$gstr6" ] || [ -n "$gstr7" ] || [ -n "$gstr8" ] || [ -n "$gstr9" ]; then
		exit 0
	fi
fi


sql_check()
{
	CONTENTSTRING=$1

	#检查内容里面是否包含<script>
	CAPCONTENTSTRING=$(echo $CONTENTSTRING | busybox tr '[a-z]' '[A-Z]') 
	gstr1=$(echo $CAPCONTENTSTRING | grep "%3C")
	gstr2=$(echo $CAPCONTENTSTRING | grep "SCRIPT")
	gstr3=$(echo $CAPCONTENTSTRING | grep "ALERT")
	gstr4=$(echo $CAPCONTENTSTRING | grep "\`")
	gstr5=$(echo $CAPCONTENTSTRING | grep "'")
	gstr6=$(echo $CAPCONTENTSTRING | grep ";")
	gstr7=$(echo $CAPCONTENTSTRING | grep "|")
	if [ -n "$gstr1" ] || [ -n "$gstr2" ] || [ -n "$gstr3" ] || [ -n "$gstr4" ] || [ -n "$gstr5" ] || [ -n "$gstr6" ] || [ -n "$gstr7" ]; then
		echo "$CAPCONTENTSTRING" >> /var/a.log
		#exit 0
		exitfunc
	fi

}


 