#! /bin/sh

#thd ko install
insmod /fhrom/lib/maxnetdpi.ko

#dbus
mkdir -m 0755 -p /var/lib/dbus
mkdir -m 0755 -p /var/run/dbus
[ -x /usr/bin/dbus-uuidgen ] && /usr/bin/dbus-uuidgen --ensure
/usr/sbin/dbus-daemon --system

#saf need
if [ ! -f  /opt/upt/apps/etc/dbus-1/system.conf ];then
	if [ ! -d /opt/upt/apps/etc/dbus-1/system.d ];then
		mkdir -p /opt/upt/apps/etc/dbus-1/system.d
	fi
	cp /usr/etc/dbus-1/system.conf /opt/upt/apps/etc/dbus-1/system.conf
fi

LINUX_VERSION=`uname -a |cut -d ' ' -f 3`
smart_switch=`uci -c /fhdata get sysinfo_conf.SmartSwitch.value`
if [ "$smart_switch" != "0"  ]; then
	if [ -f /opt/upt/apps/info/oom_t_* ]; then
		f_oom_t=`ls /opt/upt/apps/info/oom_t_*`
		datebuf=`echo "$f_oom_t" | cut -b 26- | sed 's/_/\ /g'`
		echo "datebuf=$datebuf"
		echo "{\"Time\":\"$datebuf\",\"Source\":\"Exception\"}" > /opt/upt/apps/info/reboot_info
		if [ "x$LINUX_VERSION" == "x5.4.55" ];then
			cp -f /etc/soc/phy_patch.bin /opt/upt/apps/info/crash_info
		else
			cp -f /etc/soc/phy_patch_hi5661.bin /opt/upt/apps/info/crash_info
		fi
	elif [ -f /opt/upt/apps/info/oom_i ]; then
		datebuf=`cat /opt/upt/apps/info/oom_t`
		echo "datebuf=$datebuf"
		echo "{\"Time\":\"$datebuf\",\"Source\":\"Exception\"}" > /opt/upt/apps/info/reboot_info
		if [ "x$LINUX_VERSION" == "x5.4.55" ];then
			cp -f /etc/soc/phy_patch.bin /opt/upt/apps/info/crash_info
		else
			cp -f /etc/soc/phy_patch_hi5661.bin /opt/upt/apps/info/crash_info
		fi
	elif [ -f /opt/upt/apps/info/pnc_i ] && [ -f /opt/upt/apps/info/reboot_info ]; then
		#panic_reboot
		rm -f /opt/upt/apps/info/pnc_i
	elif [ -f /opt/upt/apps/info/pnc_i ]; then
		datebuf=`date "+%Y-%m-%d %H:%M:%S"`
		echo "{\"Time\":\"$datebuf\",\"Source\":\"Exception\"}" > /opt/upt/apps/info/reboot_info		
	else
		#power_reboot
		if [ -f /fhconf/normal_reboot_flag ] && [ -f /opt/upt/apps/info/reboot_info ]
		then
			echo " "
		else
			if [ ! -d /opt/upt/apps/info ];then
				mkdir -p /opt/upt/apps/info
			fi
			#echo "power on reboot"
			if [ ! -f /fhdata/factorymodeflag ]; then
				datebuf=`date "+%Y-%m-%d %H:%M:%S"`
				#echo "datebuf=$datebuf"
				echo "{\"Time\":\"$datebuf\",\"Source\":\"Power\"}" > /opt/upt/apps/info/reboot_info
			fi
		fi
	fi
	
	rm -f /opt/upt/apps/info/pnc_i
	rm -f /opt/upt/apps/info/oom_i
	rm -f /opt/upt/apps/info/oom_t*
	chmod 777 /opt/upt/apps/info/reboot_info
	if [ -f /opt/upt/apps/info/crash_info ];then
		chmod 777 /opt/upt/apps/info/crash_info
	fi
	sync

	#saf
	#saf-hi5681 service 6 7 5&
fi

#电信定制，重启上报功能
check_fix_deal_reboot_info()
{
	area_code=`uci -c /fhdata get sysinfo_conf.area_code.value`

	if [ $area_code = "Jiangsu" ]; then
		mkdir -p /tmp/check_fix
		if [ -f /opt/upt/apps/info/reboot_info ]; then
			reboot_reason=`cat /opt/upt/apps/info/reboot_info  | grep Time | cut -d \" -f 8`
			reboot_time=`cat /opt/upt/apps/info/reboot_info  | grep Time | cut -d \" -f 4`
			echo "reboot_info:{\"Time\":\"$reboot_time\",\"Source\":\"$reboot_reason\"}" >> /tmp/check_fix/monitorinfo
		fi

		if [ -f /opt/upt/apps/info/crash_info ]; then
			echo "crash_info:{\"Time\":\"$reboot_time\",\"Source\":\"Crash\"}" >> /tmp/check_fix/monitorinfo
			cp /opt/upt/apps/info/crash_info /tmp/check_fix/crash_info
		fi
	fi
}

check_fix_deal_reboot_info

# when kernel panic occurs,restart kernel
echo 1 > /proc/sys/kernel/panic_on_oops
echo 5 > /proc/sys/kernel/panic

