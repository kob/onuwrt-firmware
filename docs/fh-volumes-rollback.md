# XG-040 配置卷回滚

本分支修改前的 Git 标签为 `rollback/pre-fh-volumes-25.12-3e93e78`。可用 `git worktree add --detach ../rollback-25.12 rollback/pre-fh-volumes-25.12-3e93e78` 单独检出旧源码。保留与板型和 PON 模式匹配的旧固件、单卷 data 镜像、校验值和已验证可用的救援入口。

**刷写 data 镜像前**，停写后将本机 overlay 和厂商配置备份到机外，并检查归档可读、包含隐藏文件和设备专属配置。已有三卷时，单独备份挂载后的 fhconf、fhbak；单独备份 overlay 无法保存它们。归档须保护设备密码及运营商凭据。

旧单卷升级根文件系统时沿用旧配置目录。刷入新 data 镜像会替换现有卷表及数据。回退根文件系统前先导出两卷的最新配置；旧固件使用 overlay 内的目录，会读到迁移前的数据。若要还原旧布局，在救援环境刷回匹配的旧固件和单卷 data 镜像，再从机外备份恢复 overlay 和厂商配置。仅回退 Git 提交无法恢复设备数据。

首次启动和重启后核对 /proc/mounts 中 /overlay、/vendorroot/fhconf、/vendorroot/fhbak 的来源、各卷剩余空间以及本机 PON 和 LAN 配置。配置卷初始化出错时保留现场，从控制台检查 UBIFS 日志及 /tmp/.onu-config-mount-failed。

## 从残留 UBI 序列号冲突自救

在可信刷机主机上使用 Python 3、固定 SSH host key 和免交互认证。先备份配置，再用该分支发布的三卷 data 镜像及 SHA256 清单授权此次重刷。命令中的 ticket 选一个新的本地路径。

发布包中的 `data-ubi-three-volumes-$BR.img.zip` 解压后是 `data-ubi-three-volumes-$BR.img`，已用 0xFF 补齐到整分区（195,952,640 B），供刷机页按字节写入，避免残留 UBI 头导致 attach 失败（压缩后仅约 190 KiB，校验和以发布目录的 SHA256SUMS 为准，解压后再签校验值）；`data-ubi-three-volumes-$BR.ubi` 是未补齐的紧凑镜像（4,980,736 B），专供 ubiformat 重建，两者不可混用。`chainloader-xg040.bin` 为链加载器升级镜像。命令中的镜像与 SHA256 必须同一文件。

    python3 scripts/recovery/data-rebuild.py ticket arm root@onu data-ubi-three-volumes.ubi EXPECTED_SHA256 --erase-data
    python3 scripts/recovery/data-rebuild.py ticket watch

保持 watch 运行并执行已授权的刷写。30 分钟内检测到新启动后，正常挂载会消费授权并结束；attach 失败时主机消费授权并发送镜像，设备重新探测并仅在本次出现序列号冲突时执行整区重建。中断后查看 .used、串口和 /tmp/onu-rebuild-probe.log，先检查现场再作决定。三个卷只读验证成功后重启。救援 LAN、SSH 身份和认证须能在 RAM 模式下使用。
