# XBuild 构建引擎

XBuild 是 `onuwrt-firmware` 的轻量装配编排器，复用 OpenWrt 风格的 `Config.in` + 菜单配置，但**不编译内核与软件包源码**，只做分层物料装配、rootfs 补丁、rc.d 生成和固件打包。构建逻辑集中在 `xbuild/Makefile`，根目录 `./xbuild.sh` 是唯一入口。

## 目录与约定

- 配置定义：`xbuild/Config.in`（新增 `config <NAME>` 自动出现在菜单中，Makefile 里以 `$(CONFIG_<NAME>)` 读取）。
- 自研包：`packages/<name>/`（含 OpenWrt 风格 `Makefile` 元信息 + `files/` 覆盖树），由 `Config.in` 中 `CONFIG_PACKAGE_<name>=y` 控制是否叠加。
- 底座输入：`out/rootfs`（由 `scripts/pull/pull-base.sh` 准备，`CONFIG_L1_ARTIFACT` 默认 `out/rootfs`）。
- 原厂输入：`out/vendorroot/files`（由 `scripts/pull/pull-vendorroot.sh` 解包），在 `compile` 时同步到 `out/rootfs/vendorroot`。
- 所有输出：统一写到仓库根 `out/`（`out/downloads`、`out/vendorroot`、`out/rootfs`、`out/artifacts`）。

## Target 说明

| Target | 作用 |
| --- | --- |
| `menuconfig` / `oldconfig` / `info` | 配置编辑、默认值补齐、当前配置摘要（由 `xbuild/xbuild.py` 实现） |
| `prepare` | 只读预检：检查 staging、vendorroot 源、自研包目录是否存在（不改 staging） |
| `apply-patches` | 单独幂等应用 `patches/base-rootfs` 到 `out/rootfs` |
| `compile` | 底座补丁 → 同步 vendorroot → 5 条根软链（并校验）→ 删 `check_rootkit.ko` → 清 tproxy/socket 的 `modules.d` → 去旧 automount → 叠加 `packages/*/files` → UBI 工具门禁 |
| `install` | `auto-rc-links.sh`（按 START 建链并清理失效链）+ `gen-version.sh` |
| `image` | `build-rootfs-variants.sh` 打 squashfs → `smoke-check.sh` → `CONFIG_IMAGE_MAINIMG=y` 时自动 `mainimg` |
| `mainimg` | `scripts/image/build-image.sh` 把 `vendor/blobs/kernel-*` 与对应 sqfs 拼成 40M mainimg |

## 根目录软链单一来源

`fhrom / userfs / fhconf / fhdata / fhbak` → `/vendorroot/<同名>` 这 5 条链接在 `xbuild/xbuild.py`（`ROOT_LINKS`）与 `scripts/rootfs/ensure-root-symlinks.sh` 保持一致。如需调整，两处同步修改；`/opt` 树由 `ensure-root-symlinks.sh` 统一创建（不可随意删除 `/opt/upt`，否则原厂 `check_rootkit.ko` 会触发空指针 panic；该 ko 也在 compile 中移除）。
