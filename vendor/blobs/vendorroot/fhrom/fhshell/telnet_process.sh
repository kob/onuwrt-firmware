#!/bin/sh
# [onuwrt-disable-telnet] OnuWRT 移除 telnet 服务；保留原厂调用入口但永不启动 telnetd。
# 若历史调用方传 on/off，这里只做清理并直接退出。
killall telnetd >/dev/null 2>&1 || true
iptables -w -D CHAIN_SERVICE -i br0 -p tcp --dport 23 -j ACCEPT >/dev/null 2>&1 || true
exit 0
