#!/bin/sh

#预处理，建立相关路径下的文件夹
mkdir -p /var/ovs/log
touch /var/ovs/log/ovsdb-server.log
mkdir -p /var/ovs/run
mkdir -p /fhconf/ovs/db

#insmod /lib/modules/3.18.11/libcrc32c.ko
rmmod ip_gre
insmod /lib/hisilicon/ko/libcrc32c.ko
insmod /fhrom/ovs/kmodule/openvswitch.ko

#ovsdb-tool初始化配置数据库。
if [ ! -f /fhconf/ovs/db/conf.db ];then
        /fhrom/ovs/bin/ovsdb-tool create /fhconf/ovs/db/conf.db /fhrom/ovs/share/openvswitch/vswitch.ovsschema
fi

#启动ovsdb，详细参数help见
/fhrom/ovs/sbin/ovsdb-server --unixctl=/var/ovs/run/ovsdb-server.ctl --remote=punix:/var/ovs/run/db.sock --remote=db:Open_vSwitch,Open_vSwitch,manager_options --detach --log-file

#首次用ovsdb-tool创建数据库时需用ovs-vsctl命令 初始化数据库
/fhrom/ovs/bin/ovs-vsctl --no-wait init
#启动ovs-vswitchd
/fhrom/ovs/sbin/ovs-vswitchd --unixctl=/var/ovs/run/ovs-vswitchd.ctl unix:/var/ovs/run/db.sock --pidfile=/var/ovs/run/ovs-vswitchd.pid --detach
