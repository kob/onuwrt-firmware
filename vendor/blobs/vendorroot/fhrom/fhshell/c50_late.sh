#!/bin/sh
PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi

cpu_type=`uci -c /var get deviceinfo.cpu_type.value`
echo "cpu_type=$cpu_type"

killall -9 process_check.sh
killall -9 monitor_java.sh
killall -9 java
killall -9 wifiguest
killall -9 bundle_monitor
#kill
killall -9 sysmgr
killall -9 ponmgr_cfg
killall -9 cfgmgr
killall -9 eventmgr
killall -9 wifimgr
killall -9 easymeshagent
killall -9 perrpheral
killall -9 firewalld
killall -9 lancc
killall -9 onu_igmpv3
killall -9 wancc
killall -9 fhomci
killall -9 sip
killall -9 rastatus
killall -9 protocolmgr
killall -9 gdecms
#killall -9 webs
killall -9 tr069
killall -9 dnsmasX
killall -9 adaptmgr
killall -9 dbuscheck
killall -9 dbus-daemon



killall -9 bundle_monitor
killall -9 monitor_java.sh

echo "timedelay test"
/userfs/bin/iwpriv ra8 set PercentageCtrl=1
/userfs/bin/iwpriv ra8 set PowerDropCtrl=30
/userfs/bin/iwpriv ra8 set ThermalDbgCmd=1:0

if [ $cpu_type == "EN7529CT" ]; then
echo "test 7529"
echo 1 > /proc/tc3162/npu_wifi_fast
fi

if [ $cpu_type == "FSL61167P" ]; then
echo "test 7581"
iwpriv ra0 set npu_fast_flag=1
fi

/usr/bin/brctl setageing br0 10000
/userfs/bin/hw_nat -N 3
/userfs/bin/hw_nat -U 300 300 300 300

/usr/bin/sys memwl 1fb570a0 200700fa
/usr/bin/sys memwl 1fb550a0 200700fa
iwpriv ra8 set vow_watf_en=1
iwpriv ra8 set vow_sch_ctrl=1-1
/userfs/bin/iwpriv ra8  set mgmrateset=1-2-7
/userfs/bin/iwpriv ra8  set muruDbgInfo=6-0
/userfs/bin/iwpriv ra8  set muruDbgInfo=7-7
/userfs/bin/iwpriv ra8  set mec_ctrl=1-65535-0
/userfs/bin/iwpriv ra8  set mec_ctrl=2-65535-1-2-46
/userfs/bin/iwpriv ra8  set muruDbgInfo=15-4
/userfs/bin/iwpriv ra8  set muruDbgInfo=16-1
/userfs/bin/iwpriv ra8  set TxBurst=0
/userfs/bin/iwpriv ra8  mac 820F30F4=01010101
/userfs/bin/iwpriv ra8  mac 820F2040=4008
/userfs/bin/iwpriv ra8  mac 820F2044=3f7fffff
/userfs/bin/iwpriv ra8  set set_muru_prot_frame_thr=9999
/userfs/bin/iwpriv ra8  set MibBucket=0
/userfs/bin/iwpriv ra8  set CmdTimeoutDbg=0

#RTS无限重传
iwpriv ra0 mac 820E2068=04001000
iwpriv ra8 mac 820F2068=04001000

iwpriv ra8 set APAifsn=1:1:1:1
iwpriv ra8 set APCwmin=1:3:2:1
iwpriv ra8 set APCwmax=1:3:2:1

iwpriv ra8 set multiToOne=0


