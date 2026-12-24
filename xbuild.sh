#!/bin/bash
# XBuild 顶层入口（类似 OpenWrt 的 make menuconfig + 交互 shell）
# 用法：./xbuild.sh [menuconfig|oldconfig|info|prepare|apply-patches|compile|install|image|flash|cloud|shell|clean|distclean]
set -e
SDK=$(cd "$(dirname "$0")" && pwd)
XB="$SDK/03-custom/xbuild"
XB_MAKE="$XB/Makefile"
[ -f "$XB_MAKE" ] || { echo "ERROR: $XB_MAKE missing"; exit 1; }
CMD=${1:-info}
case "$CMD" in
    menuconfig|oldconfig|info|prepare|apply-patches|compile|install|image|mainimg|flash|cloud|clean|distclean|all)
        exec make -f "$XB_MAKE" "$CMD" ;;
    shell)
        exec bash --rcfile "$XB/shellrc.sh" -i ;;
    env)
        exec python3 "$XB/xbuild.py" env ;;
    *)
        echo "Usage: ./xbuild.sh <menuconfig|oldconfig|info|prepare|apply-patches|compile|install|image|flash|cloud|shell|clean|all>"
        exit 2 ;;
esac
