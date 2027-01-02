# 镜像、存储与恢复

[返回首页](../README.md)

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

## 回滚与文档

- 本分支修改前的回滚标签：`rollback/pre-fh-volumes-25.12-3e93e78`、`rollback/pre-write-opt-25.12-35551b1`、`rollback/pre-attach-rebuild-25.12-77071c0`
- 配置卷语义、机外备份、旧单卷布局回退、attach 冲突自救的完整说明见 [`docs/fh-volumes-rollback.md`](fh-volumes-rollback.md)。

## 运维要点（踩过的坑）

- `/lib/netifd/ppp-up` 必须是 `0755`：被改成 `0644` 时 netifd 执行失败，`ifstatus wan` 没有 `ipv4-address`，LuCI network 页就看不到 PPPoE 地址（内核里其实有）。
- `/usr/sbin/dnsmasq-owrt` 必须与底座 `libubox`/`libubus` ABI 匹配：ABI 不符会启动即报 `Error loading shared library` 并进入 procd 崩溃循环，67 端口无监听、DHCP 分配失败。
- PON 重注册可能 flush 掉 `pppoe-wan` 的默认路由，而 netifd 认为链路仍在线不会补发；`/etc/init.d/onu-wan-route-watch`（每 5 s 巡检）负责兜底恢复默认路由。
