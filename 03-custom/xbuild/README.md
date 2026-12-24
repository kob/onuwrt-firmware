# XBuild — XG-040G 分层交互构建

对标 OpenWrt 的 `make menuconfig` + `make` 分层构建；配置文件为仓库根目录的 `xbuild.config`（与 OpenWrt 自己的 `.config` 分离，互不干扰）。

## 入口

```bash
./xbuild.sh menuconfig      # whiptail 菜单，生成/修改 xbuild.config
./xbuild.sh oldconfig       # 非交互：按 Config.in 默认值重写 xbuild.config
./xbuild.sh info            # 查看当前配置
./xbuild.sh env             # 输出 CONFIG_* 环境变量（供 shell eval）
./xbuild.sh shell           # 进入带齐 CONFIG_* 环境变量的交互构建 shell
./xbuild.sh prepare         # 校验补丁 + 层门禁（只读，不改源文件）
./xbuild.sh apply-patches   # 显式重放 L4 补丁（开关由 xbuild.config 控制）
./xbuild.sh compile         # 装配 rootfs staging（L2 同步 + 根目录软链 + 门禁）
./xbuild.sh install         # rc.d 服务链 + 版本戳
./xbuild.sh image           # 按 PON_VARIANT 生成 squashfs（+ 可选 mainimg）
./xbuild.sh mainimg         # 单独合成 mainimg（需要 base-mainimg.bin）
./xbuild.sh all             # prepare → compile → install → image
./xbuild.sh flash           # 上传 sqfs 到真机 /tmp（不自动刷写）
./xbuild.sh clean|distclean # 清理产物 / 连 xbuild.config 一起清理
```

## 四层与构建阶段映射

| 层 | 位置 | 负责阶段 | 可自定义点 |
|---|---|---|---|
| L1 底座 | `image/base-artifact/rootfs`（由 `scripts/pull-base.sh` 拉取） | `compile` 输入 | `L1_ARTIFACT`、`L1_MAINLINE`（本地官源树，仅补丁预检用）、`L1_PROFILE`、`L1_CLOUD_BUILD` |
| L2 原厂 vendorroot | `02-vendorroot/files` | `compile`（`L2_SYNC=y` 时同步到 staging `/vendorroot`） | `02-vendorroot/`、`patches/vendorroot/` |
| L3 自研 | `03-custom/packages/` + `03-custom/xbuild/` | `compile` / `install` | `03-custom/packages/<name>` + `Config.in` 的 `CONFIG_PACKAGE_*` |
| L4 补丁 | `patches/vendorroot/`（底座源补丁在 `onuwrt-baserootfs` 仓） | `prepare`（dry-run 校验）/ `apply-patches` | 新增 `.patch` 即自动纳入 |

## 完全自定义

1. **加配置项**：在 `03-custom/xbuild/Config.in` 加 `config <NAME>` / `bool|string|int` / `default`，`./xbuild.sh menuconfig` 里立刻出现，Makefile 与 shell 自动得到 `CONFIG_<NAME>`，无需改代码。
2. **加自研包**：在 `03-custom/packages/<name>/` 放 OpenWrt 风格 `Makefile` + `files/`，`Config.in` 加 `config PACKAGE_<name>`（默认 y）。
3. **加补丁**：`patches/vendorroot/` 用 `a/package/onu-vendor-root/files/<rel>` 头（在 vendorroot 根下按 `-p5` 应用）；底座源补丁在 `onuwrt-baserootfs/patches/`。
4. **加构建阶段**：在 `03-custom/xbuild/Makefile` 加 target，并在 `xbuild.sh` 的 case 里登记。
5. **根目录软链清单**：`03-custom/xbuild/ensure-root-symlinks.sh` 与 `xbuild.py` 的 `ROOT_LINKS` 为唯一权威；当前仅 5 条（`fhrom`/`userfs`/`fhconf`/`fhdata`/`fhbak` → `/vendorroot/<同名>`），在只读 rootfs 装配阶段（`compile`）创建，不创建旧 5.4/040 遗留的 `configs`（`L3_LEGACY_CONFIGS_LINK` 可开）。

## 设计要点

- `xbuild.config` 与 ImmortalWrt 自身的 `.config` 分离；格式沿用 OpenWrt `CONFIG_*=y` / `"value"` / `choice`（`choice` 的 `default <member>` 会在缺省时自动生效）。
- `prepare` 默认只做校验与门禁，不会删除/覆盖主线包；`apply-patches` 需显式调用。
- 补丁基线漂移默认告警不阻断（`VERIFY_STRICT=1` 改为硬失败）。
- `patches/vendorroot/` 中 git mv 产生的 `deleted file` 补丁是移动痕迹，`apply-vendorroot-patches.sh` 自动跳过；已应用的有效补丁会识别为 `ALREADY_APPLIED`。
- `image` 阶段产物固定 `-mkfs-time 0` 并保留被修改文件的 mtime，同一 staging 重复构建得到字节一致的 squashfs。
- 交互 shell 提供 `xb` / `xbmenu` / `xbinfo` / `xbbuild` 别名及 `xb-gate`、`xb-links`、`xb-stage`、`xb-variants` 辅助函数。
- 建议构建时 `umask 0002`，以与发布产物权限位一致。
- 所有路径均相对于仓库根目录解析；工作目录与外部输入路径通过 `xbuild.config` 或环境变量配置，不依赖固定机器路径。
