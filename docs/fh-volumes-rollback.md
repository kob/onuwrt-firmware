# XG-040 配置卷回滚

本分支修改前的 Git 标签为 `rollback/pre-fh-volumes-25.12-3e93e78`。可用 `git worktree add --detach ../rollback-25.12 rollback/pre-fh-volumes-25.12-3e93e78` 单独检出旧源码。保留与板型和 PON 模式匹配的旧固件、单卷 data 镜像、校验值和已验证可用的救援入口。

**刷写 data 镜像前**，停写后将本机 overlay 和厂商配置备份到机外，并检查归档可读、包含隐藏文件和设备专属配置。已有三卷时，单独备份挂载后的 fhconf、fhbak；单独备份 overlay 无法保存它们。归档须保护设备密码及运营商凭据。

旧单卷升级根文件系统时沿用旧配置目录。刷入新 data 镜像会替换现有卷表及数据。回退根文件系统前先导出两卷的最新配置；旧固件使用 overlay 内的目录，会读到迁移前的数据。若要还原旧布局，在救援环境刷回匹配的旧固件和单卷 data 镜像，再从机外备份恢复 overlay 和厂商配置。仅回退 Git 提交无法恢复设备数据。

首次启动和重启后核对 /proc/mounts 中 /overlay、/vendorroot/fhconf、/vendorroot/fhbak 的来源、各卷剩余空间以及本机 PON 和 LAN 配置。配置卷初始化出错时保留现场，从控制台检查 UBIFS 日志及 /tmp/.onu-config-mount-failed。
