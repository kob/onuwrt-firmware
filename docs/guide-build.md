# 编译与发布

[返回首页](../README.md)

## Fork 后用 GitHub Actions 编译固件

> [!IMPORTANT]
> 本仓库不独立构建：它会从 **onuwrt-baserootfs** 拉取底座 rootfs，从 **onuwrt-kbuild** 拉取外编内核模块。
> 在自己的账号下完整构建需要把这三个仓库**一起 Fork**（`onuwrt-kbuild` 为私有仓，需有上游访问权限才能 Fork/读取）。
> 要编译 24.10，创建固件仓 Fork 前请取消勾选 **Copy the 25.12 branch only**，把两个固件分支一起复制。

### 1. Fork 三个仓库

依次 Fork 以下仓库到自己账号，并启用各仓的 **Actions**：

1. [`onuwrt-baserootfs`](https://github.com/kob/onuwrt-baserootfs) — 产出底座 rootfs
2. [`onuwrt-kbuild`](https://github.com/kob/onuwrt-kbuild) — 产出外编内核模块（私有仓库）
3. [`onuwrt-firmware`](https://github.com/kob/onuwrt-firmware) — 最终固件装配

### 2. 先在自己 Fork 的 baserootfs 仓跑出底座

打开自己 Fork 的 `onuwrt-baserootfs`：**Actions → Build XG040 ImmortalWrt Base → Run workflow**，`publish_release` 保持 `true`。它会按 `upstream.lock` 锁定 ImmortalWrt 官源构建，成功后发布 Release，标签为 `BASE_VERSION`，包含：

- `base-rootfs-<BASE_VERSION>.tar.gz`
- `BASE-MANIFEST.txt`（内含 `BASE_ROOTFS_SHA256`）

> 提示：该工作流末尾 **Trigger firmware rebuild on new base release** 会向 `<当前 owner>/onuwrt-firmware`（可用 repo variable `FIRMWARE_REPO` 覆盖）发 dispatch，令牌取 `secrets.FIRMWARE_REPO_TOKEN`（兼容旧名 `BASE_REPO_TOKEN`，需 `Actions: write` 权限）。在自己的 Fork 里无需删除该步骤：未配置令牌时会自动跳过，不影响底座 Release。

### 3. 再在自己 Fork 的 kbuild 仓跑出内核模块

打开自己 Fork 的 `onuwrt-kbuild`：**Actions → Build kbuild 6.6.23 → Run workflow**（或推送 `xg040gmd&tf` 分支）。成功后发布 Release `kbuild-6.6.23-<运行号>`，包含 `nf_tproxy_shim.ko` 和 `KBUILD-MANIFEST.txt`（内含 `MODULE_SHA256_nf_tproxy_shim.ko`）。

> 同样，工作流末尾向 `<当前 owner>/onuwrt-firmware` 发 dispatch 并使用 `secrets.FIRMWARE_REPO_TOKEN`（兼容 `BASE_REPO_TOKEN`）；未配置令牌时自动跳过，不会使工作流失败。

### 4. 把固件仓的依赖指向自己的两个 Fork

在自己 Fork 的 `onuwrt-firmware` 目标分支（`25.12` 或 `24.10`）修改并提交：

| 文件 | 要改的字段 | 填写来源 |
| --- | --- | --- |
| `base.lock` | `BASE_REPO` | 你的 baserootfs Fork 地址；`BASE_VERSION`、`BASE_ROOTFS_NAME`、`BASE_ROOTFS_SHA256` 取自第 2 步的 Release 与 `BASE-MANIFEST.txt` |
| `kbuild.lock` | `KBUILD_REPO` | 你的 kbuild Fork 地址；`KBUILD_RELEASE`、`KBUILD_MODULE_SHA256` 取自第 3 步的 Release 与 `KBUILD-MANIFEST.txt` |

若想临时换版本，可在第 5 步的 `base_version` / `kbuild_version` 输入对应 Release 标签；这两个参数只覆盖版本，**仓库地址仍取自 lock 文件**。

### 5. 在固件仓运行构建并下载

**Actions → Build XG040 Firmware → Run workflow**，在 **Use workflow from** 选择 `25.12` 或 `24.10`：

| 参数 | 如何选择 |
| --- | --- |
| `pon_variant` | 按设备线路选 `xgpon` 或 `xepon`。默认 `both` 会分别生成两种镜像。 |
| `base_version` | 留空使用 `base.lock` 锁定的底座；临时更换填自己 baserootfs Fork 的 Release 标签。 |
| `kbuild_version` | 留空使用 `kbuild.lock` 锁定的模块；临时更换填自己 kbuild Fork 的 Release 标签。 |
| `publish_release` | 默认 `true`，构建成功后在自己的 Fork 发布 Release。只想试编选 `false`，仍可下载 Artifacts。 |

全部依赖都指向自己账号下的公开 Fork 时，工作流自带的 `GITHUB_TOKEN` 即可下载，**不需要额外 Secret**；Fork 不会继承上游的 Secret。只有当你坚持让固件仓继续读取上游私有 `onuwrt-kbuild` 时，才需在自己固件仓添加名为 `BASE_REPO_TOKEN` 的 Secret（对上游私有依赖仓具有 **Contents: Read** 权限的令牌）。

构建成功后，从 Artifacts `onuwrt-firmware-<分支>` 或自己 Fork 的 Releases 下载 `onu-mainimg-<分支>-74m5-<制式>.bin` 用于网页升级。

## 仓库职责边界（三仓分离）

| 仓库 | 职责 | 本仓库如何消费 |
| --- | --- | --- |
| `kob/onuwrt-baserootfs` | 纯底座 rootfs 编译（OpenWrt/ImmortalWrt 基线、基础服务与底座包，**不含**设备 vendorroot 与自研 ONU 包） | `base.lock` 锁定版本 → `scripts/pull/pull-base.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-kbuild` | 面向闭源 6.6.23 内核外编的内核模块（当前为 `nf_tproxy_shim.ko`） | `kbuild.lock` 锁定版本 → `scripts/pull/pull-kbuild.sh` 拉取并校验 SHA256 |
| `kob/onuwrt-firmware`（本仓库） | 原厂 vendorroot、设备侧 `lib/modules/6.6.23` ko、自研软件包、装配规则、镜像打包与恢复脚本 | 本仓库源码（含 `vendor/blobs/vendorroot` 源码目录） |

## 目录结构

```text
.
├── base.lock                  # 锁定的 onuwrt-baserootfs Release 版本与 SHA256
├── kbuild.lock                # 锁定的 onuwrt-kbuild Release 版本与 SHA256
├── xbuild.sh                  # 唯一构建入口（menuconfig / info / prepare / apply-patches / compile / install / image / mainimg / clean / distclean）
├── xbuild.config              # 当前构建配置（make menuconfig 生成，可用 CONFIG_ 覆盖）
├── Config.in -> xbuild/Config.in
├── xbuild/                    # XBuild 编排引擎（OpenWrt 风格配置 + Makefile target）
├── packages/                  # 自研 OpenWrt 风格包（files/ 在 compile 阶段叠加到 rootfs）
│   ├── onu-init/              # 启动链：preinit 挂载配置卷、init.d、rc.d 固化脚本、hotplug、默认 UCI 配置
│   ├── onu-rpcd/              # LuCI rpcd 后端（luci.onu）、onu-ctl、onu_ponlib.lua
│   └── luci-app-onu/          # LuCI 前端页面（状态 / WAN / LAN / IPTV / 光模块 / 工厂 / 端口控制等）
├── kmods/                     # 外置 6.6.23 内核模块（厂商 ABI 对齐 ko 与 builtin 索引）
│   └── lib/modules/6.6.23/    # nft_redir / nft_tproxy / nft_socket / *_diag / xt_* / nf_* 等
├── vendor/                    # 原厂闭源物料（随仓库分发）
│   └── blobs/                 # vendorroot/ 源码目录、ubi-tools-xg040.tar.gz、XGPON/EPON kernel（各 6MB FIT）
│                              # chainloader-xg040.bin（链加载器升级镜像）
├── patches/base-rootfs/       # 作用于底座 rootfs 的设备级补丁（inittab / platform.sh / gpio / firstboot / mount_root / UBI 维护）
├── scripts/
│   ├── pull/                  # 外部物料拉取：pull-base.sh、pull-kbuild.sh、pull-vendorroot.sh
│   ├── rootfs/                # rootfs 装配与门禁：补丁重放、根软链、rc.d 链、版本戳、系统加固
│   ├── image/                 # 镜像打包
│   │   ├── build-rootfs-variants.sh  # XG-PON(mode=4)/EPON(mode=2) squashfs
│   │   ├── build-image.sh            # kernel(6MB FIT) + rootfs(40MB 槽零填充) -> mainimg(48,234,496 B)
│   │   └── build-data-image.sh       # data 分区三卷 UBI 镜像（补齐整分区 + 紧凑 .ubi）
│   ├── recovery/
│   │   └── data-rebuild.py           # 刷机主机上的授权票据：arm 预置、watch 监测并下发重建
│   └── test/                  # smoke-check.sh（出包门禁）、test-device-guard.sh
├── docs/
│   └── fh-volumes-rollback.md # 配置卷语义、备份与回滚、attach 冲突自救
├── .github/workflows/build-firmware.yml  # GitHub Actions 自动构建与 Release 发布
└── out/                       # 全部构建中间产物与最终固件（.gitignore 忽略，源码树零污染）
```

## 本地完整构建（Linux 构建机）

依赖：`squashfs-tools`、`kmod`(depmod)、`mtd-utils`（`mkfs.ubifs`/`ubinize`/`ubiformat`）、`python3`。

```bash
bash scripts/pull/pull-base.sh release      # 私有 Release 需 export GH_TOKEN=...；或 local <tar>
bash scripts/pull/pull-kbuild.sh            # 外编 ko + kmods 注入 + depmod 索引
bash scripts/pull/pull-vendorroot.sh        # 校验 vendorroot 源码并补 UBI 工具

./xbuild.sh info
./xbuild.sh prepare
./xbuild.sh compile
./xbuild.sh install
./xbuild.sh image                           # squashfs 变体 + 三卷 data 镜像 + smoke-check + mainimg
```

`xbuild.sh image` 会依次产出 squashfs 变体、mainimg 和三卷 data 镜像（`xbuild/Makefile` 内调用 `build-data-image.sh`），
全部落在 `out/artifacts/`。单独重建 data 镜像时直接跑 `bash scripts/image/build-data-image.sh`，
它只依赖 `mtd-utils` 的 `mkfs.ubifs`/`ubinize`；三个卷都是只含元数据的空 UBIFS，配置在设备首启时才播种。

## XBuild 常用命令

```bash
./xbuild.sh menuconfig      # OpenWrt 风格交互配置菜单
./xbuild.sh oldconfig       # 按 Config.in 补齐缺省项
./xbuild.sh info            # 打印配置摘要与包列表
./xbuild.sh apply-patches   # 单独重放 patches/base-rootfs（幂等）
./xbuild.sh compile         # 装配 staging（底座补丁 + vendorroot + 软链 + packages/*/files）
./xbuild.sh install         # rc.d 链接生成与清理 + 版本戳
./xbuild.sh image           # squashfs 变体 + smoke-check + mainimg
PON_VARIANT=xgpon ./xbuild.sh image   # 仅打 XG-PON
./xbuild.sh clean           # 仅清 out/artifacts
./xbuild.sh distclean       # 清整个 out/ 与 xbuild.config
```

`packages/<pkg>/files/` 原样叠加到 staging 根目录。开发自研脚本或配置时，直接改 `packages/onu-init/files/...` 或 `patches/base-rootfs/*.patch`。

## 内核模块两类来源与加载策略（重要）

1. **`kmods/lib/modules/6.6.23/`（本仓库设备侧外置 ko）**
   - 由 `pull-kbuild.sh` 注入 `out/rootfs/lib/modules/6.6.23/`，并合并 `onuwrt-kbuild` 的 `nf_tproxy_shim.ko`，生成 depmod 索引。
   - 普通模块：最小 `/etc/modules.d/30-onu-6.6.23` 列表（`nft_redir`、`inet_diag`、`tcp_diag`、`udp_diag`、`raw_diag`），由系统 kmod 机制自动加载。`nft_redir` 是 fw4 DNS redirect 规则所需。
   - **带参数 shim 模块（tproxy/socket/shim 共 9 个 ko）**：依赖 `nf_tproxy_shim` 先导出 `udp4/udp6_lib_lookup` 的内核符号地址参数，`kmodloader` 无法传参，**禁止放入 `modules.d`**，统一由 `/etc/init.d/onu-nft-extra`（`START=18`）调用 `/etc/rc.d/onu_nft_extra.sh` 显式 insmod。
2. **原厂 `vendorroot` 内的官方 ko**
   - 固定在 `vendor/blobs/vendorroot`，不在宿主机 `/etc/modules.d` 重复声明。
   - 加载方式**维持原厂**：由 `/vendorroot/etc/rcS`、`rc.d/ko_install.sh`、chroot 内脚本按原厂顺序与参数加载。

## GitHub Actions 与 Release 资产

`.github/workflows/build-firmware.yml` 通过 `workflow_dispatch` 手动触发：

| 输入 | 说明 |
| --- | --- |
| `pon_variant` | `both`（默认）/ `xgpon` / `xepon` |
| `publish_release` | `true`（默认）发布 Release |
| `base_version` / `kbuild_version` | 留空用 `base.lock` / `kbuild.lock` 固定版本 |

流程：装依赖 → `pull-base/pull-kbuild/pull-vendorroot` → `xbuild.sh info prepare compile install image`（含 squashfs、mainimg 与三卷 data 镜像）→ `smoke-check.sh` 全项通过才出包 → 生成校验和 → 上传 artifact → 发布 Release（`fw-<branch>-r<N>`）。

Release 资产：

| 资产 | 大小（约） | 用途 |
| --- | --- | --- |
| `onu-mainimg-<branch>-40m-xgpon.bin` / `-xepon.bin` | 48,234,496 B | 网页升级 |
| `rootfs-ponfix-<branch>-xgpon.sqfs` / `-xepon.sqfs` | 37 MB | 中间产物 |
| `data-ubi-three-volumes-<branch>.img.zip` | 190 KiB（解压 195,952,640 B） | 刷 data 分区 |
| `data-ubi-three-volumes-<branch>.ubi` | 4,980,736 B | `ubiformat` 重建 |
| `chainloader-xg040.bin` | 319,488 B | 链加载器升级 |
| `MD5SUMS.txt` / `SHA256SUMS.txt` | — | 校验和 |

## 冒烟门禁

- `scripts/test/smoke-check.sh`：固件不变量检查（根软链、`ppp-up` 默认路由兜底、UBIFS 挂载选项、关键服务与配置齐备等），任一 FAIL 阻断出包。
- `scripts/test/test-device-guard.sh`：设备侧守卫脚本的回归自测。
