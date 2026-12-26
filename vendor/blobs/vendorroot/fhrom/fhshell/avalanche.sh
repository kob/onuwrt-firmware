#!/bin/sh

i=1

cfg_cmd set InternetGatewayDevice.X_CT-COM_UserInfo.Result 1 >/dev/null 2>&1

echo 65536 > /proc/sys/net/nf_conntrack_max
echo 1024 > /proc/sys/net/netfilter/nf_conntrack_expect_max
iptables -t filter -P FORWARD ACCEPT
ip6tables -t filter -P FORWARD ACCEPT
iptables -t raw -F
iptables -t mangle -F
ip6tables -t mangle -F
iptables -t filter -F
ip6tables -t filter -F
echo 0 > /proc/fhdrv_net_userlimit/mode

LINUX_VERSION=`uname -r`
#cpu_type=`uci get -c /var deviceinfo.cpu_type.value`
cpu_type=`uci -c /var get  deviceinfo.cpu_type.value`
result=$(echo $cpu_type | grep "EN75")
if [[ "$result" != "" ]] ; then 
	echo "mtk avlanche"
	/bin/echo 10 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_time_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_fin_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close
	/bin/echo 30 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_established
	/bin/echo 65536 >/sys/module/nf_conntrack/parameters/hashsize
	/bin/echo 524288 > /proc/sys/net/nf_conntrack_max
	/bin/echo 4096 > /sys/class/net/br0/bridge/hash_max

	/userfs/bin/qdmamgr_lan set rxratelimit config Disable Packet
	/userfs/bin/qdmamgr_wan set rxratelimit config Disable Packet

	/userfs/bin/hw_nat -T 1
	/userfs/bin/hw_nat -N 1
	/userfs/bin/hw_nat -U 1 1 1 1
	/usr/bin/sys memwl 1fb50e08 000f000c
	#/usr/bin/sys memwl 1fb50e1c ef300fb4
	/usr/bin/sys memwl 1fb50e2c 3fff3fff
	/usr/bin/sys memwl 1fb50e30 00013fff
	/usr/bin/sys memwl 1fb550a4 39993000
	/usr/bin/sys memwl 1fb570a4 39993000
	/usr/bin/sys memwl 1fb50e8c 13
	/usr/bin/sys memwl 1fb50ff0 fffdffff

	/bin/echo clear > /proc/ifc_debug
	/bin/echo 0 > /tmp/lanhost_dbg
	killall -9 lan_host_mgr
	/bin/echo dis_ddmi > /proc/pon_phy/debug
	/sbin/insmod /lib/modules/swnat.ko
	/bin/echo 1000 > /proc/tc3162/swnat_entry_life
	/bin/echo 0 3 8 > /proc/tc3162/swnat_foe_tbl
	/bin/echo 0x0145 > /proc/tc3162/swnat_test_flag

	if [ "x$LINUX_VERSION" == "x6.6.23" ]
	then
		#/bin/echo 0 > /proc/airoha_wdt_ctrl
		#/usr/bin/sys memwl 1fb50e1c ef300fb4
		echo 2 > /proc/irq/28/smp_affinity
		echo 1 > /proc/irq/31/smp_affinity
		echo 2 > /proc/irq/39/smp_affinity
		echo 1 > /proc/irq/43/smp_affinity
		echo 1 > /proc/irq/56/smp_affinity
	else
		/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_syn_recv
		echo 2 > /proc/irq/102/smp_affinity
	fi

