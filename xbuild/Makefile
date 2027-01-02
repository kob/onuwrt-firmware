# XBuild — XG-040G 固件分层装配编排器（OpenWrt 风格 target）
# 用法（统一从仓库根目录调用）：./xbuild.sh menuconfig | prepare | apply-patches | compile | install | image
# 目录约定：
#   XB        本引擎目录（xbuild/），纯构建编排代码，不放 rootfs 业务脚本
#   packages/ 自研软件包（含 OpenWrt Makefile 与 files/）
#   out/      所有中间产物与最终固件输出（不入 git；源码树与构建产物彻底分离）

XB  := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
SDK := $(abspath $(XB)/..)
SPULL := $(SDK)/scripts/pull
SROOT := $(SDK)/scripts/rootfs
SIM   := $(SDK)/scripts/image
STEST := $(SDK)/scripts/test
OUT   := $(SDK)/out
ART   := $(OUT)/artifacts
CONFIG_FILE ?= $(SDK)/xbuild.config
export XBUILD_CONFIG := $(CONFIG_FILE)
export SDK XB OUT
-include $(CONFIG_FILE)

R := $(SDK)/$(CONFIG_L1_ARTIFACT)
VARIANT := $(if $(CONFIG_PON_VARIANT_XGPON),xgpon,$(if $(CONFIG_PON_VARIANT_XEPON),xepon,both))
PKGS := $(foreach v,$(filter CONFIG_PACKAGE_%,$(.VARIABLES)),$(if $(filter y,$($(v))),$(patsubst CONFIG_PACKAGE_%,%,$(v))))

.PHONY: all menuconfig oldconfig info prepare apply-patches compile install image mainimg flash cloud shell clean distclean

all: prepare compile install image

menuconfig:
	XBUILD_INTERACTIVE=1 python3 $(XB)/xbuild.py menu
	@$(MAKE) -s -f $(XB)/Makefile info

oldconfig:
	python3 $(XB)/xbuild.py oldconfig

info:
	python3 $(XB)/xbuild.py info

## prepare: 只做校验/门禁，不改动源文件或 staging rootfs
prepare:
	@echo "=== [prepare] 只读预检（源码与输入就绪性，不改 staging） ==="
	@[ -d "$(R)" ] || { echo "ERROR: staging rootfs missing: $(R) (run scripts/pull/pull-base.sh first)"; exit 1; }
	@[ -d "$(SDK)/vendor/blobs/vendorroot/lib/modules" ] || { echo "ERROR: vendorroot source missing: vendor/blobs/vendorroot"; exit 1; }
	@echo "  OK vendorroot vendor/blobs/vendorroot"
	@for p in $(PKGS); do \
	    [ -d "$(SDK)/packages/$$p" ] || { echo "ERROR: selected package missing: packages/$$p"; exit 1; }; \
	    echo "  OK package packages/$$p"; \
	done

## apply-patches: 对底座 staging 显式应用 patches/base-rootfs（幂等；compile 默认已含）
apply-patches:
ifeq ($(CONFIG_PATCH_BASE_ROOTFS),y)
	@ROOTFS_DIR="$(R)" bash $(SROOT)/apply-base-rootfs-patches.sh
endif

## compile: 装配 rootfs staging（底座修整 + 原厂 vendorroot 同步 + 根软链 + 自研包 files 叠加）
compile:
	@echo "=== [compile] assemble staging rootfs -> $(R) ==="
ifeq ($(CONFIG_PATCH_BASE_ROOTFS),y)
	@echo "  base-rootfs patches: apply device patches to staging"
	@ROOTFS_DIR="$(R)" bash $(SROOT)/apply-base-rootfs-patches.sh
else
	@echo "  base-rootfs patches: disabled (CONFIG_PATCH_BASE_ROOTFS=n)"
endif
ifeq ($(CONFIG_L2_SYNC),y)
	@echo "  vendorroot: sync vendor/blobs/vendorroot -> $(R)/vendorroot"
	@rm -rf "$(R)/vendorroot"
	@mkdir -p "$(R)/vendorroot"
	@cp -a "$(SDK)/vendor/blobs/vendorroot/." "$(R)/vendorroot/"
	@# 去掉仅为让 git 保留原厂空目录而加的 .gitkeep 占位文件
	@find "$(R)/vendorroot" -name .gitkeep -type f -delete
else
	@echo "  vendorroot: keep existing staging vendorroot (CONFIG_L2_SYNC=n)"
