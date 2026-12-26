#!/bin/sh

# [v3] 6.6.23 CONFIG_DEVTMPFS is not set：内核不会自动建 /dev 节点。
# squashfs 里已由 mksquashfs -pf 放了 console/null/ttyS0/ptmx 等静态节点，
# 保证 PID1(procd) 能打开 console；这里只在 /dev 不可写时挂 tmpfs 并重建全套。
if ! touch /dev/.rwprobe 2>/dev/null; then
    mount -t tmpfs -o mode=0755,nosuid tmpfs /dev \
        || logger -t onu-66 "FATAL: cannot mount tmpfs on /dev"
fi
rm -f /dev/.rwprobe
mkdir -p /dev/pts /dev/shm

[ -e /dev/null ] || mknod /dev/null c 1 3
[ -e /dev/zero ] || mknod /dev/zero c 1 5
[ -e /dev/console ] || mknod /dev/console c 4 64

#make dev for pon & voice
[ -e /dev/pon ] || mknod /dev/pon 	c  190 0
[ -e /dev/vdsp ] || mknod /dev/vdsp c 232 0
[ -e /dev/slic ] || mknod /dev/slic c 231 0
[ -e /dev/spi ] || mknod /dev/spi c 233 0


[ -e /dev/gpio ] || mknod /dev/gpio c 10 123
[ -e /dev/led ] || mknod /dev/led c 10 151
[ -e /dev/flog ] || mknod /dev/flog c 10 249
[ -e /dev/fi_misc ] || mknod /dev/fi_misc c 10 245


#make dev for app
[ -e /dev/tty ] || mknod /dev/tty c 5 0
[ -e /dev/tty0 ] || mknod /dev/tty0 c 4 0
[ -e /dev/ttyp0 ] || mknod /dev/ttyp0 c 3 0
[ -e /dev/ttyp1 ] || mknod /dev/ttyp1 c 3 1
[ -e /dev/ttyp2 ] || mknod /dev/ttyp2 c 3 2
[ -e /dev/ttyS0 ] || mknod /dev/ttyS0 c 4 64

[ -e /dev/ptmx ] || mknod /dev/ptmx c 5 2
[ -e /dev/ptyp0 ] || mknod /dev/ptyp0 c 2 0
[ -e /dev/ptyp1 ] || mknod /dev/ptyp1 c 2 1
[ -e /dev/ptyp2 ] || mknod /dev/ptyp2 c 2 2

[ -e /dev/ppp ] || mknod /dev/ppp c 108 0

[ -e /dev/urandom ] || mknod /dev/urandom c 1 9

#make dev for usb
mkdir -p /dev/usb
[ -e /dev/sda ] || mknod /dev/sda b 8 0
[ -e /dev/sda1 ] || mknod /dev/sda1 b 8 1
[ -e /dev/sda2 ] || mknod /dev/sda2 b 8 2
[ -e /dev/sdb ] || mknod /dev/sdb b 8 16
[ -e /dev/sdb1 ] || mknod /dev/sdb1 b 8 17
[ -e /dev/sdb2 ] || mknod /dev/sdb2 b 8 18
[ -e /dev/sdc ] || mknod /dev/sdc b 8 32
[ -e /dev/sdc1 ] || mknod /dev/sdc1 b 8 33
[ -e /dev/sdc2 ] || mknod /dev/sdc2 b 8 34


#make dev for watchdog
[ -e /dev/watchdog ] || mknod /dev/watchdog c 10 130
[ -e /dev/wdog0 ] || mknod /dev/wdog0 c 10 126
[ -e /dev/wdog1 ] || mknod /dev/wdog1 c 10 127
[ -e /dev/wdog2 ] || mknod /dev/wdog2 c 10 128
[ -e /dev/wdog3 ] || mknod /dev/wdog3 c 10 129


#################################################
[ -e /dev/mtd ] || mknod /dev/mtd b 31 0


#make dev for pon driver
[ -e /dev/epon_mac ] || mknod /dev/epon_mac c 221 0
[ -e /dev/xponmap ] || mknod /dev/xponmap c 210 0
[ -e /dev/gpon_flow ] || mknod /dev/gpon_flow c 184 0
[ -e /dev/xpon_igmp ] || mknod /dev/xpon_igmp c 185 0

#TCSUPPORT_RA_HWNAT
[ -e /dev/hwnat0 ] || mknod /dev/hwnat0 c 220 0
[ -e /dev/acl0 ] || mknod /dev/acl0 c 230 0
[ -e /dev/ac0 ] || mknod /dev/ac0 c 240 0
[ -e /dev/mtr0 ] || mknod /dev/mtr0 c 250 0

#TCSUPPORT_QDMA_BUFMGR
[ -e /dev/qdma_lan ] || mknod /dev/qdma_lan c 119 0
[ -e /dev/qdma_wan ] || mknod /dev/qdma_wan c 120 0

#TCSUPPORT_IFC_EN
[ -e /dev/ifc ] || mknod /dev/ifc c 241 0 
	
#make dev for wlan
[ -e /dev/pcie ] || mknod /dev/pcie c 225 0
[ -e /dev/fe ] || mknod /dev/fe c 226 0

LINUX_VERSION=`uname -r`
if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	[ -e /dev/ecnt_igmp ] || mknod /dev/ecnt_igmp c 260 0
else
	[ -e /dev/ecnt_igmp ] || mknod /dev/ecnt_igmp c 242 0
fi

[ -e /dev/fhvlanfilter ] || mknod /dev/fhvlanfilter c 243 0

if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	[ -e /dev/serdes_cfg ] || mknod /dev/serdes_cfg c 267 0
else
	[ -e /dev/serdes_cfg ] || mknod /dev/serdes_cfg c 268 0
fi

[ -e /dev/sif ] || mknod /dev/sif c 117 0
[ -e /dev/cpu_interrupt ] || mknod /dev/cpu_interrupt c 224 0

if [ "x$LINUX_VERSION" == "x6.6.23" ]
then
	[ -e /dev/zram0 ] || mknod /dev/zram0 b 253 0
else
	[ -e /dev/zram0 ] || mknod /dev/zram0 b 254 0
fi

echo "finished mknod in dev_mknod.sh"

# [v3] devpts：dropbear / login 需要；已挂则跳过
grep -q ' /dev/pts ' /proc/mounts || mount -t devpts -o mode=0620,gid=5 devpts /dev/pts 2>/dev/null
mkdir -p /dev/shm

# [v5.1 V5-9] TUN 设备节点（TUN=y 内置；sing-box/mihomo tun 模式用）
mkdir -p /dev/net
[ -e /dev/net/tun ] || mknod /dev/net/tun c 10 200
# [v5.2 V5-10] kmsg 节点（onu-version / 81_urandom_seed 写 dmesg 用）
[ -e /dev/kmsg ] || mknod /dev/kmsg c 1 11
