# onuwrt-firmware（XG-040G & TF 固件装配仓库）

本仓库只负责**固件层装配**：把上游底座 rootfs、外编内核模块与原厂闭源 `vendorroot` 组合，
叠加自研 OpenWrt 包与配置补丁，产出 XG-PON / EPON 两种固件（squashfs 与 mainimg）。

## 仓库职责边界（三仓分离）

| 仓库 | 职责 | 本仓库如何消费 |
| --- | --- | --- |
| `kob/onuwrt-baserootfs` | 纯底座 rootfs 编译（OpenWrt/ImmortalWrt 基线、基础服务与底座包，**不含**设备 vendorroot 与自研 ONU 包） | `base.lock` 锁定版本 → `scripts/pull/pull-base.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-kbuild` | 面向闭源 6.6.23 内核外编的内核模块（当前为 `nf_tproxy_shim.ko`） | `kbuild.lock` 锁定版本 → `scripts/pull/pull-kbuild.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-firmware`（本仓库） | 原厂 vendorroot、设备侧 `lib/modules/6.6.23` ko、自研软件包、装配规则与固件打包 | 本仓库源码 + `vendor/blobs/` 归档 |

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
│   └── blobs/                 # vendorroot-xg040g.tar.gz、ubi-tools-xg040.tar.gz、XGPON/EPON 原厂 kernel（各 6MB FIT）
├── patches/
│   ├── base-rootfs/           # 作用于底座 rootfs 的设备级补丁（inittab / platform.sh / gpio / firstboot 等）
│   └── vendorroot/            # 历史 vendorroot 基线差异参考（仅信息性预检，不自动打进固件）
├── scripts/
│   ├── pull/                  # 外部/归档物料拉取与准备
│   │   ├── pull-base.sh       # 拉底座 rootfs -> out/rootfs（local <tar> 或 release）
│   │   ├── pull-kbuild.sh     # 拉外编 ko + 注入 kmods/lib/modules/6.6.23 + 生成 depmod 索引与 modules.d
│   │   ├── pull-vendorroot.sh # 解包 vendorroot -> out/vendorroot/files，补 UBI 工具到 out/rootfs
│   │   └── sync-vendorroot.sh # 从外部目录同步 vendorroot 到 out/vendorroot/files
│   ├── rootfs/                # rootfs 装配与门禁脚本（被 Makefile 调用，不直接进镜像）
│   │   ├── apply-base-rootfs-patches.sh
│   │   ├── ensure-root-symlinks.sh   # 5 条根软链 -> /vendorroot/* 及 /opt 树（与 xbuild.py ROOT_LINKS 同源）
│   │   ├── fix-vendorroot-dnsmasq.sh # 防原厂进程杀 dnsmasq
│   │   ├── auto-rc-links.sh         # 按 START 生成 rc.d 链 + 清理失效链
│   │   ├── gen-version.sh           # 写版本戳（型号表 model-version-table.conf）
│   │   └── apply-vendorroot-patches.sh # patches/vendorroot 历史基线的信息性预检工具
│   ├── image/                 # 镜像打包
│   │   ├── build-rootfs-variants.sh # 生成 XG-PON(mode=4)/EPON(mode=2) squashfs
│   │   └── build-image.sh           # kernel(6MB FIT) + rootfs(40MB 槽零填充) -> mainimg(48,234,496 B)
│   └── test/
│       └── smoke-check.sh     # 固件不变量冒烟检查（任一 FAIL 阻断出包）
├── .github/workflows/build-firmware.yml  # GitHub Actions 自动构建与 Release 发布
└── out/                       # 全部构建中间产物与最终固件（.gitignore 忽略，源码树零污染）
    ├── downloads/             # 下载的底座 tar 与 kbuild ko / manifest
    ├── vendorroot/files/      # 解包后的原厂 vendorroot 源
    ├── rootfs/                # 装配中的 staging rootfs（CONFIG_L1_ARTIFACT 指向处）
    └── artifacts/             # 最终 rootfs-ponfix-{xgpon,xepon}.sqfs、onu-mainimg-40m-*.bin、MD5SUMS.txt
```

## 内核模块两类来源与加载策略（重要）

1. **`kmods/lib/modules/6.6.23/`（本仓库设备侧外置 ko）**
   - 由 `pull-kbuild.sh` 注入 `out/rootfs/lib/modules/6.6.23/`，并合并 `onuwrt-kbuild` 的 `nf_tproxy_shim.ko`，生成 depmod 索引。
   - 普通模块：最小 `/etc/modules.d/30-onu-6.6.23` 列表（`nft_redir`、`inet_diag`、`tcp_diag`、`udp_diag`、`raw_diag`），由系统 kmod 机制自动加载。`nft_redir` 是 fw4 DNS redirect 规则所需。
   - **带参数 shim 模块（tproxy/socket/shim 共 9 个 ko）**：依赖 `nf_tproxy_shim` 先导出 `udp4/udp6_lib_lookup` 的内核符号地址参数，`kmodloader` 无法传参，**禁止放入 `modules.d`**，统一由 `packages/onu-init` 的 `/etc/init.d/onu-nft-extra`（`START=18`）调用 `/etc/rc.d/onu_nft_extra.sh` 显式 insmod。
2. **原厂 `vendorroot` 内的官方 ko**
   - 固定在 `vendorroot-xg040g.tar.gz` 中，不在宿主机 `/etc/modules.d` 重复声明。
   - 加载方式**维持原厂**：由原厂启动链（`/vendorroot/etc/rcS`、`rc.d/ko_install.sh`、chroot 内脚本）负责按原厂顺序与参数加载。

## 本地完整构建（Linux 构建机，需 `squashfs-tools`、`kmod`(depmod)、`mtd-utils`、`python3`）

```bash
# 1. 拉取并解包底座 rootfs（私有 Release 需 export GH_TOKEN=...；或 local 指定本地 tar 包）
bash scripts/pull/pull-base.sh release
# bash scripts/pull/pull-base.sh local /path/to/base-rootfs-<ver>.tar.gz

# 2. 拉取外编 ko，注入 kmods ko，生成 depmod 索引与最小 modules.d
bash scripts/pull/pull-kbuild.sh

# 3. 解包仓库自带原厂 vendorroot 与 UBI 工具（vendor/blobs/）
bash scripts/pull/pull-vendorroot.sh

# 4. 分层装配、rc.d 生成、版本戳、PON 变体 squashfs + mainimg + 冒烟门禁
./xbuild.sh info
./xbuild.sh prepare
./xbuild.sh compile
./xbuild.sh install
./xbuild.sh image
```

产物位于 `out/artifacts/`：
- `rootfs-ponfix-xgpon.sqfs`、`rootfs-ponfix-xepon.sqfs`
- `onu-mainimg-40m-xgpon.bin`、`onu-mainimg-40m-xepon.bin`（`0x600000` kernel + `0x2800000` rootfs 槽 = `0x2E00000` / 48,234,496 字节）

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

`.github/workflows/build-firmware.yml` 在 push / workflow_dispatch 时自动执行：
1. 安装依赖（含 `squashfs-tools`）→ `pull-base.sh release`（支持输入 `base_version` 覆盖）→ `pull-kbuild.sh`（支持 `kbuild_version` 覆盖）→ `pull-vendorroot.sh`。
2. `./xbuild.sh info prepare compile install image`（`PON_VARIANT` 输入控制变体，默认 `both`）。
3. 冒烟检查 `scripts/test/smoke-check.sh` → 生成 `MD5SUMS.txt` → 上传 artifact / 发布 Release。
