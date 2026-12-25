# XBuild — OpenWrt-style orchestrator for the 4-layer XG-040G SDK
# 用法：./xbuild.sh menuconfig | prepare | apply-patches | compile | install | image | shell | info
# 所有可选项来自 Config.in -> xbuild.config；新增层/包/补丁无需改此文件。

XB  := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
SDK := $(abspath $(XB)/../..)
IMG := $(SDK)/image
CONFIG_FILE ?= $(SDK)/xbuild.config
export XBUILD_CONFIG := $(CONFIG_FILE)
export SDK XB IMG
-include $(CONFIG_FILE)

R := $(SDK)/$(CONFIG_L1_ARTIFACT)
VARIANT := $(if $(CONFIG_PON_VARIANT_XGPON),xgpon,$(if $(CONFIG_PON_VARIANT_XEPON),xepon,both))

.PHONY: all menuconfig oldconfig info prepare apply-patches compile install image mainimg flash cloud shell clean distclean

all: prepare compile install image

menuconfig:
	XBUILD_INTERACTIVE=1 python3 $(XB)/xbuild.py menu
	@$(MAKE) -s -f $(XB)/Makefile info

oldconfig:
	python3 $(XB)/xbuild.py oldconfig

info:
	python3 $(XB)/xbuild.py info

## prepare: 只做校验/门禁，不改动 L1/L2 源文件
prepare:
	@echo "=== [prepare] L4 patch verify + layer gates ==="
	@[ -d "$(R)" ] || { echo "ERROR: staging rootfs missing: $(R)"; exit 1; }
ifeq ($(CONFIG_PATCH_VERIFY),y)
	@bash $(IMG)/verify-patches.sh || { echo "WARN: immortalwrt patch drift (see above; VERIFY_STRICT=1 to abort)"; }
ifeq ($(CONFIG_PATCH_VENDORROOT),y)
	@bash $(XB)/apply-vendorroot-patches.sh --dry-run --source || { echo "WARN: vendorroot patch drift"; }
endif
endif
	@for p in $(foreach v,$(filter CONFIG_PACKAGE_%,$(.VARIABLES)),$(if $(filter y,$($(v))),$(patsubst CONFIG_PACKAGE_%,%,$(v)))); do \
	    [ -d "$(SDK)/03-custom/packages/$$p" ] || { echo "ERROR: selected package missing: $$p"; exit 1; }; \
	    echo "  OK package $$p"; \
	done
	@bash $(XB)/ensure-root-symlinks.sh --check-only "$(R)"

## apply-patches: 显式重放 L4 补丁（默认不自动执行，避免误刷主线包）
apply-patches:
	@echo "=== [apply-patches] L4 ==="
ifeq ($(CONFIG_PATCH_IMMORTALWRT),y)
	@bash $(IMG)/apply-patches.sh
else
	@echo "  SKIP immortalwrt patches (CONFIG_PATCH_IMMORTALWRT=n)"
endif
ifeq ($(CONFIG_PATCH_VENDORROOT),y)
	@bash $(XB)/apply-vendorroot-patches.sh "$(R)/vendorroot"
else
	@echo "  SKIP vendorroot patches (CONFIG_PATCH_VENDORROOT=n)"
endif

## compile: 装配 rootfs staging（底座修整 + L2 同步 + L3 软链 + 门禁）
compile:
	@echo "=== [compile] layer assemble -> $(R) ==="
ifeq ($(CONFIG_PATCH_BASE_ROOTFS),y)
	@echo "  L1-fix: device patches on base rootfs"
	@ROOTFS_DIR="$(R)" bash $(IMG)/apply-base-rootfs-patches.sh
else
	@echo "  L1-fix: base rootfs patches disabled (CONFIG_PATCH_BASE_ROOTFS=n)"
endif
ifeq ($(CONFIG_L2_SYNC),y)
	@echo "  L2: sync 02-vendorroot/files -> $(R)/vendorroot"
	@cp -a "$(SDK)/02-vendorroot/files/." "$(R)/vendorroot/"
else
	@echo "  L2: keep existing staging vendorroot (CONFIG_L2_SYNC=n)"
endif
ifeq ($(CONFIG_L3_ROOT_SYMLINKS),y)
	@bash $(XB)/ensure-root-symlinks.sh "$(R)"
else
	@echo "  L3: root symlinks disabled"
