
if denycc() then
elseif url() then
elseif referers() then
elseif args() then
elseif cookie() then
elseif body() then
else
    local uri = ngx.var.uri

    local user = ngx.req.get_login_res()

    local area_code = ngx.req.get_area_code()
    
    local wifi = ngx.req.get_devinfo("wifi")
    local pots_num = ngx.req.get_devinfo("pots_num")
    local usbnum = ngx.req.get_devinfo("usb_num")
    ngx.var.login_user = user

    ------------------ 文件权限控制 begin ------------------
    if uri == "/portal_login_pol.html" and area_code ~= "Anhui" and area_code ~= "Hubei" then
        ngx.exit(400)
    end
    if ( string.find(uri, "^/html/") == 1 or string.find(uri, "^/js/") == 1 ) and user ~= 4 then

        if uri == "/html/main.html" and user <= 0 then
            ngx.redirect("/", 302)
        end

        local fileName = string.gsub(uri, "/html/", "")
        fileName = string.gsub(fileName, "/js/", "")
        fileName = string.gsub(fileName, ".html", ".")
        fileName = string.gsub(fileName, ".js", ".")

        local commonList = {
            "main.", "stateOverview.", "stateOverview_FJ.","ipconInfo.","pon_link_info.","wifi_info.","topo_new.","statslan.","usbinfo.","ponlink_info.","voice_info.","smart_plugin_status.","lan_ipv4.","lan_ipv6.","wifi_switch.","wlanBasicSettings2.","wlanAdvancedSettings2.","mesh_agent_settings.","wlanbak.","oltauth.","portmapping.","userManagement.","resetrouter.","netAccess.","help_status_device.","help_status_net.","help_status_user.","help_net_WLAN.","help_net_remote.","help_manage_user.","help_manage_device.","ponlink_status.","ponlink_info_pol.","wifiACSettings.", "subGroupCfg.", "network_optimization.", "staticAddr.", "lan_ipv4_pol.","smart_platform_status.","dmz.","wlansub.","Lannego.","wlanFrequency."
        }
        
        local adminList = {
            "lan_access.","connect_status.","acs_config_status.","universalService.","interfaceService.","lanauth.","awifireg.","awifi_wifi_en.","awificfg_wifidog.","detectionstatus.","broadband.","secondwan.","vlanbind.","vlanbind_pol.","full_routing.","uplink_setting.","iptvbind.","lan_dhcpstatic.","domain.","ponlink_iptv.","tr69.","qos_base.","qos_high.","downlink_qos_base.","downlink_qos_high.","ntp.","route.","url_filter.","firewall.","mac_filter.","mac_Black_filter.","mac_White_filter.","main_ipfilter.","other.","ddns.","alg.","upnp.","voice_base.","voice_advance.","voice_add.","voice_dial.","voice_fax.","voice_map.","igmp.","comservice.","usbcrt.","elink.","timedrestart.","ledswitch.","Ponadapt.","logView.","logSettings.","omcilogview.","maintenance.","smart_framework_reboot.","smart_framework_pause.","ping.","traceroute.","manual_inform.","Qoe.","intelligent_diag.","diag_voice.","help_net_network.","help_net_QOS.","help_net_time.","help_net_route.","help_safe_wan.","help_safe_firewall.","help_safe_mac.","help_safe_port.","help_use_DDNS.","help_use_nat.","help_use_UPNP.","help_use_IGMP.","help_use_usual.","help_manage_file.","controlParam_pol.","accountPwd_pol.","onlineState_pol.","portIsolatePol.","controlledAppPol.", "subBlacklist.", "timingexportcfg.", "vpn_client.", "macWhite_pol.","wlanmlo.","wlanios.","wlanMultiBasicSettings2.","wlanAccess.","LANBinding.","mainInquiry.","mesh_main_settings.","wifidiag."
        }
        local userList = {}
        
        local polList = {
            "ponlink_info_pol.","portIsolatePol.","wifiACSettings.","subGroupCfg.","subBlacklist.", "timingexportcfg.", "network_optimization.", "staticAddr.", "vlanbind_pol.", "vpn_client.", "lan_ipv4_pol.", "controlParam_pol.","accountPwd_pol.","onlineState_pol.","portal_login_pol.","controlledAppPol.", "macWhite_pol."
        }
        
        local tr69List = {
            "connect_status.","acs_config_status.","tr69.","maintenance.","manual_inform."
        }
        
        local wifiList = {
            "wifi_info.","wifi_switch.","wlanMultiBasicSettings2.","wlanBasicSettings2.","wlanAdvancedSettings2.", "wlanbak.", "wlanmlo.", "wlanwizard.", "wlansub."
        }
        local wifi7List = {
            "wlanmlo."
        }
        
        local wifiB2List = {
            "wlanBasicSettings2."
        }
        local wifiMB2List = {
            "wlanMultiBasicSettings2."
        }
        local wlanFqList = {
            "wlanFrequency.","mesh_main_settings."
        }
        
        local voiceList = {
            "voice_info.","voice_base.","voice_advance.","voice_add.","voice_dial.","voice_fax.", "voice_map.", "diag_voice."
        }
        local awifiList = {
            "lanauth.","awifireg.","awifi_wifi_en.","awificfg_wifidog."
        }
        local usbList = {
            "usbinfo.","usbcrt.","help_use_usual."
        }
        
        local NoSichuanList = {
            "other.","mac_filter.","full_routing.","route.","help_net_route."
        }
        local NoTrunkList = {
            "uplink_setting."
        }
        local NoFujianList = {
            "stateOverview."
        }

        local QoeList = {
            "Qoe."
        }
        local comserviceList = {
            "comservice."
        }       
        local intelligentList = {
            "intelligent_diag."
        }  
        local STList = {
            "checkinfo."
        }
        local logList = {
            "omcilogview.","mainInquiry."
        }  
        
        local ChongqingList = {
            "register_Chongqing.","register_Chongqinged.","register_Chongqingrestore.","itms_register_Chongqing."
        }
        
        local FujianList = {
            "register_Fujian.","register_Fujianed.","register_Fujianrestore.","register_Fujianrestorepass.","stateOverview_FJ.","itms_register_Fujian."
        }
        
        local GuangdongList = {
            "register_Guangdong.","register_Guangdonged.","itms_Guangdong.","secondwan."
        }
        
        local HainanList = {
            "register_Hainan.","register_Hainaned.","register_Hainanrestorepass.","route_Hainan.","changebridge_hainan.","changeroute_hainan.","itms_register_Hainan.","register_HN."
        }

        local SichuanList = {
            "voice_map.","register_Sichuan.","register_Sichuanrestore.","restore_Sichuan.","mac_Black_filter.","mac_White_filter.","itms_register_Sichuan.","lan_access.","wlanAccess.","LANBinding."
        }
        
        local AnhuiList = {
            "elink.","register_anhui.","login_anhui.","itms_register_Anhui."
        }

        local JiangsuList = {
            "wlansub."
        }
        
        local JiangxiList = {
            "Lannego."
        }
        
        local timedrestartList = {
            "timedrestart."
        }
		
        local HebeiList = {
            "register_Hebei.","itms_register_Hebei.","wlanwizard."
        }
        
        local ResultList = {
            "wlanwizard."
        }
        
        local TianjinList = {
            "ipconInfo_TJ.","ping_TJ.","register_ty.","itms_register_Tianjin."
        }

        local GansuList = {
            "register_Gansurestore."
        }
        
        local comuserList = {
            "dmz.","smart_platform_status."
        }

        local comuserFile = 0
        for i, v in pairs(comuserList) do 
            if fileName == v then
                comuserFile = 1
                break
            end
        end

        local commonFile = 0
        for i, v in pairs(commonList) do 
            if fileName == v then
                commonFile = 1
                break
            end
        end

        local adminFile = 0
        for i, v in pairs(adminList) do 
            if fileName == v then
                adminFile = 1
                break
            end
        end

        local userFile = 0
        for i, v in pairs(userList) do 
            if fileName == v then
                userFile = 1
                break
            end
        end

        local ChongqingFile = 0
        for i, v in pairs(ChongqingList) do 
            if fileName == v then
                ChongqingFile = 1
                break
            end
        end

        local FujianFile = 0
        for i, v in pairs(FujianList) do 
            if fileName == v then
                FujianFile = 1
                break
            end
        end

        local GuangdongFile = 0
        for i, v in pairs(GuangdongList) do 
            if fileName == v then
                GuangdongFile = 1
                break
            end
        end

        local HainanFile = 0
        for i, v in pairs(HainanList) do 
            if fileName == v then
                HainanFile = 1
                break
            end
        end

        local SichuanFile = 0
        for i, v in pairs(SichuanList) do 
            if fileName == v then
                SichuanFile = 1
                break
            end
        end

        local AnhuiFile = 0
        for i, v in pairs(AnhuiList) do 
            if fileName == v then
                AnhuiFile = 1
                break
            end
        end

        local JiangsuFile = 0
        for i, v in pairs(JiangsuList) do 
            if fileName == v then
                JiangsuFile = 1
                break
            end
        end

        local JiangxiFile = 0
        for i, v in pairs(JiangxiList) do 
            if fileName == v then
                JiangxiFile = 1
                break
            end
        end

        local timedrestartFile = 0
        for i, v in pairs(timedrestartList) do 
            if fileName == v then
                timedrestartFile = 1
                break
            end
        end
		
        local HebeiFile = 0
        for i, v in pairs(HebeiList) do 
            if fileName == v then
                HebeiFile = 1
                break
            end
        end

        local ResultFile = 0
        for i, v in pairs(ResultList) do 
            if fileName == v then
                ResultFile = 1
                break
            end
        end

        local TianjinFile = 0
        for i, v in pairs(TianjinList) do 
            if fileName == v then
                TianjinFile = 1
                break
            end
        end

        local GansuFile = 0
        for i, v in pairs(GansuList) do 
            if fileName == v then
                GansuFile = 1
                break
            end
        end
        
        local NoSichuanFile = 0
        for i, v in pairs(NoSichuanList) do 
            if fileName == v then
                NoSichuanFile = 1
                break
            end
        end
        
        local NoTrunkFile = 0
        for i, v in pairs(NoTrunkList) do 
            if fileName == v then
                NoTrunkFile = 1
                break
            end
        end
        local NoFujianFile = 0
        for i, v in pairs(NoFujianList) do 
            if fileName == v then
                NoFujianFile = 1
                break
            end
        end
        
        local QoeFile = 0
        for i, v in pairs(QoeList) do 
            if fileName == v then
                QoeFile = 1
                break
            end
        end
        
        local comserviceFile = 0
        for i, v in pairs(comserviceList) do 
            if fileName == v then
                comserviceFile = 1
                break
            end
        end       
  
        local intelligentFile = 0
        for i, v in pairs(intelligentList) do 
            if fileName == v then
                intelligentFile = 1
                break
            end
        end   

        local STFile = 0
        for i, v in pairs(STList) do 
            if fileName == v then
                STFile = 1
                break
            end
        end        
        
        local polFile = 0
        for i, v in pairs(polList) do 
            if fileName == v then
                polFile = 1
                break
            end
        end
        
        local wifiFile = 0
        for i, v in pairs(wifiList) do 
            if fileName == v then
                wifiFile = 1
                break
            end
        end
        
        local voiceFile = 0
        for i, v in pairs(voiceList) do 
            if fileName == v then
                voiceFile = 1
                break
            end
        end
        local usbFile = 0
        for i, v in pairs(usbList) do 
            if fileName == v then
                usbFile = 1
                break
            end
        end
        
        local awifiFile = 0
        for i, v in pairs(awifiList) do 
            if fileName == v then
                awifiFile = 1
                break
            end
        end

        local wifi7File = 0
        for i, v in pairs(wifi7List) do 
            if fileName == v then
                wifi7File = 1
                break
            end
        end
        
        local wifiB2File = 0
        for i, v in pairs(wifiB2List) do 
            if fileName == v then
                wifiB2File = 1
                break
            end
        end
        
        local wifiMB2File = 0
        for i, v in pairs(wifiMB2List) do 
            if fileName == v then
                wifiMB2File = 1
                break
            end
        end
        
        local wlanFqFile = 0
        for i, v in pairs(wlanFqList) do 
            if fileName == v then
                wlanFqFile = 1
                break
            end
        end
        
        local logFile = 0
        for i, v in pairs(logList) do 
            if fileName == v then
                logFile = 1
                break
            end
        end
        
        local tr69File = 0
        for i, v in pairs(tr69List) do 
            if fileName == v then
                tr69File = 1
                break
            end
        end
        
        if tr69File == 1 then
            local fttr_flag = ngx.req.call_webs_func('func=get_fttr_flag')
            local tr069mode_flag = ngx.req.call_webs_func('func=get_tr069mode_flag')
            if fttr_flag == "fttr_sub" and tr069mode_flag == "0" then
                ngx.exit(400)
            end
        end
        
        if comuserFile == 1 and ((user ~= 2 and area_code ~= "Fujian") or (user ~= 1 and user ~= 2 and area_code == "Fujian")) then
            ngx.exit(400)
        end
        
        if wifiMB2File == 1 and ((area_code ~= "Jiangxi" and area_code ~= "Jiangsu" and area_code ~= "Hunan" and area_code ~= "Ningxia" and area_code ~= "Guizhou") or user ~= 2) then
            ngx.exit(400)
        end
        
        if wifiB2File == 1 and ((area_code == "Jiangxi" or area_code == "Jiangsu" or area_code == "Hunan" or area_code == "Ningxia" or area_code == "Guizhou") and user ~= 1) then
            ngx.exit(400)
        end
        
        if wlanFqFile == 1 and area_code == "Trunk" then
            ngx.exit(400)
        end
        
        if logFile == 1 and area_code ~= "Jiangxi" then
            ngx.exit(400)
        end
        
        if awifiFile == 1 then
            local awifi_flag = ngx.req.call_webs_func('func=get_awifi_flag')
            if awifi_flag == "0" or wifi ~= 1 then
                ngx.exit(400)
            end
        end

        if wifi7File == 1 then
            local wifi7_flag = ngx.req.call_webs_func('func=get_wifi7_flag')
            if wifi7_flag == "0" or wifi ~= 1 then
                ngx.exit(400)
            end
        end
        
        if ngx.var.http_X_Scan_Memo and ngx.var.http_X_RequestManager_Memothen and adminFile == 1 then
            ngx.exit(400)
        end 

        if commonFile == 1 and user ~= 1 and user ~= 2 then
            ngx.exit(400)
        end

        if adminFile == 1 and user ~= 2 then
            ngx.exit(400)
        end

        if userFile == 1 and user ~= 1 then
            ngx.exit(400)
        end

        if ChongqingFile == 1 and area_code ~= "Chongqing" then
            ngx.exit(400)
        end

        if FujianFile == 1 and area_code ~= "Fujian" then
            ngx.exit(400)
        end

        if GuangdongFile == 1 and area_code ~= "Guangdong" then
            ngx.exit(400)
        end

        if HainanFile == 1 and area_code ~= "Hainan" then
            ngx.exit(400)
        end

        if SichuanFile == 1 and area_code ~= "Sichuan" then
            ngx.exit(400)
        end

        if AnhuiFile == 1 and area_code ~= "Anhui" then
            ngx.exit(400)
        end

        if JiangsuFile == 1 and area_code ~= "Jiangsu" then
            ngx.exit(400)
        end

        if JiangxiFile == 1 and area_code ~= "Jiangxi" then
            ngx.exit(400)
        end

        if timedrestartFile == 1 and area_code ~= "Guangdong" then
            local fttr_flag = ngx.req.call_webs_func('func=get_fttr_flag')
            if fttr_flag ~= "fttr_main" and fttr_flag ~= "fttr_sub" then
                ngx.exit(400)
            end
        end

        if HebeiFile == 1 and area_code ~= "Hebei" then
            ngx.exit(400)
        end
        
        if ResultFile == 1 then
            local result_flag = ngx.req.call_webs_func('func=get_result_flag')
            if result_flag ~= "1" then
                ngx.exit(400)
            end
        end

        if TianjinFile == 1 and area_code ~= "Tianjin" then
            ngx.exit(400)
        end
        
        if GansuFile == 1 and area_code ~= "Gansu" then
            ngx.exit(400)
        end
        
        if NoSichuanFile == 1 and area_code == "Sichuan" then
            ngx.exit(400)
        end 
        if NoTrunkFile == 1 and area_code == "Trunk" then
            local blind_flag = ngx.req.call_webs_func('func=get_blind_flag')
            if blind_flag == "1" then
                ngx.exit(400)
            end
        end
        if NoFujianFile == 1 and area_code == "Fujian" then
            ngx.exit(400)
        end

        
        if QoeFile == 1 and area_code ~= "Guangdong" and area_code ~= "Jiangsu" and area_code ~= "Jiangxi" and area_code ~= "Guangxi" and area_code ~= "Anhui" then
            ngx.exit(400)
        end        
   
        if comserviceFile == 1 and area_code ~= "Hubei" and area_code ~= "Tianjin" and area_code ~= "Shanghai" then
            ngx.exit(400)
        end     
        
        if intelligentFile == 1 and area_code ~= "Guangdong" and area_code ~= "Jiangxi" and area_code ~= "Anhui" and area_code ~= "Shan_xi" then
            ngx.exit(400)
        end          
        
        if STFile == 1 and area_code ~= "Sichuan" and area_code ~= "Tianjin" then
            ngx.exit(400)
        elseif STFile == 1 and area_code == "Sichuan" then
            local fttr_flag = ngx.req.call_webs_func('func=get_fttr_flag')
            if fttr_flag == "fttr_sub" then
                ngx.exit(400)
            end
        end
        
        if polFile == 1 then
            local pol_flag = ngx.req.call_webs_func('func=ngx_get_pol_flag')
            if pol_flag == "0" then
                ngx.exit(400)
            end
        end
        
        if wifiFile == 1 and wifi ~= 1 then
            local pol_flag = ngx.req.call_webs_func('func=ngx_get_pol_flag')
            if pol_flag == "0" then
                ngx.exit(400)
            end
        end
        
        if voiceFile == 1 and pots_num <= 0 then
            ngx.exit(400)
        end
        
        if usbFile == 1 and usbnum <= 0 then
            ngx.exit(400)
        end 
        
    end
    
    if string.find(uri, "^/menu/") == 1 and user ~= 4 then
        if (uri == "/menu/main_menu_admin" or uri == "/menu/sub_menu_admin") and user ~= 2 then
            ngx.exit(400)
        end
        if (uri == "/menu/main_menu_common" or uri == "/menu/sub_menu_common") and user ~= 1 then
            ngx.exit(400)
        end
    end

    if uri:match("([^%.]+)$") == "html" and os.getenv("web_local_proxy") ~= "1" and ngx.var.redirect_page ~= "1" and isWebinspectScan() == false and html_file_exists(uri) then
        local getRandomBuf = compareTableRandom(ngx.var.query_string)
        if getRandomBuf ~= "true" then
            ngx.redirect(uri.."?"..getRandomBuf, 302)
        end
    end

    ------------------ 文件权限控制 end ------------------

    ------------------ 接口权限控制 begin ------------------
    -- /fh_api/download/ ： 文件下载接口 --
    if string.find(uri, "^/fh_api/download/") == 1 then
        local pol_flag = ngx.req.call_webs_func('func=ngx_get_pol_flag')
        local user_no_useragent = ngx.req.get_login_res_no_useragent()
        if pol_flag == "1" then
            if (user_no_useragent ~= 4 and user_no_useragent ~= 2) or (user_no_useragent == 2 and area_code ~= "Anhui" and area_code ~= "Hubei") then
                ngx.exit(403)
            end
        else
            if user_no_useragent ~= 4 then 
                ngx.exit(403)
            end
        end
    end
    
    -- /fh_api/tmp/FHUPAPIS： 文件导入接口 --
    if uri == "/fh_api/tmp/FHUPAPIS" then
        local pol_flag = ngx.req.call_webs_func('func=ngx_get_pol_flag')
        if pol_flag == "1" and string.find(ngx.var.query_string, "action=fileupload") ~= nil then
            if user == 0 then
                ngx.exit(403)
            end
        else
            if user ~= 4 then 
                ngx.exit(403)
            end
        end
    end

    if uri == "/login.cgi" then --登录 
        ngx.req.read_body()
        local data = ngx.req.do_web_login()
        ngx.say(data)
        ngx.exit(200)
    end

    if uri == "/cgi-bin/get_smart_platform_status.cgi" and ((user ~= 2 and area_code ~= "Fujian") or (user ~= 1 and user ~= 2 and area_code == "Fujian")) then
        ngx.exit(400)
    end
    if uri == "/cgi-bin/get_smart_plugin_status.cgi" and user ~= 1 and user ~= 2 then
        ngx.exit(400)
    end
    if (uri == "/cgi-bin/register_inghainan.html.cgi" or uri == "/cgi-bin/sqlinj.cgi") and area_code ~= "Hainan" then
        ngx.exit(400)
    end

    if string.find(uri, "^/topo/") == 1 and user ~= 1 and user ~= 2 then
        ngx.exit(400)
    end

    if (uri == "/plugins/utf.js" or uri == "/plugins/qrcode.js" or uri == "/plugins/md5.js" or uri == "/plugins/jquery.qrcode.js" or uri == "/plugins/3des.js") and area_code ~= "Anhui" then
        ngx.exit(400)
    end
    if (uri == "/plugins/babel.min.js" or uri == "/plugins/polyfillv2.min.js") and user ~= 1 and user ~= 2 then
        ngx.exit(400)
    end
    if (uri == "/plugins/jquery.formFill.js" or uri == "/plugins/jquery.form.js") and user ~= 1 and user ~= 2 and user ~= 4 then
        ngx.exit(400)
    end

    if (uri == "/plugins/element.js" or uri == "/plugins/topo.min.js") and user ~= 4 then
        ngx.exit(400)
    end

    ------------------ 接口权限控制 end ------------------

    initCustomApi(uri, user)
end
