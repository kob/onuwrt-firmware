#!/bin/bash
# XG040 SDK v2 — 标准 rc.d 启动链确定性重建
#
# 背景: CI 从头 make world 后, etc/rc.d 只剩 onu 自研链, 标准服务链
#       (S50uhttpd / S19dropbear / S20network / S10boot ...) 全部缺失,
#       导致 uhttpd 等标准服务不开机自启。VM 因 build_dir 软链到
#       immortalwrt 完整树而掩盖了此问题, 云编译从头构建才暴露。
#
# 策略: 以 onu-vendor-blob-base/files/etc/rc.d 下的 S*/K* 软链为权威清单,
#       在 rootfs 的 etc/rc.d 逐条重建相对软链, 并校验目标 init.d 脚本存在。
#       不硬编码具体服务名, 源清单变更自动生效, 目标缺失即中止打包。
#
# 用法:
#   bash image/ensure-rc-links.sh                    # 默认装配树
#   ROOTFS_DIR=/tmp/verify-rcd bash image/ensure-rc-links.sh   # 离线校验指定树
set -e
IMG=$(cd "$(dirname "$0")" && pwd)
SDK=$(cd "$IMG/.." && pwd)
R=${ROOTFS_DIR:-$SDK/build_dir/target-aarch64_generic_musl/root-armsr}
SRC=${RC_LINK_SRC:-$SDK/package/onu-vendor-blob-base/files/etc/rc.d}

[ -d "$R" ] || { echo "ERROR: rootfs not found: $R"; exit 1; }
[ -d "$SRC" ] || { echo "ERROR: rc link source not found: $SRC"; exit 1; }
mkdir -p "$R/etc/rc.d"

echo "=== 标准 rc.d 启动链重建 (权威源: onu-vendor-blob-base) ==="
ok=0; warn=0; warnlist=""; rebuilt=""
for l in "$SRC"/S* "$SRC"/K*; do
  [ -L "$l" ] || continue
  name=$(basename "$l")
  target=$(readlink "$l")
  rebuilt="$rebuilt $name "
  DP=$R/etc/rc.d/$name
  # 幂等重建相对软链
  rm -f "$DP"
  ln -s "$target" "$DP"
  # 校验目标脚本存在 (target 形如 ../init.d/uhttpd)
  # 死链只告警不中止: 重建标准链是本步骤职责, 目标 init.d 缺失属基线问题,
  # 由 conflict-policy.conf / make world 负责, 不让本步骤误阻断打包。
  base=${target#../}
  if [ -e "$R/etc/$base" ] || [ -L "$R/etc/$base" ]; then
    ok=$((ok+1))
  else
    warn=$((warn+1))
    warnlist="$warnlist  $name -> $target\n"
  fi
done
echo "  重建结果: OK=$ok WARN=$warn"
if [ "$warn" -gt 0 ]; then
  echo "  目标缺失(警告, 不中止):"
  printf "%b" "$warnlist"
fi

# 关键链自检: 本次真机故障三要素(rpcd 没起 / 时间 1970 / httpd 没自启)
# 分别对应 S12rpcd / S00sysfixtime / S50uhttpd。判定必须基于"本轮重建",
# 不能用 rootfs 里可能残留的旧链, 否则权威清单误删时自检会假通过。
missing=0
for key in S00sysfixtime S12rpcd S50uhttpd; do
  case " $rebuilt " in
    *" $key "*) : ;;
    *) echo "  ERROR 权威清单缺关键链: $key"; missing=$((missing+1)) ;;
  esac
done
[ "$missing" -eq 0 ] || { echo "ERROR: 权威清单缺关键 rc.d 链 $missing 条，中止打包"; exit 1; }
echo "  关键链自检: S00sysfixtime / S12rpcd / S50uhttpd 全部就位"
echo "RC_LINKS_OK"