endif
	@# 厂商 check_rootkit.ko 由 secmgr 用 `insmod /fhrom/lib/check_rootkit.ko` 加载，
	@# 其 work_func 会遍历 opt/upt/ 并在缺 /opt 时空指针 panic（fw-r20 真机 boot loop）。
	@# 删除该 ko 让 secmgr 的 insmod 失败（无副作用），不再加载。
	@rm -f "$(R)/vendorroot/lib/check_rootkit.ko"
	@echo "  vendorroot: check_rootkit.ko removed (avoids vendor panic in /opt/upt scan)"
	@# tproxy/socket 的 ko 依赖 nf_tproxy_shim 先导出 udp4/6_lib_l00kup（需 kallsyms 参数），
	@# kmodloader 不能传参：移除这几个 modules.d 条目，改由 init.d/onu-nft-extra 早期加载。
	@for m in nf-socket nf-tproxy nft-socket nft-tproxy; do rm -f "$(R)/etc/modules.d/$$m"; done
	@echo "  modules.d: nf-socket/nf-tproxy/nft-socket/nft-tproxy removed (loaded by init.d/onu-nft-extra)"
	@for p in $(foreach v,$(filter CONFIG_PACKAGE_%,$(.VARIABLES)),$(if $(filter y,$($(v))),$(patsubst CONFIG_PACKAGE_%,%,$(v)))); do \
	    [ -d "$(SDK)/03-custom/packages/$$p/files" ] || continue; \
	    echo "  L3: install package $$p files -> $(R)"; \
	    cp -a "$(SDK)/03-custom/packages/$$p/files/." "$(R)/"; \
	done
	@for t in ubiattach ubiformat ubimkvol; do \
	    [ -x "$(R)/usr/sbin/$$t" ] || { echo "ERROR: UBI tool missing: $$t"; exit 1; }; \
	done
	@[ -x "$(R)/usr/sbin/mkfs.ubifs" ] || echo "  WARN: mkfs.ubifs absent (host-side tool, not needed at runtime)"
	@echo "  UBI tools gate OK"

## install: rc.d 服务链 + 版本戳（在 mksquashfs 之前）
install:
	@echo "=== [install] rc.d + version ==="
	@if [ -d "$${RC_LINK_SRC:-$(SDK)/package/onu-vendor-blob-base/files/etc/rc.d}" ]; then \
	    ROOTFS_DIR="$(R)" bash $(IMG)/ensure-rc-links.sh; \
	  else echo "  SKIP ensure-rc-links.sh (cloud-only authority source absent; staging rc.d already populated)"; fi
	@ROOTFS_DIR="$(R)" bash $(IMG)/auto-rc-links.sh
	@ROOTFS_DIR="$(R)" MODEL="$(or $(MODEL),xg040g)" bash $(IMG)/gen-version.sh

## image: squashfs variants + optional mainimg
image:
	@echo "=== [image] rootfs variants ($(or $(PON_VARIANT),$(VARIANT))) ==="
	@bash $(IMG)/build-rootfs-variants.sh $(or $(PON_VARIANT),$(VARIANT))
	@bash $(IMG)/smoke-check.sh
	@echo "=== variants ready ==="
	@ls -lh "$(IMG)/base-artifact"/rootfs-ponfix-*.sqfs
ifeq ($(CONFIG_IMAGE_MAINIMG),y)
	@$(MAKE) -s -f $(XB)/Makefile mainimg
endif

mainimg:
	@echo "=== [mainimg] kernel + rootfs per PON mode ==="
	@for m in $(if $(filter both,$(VARIANT)),xgpon xepon,$(VARIANT)); do bash $(IMG)/build-image.sh $$m; done
	@echo "=== mainimg ready ==="
	@ls -lh "$(IMG)/base-artifact"/onu-mainimg-40m-*.bin

## flash: 仅上传 sqfs 到真机 /tmp，不做刷写（安全）
flash:
	@echo "=== [flash] upload rootfs to $(CONFIG_LIVE_HOST):/tmp ==="
	@scp -o StrictHostKeyChecking=no "$(IMG)/base-artifact/rootfs-ponfix-$(VARIANT).sqfs" "$(CONFIG_LIVE_HOST):/tmp/" 2>/dev/null \
	  || scp -o StrictHostKeyChecking=no "$(IMG)/base-artifact/rootfs-ponfix-xgpon.sqfs" "$(CONFIG_LIVE_HOST):/tmp/"
	@echo "Uploaded. SSH to $(CONFIG_LIVE_HOST) and dd/ubiformat manually."

## cloud: 云端全量 L1 make world 的显式入口（需配置云端触发方式）
cloud:
	@echo "=== [cloud] L1 full build hook ==="
	@echo "Seed: configs/$(CONFIG_L1_PROFILE)"
	@echo "Enable CONFIG_L1_CLOUD_BUILD=y and wire your CI dispatch here."
	@echo "Local steps after cloud artifact import: ./xbuild.sh prepare compile install image"

## shell: 带齐环境变量的交互构建 shell
shell:
	@bash --rcfile $(XB)/shellrc.sh -i

clean:
	rm -f "$(IMG)/base-artifact"/rootfs-ponfix-*.sqfs "$(IMG)/base-artifact/rootfs.sqfs" "$(IMG)/base-artifact"/onu-mainimg-40m-*.bin "$(IMG)/base-artifact/onu-mainimg-40m.bin"

distclean: clean
	rm -f "$(CONFIG_FILE)"
