#!/bin/bash
# gen-version.sh — 生成可溯源的固件版本戳、系统发行信息、banner 与机读溯源清单
# 版本格式：R<YY.MM.DD>-<型号>-<固件短sha>[-dirty]
#   例：R26.12.26-xg040g-66e1e26
# 输出（全部写入 staging rootfs）：
#   /etc/xg040-build      = OnuWRT R<日期>-<型号>-<sha>[-dirty]   （纯文本行，非 shell 赋值）
#   /etc/xg040-cfgver     = R<日期>-<长运营商型号段>               （保留原有长格式兼容旧工具）
#   /etc/openwrt_release  = 更新 DISTRIB_DESCRIPTION="OnuWRT ..."  （LuCI 概览 / ubus system board 可见）
#   /etc/banner           = OnuWRT 标识 + 固件版本 + 底座版本
#   /etc/onu-build-info   = KEY=VALUE 机读溯源清单（commit / 构建时间 / 底座SHA / kbuild / PON模式）
set -e
SDK=$(cd "$(dirname "$0")/../.." && pwd)
TABLE="$SDK/scripts/rootfs/model-version-table.conf"
R=${ROOTFS_DIR:-$SDK/out/rootfs}

say() { echo "[gen-version] $*"; }

[ -f "$TABLE" ] || { say "ERROR: 型号表缺失: $TABLE"; exit 1; }
[ -d "$R/etc" ] || { say "ERROR: rootfs etc 不存在: $R/etc"; exit 1; }

# 1) 型号
MODEL=${MODEL:-}
if [ -z "$MODEL" ]; then
    for m in $(grep -oP '(?<=^CONFIG_PACKAGE_onu-vendor-blob-)[a-z0-9]+(?==y)' "$SDK/xbuild.config" 2>/dev/null); do
        case "$m" in common|base) continue ;; esac
        MODEL=$m
        break
    done
fi
[ -n "$MODEL" ] || { say "ERROR: 无法确定型号"; exit 1; }
SEG=$(awk -F'|' -v m="$MODEL" '$1==m {print $2; exit}' "$TABLE")
[ -n "$SEG" ] || { say "ERROR: 型号 $MODEL 在型号表中无定义"; exit 1; }

# 2) commit / 分支 / dirty 标记
if [ -n "${FW_COMMIT:-}" ]; then
    FULL_SHA="$FW_COMMIT"
    SHORT_SHA=$(printf '%s' "$FW_COMMIT" | cut -c1-7)
elif [ -n "${GITHUB_SHA:-}" ]; then
    FULL_SHA="$GITHUB_SHA"
    SHORT_SHA=$(printf '%s' "$GITHUB_SHA" | cut -c1-7)
else
    FULL_SHA=$(git -C "$SDK" rev-parse HEAD 2>/dev/null || echo unknown)
    SHORT_SHA=$(git -C "$SDK" rev-parse --short=7 HEAD 2>/dev/null || echo unknown)
fi
DIRTY=""
if [ -z "${GITHUB_ACTIONS:-}" ] && [ "${FW_ALLOW_DIRTY:-}" != "0" ]; then
    if [ -n "$(git -C "$SDK" status --porcelain --untracked-files=no 2>/dev/null)" ]; then
        DIRTY="-dirty"
    fi
fi

BRANCH=${FW_BRANCH:-${GITHUB_REF_NAME:-$(git -C "$SDK" rev-parse --abbrev-ref HEAD 2>/dev/null || echo local)}}
DATE_TAG=$(date +%y.%m.%d)
BUILD_EPOCH=$(date +%s)
BUILD_TIME_UTC=$(date -u -d "@$BUILD_EPOCH" '+%Y-%m-%d %H:%M:%S UTC' 2>/dev/null || date -u '+%Y-%m-%d %H:%M:%S UTC')
VER="R${DATE_TAG}-${MODEL}-${SHORT_SHA}${DIRTY}"
FULL="OnuWRT ${VER}"

