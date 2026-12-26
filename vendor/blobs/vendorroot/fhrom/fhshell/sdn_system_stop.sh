#!/bin/sh

#预处理，建立相关路径下的文件夹
/fhrom/ovs/bin/ovs-dpctl del-dp ovs-system
rmmod openvswitch.ko
rmmod libcrc32c.ko

#删除ovsdb，详细参数help见
killall ovsdb-server 

#删除ovs-vswitchd
killall ovs-vswitchd 

rm -rf /var/ovs/run
rm -rf /fhconf/ovs