# onuwrt-firmware（XG-040G & TF 固件装配仓库）

本仓库只负责**固件层装配**：把上游底座 rootfs、外编内核模块与原厂闭源 `vendorroot` 组合，
叠加自研 OpenWrt 包与配置补丁，产出 XG-PON / EPON 两种最终固件 mainimg（**主要用于网页升级**）；
squashfs 是打包 mainimg 用的中间 rootfs 变体。

## 仓库职责边界（三仓分离）

| 仓库 | 职责 | 本仓库如何消费 |
| --- | --- | --- |
| `kob/onuwrt-baserootfs` | 纯底座 rootfs 编译（OpenWrt/ImmortalWrt 基线、基础服务与底座包，**不含**设备 vendorroot 与自研 ONU 包） | `base.lock` 锁定版本 → `scripts/pull/pull-base.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-kbuild` | 面向闭源 6.6.23 内核外编的内核模块（当前为 `nf_tproxy_shim.ko`） | `kbuild.lock` 锁定版本 → `scripts/pull/pull-kbuild.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-firmware`（本仓库） | 原厂 vendorroot、设备侧 `lib/modules/6.6.23` ko、自研软件包、装配规则与固件打包 | 本仓库源码（含 `vendor/blobs/vendorroot` 源码目录） |

## 目录结构

```text
.
├── base.lock                  # 锁定的 onuwrt-baserootfs Release 版本与 SHA256
├── kbuild.lock                # 锁定的 onuwrt-kbuild Release 版本与 SHA256
├── xbuild.sh                  # 唯一构建入口（menuconfig / info / prepare / apply-patches / compile / install / image / mainimg / clean / distclean）
├── xbuild.config              # 当前构建配置（make menuconfig 生成，可用 CONFIG_ 覆盖）
├── Config.in -> xbuild/Config.in
├── xbuild/                    # XBuild 编排引擎（OpenWrt 风格配置 + Makefile target）
│   ├── Config.in              # 全部 CONFIG_* 选项定义
│   ├── xbuild.py              # menuconfig / oldconfig / info 实现
│   ├── Makefile               # prepare / apply-patches / compile / install / image 目标编排
│   └── shellrc.sh             # 交互 shell 环境辅助
├── packages/                  # 自研 OpenWrt 风格包（files/ 在 compile 阶段叠加到 rootfs）
│   ├── onu-init/              # 启动链、init.d、rc.d 固化脚本、hotplug、默认 UCI 配置、系统脚本
│   ├── onu-rpcd/              # LuCI rpcd 后端（luci.onu）、onu-ctl、onu_ponlib.lua
│   └── luci-app-onu/          # LuCI 前端页面（状态 / WAN / LAN / IPTV / 光模块 / 工厂 / 端口控制等）
├── kmods/                     # 外置 6.6.23 内核模块（厂商 ABI 对齐 ko 与 builtin 索引）
│   └── lib/modules/6.6.23/    # 与闭源 6.6.23 内核 ABI 对齐的 ko（nft_redir / nft_tproxy / nft_socket / *_diag / xt_* / nf_* 等）
├── vendor/                    # 原厂闭源物料（随仓库分发）
│   └── blobs/                 # vendorroot/（原厂源码目录）+ ubi-tools-xg040.tar.gz + XGPON/EPON kernel（各 6MB FIT）
├── patches/
│   ├── base-rootfs/           # 作用于底座 rootfs 的设备级补丁（inittab / platform.sh / gpio / firstboot 等）
├── scripts/
│   ├── pull/                  # 外部/归档物料拉取与准备
│   │   ├── pull-base.sh       # 拉底座 rootfs -> out/rootfs（local <tar> 或 release）
│   │   ├── pull-kbuild.sh     # 拉外编 ko + 注入 kmods/lib/modules/6.6.23 + 生成 depmod 索引与 modules.d
│   │   ├── pull-vendorroot.sh # 校验 vendor/blobs/vendorroot 源码，补 UBI 工具到 out/rootfs
│   ├── rootfs/                # rootfs 装配与门禁脚本（被 Makefile 调用，不直接进镜像）
│   │   ├── apply-base-rootfs-patches.sh
│   │   ├── ensure-root-symlinks.sh   # 5 条根软链 -> /vendorroot/* 及 /opt 树（与 xbuild.py ROOT_LINKS 同源）
│   │   ├── auto-rc-links.sh         # 按 START 生成 rc.d 链 + 清理失效链
│   │   ├── gen-version.sh           # 写版本戳（型号表 model-version-table.conf）
│   ├── image/                 # 镜像打包
│   │   ├── build-rootfs-variants.sh # 生成 XG-PON(mode=4)/EPON(mode=2) squashfs
│   │   └── build-image.sh           # kernel(6MB FIT) + rootfs(40MB 槽零填充) -> mainimg(48,234,496 B)
│   └── test/
│       └── smoke-check.sh     # 固件不变量冒烟检查（任一 FAIL 阻断出包）
├── .github/workflows/build-firmware.yml  # GitHub Actions 自动构建与 Release 发布
└── out/                       # 全部构建中间产物与最终固件（.gitignore 忽略，源码树零污染）
    ├── downloads/             # 下载的底座 tar 与 kbuild ko / manifest
    ├── rootfs/                # 装配中的 staging rootfs（CONFIG_L1_ARTIFACT 指向处）
    └── artifacts/             # onu-mainimg-<分支>-40m-{xgpon,xepon}.bin（网页升级最终固件）、rootfs-ponfix-<分支>-{xgpon,xepon}.sqfs（中间产物）、MD5SUMS.txt / SHA256SUMS.txt
```

