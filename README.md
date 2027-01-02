# onuwrt-firmware（XG-040G & TF 固件装配仓库）

## 按用途查阅

- [注册、上网与 IPTV](docs/guide-connect.md)
- [原厂参数导入与设备身份](docs/guide-factory.md)
- [QoS 与硬件转发](docs/guide-traffic.md)
- [镜像、存储与恢复](docs/guide-maintenance.md)
- [编译与发布](docs/guide-build.md)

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
