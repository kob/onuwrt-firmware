# onuwrt-firmware（XG-040G & TF 固件装配仓库）

## 光猫使用指南

接一台电脑到 LAN 口，将电脑设为自动获取地址，用获得的默认网关地址打开 LuCI。先记录原线路的 PON 制式、认证方式、上网和 IPTV 的 VLAN ID、优先级及宽带账号。运营商已经下发且工作正常的连接可以直接沿用。

### 一、ONU 设置：接入光网并准备业务

1. **注册光猫。** 打开「ONU 设置 → 状态总览」查看光链路，再到「认证设置」核对制式和运营商登记的认证参数。使用 LOID 的线路填写本线路的 LOID 及配套密码，点击「保存」，需要重新发起认证时点「重新注册」。回到总览检查注册结果。EPON 的 MPCP 进入 INSERVICE 或 GPON 系列进入 O5 表示光接入已建立，业务认证和上网还要分别核对。光链路有 LOS 告警时先查光纤连接。
2. **选择 WAN/VLAN 的建法。** 在「WAN 连接」先查看现有上网、IPTV 和管理连接。需要维护厂商 WAN 业务记录时，选「原厂配置（写模型）」，按运营商参数填写业务类型、VLAN 和优先级。准备让 OpenWrt 拨号时，选「只建设备」，填写上网 VID，记下生成的设备名。例如 VID 为 1025 时生成 `veip1025`。这一步只准备二层通道，下一节配置账号后才会建立 PPP 会话。示例 VID 请替换成自己线路的值。
3. **给指定 LAN 口绑定或解绑 VLAN。** 只有终端需要按端口使用指定 VLAN 时才配置这一页。到「VLAN 绑定」选择终端所在端口，记下原规则，填写终端侧的 `userVlan` 和业务侧的 `wanVlan`，点「添加绑定」。每口只保留一条，新绑定会覆盖该口旧规则。刷新后核对端口和两个 VID；厂商服务会按用户侧 VID 建立端口子接口并加入 br0。解绑时找到同一行，点「删除」并确认，再刷新核对。需要恢复原业务时按记录重新添加。更改管理电脑所在端口前，先用另一 LAN 口确认能登录。
4. **配置 IPTV 直播组播。** 在「IPTV 组播」选机顶盒使用的 WAN 连接，按运营商下发值设置该连接的组播 VLAN（页面取值 −1 至 4094，−1 表示不启用）。IGMP Snooping 用于桥内按终端订阅转发 IPv4 组播；跨路由转发订阅时再按拓扑启用 IGMP Proxy；IPv6 组播对应 MLD Snooping。保存后重新打开页面核对连接和开关，把机顶盒接到规划的端口，实际播放直播并连续换台。点播成功只能验证点播链路。

「LAN 桥管理」用于核对端口桥接关系。「TR-069」对应运营商远程管理业务，配置上网时保留现有管理连接。「QoS 设置」「硬件加速状态」用于上网正常后的策略配置与状态检查。「系统管理」「原厂参数」「调试诊断」提供维护与定位入口。

### 二、OpenWrt：由光猫拨号并给终端上网

1. **设置 PPPoE。** 打开「网络 → 接口」，编辑现有 WAN；首次配置且没有 WAN 时再新建。协议选 PPPoE，设备选上一步生成的上网设备（例如 `veip1025`），填写运营商给的宽带账号和密码，防火墙区域选 WAN，保存并应用。选设备时认准不带点的名称，手填 `veip0.1025` 会被 netifd 按另一种 VLAN 设备解析。宽带拨号账号与 ONU 注册用的 LOID 分别填写。若由下级路由器拨号，请将宽带账号配在下级路由器上。
2. **核对 LAN 和 DHCP。** 在「网络 → 接口 → LAN」查看管理地址和 DHCP 地址池。电脑应从该网段获得地址、网关和 DNS。更换 LAN 管理地址后，让电脑重新获取租约，再用新的网关地址登录。
3. **逐层验证。** WAN 页应显示 PPPoE 已连接、获取地址且在线时间持续增加；路由表应有指向拨号接口的默认路由。然后从 LAN 电脑分别测试公网 IP 和域名。若注册成功但日志反复提示等待 PADO，先查上网 VID、所选设备和上行业务是否恢复；若已收到 PPP 认证拒绝，再核对宽带账号密码。只有直播异常时，优先复核 IPTV 连接、端口绑定和组播 VLAN。

## 固件功能

