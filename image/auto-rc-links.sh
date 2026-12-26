#!/bin/bash
# XG040 SDK v2 — 通用 rc.d 链自动生成（方案2：按脚本 START/STOP 声明）
#
# 背景: onu 自研服务的 S*/K* 链本应由各包安装时 procd 依据 init.d 脚本的
#       START/STOP 声明自动生成。云编译从头 make world 时这一步漏掉，导致
#       onu-cfgrestore/onu-portctl/onu-rps/igmpproxy/onu-accel 等
#       服务链缺失，开机不自启。不能硬套老固件的静态清单（SDK 已迭代），
#       改为扫描声明自动重建，新服务自动覆盖。
#
# 策略: 幂等增量——只补缺失的链，不删已存在的链（保留手工/历史命名，如
#       S99_xg040-ovl-confirm）。脚本无 START/STOP 声明或目标脚本不存在则跳过。
#       START=00/STOP=09 等按两位补零。统一按 init.d 的 START/STOP
#       声明生成 /etc/rc.d 服务链。
#
# 用法:
#   bash image/auto-rc-links.sh
#   ROOTFS_DIR=/tmp/verify bash image/auto-rc-links.sh
set -e
IMG=$(cd "$(dirname "$0")" && pwd)
SDK=$(cd "$IMG/.." && pwd)
R=${ROOTFS_DIR:-$SDK/build_dir/target-aarch64_generic_musl/root-armsr}
ID=$R/etc/init.d
RD=$R/etc/rc.d

[ -d "$ID" ] || { echo "ERROR: init.d not found: $ID"; exit 1; }
mkdir -p "$RD"

echo "=== 通用 rc.d 链自动生成 (扫描 /etc/init.d START/STOP) ==="
created=0; exist=0; skipped=0
for f in "$ID"/*; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  st=$(grep -m1 '^START=' "$f" 2>/dev/null | sed 's/^START=//' | tr -d '\r" ')
  sp=$(grep -m1 '^STOP=' "$f" 2>/dev/null | sed 's/^STOP=//' | tr -d '\r" ')
  # START -> S<NN><name>
  case "$st" in
    ''|*[!0-9]*) : ;;
    *)
      sl=$(printf '%02d' "$((10#$st))")
      L="S${sl}${name}"
      DP="$RD/$L"
      if [ -e "$DP" ] || [ -L "$DP" ]; then
        exist=$((exist+1))
      elif ln -s "../init.d/$name" "$DP" 2>/dev/null; then
        echo "  + $L -> ../init.d/$name"
        created=$((created+1))
      else
        echo "  WARN 无法创建 $L"; skipped=$((skipped+1))
      fi ;;
  esac
  # STOP -> K<NN><name>
  case "$sp" in
    ''|*[!0-9]*) : ;;
    *)
      sl=$(printf '%02d' "$((10#$sp))")
      L="K${sl}${name}"
      DP="$RD/$L"
      if [ -e "$DP" ] || [ -L "$DP" ]; then
        exist=$((exist+1))
      elif ln -s "../init.d/$name" "$DP" 2>/dev/null; then
        echo "  + $L -> ../init.d/$name"
        created=$((created+1))
      else
        echo "  WARN 无法创建 $L"; skipped=$((skipped+1))
      fi ;;
  esac
done
echo "  链统计: 已存在=$exist 新增=$created 失败=$skipped"

# 清理指向已不存在 init.d 脚本的失效软链（如已删除服务残留的旧链）
pruned=0
for lnk in "$RD"/*; do
  [ -L "$lnk" ] || continue
  tgt=$(readlink "$lnk")
  case "$tgt" in
    ../init.d/*|*/init.d/*)
      svc=$(basename "$tgt")
      if [ ! -f "$ID/$svc" ]; then
        rm -f "$lnk"; pruned=$((pruned+1))
      fi ;;
  esac
done
echo "  失效链清理: 删除=$pruned"

# 关键 onu 服务链自检：仅当对应 init.d 脚本存在时才校验（已删除的脚本不报警）
for key in S20onu-cfgrestore S22onu-portctl S95onu-rps S99igmpproxy S99onu-accel S99onu-tuning S18onu-nft-extra; do
  svc=${key#S??}
  [ -f "$ID/$svc" ] || continue
  if [ ! -e "$RD/$key" ] && [ ! -L "$RD/$key" ]; then
    echo "  WARN 关键链缺: $key (脚本可能已裁剪)"
  fi
done

echo "RC_AUTO_LINKS_OK"
