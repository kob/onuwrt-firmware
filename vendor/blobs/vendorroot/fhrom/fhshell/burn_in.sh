#!/bin/sh

main()
{
	file="/fhdata/factorymodeflag"
	
	code_file="/fhconf/burn_code"
	code_src_file="/fhrom/fhconf/burn_code"
	
	#一行字符达到128，就退出,填128
	str_num=128
	
	#睡眠57分钟
	sleep_num=3420
	
	if [ -f "$file" ]; then	
		burn_in_log_file="/fhdata/burn_in_log"
		
		if [ -f "$burn_in_log_file" ]; then
			echo "$burn_in_log_file found."
		fi
		
		#获取老化标识码
		if [ ! -f "$code_file" ]; then
			cp -f /fhrom/fhconf/burn_code /fhconf
		fi
		
		code=`cat $code_file`
		
		#上电检测成功写0
		echo -n 0 >> /fhconf/burn_in_log
			
		while :
		do
			#是否达到128位，达到后不再写，同时退出脚本
			num=`cat /fhconf/burn_in_log | wc -L`
			
			if [ $num -ge $str_num ]; then
				burn_in_log_str=`cat /fhconf/burn_in_log`
				echo "/fhconf/burn_in_log = $burn_in_log_str out 128."
				break
			fi
	
			#老化日志内容与标识码一致,老化日志文件从目录/fhconf移动到/fhdata。
			result=`cat /fhconf/burn_in_log | grep $code`
			if test "$result"; then
				mv  /fhconf/burn_in_log /fhdata/burn_in_log
				echo "burn-in end."
				break
			fi
	
			#设备运行1小时写1
			sleep $sleep_num
			echo -n 1 >> /fhconf/burn_in_log
			
		done

		
		if [ -f "/fhdata/burn_in_log" ]; then
			burn_in_log_str=`cat /fhdata/burn_in_log`
			echo "/fhconf/burn_in_log = $burn_in_log_str .end"
		fi

	
	fi	
}

main