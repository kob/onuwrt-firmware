include $(TOPDIR)/rules.mk

PKG_NAME:=onu-rpcd
PKG_VERSION:=1.0
PKG_RELEASE:=1

include $(INCLUDE_DIR)/package.mk

define Package/onu-rpcd
  SECTION:=onu
  CATEGORY:=ONU
  TITLE:=ONU rpcd backend and CLI (luci.onu, onu-ctl)
  DEPENDS:=+rpcd +rpcd-mod-file +rpcd-mod-ucode +lua
endef

define Package/onu-rpcd/description
  ubus rpcd backend (lua) and onu-ctl CLI. Provides iptv/auth/vlan/bridge
  capabilities consumed by luci-app-onu.
endef

define Build/Compile
endef

define Package/onu-rpcd/install
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) ./files/usr/libexec/rpcd/luci.onu $(1)/usr/libexec/rpcd/
	$(INSTALL_DIR) $(1)/usr/bin
	$(INSTALL_BIN) ./files/usr/bin/onu-ctl $(1)/usr/bin/
	$(INSTALL_DIR) $(1)/usr/lib/lua/luci
	$(INSTALL_DATA) ./files/usr/lib/lua/luci/onu_ponlib.lua $(1)/usr/lib/lua/luci/
endef

$(eval $(call BuildPackage,onu-rpcd))