OnuWRT 面向 XG-040G 系列光猫，在 ImmortalWrt 25.12 上集成厂商 PON 驱动和管理服务，使用 Linux 6.6.23 内核。下载时按设备和线路的 PON 制式选择 XGPON 或 XEPON 主镜像，并用 Release 附带的 SHA256SUMS 校验。

| 使用场景 | 固件提供的功能 |
|---|---|
| 光接入与认证 | 在 LuCI 管理 ONU，查看光链路和注册状态，配置 LOID 并发起重新注册。 |
| 上网与多业务 | 支持 PPPoE、业务 VLAN 和 IPTV 组播，保留 TR-069 管理通道。LAN 侧提供 DHCP 和 DNS。 |
| 网络恢复 | 守护进程监测 WAN 离线，按 PON 注册状态选择重注册或重拨。EPON 恢复时可清除 LLID 发送丢包标志，再恢复业务。 |
| 防火墙与代理 | 使用 fw4 和 nftables，集成 SSR Plus。内核内建 nft_nat，固件附带供插件检查依赖的 apk 文件清单。 |
| 设备维护 | 支持 apk 包管理、配置备份、恢复出厂和固件升级。2.5G 网口提供 EN8811H 冷启动协商恢复。 |

### r112 更新摘要

改进了 2.5G 网口冷启动后停在百兆的恢复流程，修复 EPON 重新注册后 PPPoE 可能持续等待接入端响应的问题。恢复日志会分别核对 WAN 状态和 IPv4 默认路由。本版还补齐了 SSR Plus 检查内建 NAT 功能所需的包清单。[下载 r112](https://github.com/kob/onuwrt-firmware/releases/tag/fw-25.12-r112)

后续 25.12 Release 的“本次更新”会列出同分支上一版以来的固件仓库提交。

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

## 产物与刷写单元

| 产物 | 说明 |
| --- | --- |
| `onu-mainimg-<branch>-40m-{xgpon,xepon}.bin` | **最终固件**（48,234,496 B = 0x2100 FIT kernel + 0x600000 squashfs），用于网页升级写 `/dev/mtd6` |
| `rootfs-ponfix-<branch>-{xgpon,xepon}.sqfs` | mainimg 打包用的 rootfs 变体，仅供构建/调试，不直接刷机 |
| `data-ubi-three-volumes-<branch>.img` | data 分区整区镜像（已用 `0xFF` 补齐到 195,952,640 B），供刷机页按字节写入 |
| `data-ubi-three-volumes-<branch>.img.zip` | 上述镜像的压缩版（约 190 KiB），发布包里的形式，解压后使用 |
| `data-ubi-three-volumes-<branch>.ubi` | 未补齐的紧凑镜像（4,980,736 B），供设备端 `ubiformat` 重建 |
| `chainloader-xg040.bin` | 链加载器升级镜像 |
| `MD5SUMS.txt` / `SHA256SUMS.txt` | 发布包校验和（覆盖上述全部资产） |

分区速查：

| 目标 | 设备节点 | 大小 | 写入方式 |
| --- | --- | --- | --- |
| 主镜像（kernel + rootfs） | `/dev/mtd6`（别名 `mtd3+mtd4`） | 46 MiB（6 + 40） | LuCI「系统 → 备份与更新 → 上传固件」，底层 `sysupgrade` 写后 `mtd verify` 回读校验 |
| data（overlay + 配置卷） | `/dev/mtd5` | `0xbae0000` = 195,952,640 B = 1495 × 128 KiB PEB | 刷机页按字节写整分区；或设备端 `ubiformat /dev/mtd5 -f data-ubi-three-volumes.ubi` |

> `0x2100`/`0x600000` 槽位固定，**不能单独刷 kernel 或 rootfs 分区，只能刷完整 mainimg**。

## data 分区：三卷布局

| 卷 | 用途 | 大小 |
| --- | --- | --- |
| `rootfs_data` | `/overlay`，`vol_flags=autoresize`，attach 后自动吃满剩余 PEB | 上限 2048 LEB 声明，实际按剩余空间扩展 |
| `fhconf` | 厂商配置（`/fhconf`：poninfo、loid 等） | 20 LEB 预留，空目录镜像约 11 LEB |
| `fhbak` | 厂商配置备份（`/fhbak`） | 20 LEB 预留 |

关键机制：

1. **软链**：squashfs 内 `/fhconf`、`/fhbak`、`/fhdata` 均是指向 `/vendorroot/*` 的软链。厂商程序（宿主机与 chroot 内）看到的 `/fhconf` 就是 `/vendorroot/fhconf`，所以配置卷挂载在 `/vendorroot/fhconf` 上即可，两侧语义一致。
2. **挂载**：`/lib/preinit/82_onu_config_volumes` 在 `mount_root` 之后、厂商服务启动之前，把 `ubi:fhconf`、`ubi:fhbak` 挂到 `/vendorroot/fhconf`、`/vendorroot/fhbak`。
3. **首次播种**：卷内没有 `.onu-config-ready` 且为空（或残留 `.onu-seeding`）时，从 squashfs 模板 `/vendorroot/<vol>` 完整拷入，然后写 `.onu-config-ready`。中断可重入，不会半播。
4. **恢复出厂**：清理 OpenWrt overlay，保留 fhconf 和 fhbak。旧固件遗留重置标记时，仅补齐缺失的模板文件。
5. **降级保护**：卷表只有一个卷（旧单卷布局）时 `82_onu_config_volumes` 直接退出，不碰 `/overlay`；两个卷只存在其一时写 `/tmp/.onu-config-mount-failed`，`onu-chroot-boot` 检测到该标记（或 `/dev/.onu-attach-failed`）就暂停厂商启动链，保留现场。
6. **镜像必须补齐整分区**：旧 UBI 头部若残留在镜像尾部之后，attach 会报 `bad image sequence number`。`build-data-image.sh` 因此把 `ubinize` 输出用 `0xFF` 补到 `0xbae0000`（必须是 `0xFF`，补 `0` 会被判定为坏 EC 头）。

## 故障自救：UBI attach 冲突

`patches/base-rootfs/109-attach-maintenance.patch` 在 attach 失败时把失败记录写到 `/dev/.onu-attach-failed`（含 mtd 号，另有 `/tmp/onu-attach-failed.log`）。恢复按“一次性授权”设计：

```bash
# 刷机主机上：先为本次刷写预置票据，再刷 data 分区，然后守着
python3 scripts/recovery/data-rebuild.py ticket arm root@onu data-ubi-three-volumes.ubi <SHA256> --erase-data
python3 scripts/recovery/data-rebuild.py ticket watch
```

- 票据 30 分钟内有效，`watch` 检测到新 `boot_id` 后原子重命名消费，之后才允许任何写入。
- 设备端 `/sbin/onu-rebuild-data` 会复核分区名/类型/`erasesize=131072`/`writesize=2048`，只在内核日志出现 `bad image sequence number` 时执行 `ubiformat`，最后对三个卷做只读挂载校验。
- 若新启动能正常挂载，`watch` 直接结束，不写任何东西。

## 减写优化（保护 NAND）

- DHCP 租约只放内存（`/tmp`），不再周期性落盘。
- PON 模式、LAN/桥接等配置先比较再写，避免每次启动重写 `fhconf`。
- `/dev/urandom` 种子改到 `/tmp/urandom.seed`，不再写 overlay。
- 配置卷以 `noatime` 挂载。
- `etc/rc.d/ubifs_detect.sh` 监测 UBIFS 进入只读的转换并记录现场，便于事后定位。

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

## 回滚与文档

- 本分支修改前的回滚标签：`rollback/pre-fh-volumes-25.12-3e93e78`、`rollback/pre-write-opt-25.12-35551b1`、`rollback/pre-attach-rebuild-25.12-77071c0`
- 配置卷语义、机外备份、旧单卷布局回退、attach 冲突自救的完整说明见 [`docs/fh-volumes-rollback.md`](docs/fh-volumes-rollback.md)。

## 运维要点（踩过的坑）

- `/lib/netifd/ppp-up` 必须是 `0755`：被改成 `0644` 时 netifd 执行失败，`ifstatus wan` 没有 `ipv4-address`，LuCI network 页就看不到 PPPoE 地址（内核里其实有）。
- `/usr/sbin/dnsmasq-owrt` 必须与底座 `libubox`/`libubus` ABI 匹配：ABI 不符会启动即报 `Error loading shared library` 并进入 procd 崩溃循环，67 端口无监听、DHCP 分配失败。
- PON 重注册可能 flush 掉 `pppoe-wan` 的默认路由，而 netifd 认为链路仍在线不会补发；`/etc/init.d/onu-wan-route-watch`（每 5 s 巡检）负责兜底恢复默认路由。