# 3) 底座与外编 ko 溯源
BASE_VER=""; BASE_SHA=""
if [ -f "$SDK/base.lock" ]; then
    BASE_VER=$(sed -n 's/^BASE_VERSION=//p' "$SDK/base.lock" | tail -1 | tr -d '"'"'"'')
    BASE_SHA=$(sed -n 's/^BASE_ROOTFS_SHA256=//p' "$SDK/base.lock" | tail -1 | tr -d '"'"'"'')
fi
[ -n "${BASE_VERSION_OVERRIDE:-}" ] && BASE_VER="${BASE_VERSION_OVERRIDE} (override)"
KBUILD_REL=""
if [ -f "$SDK/kbuild.lock" ]; then
    KBUILD_REL=$(sed -n 's/^KBUILD_RELEASE=//p' "$SDK/kbuild.lock" | tail -1 | tr -d '"'"'"'')
fi
RUN_URL=""
if [ -n "${GITHUB_SERVER_URL:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ] && [ -n "${GITHUB_RUN_ID:-}" ]; then
    RUN_URL="${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}"
fi

# 4) 写版本文件
printf '%s\n' "$FULL" > "$R/etc/xg040-build"
printf 'R%s-%s\n' "$DATE_TAG" "$SEG" > "$R/etc/xg040-cfgver"
chmod 644 "$R/etc/xg040-build" "$R/etc/xg040-cfgver"

# openwrt_release：对齐 DISTRIB_ID / DISTRIB_RELEASE / DISTRIB_REVISION / DISTRIB_DESCRIPTION，
# 使 LuCI 底栏（${DISTRIB_ID} ${DISTRIB_RELEASE} ${DISTRIB_REVISION}）直接显示 OnuWRT <分支> R<版本>-<sha>
if [ -f "$R/etc/openwrt_release" ]; then
    sed -i         -e "s|^DISTRIB_ID=.*|DISTRIB_ID='OnuWRT'|"         -e "s|^DISTRIB_RELEASE=.*|DISTRIB_RELEASE='${BRANCH}'|"         -e "s|^DISTRIB_REVISION=.*|DISTRIB_REVISION='${VER}'|"         -e "s|^DISTRIB_DESCRIPTION=.*|DISTRIB_DESCRIPTION='${FULL}'|"         "$R/etc/openwrt_release"
fi

# banner
cat > "$R/etc/banner" <<EOF
   ____              __    __ ______
  / __ \ ____  _   _/ |  / / |___  /
 / / / // __ \| | / /  |/ /    / /
/ /_/ // / / /| |/ //|\  \   / /
\____//_/ /_/  \___//_| \_\ /_/

 ---------------------------------------------------------
  ${FULL}
 ---------------------------------------------------------
  Base:    ${BASE_VER:-unknown}
  Build:   ${BUILD_TIME_UTC}
  Commit:  ${SHORT_SHA}${DIRTY} (${BRANCH})
 ---------------------------------------------------------
EOF
chmod 644 "$R/etc/banner"

# 机读溯源文件（KEY='VALUE'，可用 . 加载）
cat > "$R/etc/onu-build-info" <<EOF
FW_VERSION='${VER}'
FW_FULL='${FULL}'
FW_BRANCH='${BRANCH}'
FW_COMMIT='${FULL_SHA}'
FW_DIRTY='${DIRTY#-}'
BUILD_TIME_UTC='${BUILD_TIME_UTC}'
BUILD_EPOCH='${BUILD_EPOCH}'
FW_RUN_URL='${RUN_URL}'
BASE_VERSION='${BASE_VER}'
BASE_SHA256='${BASE_SHA}'
KBUILD_RELEASE='${KBUILD_REL}'
MODEL='${MODEL}'
PON_VARIANT='both'
EOF
chmod 644 "$R/etc/onu-build-info"

say "fw=${FULL} branch=${BRANCH} base=${BASE_VER:-unknown}"
say "GEN_VERSION_OK"