# modify the config of oom module to create crash_info file when oom occurs
echo 2048 > /proc/sys/vm/min_free_kbytes
echo 1 > /proc/sys/vm/panic_on_oom

#电信定制，配置恢复和配置备份
if [ -f /fhrom/fhshell/usbbak.sh ]; then
	/bin/sh /fhrom/fhshell/usbbak.sh recovery
fi 

#非首次启动，停止灯闪烁
if [ -f /usr/local/ct/first_powerup_flag ]; then
	rm -f /usr/local/ct/first_powerup_flag
	sync
	sys memwl 1fbf0234 0
	echo "customization_init.sh delete first_powerup_flag"
fi

if [ ! -d /opt/upt/apps/info ]; then
	mkdir /opt/upt/apps/info
	chmod 777 /opt/upt/apps/info
else
	dir_property=`stat /opt/upt/apps/info | grep Access | grep Uid | awk '{print $2}'`
	if [ "$dir_property" != "(0777/drwxrwxrwx)" ]; then
		chmod 777 /opt/upt/apps/info
	fi
fi

chown 1000:1000 /dev/random
chown 1000:1000 /dev/urandom

KER_VER=`uname -r`
echo "kernel version=$KER_VER"
if [ "$KER_VER" == "5.4.55" ] || [ "$KER_VER" == "6.6.23" ]; then
        chown root:root /dev/null
	chmod 666 /dev/null
	chmod 666 /dev/fhdrv_net_dev
        chmod 666 /dev/fhdrv_pon_dev
	chmod 666 /dev/fhdrv_kdrv_board
	chmod 666 /dev/pon
	chmod 666 /dev/vdsp
	chmod 666 /dev/slic
        chmod 666 /dev/fe
        chmod 666 /dev/ifc
        chmod 666 /dev/ppp
	chmod 666 /dev/ecnt_igmp
	chmod 666 /dev/ptyp0
	chmod 666 /dev/ptyp1
	chmod 666 /dev/ptyp2
	chmod 666 /dev/ptyp3
	chmod 666 /dev/ptyp4
	chmod 666 /dev/ptyp5
	chmod 666 /dev/ptyp6
	chmod 666 /dev/ptyp7

	chmod 666 /dev/ttyp0
	chmod 666 /dev/ttyp1
	chmod 666 /dev/ttyp2
	chmod 666 /dev/ttyp3
	chmod 666 /dev/ttyp4
	chmod 666 /dev/ttyp5
	chmod 666 /dev/ttyp6
	chmod 666 /dev/ttyp7

        # [xg040 2026-12-22] 本机仅 mtd0~mtd5: 对不存在的 mtd6/7/8/9/11/12 做存在性保护,
        # 否则 chown 报 "No such file or directory", sysfs scheduler 写入同样报错。
        _mtd_chown() { for _mn in "$@"; do [ -e "/dev/mtd$_mn" ] && chown 0:1000 "/dev/mtd$_mn"; done; }
        _mtd_sched_none() { for _bn in "$@"; do [ -e "/sys/block/mtdblock$_bn/queue/scheduler" ] && echo none > "/sys/block/mtdblock$_bn/queue/scheduler"; done; }
        if [ "$KER_VER" == "5.4.55" ]; then
            _mtd_chown 0 1 2 5 6 9 11 12
        elif [ "$KER_VER" == "6.6.23" ]; then
            _mtd_chown 0 1 2 3 4 5 7 8
            #change IO Schedulers config of frk mtds (仅存在的块设备)
            _mtd_sched_none 7 8
        fi

	dir_uid=`ls -l / | grep fhconf | awk '{print $3}'`
	dir_gid=`ls -l / | grep fhconf | awk '{print $4}'`
	if [ "$dir_uid" != "ctuser" ] || [ "$dir_gid" != "ctuser" ]; then
		chown 1000:1000 /fhconf
        chmod 775 /fhconf
		sync
	fi

else
        chown 1003:1003 /dev/null
	chmod 664 /dev/fe
	chmod 664 /dev/ifc
	chown 1002:1002 /dev/fe
	chown 1002:1002 /dev/ifc
	chown 1000:1000 /dev/fhdrv_net_dev
	chown 1000:1000 /dev/fhdrv_pon_dev
       	chown 1000:1000 /dev/ppp
fi

SRV_CFG=`cat /etc/passwd|grep srv_cfg`
if [ -n "$SRV_CFG" ];then
    chown srv_cfg:srv_cfg /fhconf/usrconfig_dl_conf
    chmod 644 /fhconf/usrconfig_dl_conf

    chown srv_cfg:srv_cfg /var/usrconfig_recover_conf
    chmod 644 /var/usrconfig_recover_conf
fi

SRV_LOG=`cat /etc/passwd|grep srv_log`
if [ -n "$SRV_LOG" ];then
    [ "$(stat -c "%U:%G" /fhconf/message_syslog)" != "srv_log:srv_log" ] && chown srv_log:srv_log /fhconf/message_syslog
    [ "$(stat -c "%a" /fhconf/message_syslog)" != "644" ] && chmod 644 /fhconf/message_syslog
    sync
fi
mkdir -p /var/log/
chmod 777 /var/log/
mkdir -p /var/lock/
chmod 777 /var/lock/