endif
	@# vendorroot content patches (-p4 into $(R)/vendorroot; skip deletion-only artifacts)
	@for p in $(SDK)/patches/vendorroot/*.patch; do \
		[ -f "$$p" ] || continue; \
		grep -q '^+++ /dev/null' "$$p" && continue; \
		(cd "$(R)/vendorroot" && patch -p4 --batch --forward < "$$p" >/dev/null 2>&1) || \
		(cd "$(R)/vendorroot" && patch -p4 --batch --reverse --dry-run < "$$p" >/dev/null 2>&1); \
	done
ifeq ($(CONFIG_L3_ROOT_SYMLINKS),y)
	@bash $(SROOT)/ensure-root-symlinks.sh "$(R)"
	@bash $(SROOT)/ensure-root-symlinks.sh --check-only "$(R)"
else
	@echo "  root symlinks: disabled (CONFIG_L3_ROOT_SYMLINKS=n)"
endif
	@# SSR Plus checks the APK manifest for the built-in nft_nat provider.
	@if grep -qx 'P:kmod-nft-nat' "$(R)/lib/apk/db/installed"; then \
	    list="$(R)/lib/apk/packages/kmod-nft-nat.list"; \
	    mkdir -p "$(R)/lib/apk/packages" && { [ -s "$$list" ] || echo /lib/apk/packages/kmod-nft-nat.list > "$$list"; }; \
	fi
	@# tproxy/socket 的 ko 依赖 nf_tproxy_shim 先导出 udp4/6_lib_l00kup（需 kallsyms 参数），
	@# kmodloader 不能传参：移除这几个 modules.d 条目，改由 init.d/onu-nft-extra 早期加载。
	@for m in nf-socket nf-tproxy nft-socket nft-tproxy; do rm -f "$(R)/etc/modules.d/$$m"; done
	@echo "  modules.d: nf-socket/nf-tproxy/nft-socket/nft-tproxy removed (loaded by init.d/onu-nft-extra)"
	@# 挂载统一走 OpenWrt block-mount（10-mount + S11fstab），文件系统 ko 由原厂 chroot 链加载。
	@rm -f "$(R)/etc/hotplug.d/block/15-automount"
	@echo "  mount: legacy 15-automount removed (keep block-mount 10-mount + fstab)"
	@# onu-nft-extra 已改为 START=18，清除底座若带旧 S11 链的情况
	@rm -f "$(R)/etc/rc.d/S11onu-nft-extra" "$(R)/etc/rc.d/K10onu-nft-extra"
	@for p in $(PKGS); do \
	    [ -d "$(SDK)/packages/$$p/files" ] || continue; \
	    echo "  packages: overlay packages/$$p/files -> $(R)"; \
	    cp -a "$(SDK)/packages/$$p/files/." "$(R)/"; \
	done
	@if [ -f "$(R)/etc/init.d/onu-panel" ]; then chmod 755 "$(R)/etc/init.d/onu-panel"; ln -sfn ../init.d/onu-panel "$(R)/etc/rc.d/S97onu-panel"; fi
	@echo "  harden: telnetadmin cleanup, device guard baseline & network hook"
	@ROOTFS_DIR="$(R)" bash $(SROOT)/harden-system-config.sh
	@echo "  upgrade: fix stage2 ramfs sysupgrade (size without tr, RAMFS_COPY_BIN +tr, fail-fast do_stage2)"
	@ROOTFS_DIR="$(R)" bash $(SROOT)/fix-upgrade-ramfs.sh
	@for t in ubiattach ubiformat ubimkvol; do \
	    [ -x "$(R)/usr/sbin/$$t" ] || { echo "ERROR: UBI tool missing: $$t"; exit 1; }; \
	done
	@[ -x "$(R)/usr/sbin/mkfs.ubifs" ] || echo "  WARN: mkfs.ubifs absent (host-side tool, not needed at runtime)"
	@echo "  UBI tools gate OK"

## install: rc.d 服务链生成（含失效链清理）+ 版本戳（在 mksquashfs 之前）
install:
	@echo "=== [install] rc.d links + version stamp ==="
	@ROOTFS_DIR="$(R)" bash $(SROOT)/auto-rc-links.sh
	@ROOTFS_DIR="$(R)" MODEL="$(or $(MODEL),xg040g)" bash $(SROOT)/gen-version.sh

## image: 生成 PON 变体 squashfs + 冒烟门禁 + 可选 mainimg（全部输出到 out/artifacts/）
image:
	@echo "=== [image] rootfs variants ($(or $(PON_VARIANT),$(VARIANT))) -> $(ART) ==="
	@bash $(SIM)/build-rootfs-variants.sh $(or $(PON_VARIANT),$(VARIANT))
	@bash $(STEST)/smoke-check.sh "$(R)"
	@bash "$(SIM)/build-data-image.sh"
	@echo "=== variants ready ==="
	@ls -lh "$(ART)"/rootfs-ponfix-*.sqfs
ifeq ($(CONFIG_IMAGE_MAINIMG),y)
	@$(MAKE) -s -f $(XB)/Makefile mainimg
endif

mainimg:
	@echo "=== [mainimg] kernel blob (vendor/blobs) + rootfs sqfs per PON mode ==="
	@for m in $(if $(filter both,$(VARIANT)),xgpon xepon,$(VARIANT)); do bash $(SIM)/build-image.sh $$m; done
	@echo "=== mainimg ready ==="
	@ls -lh "$(ART)"/onu-mainimg-74m5-*.bin

## flash: 仅上传 sqfs 到真机 /tmp，不做刷写（安全）
flash:
	@echo "=== [flash] upload rootfs to $(CONFIG_LIVE_HOST):/tmp ==="
	@scp -o StrictHostKeyChecking=no "$(ART)/rootfs-ponfix-$(VARIANT).sqfs" "$(CONFIG_LIVE_HOST):/tmp/" 2>/dev/null \
	  || scp -o StrictHostKeyChecking=no "$(ART)/rootfs-ponfix-xgpon.sqfs" "$(CONFIG_LIVE_HOST):/tmp/"
	@echo "Uploaded. SSH to $(CONFIG_LIVE_HOST) and dd/ubiformat manually."

## clean: 只清最终镜像产物（保留已装配 staging，便于快速迭代）
clean:
	rm -rf "$(ART)"

## distclean: 清空整个 out/（下载缓存、staging、产物）与 xbuild.config
distclean: clean
	rm -rf "$(OUT)"
	rm -f "$(CONFIG_FILE)"
