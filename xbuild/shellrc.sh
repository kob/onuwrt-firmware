# shellrc.sh — 交互构建 shell 环境（由 `./xbuild.sh shell` 加载）
XB=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
export XB
export SDK=$(cd "$XB/.." && pwd)
export OUT="$SDK/out"
export XBUILD_CONFIG="${XBUILD_CONFIG:-$SDK/xbuild.config}"
export PATH="$XB:$SDK/scripts/rootfs:$SDK/scripts/image:$PATH"
eval "$(python3 "$XB/xbuild.py" env)"

# 常用别名：和 OpenWrt 构建习惯保持一致
alias xb='make -f "$XB/Makefile"'
alias xbmenu='make -f "$XB/Makefile" menuconfig'
alias xbinfo='make -f "$XB/Makefile" info'
alias xbbuild='make -f "$XB/Makefile" all'
alias xbsh='bash --rcfile "$XB/shellrc.sh" -i'

# 快捷函数
xb-stage() { echo "STAGING=$SDK/${CONFIG_L1_ARTIFACT}"; ls -ld "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-gate()  { bash "$SDK/scripts/rootfs/ensure-root-symlinks.sh" --check-only "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-links() { bash "$SDK/scripts/rootfs/ensure-root-symlinks.sh" "$SDK/${CONFIG_L1_ARTIFACT}"; }
xb-variants() { ls -lh "$OUT"/artifacts/rootfs-ponfix-*.sqfs 2>/dev/null; }

export PS1='[xbuild:\w]\$ '
cat <<'EOF'
====================================================================
 XBuild 交互构建 shell — onuwrt-firmware
   packages/         自研 OpenWrt 包（onu-init / onu-rpcd / luci-app-onu）
   kmods/            外置 6.6.23 内核模块（设备厂商 ABI 对齐 ko + modules.builtin 索引）
   vendor/blobs/     原厂闭源物料（vendorroot 归档、kernel 镜像、UBI 工具）
   patches/          base-rootfs 与 vendorroot 补丁
   out/              所有 staging 与最终固件产物（不入 git）
 命令: xbmenu(配置)  xbinfo(查看)  xb prepare/compile/install/image
       xbbuild(全流程)  xb-gate(软链校验)  xb-links(重建软链)
 配置: xbuild.config（改 xbuild/Config.in 可加新选项）
====================================================================
EOF
