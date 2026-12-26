#!/bin/sh

#ipv4

#dhcpc异常场景
#1.从lan侧获取到地址。
#br0：xxx获取地址 lan上行、无线上线
#子路由模式，dhcpc通过br0发包，需要处理dhcpc的请求报文从lan侧端口出去，避免下挂设备的dhcp server给子路由wan分配地址
#需要在output添加dhcpc的请求报文出eth、wifi端口丢弃规则：
#eth口
#-p IPv4 -o eth+ --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP
#wifi口
#-p IPv4 -o $WIFI+ --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP

#dhcpd异常场景
#1.给wan侧设备分地址。
#子网关子路由模式，wan侧dhcp客户端发送请求报文，通过桥进入br0，报文被dhcpd接收，dhcpd给wan侧的dhcp客户端分配地址。

#需要做wan侧桥接dhcp报文不进入br0，目前为转发做控制：
#当前v2所有设备均做限制，静止桥dhcp报文送br0，v3子网关有限制，主网关未限制。
#主网关未做限制，主网关通过Bridge WAN localin关闭状态进行限制。
#Bridge WAN localin默认为关闭状态。关闭状态转发针对桥接报文进br0做拦截，wan侧dhcp客户端请求报文无法进入br0。
#故dhcpd异常场景转已进行限制。

#lan到lan之间转发控制。
#异常场景：下挂ap给下挂其他设备分配地址。
#需要在FORWARD添加dhcpc的请求报文出eth、wifi端口丢弃规则：
#eth口
#-p IPv4 -i eth+ --ip-proto udp --ip-dport 68 -j DROP
#wifi口：
#-p IPv4 -o $WIFI+ --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP

#ipv6
#dhcp6c异常场景
#1.从lan侧获取到地址。
#br0：xxx获取地址 lan上行、无线上线
#子路由模式，dhcp6c通过br0发包，需要处理dhcpc的请求报文从lan侧端口出去，避免下挂设备的dhcpv6 server给子路由wan分配地址
#需要在output添加dhcp6c的请求报文出eth、wifi端口丢弃规则：
#-p IPv6 -o eth+ --ip6-proto udp --ip6-sport 546 --ip6-dport 547 -j DROP
#-p IPv6 -o $WIFI+ --ip6-proto udp --ip6-sport 546 --ip6-dport 547 -j DROP
#需要在intput添加ra报文进br0规则
#-p IPv6 -i eth+ --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
#-p IPv6 -i  $WIFI+ --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP

#dhcp6s异常场景
#1.给wan的侧设备分地址。
#存在桥接wan时，wan侧dhcp客户端发送请求报文，通过桥进入br0，报文被dhcp6s接收，dhcp6s给wan侧的dhcp客户端分配地址。
#需要做wan侧桥接dhcpv6报文不进入br0：
#通过Bridge WAN localin控制

#lan到lan之间转发控制。
#异常场景：下挂ap给下挂其他设备分配地址。
#需要在FORWARD添加dhcp6c的请求报文、ra报文，出eth、wifi端口丢弃规则：
#-p IPv6 -i eth+ --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
#-p IPv6 -i $WIFI+  --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP 
#-p IPv6 -i $WIFI+ --ip6-proto udp --ip6-dport 546 -j DROP
#-p IPv6 -i $eth+ --ip6-proto udp --ip6-dport 546 -j DROP

get_wifi_intf_prefix()
{
	cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
		
	echo $cpu_type
	
	case ${cpu_type} in
		BCM*)
			wifi_intf_prefix=wl+
			mesh_wifi_intf_prefix=wlan+
			;;
		EN*)
			wifi_intf_prefix=ra+
			;;
		HI*)
			wifi_intf_prefix=vap+
			;;
		FSL*)
			wifi_intf_prefix=ra+
			;;
		*)
			wifi_intf_prefix=ra+
			;;
	esac
	
}

get_wifi_intf_prefix

echo ${wifi_intf_prefix}

ebtables -N LAN_ISOLATE_INPUT
ebtables -N LAN_ISOLATE_OUTPUT
ebtables -N LAN_ISOLATE_FORWARD
ebtables -P LAN_ISOLATE_INPUT RETURN
ebtables -P LAN_ISOLATE_OUTPUT RETURN
ebtables -P LAN_ISOLATE_FORWARD RETURN
ebtables -I INPUT -j LAN_ISOLATE_INPUT
ebtables -I OUTPUT -j LAN_ISOLATE_OUTPUT
ebtables -I FORWARD -j LAN_ISOLATE_FORWARD

#ipv4 handle eth
ebtables -I LAN_ISOLATE_OUTPUT -p IPv4 -o eth+ --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP
ebtables -I LAN_ISOLATE_FORWARD -p IPv4 -i eth+ --ip-proto udp --ip-dport 68 -j DROP

#ipv4 handle wifi
ebtables -I LAN_ISOLATE_OUTPUT -p IPv4 -o ${wifi_intf_prefix} --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP
ebtables -I LAN_ISOLATE_FORWARD -p IPv4 -i ${wifi_intf_prefix} --ip-proto udp --ip-dport 68 -j DROP

if [ -n "${mesh_wifi_intf_prefix}" ] 
then
	ebtables -I LAN_ISOLATE_OUTPUT -p IPv4 -o ${mesh_wifi_intf_prefix} --ip-proto udp --ip-sport 68 --ip-dport 67 -j DROP
	ebtables -I LAN_ISOLATE_FORWARD -p IPv4 -i ${mesh_wifi_intf_prefix} --ip-proto udp --ip-dport 68 -j DROP
fi

#ipv6 handle eth
ebtables -I LAN_ISOLATE_OUTPUT -p IPv6 -o eth+ --ip6-proto udp --ip6-sport 546 --ip6-dport 547 -j DROP
ebtables -I LAN_ISOLATE_INPUT -p IPv6 -i eth+ --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i eth+ --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i eth+ --ip6-proto udp --ip6-dport 546 -j DROP 

#ipv6 handle wifi
ebtables -I LAN_ISOLATE_OUTPUT  -p IPv6 -o ${wifi_intf_prefix} --ip6-proto udp --ip6-sport 546 --ip6-dport 547 -j DROP
ebtables -I LAN_ISOLATE_INPUT  -p IPv6 -i ${wifi_intf_prefix} --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i ${wifi_intf_prefix}  --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP 
ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i ${wifi_intf_prefix} --ip6-proto udp --ip6-dport 546 -j DROP

if [ -n "${mesh_wifi_intf_prefix}" ] 
then
	ebtables -I LAN_ISOLATE_OUTPUT  -p IPv6 -o ${mesh_wifi_intf_prefix} --ip6-proto udp --ip6-sport 546 --ip6-dport 547 -j DROP
	ebtables -I LAN_ISOLATE_INPUT  -p IPv6 -i ${mesh_wifi_intf_prefix} --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP
	ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i ${mesh_wifi_intf_prefix}  --ip6-proto ipv6-icmp --ip6-icmp-type router-advertisement -j DROP 
	ebtables -I LAN_ISOLATE_FORWARD -p IPv6 -i ${mesh_wifi_intf_prefix} --ip6-proto udp --ip6-dport 546 -j DROP
fi
