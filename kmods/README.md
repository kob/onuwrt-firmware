# kmods/ — 外置 6.6.23 内核模块

`kmods/lib/modules/6.6.23/` 存放与设备原厂 6.6.23 闭源内核 ABI 对齐的外置 ko
（以及原厂的 `modules.builtin` / `modules.builtin.modinfo`），由 `scripts/pull/pull-kbuild.sh`
在注入外编 `nf_tproxy_shim.ko` 后一并拷入 `out/rootfs/lib/modules/6.6.23/` 并生成 depmod 索引。

这里不用 `overlay/` 命名，是为了避免与 OpenWrt 的 `/overlay`（jffs2/ubifs 数据分区）混淆。

## 启动加载分工（与 ko 来源一一对应）

- **本目录注入的 ko**：`nft_redir`、`inet_diag`、`tcp_diag`、`udp_diag`、`raw_diag` 由底座固件生成的
  `modules.d` 在开机早期加载；`nft_socket`、`nft_tproxy`、`xt_socket`、`xt_TPROXY` 等由 `onu-nft-extra` 显式 `modprobe`。
- **vendorroot 官方模块**：固定放在 `vendorroot` 内，维持原厂加载方式，不在本目录重复存放。

## 包管理器安装记录（apk）

`kmods/apk/installed.fragment` 与 `kmods/apk/world.fragment` 是本目录 ko 对应的 apk 包元数据。
`scripts/pull/pull-kbuild.sh` 注入 ko 后会把 fragment 追加到 `out/rootfs/lib/apk/db/installed`，
并把包名并入 `out/rootfs/etc/apk/world`，让 apk 直接识别这些手置 ko 为已安装包
（否则 `apk add zerotier` 等会报 `kmod-tun` / `kmod-inet-diag` / `kmod-nft-tproxy` 不可用，
且下次事务会把不在 world 中的本地包当作无用包清理）。

| kmod 包 | 对应 ko |
| --- | --- |
| `kmod-inet-diag` | `inet_diag` / `tcp_diag` / `udp_diag` / `raw_diag` |
| `kmod-nf-socket` | `nf_socket_ipv4` / `nf_socket_ipv6` |
| `kmod-nf-tproxy` | `nf_tproxy_ipv4` / `nf_tproxy_ipv6` |
| `kmod-ipt-socket` | `xt_socket` |
| `kmod-ipt-tproxy` | `xt_TPROXY` |
| `kmod-nft-socket` | `nft_socket` |
| `kmod-nft-tproxy` | `nft_tproxy` |
| `kmod-nft-core` | `nft_redir` |
| `kmod-nf-tproxy-shim` | `nf_tproxy_shim`（本仓库外编 shim） |
| `kmod-tun` | 无 ko，内核内建 `CONFIG_TUN=y` |

24.10 底座使用 opkg、无 `/lib/apk/db/installed` 时，`pull-kbuild.sh` 自动跳过该注入。