## 内核模块两类来源与加载策略（重要）

1. **`kmods/lib/modules/6.6.23/`（本仓库设备侧外置 ko）**
   - 由 `pull-kbuild.sh` 注入 `out/rootfs/lib/modules/6.6.23/`，并合并 `onuwrt-kbuild` 的 `nf_tproxy_shim.ko`，生成 depmod 索引。
   - 普通模块：最小 `/etc/modules.d/30-onu-6.6.23` 列表（`nft_redir`、`inet_diag`、`tcp_diag`、`udp_diag`、`raw_diag`），由系统 kmod 机制自动加载。`nft_redir` 是 fw4 DNS redirect 规则所需。
   - **带参数 shim 模块（tproxy/socket/shim 共 9 个 ko）**：依赖 `nf_tproxy_shim` 先导出 `udp4/udp6_lib_lookup` 的内核符号地址参数，`kmodloader` 无法传参，**禁止放入 `modules.d`**，统一由 `packages/onu-init` 的 `/etc/init.d/onu-nft-extra`（`START=18`）调用 `/etc/rc.d/onu_nft_extra.sh` 显式 insmod。
2. **原厂 `vendorroot` 内的官方 ko**
   - 固定在 `vendor/blobs/vendorroot` 中，不在宿主机 `/etc/modules.d` 重复声明。
   - 加载方式**维持原厂**：由原厂启动链（`/vendorroot/etc/rcS`、`rc.d/ko_install.sh`、chroot 内脚本）负责按原厂顺序与参数加载。

## 本地完整构建（Linux 构建机，需 `squashfs-tools`、`kmod`(depmod)、`mtd-utils`、`python3`）

```bash
# 1. 拉取并解包底座 rootfs（私有 Release 需 export GH_TOKEN=...；或 local 指定本地 tar 包）
bash scripts/pull/pull-base.sh release
# bash scripts/pull/pull-base.sh local /path/to/base-rootfs-<ver>.tar.gz

# 2. 拉取外编 ko，注入 kmods ko，生成 depmod 索引与最小 modules.d
bash scripts/pull/pull-kbuild.sh

# 3. 校验原厂 vendorroot 源码目录并补 UBI 工具（vendor/blobs/）
bash scripts/pull/pull-vendorroot.sh  # vendorroot 在 vendor/blobs/vendorroot，compile 直接同步

# 4. 分层装配、rc.d 生成、版本戳、PON 变体 squashfs + mainimg + 冒烟门禁
./xbuild.sh info
./xbuild.sh prepare
./xbuild.sh compile
./xbuild.sh install
./xbuild.sh image
```