elif [ "$cpu_type" == "BCM68461" ] || [ "$cpu_type" == "BCM68560" ]; then
	echo "bcm avlanche"
	fc config  --accel-mode 1
	fc config --tcp-ack-mflows 0
	bs /b/c cpu/index=host  reason_cfg[{dir=ds,reason=ip_flow_miss}]={meter=-1}
	bs /b/c cpu/index=host reason_cfg[{dir=ds,reason=tcp_flags}]={meter=-1}
	echo 32768 > /proc/sys/net/nf_conntrack_max
	cfg_cmd set InternetGatewayDevice.X_CT-COM_UplinkQoS.Enable 0
	cfg_cmd set InternetGatewayDevice.X_CT-COM_DownlinkQoS.Enable 0
	bs /b/c system cpu_reason_to_tc[tcp_flags]=4
	iptables -t filter -A FORWARD -o veip0.900 -p tcp --tcp-pureack -j MARK --set-mark 0x07
	ip6tables -t filter -A FORWARD -o veip0.900 -p tcp --tcp-pureack -j MARK --set-mark 0x07
elif [[ $cpu_type == FSL61167* ]] || [[ $cpu_type == FSL61168* ]]; then
	echo "fsl mtk758* avlanche"	
	/usr/bin/killall -9 tcwdog
	
	/bin/echo 10 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_time_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_fin_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close_wait
	/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_close
	/bin/echo 30 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_established
	/bin/echo 65536 >/sys/module/nf_conntrack/parameters/hashsize
	/bin/echo 524288 > /proc/sys/net/nf_conntrack_max
	/bin/echo 4096 > /sys/class/net/br0/bridge/hash_max

	/userfs/bin/qdmamgr_lan set rxratelimit config Disable Packet
	/userfs/bin/qdmamgr_wan set rxratelimit config Disable Packet

	/userfs/bin/hw_nat -T 1
	/userfs/bin/hw_nat -N 1
	/userfs/bin/hw_nat -U 1 1 1 1
	/usr/bin/sys memwl 1fb50e08 000f000c
	#/usr/bin/sys memwl 1fb50e1c 8bc0cfb4
	/usr/bin/sys memwl 1fb50e2c 3fff3fff
	/usr/bin/sys memwl 1fb50e30 00013fff
	/usr/bin/sys memwl 1fb50e8c 13
	/usr/bin/sys memwl 1fb50ff0 fffdffff

	/usr/bin/sys memwl 1fb51e08 000f000c
	#/usr/bin/sys memwl 1fb50e1c 8bc0cfb5
	/usr/bin/sys memwl 1fb51e2c 3fff3fff
	/usr/bin/sys memwl 1fb51e30 00013fff
	/usr/bin/sys memwl 1fb51e8c 13
	/usr/bin/sys memwl 1fb51ff0 fffdffff

	sys memwl 1fb50e50 31411141
	sys memwl 1fb51e50 31411141

	/bin/echo clear > /proc/ifc_rule_action
	/bin/echo 0 > /tmp/lanhost_dbg
	/bin/echo 1 > /tmp/dbus_guard_off
	rmmod soft_rate_limit
	/userfs/bin/tcapi set Globalstate_common dbdcrxtest 1
	/userfs/bin/ethphxcmd dstq mode 2
	/sbin/insmod /lib/modules/swnat.ko
	/bin/echo 1000 > /proc/tc3162/swnat_entry_life
	/bin/echo 0 3 8 > /proc/tc3162/swnat_foe_tbl
	/bin/echo 0x0145 > /proc/tc3162/swnat_test_flag

	if [ "x$LINUX_VERSION" == "x6.6.23" ]
	then
		/bin/echo 2 > /proc/irq/54/smp_affinity
		/bin/echo 2 > /proc/irq/15/smp_affinity
		/bin/echo 1 > /proc/irq/17/smp_affinity
		/bin/echo 2 > /proc/irq/33/smp_affinity
		/bin/echo 1 > /proc/irq/37/smp_affinity
		echo enable 0 > /proc/tc3162/hwnat_pkt_check
	else
		/bin/echo 1 > /proc/sys/net/netfilter/nf_conntrack_tcp_timeout_syn_recv
		//set slowpath for cps and igmp 
		echo 3 > /proc/tc3162/fast_path_speed_threshold

		/bin/echo 4 > /proc/irq/114/smp_affinity
		/bin/echo 2 > /proc/irq/110/smp_affinity
	fi

