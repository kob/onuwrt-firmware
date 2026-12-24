#!/bin/sh
# [xg040] DISABLED ON PURPOSE -- do not restore.
# This script recreates UBI volumes (ubirmvol/ubimkvol) on "mount errors". The OpenWrt
# root overlay now lives on the rootfs_data UBI volume; running this would wipe the
# overlay. It must never execute. (Kept as a no-op stub so any caller is a harmless no-op.)
exit 0
