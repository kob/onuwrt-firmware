# onuwrt-firmware

XG-040G 光猫（Airoha AN7581 / EN7581，arm64）的 **整合构建源**：
取官方 ImmortalWrt 编译出的底座 rootfs（[`onuwrt-baserootfs`](https://github.com/kob/onuwrt-baserootfs)），
叠加原厂 vendorroot（约 107M，随 `blobs/` 归档分发）、自研 ONU 包与 vendorroot 适配补丁，
经 XBuild 分层装配后生成可直接刷入的镜像（XGPON / EPON 双变体的 rootfs 与 mainimg）。

## 三仓关系

```
onuwrt-baserootfs ──(Release: base-rootfs-<ver>.tar.gz + BASE-MANIFEST.txt)──┐
                                                                             ├─▶ onuwrt-firmware ──▶ Release fw-r<N>
onuwrt-kbuild ──────(Release: kbuild-6.6.23.tar.gz + nf_tproxy_shim.ko)──────┘         (rootfs-ponfix-*.sqfs + onu-mainimg-40m-*.bin + MD5SUMS.txt)
```

- **onuwrt-baserootfs**：ImmortalWrt 底座（官源 + seed config + patch → base rootfs）。
- **onuwrt-kbuild**：官方 linux-6.6.23 kbuild 环境与外编内核模块（`nf_tproxy_shim.ko`）。
- **本仓库**：版本锁定（`base.lock` / `kbuild.lock`）→ 拉取校验 → 装配 → 打包 → 发布；
  上游发布新版时通过 `workflow_dispatch` 自动联动触发本仓库构建。

## 目录结构

| 路径 | 说明 |
|---|---|
| `xbuild.sh` / `xbuild.config` | XBuild 顶层入口与当前选择（与 OpenWrt `.config` 分离） |
| `base.lock` | 锁定的底座版本：`BASE_VERSION`、`BASE_REPO`、`BASE_ROOTFS_NAME`、`BASE_ROOTFS_SHA256` |
| `kbuild.lock` | 锁定的外编模块来源：`KBUILD_REPO`、`KBUILD_RELEASE`、`KBUILD_MODULE`、`KBUILD_MODULE_SHA256` |
| `scripts/pull-base.sh` | 拉取并校验底座 rootfs（`release` 或 `local <tar.gz>`）；支持 `BASE_VERSION_OVERRIDE` |
| `scripts/pull-kbuild.sh` | 拉取并校验外编 `.ko`，并注入本仓库 `files/lib/modules/6.6.23/` 内核模块到 `image/base-artifact/rootfs/lib/modules/6.6.23/`；支持 `KBUILD_RELEASE_OVERRIDE` |
| `scripts/pull-vendorroot.sh` | 从本仓库 `blobs/` 解包原厂 vendorroot 到 `02-vendorroot/files`，并补 UBI 工具到 rootfs |
| `scripts/sync-vendorroot.sh` | 从任意来源目录同步原厂 vendorroot 到 `02-vendorroot/` |
| `03-custom/packages/` | 自研 OpenWrt 包：`onu-init`、`onu-rpcd`、`luci-app-onu` |
| `03-custom/xbuild/` | XBuild 交互配置与分层装配逻辑（`Config.in` / `xbuild.py` / `Makefile` / 脚本） |
| `image/` | 装配、校验、版本戳、squashfs 与 mainimg 脚本 |
| `blobs/` | 二进制归档：现成 kernel（`kernel-xgpon-onu_type62-pool146.img` / `kernel-xepon-onu_type32-pool146.bin`，各 6MB）、`vendorroot-xg040g.tar.gz`（原厂 vendorroot）、`ubi-tools-xg040.tar.gz`（UBI 工具） |
| `files/lib/modules/6.6.23/` | 设备厂商 6.6.23 内核 ABI 对齐的 ko 包（14 个 ko + `modules.builtin` / `modules.builtin.modinfo`） |
| `patches/vendorroot/` | 对原厂 vendorroot 的 6 个适配补丁 |
| `02-vendorroot/` | 原厂 vendorroot 工作目录（不入 git，需自行准备） |
| `.github/workflows/build-firmware.yml` | 云端构建、上传 artifact、发布 Release |
| `.gitattributes` / `.gitignore` | 换行与忽略规则 |

## 功能组成

### 自研包（`03-custom/packages`）

- **onu-init**：系统启动链与 ONU 运行时支撑。
  - 原厂引导序列（`etc/rc.d/rcS_p1`、`ko_install.sh`、`fhdrv_common_init.sh`、`fh_ponmode_init.sh`、`fh_mount_fs`、`onu_mount_rw.sh` 等）；
  - 自研 init.d 服务：`onu-vendor-boot` / `onu-vendor-apps`（挂载并启动原厂 vendor 应用）、`onu-chroot-boot`（chroot 环境与 bind mount）、`onu-pon-mode` / `onu-pon-chain`（PON 模式与链引导）、`onu-lanbridge` / `onu-lan-fallback` / `onu-lan-watch`（LAN 桥与恢复）、`onu-mac-policy`、`onu-vdevname`、`onu-vlanif` / `onu-wanif`、`onu-loid-restore` / `onu-los-recover`（LOID 与 LOS 恢复）、`onu-nat`、`onu-rps`、`onu-tuning`、`onu-portctl`、`onu-accel`、`onu-tr069-noroute`、`onu-cfgbak` / `onu-cfgrestore`、`onudns` / `onumcast`、`onuled`、`onu-version` 等；
  - 默认配置：`etc/config/{network,dhcp,firewall,fstab,onu,onumcast,onumgmt,onu_mac,system}`；
    LAN 地址由 netifd 管理，PPPoE 默认带 `defaultroute`（并带 `ppp-up` 兜底），DHCP 默认不写 `dhcp_option`；
  - 预留配置种子 `usr/share/onu/reserve-seed/`（首次启动写入 `fhconf` / `fhbak`）；
  - 原厂辅助脚本与二进制：`dnsmasq-owrt`、`onumcast`、`onu-los-recoverd`、`usr/script/{factory_conf_set,factory_ident,gen_bosa_*,bosa_calib,gen_ri_conf,lib_factory}` 等。
- **onu-rpcd**：rpc 后端与 ONU 控制。
  - `usr/libexec/rpcd/luci.onu`：LuCI 调用的 rpcd 后端（ONU 状态、认证、WAN/LAN、光功率、工厂/调试等）；
  - `usr/bin/onu-ctl`：ONU 命令行工具（`status`、`auth_loid`、LAN 桥、PPPoE/路由、TR-069、工厂信息等）；
  - `usr/lib/lua/luci/onu_ponlib.lua`：PON 状态采集库（XGPON/EPON 判定；通过 `/vendorroot` chroot 调用原厂 `ponmgr` / `omcicfgCmd` / `xponblapicmd` / `gponmapcmd` 等获取 O5、OMCC/GEM/TCONT、FEC、光模块 DDM、流量；并保留 dmesg / logread / OMCI 日志回退）。
- **luci-app-onu**：LuCI Web UI（`menu.d` + `acl.d` + 20+ 视图）：状态/概览（`status` / `status2`）、PON 认证（`auth`：LOID/SN/密码/RI）、WAN 多页（`wan*`）、LAN 桥（`lan-bridge` / `lanbridge2` / `lanbridge3`）、IPTV、语音、TR-069、QoS、硬件加速（`hwacc`）、工厂/调试（`factory*` / `debug*`）、管理、`bosa` / `ri` / `common` 等。

### XBuild 分层装配（`03-custom/xbuild`）

配置在 `xbuild.config`（选项来自 `Config.in`，与 OpenWrt `.config` 分离）：

| 层 | 位置 | 说明 |
|---|---|---|
| L1 底座 | `image/base-artifact/rootfs` | 由 `pull-base.sh` 从 `onuwrt-baserootfs` 拉取并校验 |
| L2 原厂 vendorroot | `02-vendorroot/files` | `L2_SYNC=y` 时同步到 staging `/vendorroot` |
| L3 自研 | `03-custom/packages/`、`03-custom/xbuild/` | 自研包、根目录软链（`fhrom`/`userfs`/`fhconf`/`fhdata`/`fhbak` → `/vendorroot/*`）、`/opt` 树（见下）、UBI 工具门禁 |
| L4 补丁 | `patches/vendorroot/` | 6 个原厂 vendorroot 适配补丁（`rcS`、`rcS-from-factory-orig`、`etc_profile`、`customization_init.sh`、`process_check.sh`、`traffic.sh`） |
| 镜像输出 | `image/` | `PON_VARIANT`（`xgpon` / `xepon` / `both`）、`IMAGE_MAINIMG`（默认开） |

入口：

```bash
./xbuild.sh menuconfig     # 生成/修改 xbuild.config
./xbuild.sh info
./xbuild.sh prepare        # 补丁预检 + 层门禁（只读）
./xbuild.sh apply-patches  # 显式重放补丁（可选）
./xbuild.sh compile        # 装配 staging（vendorroot 同步 + 根软链 + UBI 工具门禁）
./xbuild.sh install        # rc.d 服务链补齐 + 版本戳
./xbuild.sh image          # 生成 squashfs 变体（+ mainimg）
./xbuild.sh mainimg        # 单独合成 mainimg（blobs/kernel-<mode> + rootfs）
./xbuild.sh all            # prepare → compile → install → image
./xbuild.sh shell          # 带 CONFIG_* 环境变量的交互 shell
./xbuild.sh flash          # 仅上传 sqfs 到真机 /tmp（不自动刷写）
```

`image/` 脚本：

- `build-rootfs-variants.sh`：按模式（`xepon=2` / `xgpon=4`）改 `etc/config/onu` 与 `vendorroot/fhconf/poninfo`，再用 `mksquashfs -comp xz -b 131072 -all-root -noappend -mkfs-time 0` 生成可复现镜像；
- `ensure-rc-links.sh` / `auto-rc-links.sh`：按 init.d 的 `START=`/`STOP=` 补齐 `/etc/rc.d` 链；
- `gen-version.sh` + `model-version-table.conf`：按型号写 `/etc/xg040-build` 与 `/etc/xg040-cfgver`；
- `build-image.sh`：mainimg 合成——按 PON 模式取 `blobs/kernel-<mode>`（6MB FIT）+ `rootfs-ponfix-<mode>.sqfs`（4K 对齐后零填充到 40MB 槽），输出 `image/base-artifact/onu-mainimg-40m-<mode>.bin`（48,234,496 B）；
- `verify-patches.sh`：校验底座源补丁是否仍可贴到官源（委托 `onuwrt-baserootfs` 的 `apply-overlay.sh --check`）。

### 启动期不变量（fw-r21 起，smoke-check 强制）

- 当前架构是 **`chroot /vendorroot` 跑原厂态**（`etc/init.d/onu-chroot-boot` 启动
  `/usr/etc/init.d/rcS_bsp`），同时保留宿主侧的 `/opt` 兼容树（与 20261223 已验证可用基线一致）：
  - `/opt/upt/{apps,framework}` 为真实目录；厂商 `check_rootkit.ko` 的 workqueue 以宿主根解析
    相对路径 `opt/upt/`，host 侧 `onu_mount_rw.sh` 会把 `/opt/upt/apps` 重链到 `/overlay/apps`。
  - `/opt/vendor/6.6/lib -> ../../../vendorroot/lib` 为软链，指向 chroot 内的 glibc 库与 loader，
    供 `onu-ctl` 的 `GL_LD/GL_LIB`、`onu_ponlib.lua` 与 `luci.onu` 的 `VLIB_ENV` 使用。
    它不是旧 SDK 的库副本，不会重复占用 squashfs 空间。
- 原厂 `secmgr` 会 `insmod /fhrom/lib/check_rootkit.ko`；其 `work_func` 在内核 workqueue 中以
  宿主根解析相对路径 `opt/upt/`。该反 rootkit 模块与 PON/DHCP/数据面无关，编译阶段删除
  `vendorroot/lib/check_rootkit.ko` 以避免 fw-r20 那种空指针 panic boot loop（secmgr 一条
  insmod 失败日志，无业务影响）。
- tproxy/socket 模块依赖 `nf_tproxy_shim.ko` 先用 `kallsyms` 地址导出 `udp4/6_lib_l00kup`；
  kmodloader 不能传参，因此镜像删除 `etc/modules.d/{nf-socket,nf-tproxy,nft-socket,nft-tproxy}`，
  改由 `etc/init.d/onu-nft-extra`（START=11）调 `etc/rc.d/onu_nft_extra.sh` 早期加载。
- `sbin/xg040-mount-root`（底座 107 patch）在 preinit 阶段主动 `ubiattach -m <data mtd>`，
  否则 `/sys/class/ubi` 为空、只能落到 tmpfs RAM overlay（配置不持久）。
- `lib/upgrade/platform.sh` 写主镜像用 `/dev/mtd6` 字符设备并在写后 `mtd verify`。注意
  mtd-utils 的 `mtd` 会把非 `/dev` 参数当 `/proc/mtd` **卷名**解析，`mtd erase mtd6` 会报
  `Could not open mtd device: mtd6`；正确用法 `mtd [-n] write <file> /dev/mtd6`、`mtd verify <file> /dev/mtd6`。

### 外部输入

- **vendorroot**（约 107M 原厂文件系统，来自原厂固件/设备）：
  `bash scripts/pull-vendorroot.sh` 从本仓库 `blobs/vendorroot-xg040g.tar.gz` 解包到 `02-vendorroot/files`
  （并补 `blobs/ubi-tools-xg040.tar.gz` 的 UBI 工具）；也可 `bash scripts/sync-vendorroot.sh <来源目录>` 同步。
- **base rootfs**：
  `bash scripts/pull-base.sh release`（按 `base.lock` 从 `onuwrt-baserootfs` Release 下载并校验），
  或 `bash scripts/pull-base.sh local <base-rootfs-*.tar.gz>`。
- **内核模块**：
  `bash scripts/pull-kbuild.sh`（按 `kbuild.lock` 从 `onuwrt-kbuild` Release 下载 `nf_tproxy_shim.ko` 并校验 SHA256，
  同时把本仓库 `files/lib/modules/6.6.23/` 注入 `image/base-artifact/rootfs/lib/modules/6.6.23/`，并清掉底座里的 6.12 kmod）。

## 本地构建

```bash
# 1) 解包 vendorroot + UBI 工具（来自本仓库 blobs/）
bash scripts/pull-vendorroot.sh

# 2) 拉取底座（release 或 local）并校验
bash scripts/pull-base.sh release
# 或：bash scripts/pull-base.sh local /path/to/base-rootfs-<ver>.tar.gz

# 3) 注入内核模块（本仓库 files/lib/modules/6.6.23 + 外编 nf_tproxy_shim.ko）
bash scripts/pull-kbuild.sh

# 4) 构建
bash ./xbuild.sh all
# 或指定变体：PON_VARIANT=xgpon bash ./xbuild.sh image
```

环境要求：Linux（含 WSL）、`bash`、`make`、`python3`、`squashfs-tools`、`mtd-utils`，`whiptail`（menuconfig 可选）。
建议 `umask 0002`（与发布产物权限位一致）。

产物：`image/base-artifact/rootfs-ponfix-{xgpon,xepon}.sqfs` 与 `onu-mainimg-40m-{xgpon,xepon}.bin`。

## 云端构建（GitHub Actions）

Actions → **Build XG040 Firmware** → Run workflow：

| input | 说明 |
|---|---|
| `pon_variant` | `both` / `xgpon` / `xepon` |
| `base_version` | 覆盖 `base.lock` 的底座 tag（空 = 按 lock） |
| `kbuild_version` | 覆盖 `kbuild.lock` 的 kbuild tag（空 = 按 lock） |
| `publish_release` | `true` 时发布 Release `fw-r<run_number>`（`rootfs-ponfix-*.sqfs` + `onu-mainimg-40m-*.bin` + `MD5SUMS.txt`） |

流程：拉取底座（API asset 端点 + SHA256 校验，`tar --same-permissions` 解包）→ 注入内核模块（`files/lib/modules/6.6.23` + 外编 `.ko`）→
解包仓库 `blobs/` 的 vendorroot 与 UBI 工具 → `umask 0002` 执行 `xbuild.sh prepare/compile/install/image`（含 mainimg）→ 生成 `MD5SUMS.txt` → 上传 artifact → 发布 Release。

- 私有仓库需配置 secret `BASE_REPO_TOKEN`（下载 Release asset 与跨仓触发）。
- 上游联动：`onuwrt-baserootfs` / `onuwrt-kbuild` 发布 Release 后会自动 `workflow_dispatch` 本仓库
  （分别带 `base_version` / `kbuild_version`）。
- 变体默认由 `xbuild.config` 的 `PON_VARIANT_*` 决定，CI 通过 `PON_VARIANT` 环境变量覆盖。

## 与底座源 / 内核源的边界

- `onuwrt-baserootfs`：编译前改源码（patch + seed config），产出带 SHA256 的 base rootfs。
- `onuwrt-kbuild`：官方 linux-6.6.23 + 我方 `.config`，产出 kbuild 环境与外编 `.ko`。
- 本仓库：编译后改文件系统（vendorroot、软链、自研包、rc.d、版本戳、squashfs / mainimg）。

## 许可

- 自研脚本与包为本项目自研；ImmortalWrt / OpenWrt 及原厂组件遵循各自许可。
- 原厂 vendorroot 以 `blobs/vendorroot-xg040g.tar.gz` 随本仓库分发；现成 kernel 放在 `blobs/` 中按 PON 模式与 rootfs 关联。
