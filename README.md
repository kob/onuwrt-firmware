# onuwrt-firmware — 整合源（XG040 固件装配与打包）

对应底座源 `onuwrt-baserootfs`（只存自定义 config + patch，直接引用 ImmortalWrt 官源）。
本仓库负责原厂 vendorroot + 自研包 + 交互装配与镜像打包。

## 目录

```
xbuild.sh                     # 交互入口（whiptail menuconfig / 构建 shell）
xbuild.config                 # XBuild 当前选择
base.lock                     # 锁定的底座版本 + SHA256
scripts/pull-base.sh          # 拉取并校验底座 rootfs
03-custom/xbuild/             # XBuild 交互配置与装配逻辑（Config.in / xbuild.py / Makefile ...）
patches/vendorroot/           # 6 个原厂 vendorroot 补丁
image/                        # 装配/校验/版本/squashfs 脚本
02-vendorroot/                # 原厂 vendorroot（约 107M，需从设备/原厂包同步）
```

## 本地流程

```bash
# 0. 同步原厂 vendorroot（不入 git，约 107M）
bash scripts/sync-vendorroot.sh /mnt/build/OnuWRT-V2/02-vendorroot

# 1. 拉底座并校验（本地模式指向已有 base-rootfs tar.gz）
bash scripts/pull-base.sh local /mnt/build/OnuWRT-V2/image/base-artifact/base-rootfs-20261223.tar.gz

# 2. 交互配置 / 构建
bash ./xbuild.sh menuconfig
bash ./xbuild.sh all
```

## 云端流程

GitHub Actions 按 `base.lock` 从 `onuwrt-baserootfs` Release 拉取底座 rootfs，
校验 SHA256 后依次跑 `prepare / compile / install / image`。

## 与底座源的边界

- 底座源：编译前改源码（patch + seed config），产出带 SHA256 的 base rootfs。
- 整合源：编译后改文件系统（vendorroot、软链、自研包、rc.d、版本戳、squashfs/mainimg）。
