#!/bin/sh

RELOAD_FILE="/var/reload.log"
CFGMGR_FLAG="/var/cfgmgr_finish_flag"

mydate=$(date)
maxsize=$((1024*100))

pre_stop_cmi_service()
{
	PROC_ID1=`pidof cfgmgr`
	if [ ! -z "$PROC_ID1" ]
	then
		echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:reload.sh]:cfgmgr pid exist, factorymode error" >> $RELOAD_FILE
		exit 1
	fi
	
	# 删除内存目录树
	# 共享内存方案不需要此步骤
	
	# 停止cfgmgr进程
	killall -9 cfgmgr
	
}

# 启动配置管理服务
# 1. 重建内存节点树
# 2. 启动cfgmgr进程
pre_start_cmi_service()
{
	# 重建节点树
	cfg_tool /fhrom/fhconf/param.pdt.enc --reload	
	if [ $? -ne 0 ]
	then
		echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:reload.sh]: recreate config-tree fail" >> $RELOAD_FILE
		exit 1
	fi

	# 启动cfgmgr进程
	killall -9 cfgmgr;cfgmgr factory
	
	if [ ! -f $CFGMGR_FLAG ]
	then
		echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:reload.sh]:cfgmgr start fail" >> $RELOAD_FILE
		exit 1
	fi
}

main()
{
	if [ -f $RELOAD_FILE ]
	then
		filesize=`ls -l $RELOAD_FILE | awk '{ print $5 }'`
		if [ $filesize -gt $maxsize ]  
		then
			rm -rf $RELOAD_FILE
		fi
	fi
	
	if [ -f $CFGMGR_FLAG ]
	then
		rm -rf $CFGMGR_FLAG
	fi
	
	if [ ! -f "/fhdata/factorymodeflag" ]
	then
		echo "$mydate, [LINE:$(($LINENO + 1))] [MODE:reload.sh]:factorymode is disable" >> $RELOAD_FILE
		exit 1
	fi
	
	# 停止配置管理服务
	pre_stop_cmi_service
	
	# 重新执行，写入硬件版本号和软件版本号
	/fhrom/fhshell/creat_shversion.sh

    # 启动配置管理服务
    pre_start_cmi_service
}

main