产物位于 `out/artifacts/`：
- `rootfs-ponfix-<branch>-xgpon.sqfs`、`rootfs-ponfix-<branch>-xepon.sqfs`：**构建中间产物**（供 mainimg 打包与调试），不直接刷入设备。
- `onu-mainimg-<branch>-40m-xgpon.bin`、`onu-mainimg-<branch>-40m-xepon.bin`：**最终可刷固件**（`0x2100` FIT kernel + `0x600000` squashfs rootfs，总长 `0x2E00000` = 48,234,496 字节）。

## 固件产物与网页升级（mainimg）

XG-040G 的 flash 只有 `/dev/mtd6` 可写（别名 `mtd3+mtd4`，kernel 6 MiB + rootfs 40 MiB = 46 MiB），
因此**不能单独刷 kernel 或 rootfs 分区，只能刷完整 mainimg**：

| 产物 | 用途 |
| --- | --- |
| `onu-mainimg-<branch>-40m-{xgpon,xepon}.bin` | **最终固件，主要用于网页升级**：LuCI「系统 → 备份与更新 → 上传固件」（底层 `sysupgrade` 写 `/dev/mtd6` 并回读校验） |
| `rootfs-ponfix-<branch>-{xgpon,xepon}.sqfs` | mainimg 打包用的 rootfs 变体，仅供构建/调试，不直接刷机 |
| `MD5SUMS.txt` / `SHA256SUMS.txt` | 发布包校验和 |

升级要点：
1. 按硬件 PON 模式选择 `xgpon` 或 `xepon`，并按底座线选择 `25.12`（主开发线）或 `24.10`（维护线）；升级后用 `MD5SUMS.txt` / `SHA256SUMS.txt` 校验文件完整性。
2. 网页升级勾选「保留配置」时 `UPGRADE_BACKUP` 非空，仅覆盖 `/dev/mtd6` 主镜像、保留 `/overlay/upper`；不勾选（或命令行 `sysupgrade -n`）时 `_xg040_reset_config` 先清空 `/overlay/upper` 内容（保留 upper 目录本身）再写主镜像。
3. 写入后 `mtd verify` 回读校验；失败会明确报错并停止，不会伪装升级成功。

## XBuild 常用命令

```bash
./xbuild.sh menuconfig      # OpenWrt 风格交互配置菜单
./xbuild.sh oldconfig       # 按 Config.in 补齐缺省项
./xbuild.sh info            # 打印配置摘要与包列表
./xbuild.sh apply-patches   # 单独对 out/rootfs 重放 patches/base-rootfs（幂等）
./xbuild.sh compile         # 装配 staging（底座补丁 + vendorroot + 软链 + packages/*/files）
./xbuild.sh install         # rc.d 链接生成与清理 + 版本戳
./xbuild.sh image           # squashfs 变体 + smoke-check + mainimg
PON_VARIANT=xgpon ./xbuild.sh image   # 仅打 XG-PON
./xbuild.sh clean           # 仅清 out/artifacts
./xbuild.sh distclean       # 清整个 out/ 与 xbuild.config
```

`packages/` 下自研包目录的 `files/` 原样叠加到 staging 根目录（`cp -a packages/<pkg>/files/. out/rootfs/`）。
开发自研脚本或配置时，直接修改 `packages/onu-init/files/...` 或 `patches/base-rootfs/*.patch`。

## GitHub Actions（CI）

.github/workflows/build-firmware.yml 通过 `workflow_dispatch` 手动触发（输入：`pon_variant` 默认 `both`、`publish_release` 默认 `true`、`base_version` / `kbuild_version` 留空则用 `base.lock` / `kbuild.lock` 固定版本）：
1. 安装依赖（含 `squashfs-tools`）→ `pull-base.sh release` → `pull-kbuild.sh` → `pull-vendorroot.sh`。
2. `./xbuild.sh info prepare compile install image` 生成对应 PON 变体的 squashfs 与 mainimg。
3. `scripts/test/smoke-check.sh` 全项通过才出包 → 生成 `MD5SUMS.txt` / `SHA256SUMS.txt` → 上传 artifact，并在 `publish_release=true` 时发布 Release（`fw-<branch>-r<N>`）。
