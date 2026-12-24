# shellrc.sh — 交互构建 shell 环境（由 `./xbuild.sh shell` 加载）
XB=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
export XB
export SDK=$(cd "$XB/../.." && pwd)
export IMG="$SDK/image"
export XBUILD_CONFIG="${XBUILD_CONFIG:-$SDK/xbuild.config}"
export PATH="$XB:$IMG:$SDK/03-custom/scripts:$PATH"
eval "$(python3 "$XB/xbuild.py" env)"

# 常用别名：和 OpenWrt 构建习惯保持一致
alias xb='make -f "$XB/Makefile"'
alias xbmenu='make -f "$XB/Makefile" menuconfig'
alias xbinfo='make -f "$XB/Makefile" info'
alias xbbuild='make -f "$XB/Makefile" all'
alias xbsh='bash --rcfile "$XB/shellrc.sh" -i'

# 快捷函数
xb-stage() { echo "STAGING=$SDK/${CONFIG_L1_ARTIFACT}"; ls -ld "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-gate()  { bash "$XB/ensure-root-symlinks.sh" --check-only "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-links() { bash "$XB/ensure-root-symlinks.sh" "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-variants() { ls -lh "$IMG"/rootfs-ponfix-*.sqfs 2>/dev/null; }

export PS1='[xbuild:\w]\$ '
cat <<'EOF'
====================================================================
 XBuild 交互构建 shell — 4 层 XG-040G SDK
   01-imm-base    ImmortalWrt arm64 底座（云端全量编译）
   02-vendorroot  原厂 vendorroot（单一真源）
   03-custom      自研包 / fixup / 构建系统
   04-patches     immortalwrt / vendorroot 分开的补丁
 命令: xbmenu(配置)  xbinfo(查看)  xb prepare/compile/install/image
       xbbuild(全流程)  xb-gate(软链校验)  xb-links(重建软链)
 配置: xbuild.config（改 Config.in 可加新选项）
====================================================================
EOF
