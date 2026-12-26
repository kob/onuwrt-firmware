# kmods/ — 外置 6.6.23 内核模块

`kmods/lib/modules/6.6.23/` 存放与设备原厂 6.6.23 闭源内核 ABI 对齐的外置 ko
（以及原厂的 `modules.builtin` / `modules.builtin.modinfo`），由 `scripts/pull/pull-kbuild.sh`
在注入外编 `nf_tproxy_shim.ko` 后一并拷入 `out/rootfs/lib/modules/6.6.23/` 并生成 depmod 索引。

这里不用 `overlay/` 命名，是为了避免与 OpenWrt 的 `/overlay`（jffs2/ubifs 数据分区）混淆。

## 启动加载分工（与 ko 来源一一对应）

- **本目录注入的 ko**：`nft_redir`、`inet_diag`、`tcp_diag`、`udp_diag`、`raw_diag` 由底座固件生成的
  `modules.d` 在开机早期加载；`nft_socket`、`nft_tproxy`、`xt_socket`、`xt_TPROXY` 等由 `onu-nft-extra` 显式 `modprobe`。
- **vendorroot 官方模块**：固定放在 `vendorroot` 内，维持原厂加载方式，不在本目录重复存放。
