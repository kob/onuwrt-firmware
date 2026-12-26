#!/bin/sh

if [ -z "$1" ]; then
  exit 0
fi

doFunc()
{
  if [ "$1" = "all" ] || [ "$1" = "listenPort" ]; then
    #web进程监听端口
    mkdir -p /var/log/debug/
    netstat -natp > /var/log/debug/fh_debuglog_web.log
  fi

  if [ "$1" = "all" ] || [ "$1" = "log" ] || [ "$1" = "detailLog" ]; then
    #开启web日志
    logmgr -m 1
    logmgr -n web -l 7
    logmgr -n web -e 1
    rm /fhconf/log_disable
  fi

  if [ "$1" = "all" ] || [ "$1" = "detailLog" ]; then
    #开启web详细日志
    touch /var/web_log_enable
  fi
  
  if [ "$1" = "close" ]; then
    #关闭日志
    logmgr -n web -e 0
    rm /var/web_log_enable
  fi
}

for arg in $*
do
  doFunc $arg
done
