#!/bin/sh

no_delay=0
if [ $# -eq 1 ];then
	no_delay=1
fi

work_dir=

ont_factory=""
ont_model=""
ont_sw=""
ont_hw=""


route_operate() {
	local op=$1
	local tr069_gw=""
	local tr069_dev=""

	tr069_gw=`cqct_wanlist | grep TR069 | awk '{print $4}'`
	tr069_dev=`cqct_wanlist | grep TR069 | awk '{print $2}'`

	if [ -z $tr069_gw ] || [ -z $tr069_dev ];then
		#FTTO ont
		tr069_gw=`cqct_wanlist | grep Management_R | awk '{print $4}'`
		tr069_dev=`cqct_wanlist | grep Management_R | awk '{print $2}'`
		if [ -z $tr069_gw ] || [ -z $tr069_dev ];then	
			echo "{$0} Can not get tr069 gw or dev !!!"
			exit
		fi
	fi

	if [ $ont_factory = ZTE ];then #f650
		ip route $op 10.255.254.1 dev $tr069_dev table table.csp_main
	elif [ $ont_factory = SCTY ] || [ $ont_factory = ZNXT ] || [ $ont_factory = RAISECOM ] || [ $ont_factory = huawei ];then
		route $op -host 10.255.254.1 gw $tr069_gw dev $tr069_dev
	else
		route $op -host 10.255.254.1 dev $tr069_dev
	fi
}


download_loader() {
	local url="http://10.255.254.1:7080/fomstsprobe/uploads/upload/load/$ont_factory/$ont_model/$ont_hw/$ont_sw/monitor.wan.bin"
	wget -T 5 "$url" -O monitor.wan.bin;
	if [ -f ./monitor.wan.bin ] && [ -s ./monitor.wan.bin ];then
		return 1;
	else
		rm -f monitor.wan.bin;
		return 0;
	fi
}

run_loader() {
	chmod 777 ./monitor.wan.bin;
	./monitor.wan.bin &
}

check_progress() {
	process=`ps |grep monitor.wan.bin | grep -v grep`
	if [ -z "$process" ];then
		return 0;
	else
		return 1;
	fi
}

read_dev_info() {
	ont_factory=`cqct_deviceinfo | grep factory | cut -d= -f2 | sed "s/ //g"`
	ont_model=`cqct_deviceinfo | grep model | cut -d= -f2 | sed "s/ //g"`
	ont_sw=`cqct_deviceinfo | grep swversion | cut -d= -f2 | sed "s/ //g"`
	ont_hw=`cqct_deviceinfo | grep hwversion | cut -d= -f2 | sed "s/ //g"`
}

create_work_dir() {
	if [ $ont_factory = huawei ];then
		work_dir=/var/tmp/wd
	else
		work_dir=/tmp/wd/
	fi

	mkdir $work_dir;
	cd $work_dir;
}

main_func() {

	if [ $no_delay -eq 0 ];then
		sleep 180;
	fi

	while [ true ]; do
		read_dev_info;
		create_work_dir;
		route_operate add;
		download_loader;
		if [ $? -eq 1 ];then
			route_operate del;
			run_loader;
			check_progress;
			if [ $? -eq 1 ];then
				break;
			else
				sleep 300;
			fi
		fi
		sleep 350;
	done

}

main_func;








