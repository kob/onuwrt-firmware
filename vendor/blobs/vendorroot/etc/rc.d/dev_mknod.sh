#!/bin/sh

echo "start mknod for app"

mount -t tmpfs tmpfs /dev

mkdir -p /dev/pts
mkdir -p /dev/shm
mknod /dev/null c 1 3
mknod /dev/zero c 1 5
mknod /dev/console c 4 64

#make dev for pon & voice
mknod /dev/pon 	c  190 0
mknod /dev/vdsp c 232 0
mknod /dev/slic c 231 0
mknod /dev/spi c 233 0


mknod /dev/gpio c 10 123
mknod /dev/led c 10 151
mknod /dev/flog c 10 249
mknod /dev/fi_misc c 10 245


#make dev for app
mknod /dev/tty c 5 0
mknod /dev/tty0 c 4 0
mknod /dev/ttyp0 c 3 0
mknod /dev/ttyp1 c 3 1
mknod /dev/ttyp2 c 3 2
mknod /dev/ttyS0 c 4 64

mknod /dev/ptmx c 5 2
mknod /dev/ptyp0 c 2 0
mknod /dev/ptyp1 c 2 1
mknod /dev/ptyp2 c 2 2

mknod /dev/ppp c 108 0

mknod /dev/urandom c 1 9

#make dev for usb
mkdir -p /dev/usb
mknod /dev/sda b 8 0
mknod /dev/sda1 b 8 1
mknod /dev/sda2 b 8 2
mknod /dev/sdb b 8 16
mknod /dev/sdb1 b 8 17
mknod /dev/sdb2 b 8 18
mknod /dev/sdc b 8 32
mknod /dev/sdc1 b 8 33
mknod /dev/sdc2 b 8 34


#make dev for watchdog
mknod /dev/watchdog c 10 130
mknod /dev/wdog0 c 10 126
mknod /dev/wdog1 c 10 127
mknod /dev/wdog2 c 10 128
mknod /dev/wdog3 c 10 129


#################################################
mknod /dev/mtd b 31 0


#make dev for pon driver
mknod /dev/epon_mac c 221 0
mknod /dev/xponmap c 210 0
mknod /dev/gpon_flow c 184 0
mknod /dev/xpon_igmp c 185 0

#TCSUPPORT_RA_HWNAT
mknod /dev/hwnat0 c 220 0
mknod /dev/acl0 c 230 0
mknod /dev/ac0 c 240 0
mknod /dev/mtr0 c 250 0

#TCSUPPORT_QDMA_BUFMGR
mknod /dev/qdma_lan c 119 0
mknod /dev/qdma_wan c 120 0

#TCSUPPORT_IFC_EN
mknod /dev/ifc c 241 0 
	
#make dev for wlan
mknod /dev/pcie c 225 0
mknod /dev/fe c 226 0

LINUX_VERSION=`uname -r`
if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	mknod /dev/ecnt_igmp c 260 0
else
	mknod /dev/ecnt_igmp c 242 0
fi

mknod /dev/fhvlanfilter c 243 0

if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	mknod /dev/serdes_cfg c 267 0
else
	mknod /dev/serdes_cfg c 268 0
fi

mknod /dev/sif c 117 0
mknod /dev/cpu_interrupt c 224 0

if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	mknod /dev/zram0 b 253 0
else
	mknod /dev/zram0 b 254 0
fi

echo "finished mknod in dev_mknod.sh"
