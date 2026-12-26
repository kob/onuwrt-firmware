# patches/vendorroot（历史基线参考，非默认构建补丁）

这里的 6 个 `.patch` 记录的是早期对原厂 vendorroot 仓库的一次 git 调整差异：

- 其中 5 个是文件移动产生的 `+++ /dev/null` 删除侧记录，`scripts/rootfs/apply-vendorroot-patches.sh` 会自动 `SKIP`。
- 剩下的 `etc_rc.d_rcS-from-factory-orig.patch` 是原厂 `rcS` 的基线参考差异，对当前 `vendorroot-xg040g.tar.gz` 解包结果报 `baseline drift` 属预期（当前归档已是裁剪合并后的目标基线）。

因此 `./xbuild.sh compile` **不会**把本目录应用到镜像里；`./xbuild.sh prepare` 仅以只读 `--dry-run` 方式打印信息性预检结果。要修改 vendorroot 行为，应通过 `patches/base-rootfs/`、`packages/onu-init/files/` 或更新 `vendor/blobs/vendorroot-xg040g.tar.gz` 完成。
