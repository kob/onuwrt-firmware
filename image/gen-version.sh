#!/bin/bash
# XG-040 版本号自动生成 —— 编译选型时按激活的型号自动拼装版本戳
#
# 命名规范（用户定）：OnuWRT R<日期>-<芯片系列>-<厂家>-<设备型号>
#   - 日期：构建当天 date +%y.%m.%d，如 R26.11.29
#   - 型号段：从 .config 里激活的 onu-vendor-blob-<型号> 包查型号表得到
#
# 选型来源（两个入口，优先级从高到低）：
#   1) 环境变量 MODEL（build.sh 里的 MODEL=xg040g）
#   2) .config 中 CONFIG_PACKAGE_onu-vendor-blob-<型号>=y（真正被编进镜像的型号）
#
# 型号段表在 image/model-version-table.conf，格式：
#   <型号>|<芯片系列-厂家-设备型号>
# 新增型号：在该表加一行即可，无需改本脚本。
#
# 输出（覆盖写，保证编译产物戳与选型一致）：
#   $R/etc/xg040-build  = OnuWRT R<日期>-<型号段>
#   $R/etc/xg040-cfgver = R<日期>-<型号段>
#
set -e
SDK=$(cd "$(dirname "$0")/.." && pwd)
TABLE=$SDK/image/model-version-table.conf
R=${ROOTFS_DIR:-$SDK/build_dir/target-aarch64_generic_musl/root-armsr}

say() { echo "[gen-version] $*"; }

[ -f "$TABLE" ] || { say "ERROR: 型号表缺失: $TABLE"; exit 1; }

# 1) 确定型号
MODEL=${MODEL:-}
if [ -z "$MODEL" ]; then
    # 从 .config 找激活的型号 blob 包（排除 common/base）
    for m in $(grep -oP '(?<=^CONFIG_PACKAGE_onu-vendor-blob-)[a-z0-9]+(?==y)' "$SDK/.config" 2>/dev/null); do
        case "$m" in common|base) continue ;; esac
        MODEL=$m
        break
    done
fi
[ -n "$MODEL" ] || { say "ERROR: 无法确定型号（MODEL 未设且 .config 无激活型号 blob）"; exit 1; }

# 2) 查型号段
SEG=$(awk -F'|' -v m="$MODEL" '$1==m {print $2; exit}' "$TABLE")
[ -n "$SEG" ] || { say "ERROR: 型号 $MODEL 在型号表中无定义"; exit 1; }

# 3) 日期 + 拼装
DATE_TAG=$(date +%y.%m.%d)
FULL="OnuWRT R${DATE_TAG}-${SEG}"
SHORT="R${DATE_TAG}-${SEG}"

# 4) 写入 build_dir（打包进镜像的实际文件；package 源里的旧值会被 package/install 覆盖）
[ -d "$R/etc" ] || { say "ERROR: rootfs etc 不存在: $R/etc"; exit 1; }
printf '%s\n' "$FULL" > "$R/etc/xg040-build"
printf '%s\n' "$SHORT" > "$R/etc/xg040-cfgver"
chmod 644 "$R/etc/xg040-build" "$R/etc/xg040-cfgver"

say "model=$MODEL  seg=$SEG  date=$DATE_TAG"
say "xg040-build  = $FULL"
say "xg040-cfgver = $SHORT"
say "GEN_VERSION_OK"