elif [[ $cpu_type =~ ^HI56 ]]; then
	echo "new hisi avlanche"
	insmod /lib/hisilicon/ko/hi_kcfe_lrn_l2.ko
	echo 0 > /proc/hsan/cfe/mc/lrn_pkt_num
	echo 0 > /proc/hsan/cfe/l2/lrn_pkt_num
	echo 0 > /proc/hsan/cfe/l4/lrn_pkt_num
	ip6tables -A FORWARD -p udp --dport 443 -m limit --limit 100/second --limit-burst 5 -j ACCEPT
	ip6tables -A FORWARD -p udp --dport 443 -j DROP
	dbus-send --system --print-reply --dest=com.upointech.easymesh1 /com/ctc/map1/Management com.ctc.igd1.Properties.Set string:"com.ctc.map1.Management" string:"Enable" variant:boolean:false
	dbus-send --system --type=method_call --print-reply --dest=com.ctc.igd1 /com/ctc/igd1/Config/WLAN/Mesh com.ctc.igd1.Properties.Set string:"com.ctc.igd1.Mesh" string:"enable" variant:boolean:false
else
	cli /home/cli/cfe/lrn/lrn_setcfg -v lrnmode 0 acchook_en 0
	cli /home/cli/cfe/lrn/lrn_flush
	cli /home/cli/hal/l3/l3_ip_session_clr
	cli /home/cli/cfe/dia/skip_v6 -v enable 1
	cli /home/cli/hal/chip/cpu_reason_set -v reason 75 pri_rep 0 car_id 0 edit_en 0
	cli /home/cli/cfe/lrn/set -v en 1 mode count thres 0
	echo 1 > /sys/module/hi_kcfe_res/parameters/ui_avalanche
fi

while [[ $i -le 50 ]]
do
#	echo $i
	
	kill -9 `pidof process_check.sh`	
	kill -9 `pidof dbuscheck`
	kill -9 `pidof loop`
	kill -9 `pidof lancc`		
	kill -9 `pidof vpnmain`
	kill -9 `pidof xl2tpd`
	kill -9 `pidof rastatus`
	kill -9 `pidof stbcheck`		
	kill -9 `pidof nfcontrl`
	kill -9 `pidof perform`
	kill -9 `pidof mpa_common`
	kill -9 `pidof qoe`
	kill -9 `pidof mem_superviser`		
	kill -9 `pidof processcpumonitor`
	kill -9 `pidof process_superviser`
	kill -9 `pidof precheck`
	kill -9 `pidof crond_start`
	#kill -9 `pidof sysmgr`
	#kill -9 `pidof eventmgr`
	#kill -9 `pidof detectHwEvent`

	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"b01odmv3"
	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"inter_conndv3"
	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"opmaintainv3"
	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"u01v3"   
	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"extccv3"
	#dbus-send --system --print-reply --dest=com.ctc.appframework1 /com/ctc/appframework1 com.ctc.appframework1.AppAgent.Stop string:"xrobotv3"
	
	num=`lsmod | awk '{print $1}'| grep m01_b01 | wc -l`
		
	if [ $num -ne 0 ]
	then
		sleep 5
		rmmod m01_b01
		rmmod maxnetdpi
		kill -9 `pidof m01-b01-inner`
		if [[ $cpu_type =~ ^EN75 ]] || [[ $cpu_type == FSL61167* ]] || [[ $cpu_type == FSL61168* ]]; then
			if [ "x$LINUX_VERSION" == "x6.6.23" ]; then
				iptables -t nat -F FWK_APP_PRE
				iptables -t nat -F FWK_APP_POST
			fi
		fi

		echo exit$i
		exit
		
	fi
	i=$(($i+1))
	
	sleep 5	
done
