include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-onu
PKG_VERSION:=1.0
PKG_RELEASE:=1

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-onu
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=ONU management pages (XG-040G / 5855F)
  DEPENDS:=+onu-rpcd
  PKGARCH:=all
endef

define Package/luci-app-onu/description
  LuCI web pages for ONU: status, auth, bosa, factory, iptv, vlanif,
  lan-bridge, voice, debug, ri. Menu path is onu/factory.
endef

define Build/Compile
endef

define Package/luci-app-onu/install
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/onu
	$(CP) ./files/www/luci-static/resources/view/onu/*.js $(1)/www/luci-static/resources/view/onu/
	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(INSTALL_DATA) ./files/usr/share/luci/menu.d/luci-app-onu.json $(1)/usr/share/luci/menu.d/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./files/usr/share/rpcd/acl.d/luci-app-onu.json $(1)/usr/share/rpcd/acl.d/
endef

$(eval $(call BuildPackage,luci-app-onu))
