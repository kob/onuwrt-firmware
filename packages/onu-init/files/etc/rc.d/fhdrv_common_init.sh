#! /bin/sh

chmod 777 /tmp

#串口初始化
cp /etc/passwd_old /tmp/passwd
cp /etc/shadow_old /tmp/shadow
cp /etc/group_old  /tmp/group

#usb初始化
/fhrom/fhshell/devmgr_init.sh

# insmod usb serial ko
insmod /lib/modules/`uname -r`/kernel/drivers/usb/serial/ch341.ko
insmod /lib/modules/`uname -r`/kernel/drivers/usb/serial/cp210x.ko
insmod /lib/modules/`uname -r`/kernel/drivers/usb/serial/pl2303.ko

#启动看门狗
tcwdog -t 1 /dev/watchdog &

#串口开关
# [xg040] keep serial console alive: do not hard-disable UART rx/tx here.
# Original block would kill serial output right after rcS insmod stage.
#if [ ! -f /fhconf/uart_conf ] && [ ! -f /etc/rc.d/mount_test.sh ]; then
#        echo rxdis 1 > /proc/uart/disable
#        echo txdis 1 > /proc/uart/disable
#fi

/fhrom/fhshell/fhdrv_kdrv_board_load.sh
/fhrom/fhshell/fhdrv_kdrv_board_impl_load.sh

