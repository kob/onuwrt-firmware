var gHash;
var isIE7 = false;
var lastSubMenuName, lastSubSecondMenuName, lastSubThirdMenuName;
var lastMainMenuName;
var gLastOperateTime; //记录上一次有效操作的时间，用来完成一段时间无操作自动退出功能
var gSessionMaxTime = 300; //default 300s
var sessionidstr = "";
var area_code = "Trunk";
var awifi_switch = "";
var awifi_type = "";
var g_comservice_enable = 0;
var g_ModelName;
var g_ax3000_flag = 0;
var g_uplink_mode = 1;
var g_pon_mode = 1;
var g_pol_flag = 0;
var g_ac_flag = 0;
var tr069mode = 0;
// typedef enum
// {
// LOGIN_USER_COMMON = 0,
// LOGIN_USER_ADMIN,
// LOGIN_USER_FIBER,
// }LOGIN_USER_TYPE;
var mainMenuJsonObject, subMenuJsonObject;

var login_user = '2'; //use admin as default
var g_customized_coloud_vr = 0;

var g_wifi6_device = 0;
var g_wifi7_device = 0;
var g_wifi_enable = 0;
var g_wifi5g_enable = 0;
var g_wifi_cap_enable = 0;
var g_wifi_5g_cap_enable = 0;
var g_customized_ty4 = 0;
var g_voice_enable = true;
var g_voice_port_num = 0;
var g_usb_enable = true;
var g_port_rate_array = [];
var g_lan_port_num = 4;
var g_fttr_flag = false;
var g_ty4_flag = false;
var g_mesh_enable = false;
var gateway_type = "";
var g_gateway_type = "";
var g_bcmsub_flag = false;
var g_blind_flag = false;
var g_meshModule_flag = 0;
var g_bcm6855x_flag = 0;
var g_linux_606 = 0;
var g_cpu_type = "";
var g_lanUplinkPort = "";
var ua = "";

$(document).ready(function () {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/login_user", parseLoginUser);
    }
    else {
        XHR.get("get_login_user", null, parseLoginUser);
    }

    XHR.get("get_web_customised", null, function (getdata) {
        if (getdata.customized_ty4 != undefined) {
            g_customized_ty4 = getdata.customized_ty4;
        }
    });

    constructMenuObj();

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/device_info", parseDeviceInfo);
        getDataByAjax("../fake/web_config", parseWebConfig);
    }
    else {
        XHR.get("get_comservice_info", null, function (data) {
            if (data != null && data.comservice) {
                g_comservice_enable = data.comservice.Enable;
            }
        });
        XHR.get("get_web_customised", null, function (data) {
            if (data != null && data.customized_cloud_vr) {
                g_customized_coloud_vr = data.customized_cloud_vr;
            }
        });
        XHR.get("show_device_info", null, parseDeviceInfo);
    }
    bodyLoad();
	
	ua = navigator.userAgent.toLowerCase();
	if (testUa(/windows|win32|win64|wow32|wow64/g)) {
		system = "windows"; // windows系统
	} else if (testUa(/macintosh|macintel/g)) {
		system = "macos"; // macos系统
	} else if (testUa(/x11/g)) {
		system = "linux"; // linux系统
	} else if (testUa(/android|harmonyos|adr/g)) {
		system = "android"; // android系统
	} else if (testUa(/ios|iphone|ipad|ipod|iwatch/g)) {
		system = "ios"; // ios系统
	}
	if (system === "windows" || system === "macos" || system === "linux") {
		platform = "desktop"; // 桌面端
	} else if (system === "android" || system === "ios" || testUa(/mobile/g)) {
		platform = "mobile"; // 移动端
	}
	if (platform == "mobile")
	{
		reinitIframe();
		setInterval("reinitIframe();", 500);
	}
	
    checkSessionTimeout();
});

function parseLoginUser(data) {
    if (data) {
        sessionidstr = data.sessionid;
        login_user = data.login_user;
    }
}

//根据登录的用户构建不同的菜单对象
function constructMenuObj() {
    var user, operators_code;
    var operator_seg = "";
    if (login_user == 4) //fiberuser
    {
        user = "fiber";
    }
    else if (login_user == 2) //admin user
    {
        user = "admin";
    }
    else //default as common user
    {
        user = "common";
    }
    //todo, get operators_code, add operators_code
    if (gDebug) {
        getDataByAjax("../fake/operator", function (data) {
            if (data) {
                operators_code = data.operators_code;
            }
        });
    }
    else {
        XHR.get("get_operator", null, function (data) {
            if (data) {
                sessionidstr = data.sessionid;
                operators_code = data.operators_code;

                if (operators_code == "CU") {
                    operator_seg = "_cu";
                }
                else if (operators_code == "CM") {
                    operator_seg = "_CM";
                    XHR.get("get_base_info", null, function (data) {
                        if (data) {
                            sessionidstr = data.sessionid;
                            $("#gate_mode").html(data.WANAccessType + '&nbsp;');
                            $("#gate_type").html(data.ModelName);
                        }
                    });
                }
                else if (operators_code == "CT") {
                    XHR.get("get_base_info", null, function (data) {
                        if (data) {
                            sessionidstr = data.sessionid;
                            var ponmode = data.WANAccessType;
               
                            if (data.gateway_type == "fttr_sub"){
                                var tianyiTitle = " FTTR从设备";
                            } else if (data.gateway_type == "fttr_main") {
                                var tianyiTitle = " FTTR主设备";
                            } else{
                                var tianyiTitle = "天翼网关";
                            }       
                            var model = "";
                            var modelfttr = "";
                            if (data.wifi_enable != 0 && data.wifi_5g_enable == 0) //单频
                            {
                                if (data.voice_port_num < 1) 
                                {
                                    model = "（4口单频无语音）";//有WiFi无语音
                                }
                                else
                                {
                                    model = "（4口单频）";
                                }
                            }
                            else if (data.wifi_enable != 0 && data.wifi_5g_enable != 0) //双频
                            {
                                if (g_customized_ty4 == 1) {
                                    if (data.wifi_cap == 2 || data.wifi5_cap == 2) {
                                        if (data.voice_port_num < 1) 
                                        {
                                            model = "（双频WiFi7无语音）";//有WiFi无语音
                                        }
                                        else
                                        {
                                            model = "（双频WiFi7）";
                                        }
                                        modelfttr = " WiFi7";
                                    }
                                    else if (data.wifi_cap == 1 || data.wifi5_cap == 1) {
                                        if (data.voice_port_num < 1) 
                                        {
                                            model = "（双频WiFi6无语音）";//有WiFi无语音
                                        }
                                        else
                                        {
                                            model = "（双频WiFi6）";
                                        }                                        
                                    }
                                    else {
                                        if (data.voice_port_num < 1) 
                                        {
                                            model = "（双频WiFi4/5无语音）";//有WiFi无语音
                                        }
                                        else
                                        {
                                            model = "（双频WiFi4/5）";
                                        }                                            
                                    }
                                }
                                else {
                                    if (data.voice_port_num < 1) 
                                    {
                                        model = "（4口双频无语音）";//有WiFi无语音
                                    }
                                    else
                                    {
                                        model = "（4口双频）";
                                    }                                           
                                }

                            }
                            else if (data.wifi_enable == 0 && data.voice_port_num >= 1) {
                                model = "（无WiFi）";//无WiFi 有语音
                            }
                            else if (data.wifi_enable == 0 && data.voice_port_num < 1) {
                                model = "（无WiFi无语音）";
                            }
                            else if (data.wifi_enable == 0 && data.wifi_5g_enable == 0) //无WiFi
                            {
                                if (g_customized_ty4 == 1) {
                                    model = "";
                                }
                                else {
                                    model = "（4口AP外置）";
                                }
                            }

                            g_pol_flag = data.pol_flag;
                            g_ac_flag = data.ac_flag;
                            if (data.pol_flag == 1) {
                                g_uplink_mode = data.uplink_mode;
                                g_pon_mode = data.ponmode;
                            }
                            
                            if (g_pol_flag == 1) {
                                if(data.gateway_type == "fttr_main")
                                {
                                    var pontype = getPonName(g_uplink_mode);
                                }
                                else if(data.gateway_type == "fttr_sub")
                                {
                                    var pontype = getPonNamePol(g_pon_mode);
                                }
                                var pondesc = "";
                                if(data.gateway_type == "fttr_main")
                                {
                                    if(pontype.indexOf("10G") > -1)
                                    {
                                        pondesc = "10G PON";
                                    }
                                    else if (pontype.indexOf("XG") > -1)
                                    {
                                        pondesc = "XG PON";
                                    }
                                    else
                                    {
                                        pondesc = "1G PON";
                                    }
                                }
                                else if(data.gateway_type == "fttr_sub")
                                {
                                    pondesc = pontype;
                                }
                                if (data.gateway_type == "fttr_main")
                                {
                                    $("#gate_modetype").html(pondesc + '&nbsp;' + "FTTR主设备");
                                }
                                else if (data.gateway_type == "fttr_sub")
                                {
                                    $("#gate_modetype").html(pondesc + '&nbsp;' + "FTTR从设备");
                                }
                                document.title = "中国电信政企网关";
                                if (data.area_code == "Anhui") {
                                    $("#panel_end").html("中国电信集团公司 客户服务热线:10000");
                                }
                            } else {
                                switch (data.ponmode) {
                                    case "0":
                                        ponmode = "EPON";
                                        $("#gate_mode").html('EPON&nbsp;');                                    
                                        if (data.gateway_type == "nofttr_ty")
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(tianyiTitle+"-EPON");
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+model);
                                            }
                                        }
                                        else 
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle);
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+modelfttr);
                                            }
                                        }
                                        break;
                                    case "1":
                                        ponmode = "GPON";
                                        $("#gate_mode").html('GPON&nbsp;');
                                        if (data.gateway_type == "nofttr_ty")
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                 $("#gate_modetype").html(tianyiTitle+"-GPON");
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+model);
                                            }
                                        }
                                        else
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle);
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+modelfttr);
                                            }
                                        } 
                                        break;
                                    case "2":
                                        ponmode = "10G-EPON";
                                        $("#gate_mode").html('10G-EPON&nbsp;');
                                        if (data.gateway_type == "nofttr_ty")
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(tianyiTitle+"-10G-EPON");
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+model);
                                            }
                                        }
                                        else
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle);
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+modelfttr);
                                            }
                                        }                                        
                                        break;
                                    case "4":
                                        ponmode = "XG-PON";
                                        $("#gate_mode").html('XG-PON&nbsp;');
                                        if (data.gateway_type == "nofttr_ty")
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(tianyiTitle+"-XG-PON");
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+model);
                                            }
                                        }
                                        else
                                        {
                                            if (data.area_code == "Guangdong")
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle);
                                            }
                                            else
                                            {
                                                $("#gate_modetype").html(ponmode+tianyiTitle+modelfttr);
                                            }
                                        }                              
                                        break;
                                    case "5":
                                        if(data.gateway_type == "fttr_main")
                                        {
                                            ponmode = "50G-PON"+tianyiTitle;
                                        }
                                        else if(data.gateway_type == "fttr_sub")
                                        {
                                            ponmode = "XGSPON"+tianyiTitle;
                                        }
                                        else if(data.ModelName.toUpperCase() == "HG7148HV")
                                        {
                                            ponmode = "50G-PON终端";
                                        }
                                        else
                                        {
                                            ponmode = "万兆终端";
                                        }
                                        $("#gate_modetype").html(ponmode);
                                        break;
                                    case "9":
                                        if(data.gateway_type == "fttr_main" || data.gateway_type == "fttr_sub")
                                        {
                                            $("#gate_modetype").html("50G-PON"+tianyiTitle);
                                        }
                                        break;
                                    default:
                                        $("#gate_mode").html(data.WANAccessType + '&nbsp;');
                                        if (data.gateway_type == "nofttr_ty")
                                        {
                                            $("#gate_modetype").html(data.WANAccessType+tianyiTitle+'&nbsp;');
                                        }
                                        else if (data.gateway_type == "fttr_main")
                                        {
                                            $("#gate_modetype").html("10G-EPON FTTR主设备");
                                        }
                                        else
                                        {
                                            $("#gate_modetype").html("GPON FTTR从设备");
                                        }
                                        break;
                                }
                            }
                            /*if(data.ModelName == "HG7143D" )
                            {
                                $("#gate_type").css("width",150);
                                data.ModelName = "HG7143D (PON ONU)";
                            }*/
                            g_ModelName = data.ModelName;
                           
                            if (data.area_code == "Guangdong" && data.gateway_type != "fttr_sub")
                            {
                                $("#gate_type").html(data.ModelName + '-' + data.WANAccessType);
                                
                            }
                            else
                            {
                                $("#gate_type").html(data.ModelName);
                            }
                        }
                    });
                }
            }
        });
    }

    mainMenuJsonObject = JSON.parse($.ajax({ url: "../menu/main_menu_" + user + operator_seg + '?v=' + Math.random(), async: false }).responseText);
    subMenuJsonObject = JSON.parse($.ajax({ url: "../menu/sub_menu_" + user + operator_seg + '?v=' + Math.random(), async: false }).responseText);
}

//根据端口数、无线状态等裁剪要显示的菜单
function parseDeviceInfo(data) {
    sessionidstr = data.sessionid;
    area_code = data.area_code;
    awifi_switch = data.awifi_switch;
    awifi_type = data.awifi_type;
    if (data.gateway_type == "fttr_sub"){
        tr069mode = data.tr069mode;
    }
    if (data.wifi_cap == 1 || data.wifi5_cap == 1) {
        g_wifi6_device = 1;
    }
    if (data.wifi_cap == 2 || data.wifi5_cap == 2) {
        g_wifi7_device = 1;
    }
    g_wifi_enable = data.wifi_enable;
    g_wifi5g_enable = data.wifi_5g_enable;
    g_wifi_cap_enable = data.wifi_cap;
    g_wifi_5g_cap_enable = data.wifi5_cap;
    g_lan_port_num = data.lan_port_num;
    g_voice_enable = data.voice_port_num < 1 ? false : true;
    g_fttr_flag = data.fttr_flag == 1 ? true : false;
    g_voice_port_num = data.voice_port_num;
    g_ty4_flag = data.ty4_flag == 1 ? true : false;
    g_usb_enable = data.usb_port_num < 1 ? false : true;
    g_ax3000_flag = data.SupportedOperatingChannelBandwidths.indexOf("160") > 0 ? true : false;
    g_mesh_enable = data.mesh_enable == 1 ? true : false;
    gateway_type = data.gateway_type;
    g_gateway_type = data.gateway_type;
    g_bcmsub_flag = data.bcmsub_flag == 1 ? true : false;
    g_blind_flag = data.blind_flag == 1 ? true : false;
    g_pol_flag = data.pol_flag;
    g_bcm6855x_flag = data.bcm6855x_flag;
    g_linux_606 = data.linux_606;
    g_cpu_type = data.cpu_type;
    g_lanUplinkPort = data.lanUplinkPort;
    g_ac_flag = data.ac_flag;
    if (data.pol_flag == 1) {
        g_uplink_mode = data.uplink_mode;
    }

    //判断awifi_switch不等于1，删除awifi菜单
    if ((awifi_switch != "1" || data.wifi_enable < 1) && subMenuJsonObject.awifi != undefined && mainMenuJsonObject.awifi != undefined){
        delete subMenuJsonObject.awifi;
        delete mainMenuJsonObject.awifi;
    }
    
    //判断是否为安徽、湖北政企版本，如果不是就删除portalPol菜单
    var area_code_list = ["Anhui", "Hubei"];
    if (area_code_list.indexOf(area_code) == -1 || g_pol_flag == 0) {
        delete subMenuJsonObject.portalPol;
        delete mainMenuJsonObject.portalPol;
    }

    //使用接口读取LAN口速率
    var port_rate_array = getPortRateArray(data);
    for (var i=0; i<port_rate_array.length; i++)
    {
        g_port_rate_array.push(port_rate_array[i].name);
    }
    
    $.each(subMenuJsonObject, function (name, content) {
        var secondindex = 0;
        $.each(content.secondmenus, function (secondname, secondcontent) {
            var second_delete = false;
            if (data.wifi_enable < 1 && g_pol_flag == 0 && secondcontent.name.indexOf("wifi") >= 0) //wifi disabled
            {
                // fiberlog("got one wifi! " + secondcontent.name );
                second_delete = true;
            }
            if (data.voice_port_num < 1 && secondcontent.name.indexOf("voice") >= 0) // no voice port
            {
                // fiberlog("got one voice! " + secondcontent.name );
                second_delete = true;
            }
            if (data.usb_port_num < 1 && secondcontent.name.indexOf("usb") >= 0) //no usb port
            {
                // fiberlog("got one usb! " + secondcontent.name );
                second_delete = true;
            }
            if ((data.area_code != "Hubei" && data.area_code != "Tianjin" && data.area_code != "Shanghai") && secondcontent.name.indexOf("comservice") >= 0) //no usb port
            {
                // fiberlog("got one third usb! " + thirdcontent.name );
                second_delete = true;
            }
            if (data.awifi_type == "2" && secondcontent.name.indexOf("awifi_site") >= 0) //no usb port
            {
                // fiberlog("got one third usb! " + thirdcontent.name );
                second_delete = true;
            }
            if (data.awifi_type == "2" && secondcontent.name.indexOf("awifi_wifidog") >= 0) //no usb port
            {
                // fiberlog("got one third usb! " + thirdcontent.name );
                second_delete = true;
            }
            if (g_comservice_enable == 0 && (secondcontent.name.indexOf("status_service") >= 0 || secondcontent.name.indexOf("status_interface") >= 0))//no common service page
            {
                second_delete = true;
            }
            if (data.area_code != "Anhui" && secondcontent.name.indexOf("app_elink") >= 0) {
                // fiberlog("got one third usb! " + thirdcontent.name );
                second_delete = true;
            }
            // if ( data.area_code != "Xinjiang" && secondcontent.name.indexOf("auit") >= 0 ) 
            // {
            // second_delete = true;
            // }
            if ((data.area_code == "Sichuan" || data.gateway_type == "fttr_sub") && secondcontent.name.indexOf("security_other") >= 0) {
                second_delete = true;
            }
            if ( data.area_code == "Sichuan" && secondcontent.name.indexOf("network_route") >= 0 ) 
            {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("network_downlinkqos") >= 0 && g_customized_coloud_vr == 0 && g_pol_flag == 0) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("status_remote") >=0 && data.gateway_type == "fttr_sub" && tr069mode == "0")
            {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("security_portIsolatePol") >= 0 && g_pol_flag == 0) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("security_onlineBehaviorPol") >= 0 && (data.area_code != "Anhui" || g_pol_flag == 0)) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("security_subBlacklist") >= 0 && (g_pol_flag == 0 || data.gateway_type != "fttr_main" || g_ac_flag == 0)) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("manage_timingexportcfg") >= 0 && (g_pol_flag == 0 || data.gateway_type != "fttr_main" || g_ac_flag == 0)) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("network_optimization") >= 0 && (g_pol_flag == 0 || data.gateway_type != "fttr_main" || g_ac_flag == 0)) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("network_staticAddr") >= 0 && (g_pol_flag == 0 || data.gateway_type != "fttr_main" || g_ac_flag == 0)) {
                second_delete = true;
            }
            if (secondcontent.name.indexOf("app_vpn") >= 0 && (g_pol_flag == 0 || data.gateway_type != "fttr_main")) {
                second_delete = true;
            }
            if (second_delete) //如果需要删除2级菜单，则执行删除动作
            {
                delete content.secondmenus[secondindex];
            }
            else //否则处理3级菜单
            {
                var thirdindex = 0;
                if (secondcontent.thirdmenus != undefined) {
                    $.each(secondcontent.thirdmenus, function (thirdname, thirdcontent) {
                        var third_delete = false;
                        if (data.wifi_enable == 0 && g_pol_flag == 0 && (thirdcontent.name.indexOf("wifi") >= 0 || thirdcontent.name.indexOf("help_net_WLAN") >= 0)) //wifi disabled
                        {
                            // fiberlog("got one third wifi! " + thirdcontent.name );
                            third_delete = true;
                        }
                        if (data.wifi_enable != 0 && data.wifi_5g_enable == 0)// 5g wifi disabled
                        {
                            if (thirdcontent.name.indexOf("wifi") >= 0 && thirdcontent.name.indexOf("5G") >= 0) {
                                // fiberlog("got one third 5g wifi! " + thirdcontent.name );
                                third_delete = true;
                            }
                        }
                        if (data.voice_port_num < 1 && thirdcontent.name.indexOf("voice") >= 0) // no voice port
                        {
                            // fiberlog("got one third voice! " + thirdcontent.name );
                            third_delete = true;
                        }
                        if (data.usb_port_num < 1 && thirdcontent.name.indexOf("usb") >= 0) //no usb port
                        {
                            // fiberlog("got one third usb! " + thirdcontent.name );
                            third_delete = true;
                        }
                        if (data.area_code != "Guangdong" && data.area_code != "Jiangsu" && data.area_code != "Jiangxi" && data.area_code != "Guangxi" && data.area_code != "Anhui" && thirdcontent.name.indexOf("Qoe") >= 0) //no usb port
                        {
                            // fiberlog("got one third usb! " + thirdcontent.name );
                            third_delete = true;
                        }
                        if ((data.area_code != "Hubei" && data.area_code != "Tianjin" && data.area_code != "Shanghai") && thirdcontent.name.indexOf("comservice") >= 0) //no usb port
                        {
                            // fiberlog("got one third usb! " + thirdcontent.name );
                            third_delete = true;
                        }
                        if ( (data.gateway_type != "fttr_main" || g_pol_flag == 1) && thirdcontent.name.indexOf("wan_iptv") >= 0 )
                        {
                            third_delete = true;
                        }
                        //FTTR主子管理员有上行方式切换页面
                        if (((data.fttr_flag == 0) || (data.gateway_type == "fttr_main" && data.area_code == "Trunk" && g_blind_flag) || (data.gateway_type == "fttr_sub" && data.area_code == "Trunk" && g_blind_flag)) 
                        && (thirdcontent.name.indexOf("uplinksetting") >= 0))
                        {
                            third_delete = true;
                        }
                        if (data.area_code != "Sichuan" && (thirdcontent.name.indexOf("mac_Blackmac") >= 0 ||
                            thirdcontent.name.indexOf("mac_Whitemac") >= 0)) //no usb port
                        {
                            third_delete = true;
                        }
                        if (data.area_code == "Sichuan" && (thirdcontent.name.indexOf("mac_mac") >= 0 || thirdcontent.name.indexOf("wan_fullrouting") >= 0 || thirdcontent.name.indexOf("network_route_route") >= 0 || thirdcontent.name.indexOf("help_net_route") >= 0))
                        {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("app_voice_map") >= 0 && (data.area_code != "Sichuan" || data.ServerType == "2")) {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("status_lan_access") >= 0 && data.area_code != "Sichuan" && g_pol_flag == 0) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "status_lan_detectionstatus"
                            && data.gateway_type != "fttr_sub" && data.gateway_type != "fttr_main")
                        {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("diag_network_Intelligent") >= 0 && data.area_code != "Guangdong" && data.area_code != "Jiangxi" && data.area_code != "Anhui" && data.area_code != "Shan_xi") {
                            third_delete = true;
                        }
                        
                        if( (thirdcontent.name.indexOf("network_remote_tr69") >= 0 || thirdcontent.name.indexOf("manage_maintenance_diago") >= 0 || thirdcontent.name.indexOf("diag_network_inform") >= 0) && data.gateway_type == "fttr_sub" && tr069mode == "0" )
                        {
                            third_delete = true;
                        }
                        
                        if( thirdcontent.name.indexOf("manage_network_Ponadapt") >= 0 && data.gateway_type == "fttr_sub" )
                        {
                            third_delete = true;
                        }
                        if( thirdcontent.name.indexOf("help_app_usual") >= 0 && (data.gateway_type == "fttr_sub" || data.usb_port_num < 1))
                        {
                            third_delete = true;
                        }

                        if ( thirdcontent.name == "network_wifi_bak"  && (data.gateway_type == "fttr_sub" ||
                        (!((data.wifi_enable == "1" && (data.wifi_cap == "1" || data.wifi_cap == "2")) || (data.wifi_5g_enable == "1" && (data.wifi5_cap == "1" || data.wifi5_cap == "2"))))) )
                        {
                            third_delete = true;
                        }
                        if ( thirdcontent.name == "network_wifi_mlo"  
                        && (!((data.wifi_enable == "1" && data.wifi_cap == "2") || (data.wifi_5g_enable == "1" && data.wifi5_cap == "2"))) )
                        {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_wifi_compatible")
                        {
                            third_delete = true;
                        }
                        if(thirdcontent.name.indexOf("network_wifi_Access") >= 0 && (data.area_code != "Sichuan" || (data.gateway_type != "fttr_main" && data.gateway_type != "fttr_sub")))
                        {
                            third_delete = true;
                        }
                        
                        if(thirdcontent.name == "network_Lannego" && (data.area_code != "Jiangxi" || (data.gateway_type != "fttr_main" && data.gateway_type != "fttr_sub")))
                        {
                            third_delete = true;
                        }
                        
                        if(thirdcontent.name.indexOf("network_wifi_Frequency") >= 0 && (data.area_code == "Trunk" || (data.gateway_type != "fttr_main" && data.gateway_type != "fttr_sub")))
                        {
                            third_delete = true;
                        }
                        
                        if(thirdcontent.name == "network_wifi_sub" && (!(data.gateway_type == "fttr_main" && data.area_code == "Jiangsu")))
                        {
                            third_delete = true;
                        }
                        
                        if(thirdcontent.name == "network_wifi_ios" && data.gateway_type != "fttr_main")
                        {
                            third_delete = true;
                        }
                        
                        if(thirdcontent.name.indexOf("app_LANBinding") >= 0 && (data.area_code != "Sichuan" || data.gateway_type != "fttr_sub"))
                        {
                            third_delete = true;
                        }
                        if(thirdcontent.name.indexOf("app_nat_dmz") >= 0 && login_user == 1 && data.area_code != "Fujian")
                        {
                            third_delete = true;
                        }
                        if(thirdcontent.name.indexOf("status_smart_platform") >= 0 && login_user == 1 && data.area_code != "Fujian")
                        {
                            third_delete = true;
                        }
                        if(thirdcontent.name.indexOf("status_lan_topo") >= 0 && (data.gateway_type != "fttr_main" || g_blind_flag || g_pol_flag == 1))
                        {
                            third_delete = true;
                        }

                        if ((thirdcontent.name == "manage_log_omcilogview" || thirdcontent.name == "status_lan_mainInquiry") && !(data.gateway_type == "fttr_main" && data.area_code == "Jiangxi"))
                        {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("status_lan_ponstatus") >= 0 && data.gateway_type != "fttr_main") {
                            third_delete = true;
                        }
                        if((thirdcontent.name == "status_lan_poninfo" || thirdcontent.name.indexOf("network_lan_poniptv") >= 0) && (data.gateway_type != "fttr_main" || g_pol_flag == 1))
                        {
                            third_delete = true;
                        }
                        
                        if (thirdcontent.name == "network_wan_second" && !(data.gateway_type == "fttr_main" && data.area_code == "Guangdong"))
                        {
                            third_delete = true;
                        }
                        
                        if( (thirdcontent.name.indexOf("network_wifi_mesh") >= 0) && data.gateway_type != "fttr_sub") //fttr子网关才有mesh agent页面
                        {
                            third_delete = true;
                        }
                        if(thirdcontent.name == "network_wifi_main" && (data.area_code == "Trunk" || data.gateway_type != "fttr_main"))
                        {
                            third_delete = true;
                        }

                        if (data.gateway_type != "fttr_main" && data.gateway_type != "fttr_sub" && thirdcontent.name == "diag_network_wifidiag") 
                        {
                            third_delete = true;
                        }
                        
                        if ( data.gateway_type != "fttr_main" && data.gateway_type != "fttr_sub" && data.area_code != "Guangdong" && thirdcontent.name.indexOf("timedrestart") >= 0 )
                        {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "status_lan_poninfopol" && g_pol_flag == 0) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_wifi_advance" && g_pol_flag == 1 && g_ac_flag == 0 && g_gateway_type == "fttr_main" && g_bcm6855x_flag == 1) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_wifi_advance5G" && g_pol_flag == 1 && g_ac_flag == 0 && g_gateway_type == "fttr_main" && g_bcm6855x_flag == 1) {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("network_wifi_compatible") >= 0 && g_pol_flag == 1) {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("network_wifi_acSettings") >= 0 && (g_pol_flag == 0 || g_gateway_type != "fttr_main" || g_ac_flag == 0)) {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("network_wifi_groupCfg") >= 0 && (g_pol_flag == 0 || g_gateway_type != "fttr_main" || g_ac_flag == 0)) {
                            third_delete = true;
                        }
                        if (thirdcontent.name.indexOf("network_wan_uplinksetting") >= 0 && g_pol_flag == 1 && g_gateway_type == "fttr_main" && g_bcm6855x_flag == 1) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_wan_vlan" && (g_pol_flag == 1 && g_gateway_type == "fttr_main" && g_ac_flag == 0 && data.area_code != "Sichuan" && g_ModelName != "AN4473-G" && g_ModelName != "AN4473-U")) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_wan_vlanpol" && (g_pol_flag == 0 || g_gateway_type != "fttr_main" || g_ac_flag == 1 || data.area_code == "Sichuan" || g_ModelName == "AN4473-G" || g_ModelName == "AN4473-U")) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "status_lan_wifi" && (g_pol_flag == 1 && g_gateway_type == "fttr_main")) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_lan_v4" && (g_pol_flag == 1 && g_gateway_type == "fttr_main" && g_ac_flag == 0)) {
                            third_delete = true;
                        }
                        if (thirdcontent.name == "network_lan_v4pol" && (g_pol_flag == 0 || g_gateway_type != "fttr_main" || g_ac_flag == 1)) {
                            third_delete = true;
                        }
                        if (third_delete) //需要删除3级菜单
                        {
                            delete content.secondmenus[secondindex].thirdmenus[thirdindex];
                        }
                        if (data.area_code == "Fujian" && thirdcontent.name.indexOf("status_overview") >= 0) {
                            thirdcontent.src = "stateOverview_FJ";
                        }
                        if (data.area_code == "Shan_xi" && thirdcontent.name.indexOf("diag_network_Intelligent") >= 0) {
                            thirdcontent.title = "menu.end_to_end";
                        }
                        
                        if((data.area_code == "Jiangxi" || data.area_code == "Jiangsu" || data.area_code == "Hunan" || data.area_code == "Ningxia" || data.area_code == "Guizhou") && thirdcontent.name == "network_wifi_base2" && login_user == "2")
                        {
                            thirdcontent.src = "wlanMultiBasicSettings2";
                        }
                        
                        thirdindex++;
                    });
                    var empty_flag = true;
                    for (var i = 0; i < secondcontent.thirdmenus.length; i++) {
                        if (secondcontent.thirdmenus[i] != undefined) {
                            empty_flag = false;
                        }
                    }
                    if (empty_flag) {
                        delete content.secondmenus[secondindex];
                    }
                }
            }
            secondindex++;
        });
    });
}

function gotoWebpage(hash) {
    var firstmenu;
    var secondmenu;
    var thirdmenu;
    var hashArray = hash.substring(1, hash.length).split("/");
    $("#LocationDisplay").html(mainMenuJsonObject[hashArray[0]].title.i18n());
    if (hashArray.length == 1) {
        changeMainMenu(document.getElementById("first_menu_" + hashArray[0]));
    }
    else if (hashArray.length == 2) {
        firstmenu = hashArray[0];
        secondmenu = firstmenu + "_" + hashArray[1];
        thirdmenu = secondmenu;
        constructSubMenuHTML(firstmenu);
        change_first_menu_bg(firstmenu);
        change_first_menu_arrow(firstmenu);
        changeMainMenuForIframe(firstmenu);
        //跳转页面
        changeSubSecondMenu(firstmenu, secondmenu);
    }
    else if (hashArray.length == 3) {
        firstmenu = hashArray[0];
        secondmenu = firstmenu + "_" + hashArray[1];
        thirdmenu = secondmenu + "_" + hashArray[2];
        constructSubMenuHTML(firstmenu);
        change_first_menu_bg(firstmenu);
        change_first_menu_arrow(firstmenu);
        changeMainMenuForIframe(firstmenu);
        //跳转页面
        changeSubSecondMenu(firstmenu, secondmenu);
        changeSubThirdMenu(firstmenu, secondmenu, thirdmenu);
    }
}

function isHashValid(hash) {
    var hashArray = hash.substring(1, hash.length).split("/");

    //step 1, is first menu in hash valid
    if (typeof (subMenuJsonObject[hashArray[0]]) != "object") {
        return false;
    }
    if (hashArray.length >= 2) {
        //step 2, is second menu in hash valid
        if (subMenuJsonObject[hashArray[0]]["secondmenus"] == undefined) {
            return false;
        }
        var find_second = false;
        var second_name = hashArray[0] + '_' + hashArray[1];
        var second_obj;
        $.each(subMenuJsonObject[hashArray[0]]["secondmenus"], function (name, content) {
            if (content != undefined && content.name == second_name) {
                find_second = true;
                second_obj = this;
            }
        });

        if (!find_second) {
            return false;
        }

        if (hashArray.length >= 3) {
            //step 3, is third menu in hash valid
            if (second_obj["thirdmenus"] == undefined) {
                return false;
            }
            var find_third = false;
            var third_name = hashArray[0] + '_' + hashArray[1] + '_' + hashArray[2];
            $.each(second_obj["thirdmenus"], function (name, content) {
                if (content != undefined && content.name == third_name) {
                    find_third = true;
                }
            });
            if (!find_third) {
                return false;
            }
        }
    }

    return true;
}

function bodyLoad() {
    if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/7./i) == "7.") {
        isIE7 = true;
    }

    constructFirstMenuHTML();
    constructMainBodyDivHTML();

    //记录hash值，刷新则跳转到记录的页面

    gHash = eval("win" + "dow.loca" + "tion.hash");
    if ((gHash != null) && (gHash != "") && (gHash != undefined) && isHashValid(gHash)) {
        gotoWebpage(gHash);
    }
    else {
        //模拟一级菜单点击，自动获取第一个
        var first_menu_name = '';
        $.each(mainMenuJsonObject, function (name, content) {
            if (first_menu_name == '') {
                first_menu_name = name;
            }
        });
        changeMainMenu(document.getElementById("first_menu_" + first_menu_name));
    }

    window.onresize = function () {
        change_first_menu_arrow(lastMainMenuName);
    };
}

function changeMainMenu(element) {
    var name = element.id.split("_")[2];
    var mainobj = eval("mainMenuJsonObject." + name);
    $("#LocationDisplay").html(mainobj.title.i18n());
    constructSubMenuHTML(name);
    change_first_menu_bg(name);
    change_first_menu_arrow(name);
    changeMainMenuForIframe(name);
}

function getCookie(name) {
    var nameEQ = name + "=";
    var ca = document.cookie.split(';'); //把cookie分割成组
    for (var i = 0; i < ca.length; i++) {
        var c = ca[i]; //取得字符串
        while (c.charAt(0) == ' ') { //判断一下字符串有没有前导空格
            c = c.substring(1, c.length); //有的话，从第二位开始取
        }
        if (c.indexOf(nameEQ) == 0) { //如果含有我们要的name
            return unescape(c.substring(nameEQ.length, c.length)); //解码并截取我们要值
        }
    }
    return false;
}

//清除cookie
function clearCookie(name) {
    setCookie(name, "", -1);
}

//设置cookie
function setCookie(name, value, seconds) {
    seconds = seconds || 0; //seconds有值就直接赋值，没有为0，这个根php不一样。
    var expires = "";
    if (seconds != 0) { //设置cookie生存时间
        var date = new Date();
        date.setTime(date.getTime() + (seconds * 1000));
        expires = "; expires=" + date.toGMTString();
    }
    document.cookie = name + "=" + escape(value) + expires + "; path=/"; //转码并赋值
}

function doLogout() {
    cleanPopWindowContent();

    //填充内容
    $("#pop_window_title").html("退出确认");
    $("#pop_window_icon").html('<div class="pop_window_icon_help"></div>');
    $("#pop_window_message").html("您将退出网关管理，返回登录页面。");

    //更改确认操作函数
    var eid = document.getElementById("confirm");
    eid.onclick = function () { realLogout() };

    showOrHidePopWindow("show");
}

function realLogout() {
    $.ajax({
        url: "/fh_api/sign/DO_WEB_LOGOUT",
        type: "POST",
        async: false,
        success: function (data) { }
    });
    var host = window.location.host;
    var port = window.location.port;
    var ipaddr;
    if (port == "8080") {
        if (g_pol_flag == 1) {
            window.location = "../index.html";
        } else {
            ipaddr = host.substring(0, host.length - 5);
            window.location.href = "http://" + ipaddr;
        }
    } else {
        window.location = "../index.html";
    }
}

function doRestart() {
    cleanPopWindowContent();

    //填充内容
    $("#pop_window_title").html("重启确认");
    $("#pop_window_icon").html('<div class="pop_window_icon_help"></div>');
    $("#pop_window_message").html("您真的要重启您的网关吗？");

    //更改确认操作函数
    var eid = document.getElementById("confirm");
    eid.onclick = function () {
        $("#pop_window_title").html("重启提示");
        $("#pop_window_icon").html('<div class="pop_window_icon_alert"></div>');
        $("#pop_window_message").html("设备正在重启，该过程持续1分钟左右，请耐心等待");
        $("#pop_window_option").hide();
        var postdata = new Object();
        postdata.sessionid = sessionidstr;
        XHR.post("reboot", postdata, null);
        jumpToLoginPage(false);
    };

    showOrHidePopWindow("show");
}
function cleanPopWindowContent() {
    $("#pop_window_icon").html('');
    $("#pop_window_title").html('');
    $("#pop_window_message").html('');
    //$("#pop_window_option").html('');
}
function showOrHidePopWindow(action) {
    if (action == "show") {
        $("#pop_bg_layer").show();
        $("#pop_window_div").show();
    }
    else {
        $("#pop_bg_layer").hide();
        $("#pop_window_div").hide();
    }
}

// function cleanPopWindowContentFromIframe()
// {
// $("#pop_window_icon", window.parent.document).html('');
// $("#pop_window_title", window.parent.document).html('');
// $("#pop_window_message", window.parent.document).html('');
// }

// function showOrHidePopWindowFromIframe(action)
// {
// if ( action == "show" )
// {
// $("#pop_window_div", window.parent.document).show();
// }
// else
// {
// $("#pop_window_div", window.parent.document).hide();
// }
// }

function doConfirm() {
    showOrHidePopWindow("hide");
}
function doCancel() {
    showOrHidePopWindow("hide");
}
function changeMainMenuForIframe(newMainMenuName) {
    var lastMenuObj = eval("mainMenuJsonObject." + lastMainMenuName);
    //1.先对上次显示的菜单做处理
    if (lastMainMenuName != undefined && lastMenuObj != undefined && lastMainMenuName != name) {
        //1.1 隐藏div
        if (lastMenuObj.mainDivId != undefined) {
            document.getElementById(lastMenuObj.mainDivId).style.display = 'none';
        }
        //1.2 清除iframe内容
        if (document.getElementById(lastMainMenuName + "_iframe") != undefined) {
            document.getElementById(lastMainMenuName + "_iframe").src = '';
        }
    }

    var newMenuObj = eval("mainMenuJsonObject." + newMainMenuName);
    if (newMenuObj != undefined) {
        //2.再对即将显示的菜单做处理
        //2.1 显示div
        if (newMenuObj.mainDivId != undefined)
            document.getElementById(newMenuObj.mainDivId).style.display = '';
        //2.2 对二、三级菜单处理，设置相应iframe的src
        if (newMenuObj.hasChildMenu != undefined && newMenuObj.hasChildMenu) {
            //如有二级菜单，则模拟首次点击
            var subMenuObj = eval("subMenuJsonObject." + newMainMenuName);
            if (subMenuObj != undefined) {
                // changeSubSecondMenu(newMainMenuName, subMenuObj.secondmenus[0].name);
                for (var i = 0; i < subMenuObj.secondmenus.length; i++) //二级菜单
                {
                    if (subMenuObj.secondmenus[i] != undefined) {
                        changeSubSecondMenu(newMainMenuName, subMenuObj.secondmenus[i].name);
                        break;
                    }
                }
            }
        }
        else if (newMenuObj.src != undefined) {
            document.getElementById(newMainMenuName + "_iframe").src = newMenuObj.src + ".html";
        }
    }
    //2.3 更新lastMainMenuName
    lastMainMenuName = newMainMenuName;
}

function change_first_menu_bg(name) {
    var new_obj = eval("mainMenuJsonObject." + name);
    var last_obj = eval("mainMenuJsonObject." + lastMainMenuName);

    if (last_obj != undefined) {
        $("#first_menu_" + lastMainMenuName).removeClass("first_menu_primary_select");
        $("#first_menu_" + lastMainMenuName).removeClass("first_menu_more_select");
        $("#first_menu_select_arrow_div").removeClass("first_menu_" + lastMainMenuName + "_select_arrow");
    }
    if (new_obj != undefined) {
        $("#first_menu_" + name).addClass(new_obj.selectClass);
    }
    $("#first_menu_select_arrow_div").css("visibility", "visible");
}

function change_first_menu_arrow(name) {
    var new_obj = eval("mainMenuJsonObject." + name);

    if (new_obj != undefined) {
        var selectLeftWidth = document.getElementById("first_menu_" + name).offsetLeft;
        var arrowWidth = $("#first_menu_select_arrow_div").width();
        var selectWidth = $("#first_menu_" + name).width();
        var leftWidth = parseInt(selectLeftWidth + (selectWidth - arrowWidth) / 2);


        if (isIE7) {
            if ($("#tianyi_logo_div").length > 0) {
                var logWidth = $("#tianyi_logo_div").width();
                var logLeftWidth = document.getElementById("tianyi_logo_div").parentElement.offsetLeft;
                leftWidth += logWidth + logLeftWidth;
            }
        }
        $("#first_menu_select_arrow_div").css("margin-left", leftWidth);
    }
}

function constructSubMenuHTML(name) {
    var subMenuObj = eval("subMenuJsonObject." + name);

    if (subMenuObj != undefined) {
        var dynamicConfigSubMenuHTML = "";
        var position = subMenuObj.childMenuPosition;
        if (position == "both") //既有二级菜单也有三级菜单
        {
            var partSecondMenuHTML = "";
            for (var i = 0; i < subMenuObj.secondmenus.length; i++) //二级菜单
            {
                if (subMenuObj.secondmenus[i] != undefined) {
                    partSecondMenuHTML += "<div id='sub_second_menu_" + name + "_" + subMenuObj.secondmenus[i].name + "' class='sub_second_menu_" + position + "_second' onclick='changeSubSecondMenu(\"" + name + "\", \"" + subMenuObj.secondmenus[i].name + "\")'>";
                    partSecondMenuHTML += subMenuObj.secondmenus[i].title.i18n();
                    partSecondMenuHTML += "</div>";
                }
            }

            $("#" + name + "_sub_second_menu_div").html(partSecondMenuHTML);
        }
        else {
            if (position == "top") {
                dynamicConfigSubMenuHTML += "<div class='sub_second_menu_top_blank'></div>";
            }
            for (var i = 0; i < subMenuObj.secondmenus.length; i++) //二级菜单
            {
                var partSecondMenuHTML = "";
                if (subMenuObj.secondmenus[i] != undefined) {
                    partSecondMenuHTML += "<div id='sub_second_menu_" + name + "_" + subMenuObj.secondmenus[i].name + "' class='sub_second_menu_" + position + "_second' onclick='changeSubSecondMenu(\"" + name + "\", \"" + subMenuObj.secondmenus[i].name + "\")'>";
                    partSecondMenuHTML += subMenuObj.secondmenus[i].title.i18n();
                    partSecondMenuHTML += "</div>";

                    var partThirdMenuHTML = "";
                    //二级菜单在左侧时构建三级菜单
                    if (position == "left"
                        && subMenuObj.secondmenus[i].thirdmenus != undefined
                        && subMenuObj.secondmenus[i].thirdmenus.length > 0) {
                        partThirdMenuHTML += "<div id='sub_third_menu_" + name + "_" + subMenuObj.secondmenus[i].name + "' style='display: none;'>";
                        for (var j = 0; j < subMenuObj.secondmenus[i].thirdmenus.length; j++) {
                            if (subMenuObj.secondmenus[i].thirdmenus[j] != undefined) {
                                partThirdMenuHTML += "<div id='sub_third_menu_" + name + "_" + subMenuObj.secondmenus[i].name + "_" + subMenuObj.secondmenus[i].thirdmenus[j].name + "' class='sub_second_menu_left_third' onclick='changeSubThirdMenu(\"" + name + "\", \"" + subMenuObj.secondmenus[i].name + "\", \"" + subMenuObj.secondmenus[i].thirdmenus[j].name + "\")'>";
                                partThirdMenuHTML += subMenuObj.secondmenus[i].thirdmenus[j].title.i18n();
                                partThirdMenuHTML += "</div>";
                            }
                        }
                        partThirdMenuHTML += "<div class='sub_third_menu_left_blank'></div>";
                        partThirdMenuHTML += "</div>";
                    }
                    dynamicConfigSubMenuHTML += partSecondMenuHTML;
                    dynamicConfigSubMenuHTML += partThirdMenuHTML;
                }
            }
            $("#" + name + "_sub_second_menu_div_" + position).html(dynamicConfigSubMenuHTML);
        }
    }
}

function changeSubSecondMenu(newSubMenuName, newSubSecondMenuName, params) {
    var newSubMenuJsonObj = eval("subMenuJsonObject." + newSubMenuName);
    var lastSubMenuJsonObj = eval("subMenuJsonObject." + lastSubMenuName);
    var lastSecondMenuObj, newSecondMenuObj;

    if (lastSubMenuJsonObj != undefined) {
        if (lastSubSecondMenuName != undefined) {
            for (var j = 0; j < lastSubMenuJsonObj.secondmenus.length; j++) {
                if (lastSubMenuJsonObj.secondmenus[j] != undefined
                    && lastSubSecondMenuName == lastSubMenuJsonObj.secondmenus[j].name) {
                    lastSecondMenuObj = lastSubMenuJsonObj.secondmenus[j];
                    //清除样式
                    $("#sub_second_menu_" + lastSubMenuName + "_" + lastSubSecondMenuName).removeClass("sub_second_menu_" + lastSubMenuJsonObj.childMenuPosition + "_second_select");

                    //如果有3级菜单，则隐藏
                    if (lastSecondMenuObj.thirdmenus != undefined && lastSecondMenuObj.thirdmenus.length > 0) {
                        if (lastSubMenuJsonObj.childMenuPosition != "both") {
                            document.getElementById("sub_third_menu_" + lastSubMenuName + "_" + lastSubSecondMenuName).style.display = "none";
                        }
                        //清除3级菜单样式
                        var lastThirdMenuElement = document.getElementById("sub_third_menu_" + newSubMenuName + "_" + lastSubSecondMenuName + "_" + lastSubThirdMenuName);
                        if (lastThirdMenuElement != undefined) {
                            $("#sub_third_menu_" + lastSubMenuName + "_" + lastSubSecondMenuName + "_" + lastSubThirdMenuName).removeClass("sub_second_menu_" + lastSubMenuJsonObj.childMenuPosition + "_third_select");
                        }
                    }
                    break;
                }
            }
        }
    }

    if (newSubMenuJsonObj.childMenuPosition == "both") {
        consturctThirdMenuHTML(newSubMenuName, newSubSecondMenuName);
    }

    for (var i = 0; i < newSubMenuJsonObj.secondmenus.length; i++) {
        if (newSubMenuJsonObj.secondmenus[i] != undefined
            && newSubSecondMenuName == newSubMenuJsonObj.secondmenus[i].name) {
            newSecondMenuObj = newSubMenuJsonObj.secondmenus[i];
            break;
        }
    }
    //设置样式
    $("#sub_second_menu_" + newSubMenuName + "_" + newSubSecondMenuName).addClass("sub_second_menu_" + newSubMenuJsonObj.childMenuPosition + "_second_select");

    //如果有3级菜单则显示，并模拟首次点击
    if (newSecondMenuObj.thirdmenus != undefined && newSecondMenuObj.thirdmenus.length > 0) {
        //alert("has third");
        for (var i = 0; i < newSecondMenuObj.thirdmenus.length; i++) {
            if (newSecondMenuObj.thirdmenus[i] != undefined) {
                changeSubThirdMenu(newSubMenuName, newSubSecondMenuName, newSecondMenuObj.thirdmenus[i].name, params);
                break;
            }
        }
        if (newSubMenuJsonObj.childMenuPosition != "both") {
            document.getElementById("sub_third_menu_" + newSubMenuName + "_" + newSubSecondMenuName).style.display = "";
        }
    }
    else //如果没有3级菜单，更新iframe内容
    {
        gHash = newSubMenuName;
        if ((newSubSecondMenuName != undefined) && (newSubSecondMenuName.split("_").length > 1)) {
            gHash += "/" + newSubSecondMenuName.split("_")[1];
        }
        window.location.hash = gHash;

        // fiberlog('params ' + params);
        if (params == '' || params == undefined) {
            document.getElementById(newSubMenuName + "_iframe").src = newSecondMenuObj.src + ".html";
        }
        else {
            document.getElementById(newSubMenuName + "_iframe").src = newSecondMenuObj.src + ".html?" + params;
        }
    }
    //更新lastSubSecondMenuName lastSubMenuName
    lastSubSecondMenuName = newSubSecondMenuName;
    lastSubMenuName = newSubMenuName;
}

var timeoutApiUrl = "/fh_api/t" + "mp/refre" + "sh_timeout"
function refreshTimeout() {
    $.ajax({
        url : timeoutApiUrl,
        type : "GET",
        async: true,
        success : function(){}
    })
}

function changeSubThirdMenu(newSubMenuName, newSubSecondMenuName, newSubThirdMenuName, params) {
    refreshTimeout()
    XHR.get("get_heartbeat", null, null);
    var subMenuJsonObj = eval("subMenuJsonObject." + newSubMenuName);
    var newThirdMenuObj;

    for (var i = 0; i < subMenuJsonObj.secondmenus.length; i++) {
        if (subMenuJsonObj.secondmenus[i] != undefined
            && newSubSecondMenuName == subMenuJsonObj.secondmenus[i].name
            && subMenuJsonObj.secondmenus[i].thirdmenus != undefined
            && subMenuJsonObj.secondmenus[i].thirdmenus.length) {
            for (var j = 0; j < subMenuJsonObj.secondmenus[i].thirdmenus.length; j++) {
                if (subMenuJsonObj.secondmenus[i].thirdmenus[j] != undefined
                    && newSubThirdMenuName == subMenuJsonObj.secondmenus[i].thirdmenus[j].name) {
                    newThirdMenuObj = subMenuJsonObj.secondmenus[i].thirdmenus[j];
                    break;
                }
            }
            break;
        }
    }

    var lastThirdMenuElement = document.getElementById("sub_third_menu_" + newSubMenuName + "_" + lastSubSecondMenuName + "_" + lastSubThirdMenuName);
    //清除上一个被点击元素的样式
    if (lastThirdMenuElement != undefined) {
        $("#sub_third_menu_" + newSubMenuName + "_" + lastSubSecondMenuName + "_" + lastSubThirdMenuName).removeClass("sub_second_menu_" + subMenuJsonObj.childMenuPosition + "_third_select");
    }
    //设置新元素的样式
    $("#sub_third_menu_" + newSubMenuName + "_" + newSubSecondMenuName + "_" + newSubThirdMenuName).addClass("sub_second_menu_" + subMenuJsonObj.childMenuPosition + "_third_select");
    //更新iframe内容
    // fiberlog('params ' + params);
    if (params == '' || params == undefined) {
        document.getElementById(newSubMenuName + "_iframe").src = newThirdMenuObj.src + ".html";
        gHash = newSubMenuName;
        if ((newSubSecondMenuName != undefined) && (newSubSecondMenuName.split("_").length > 1)) {
            gHash += "/" + newSubSecondMenuName.split("_")[1];
        }
        if ((newSubThirdMenuName != undefined) && (newSubThirdMenuName.split("_").length > 2)) {
            gHash += "/" + newSubThirdMenuName.split("_")[2];
        }
        window.location.hash = gHash;
    }
    else {
        document.getElementById(newSubMenuName + "_iframe").src = newThirdMenuObj.src + '.html?' + params;
    }

    lastSubThirdMenuName = newSubThirdMenuName;
}

function constructFirstMenuHTML() {
    var dynamicHTML = "";
    $.each(mainMenuJsonObject, function (name, content) {
        // fiberlog(name);
        // fiberlog(content.title);

        dynamicHTML += '<div id="first_menu_' + name + '" ';
        dynamicHTML += 'class="first_menu_primary float_left" onclick="changeMainMenu(this)">' + content.title.i18n() + '</div>';

        $("#first_menu_primary_div").html(dynamicHTML);
    })
}

function constructMainBodyDivHTML() {
    var dynamicHTML = "";

    $.each(mainMenuJsonObject, function (name, content) {
        var subMenuObj = eval("subMenuJsonObject." + name);
        dynamicHTML += '';

        if (subMenuObj.childMenuPosition != undefined) {
            var position = subMenuObj.childMenuPosition;
            if (position == "top" || position == "left") {
                dynamicHTML += '<div id="' + name + '_main_div" style="display:none" class="main_div">';
                dynamicHTML += '<div id="' + name + '_sub_second_menu_div_' + position + '" class="sub_second_menu_' + position + '">';
                dynamicHTML += '</div>';
                dynamicHTML += '<div class="sub_second_iframe_' + position + '">';
                dynamicHTML += '<iframe id="' + name + '_iframe" name="' + name + '_iframe" align="middle" frameborder="0" scrolling="auto" class="main_iframe" src=""></iframe>';
                dynamicHTML += '</div>';
                dynamicHTML += '</div>';
            }
            else if (subMenuObj.childMenuPosition == "both") {
                dynamicHTML += '<div id="' + name + '_main_div" style="display:none" class="main_div">';
                dynamicHTML += '<div id="' + name + '_sub_second_menu_div" class="sub_second_menu_both"></div>';
                dynamicHTML += '<div id="' + name + '_sub_third_menu_div" class="sub_third_menu_both"></div>';
                dynamicHTML += '<div class="sub_iframe_both">';
                dynamicHTML += '<iframe id="' + name + '_iframe" name="' + name + '_iframe" align="middle" frameborder="0" scrolling="auto" class="main_iframe" src=""></iframe>';
                dynamicHTML += '</div>';
                dynamicHTML += '</div>';

            }
        }
    })
    $("#main_body_div").html(dynamicHTML);
}

function consturctThirdMenuHTML(firstmenu, secondmenu) {
    var dynamicHTML = "";
    var firstMenuJsonObj = eval("subMenuJsonObject." + firstmenu);
    var secondMenuObj;

    for (var i = 0; i < firstMenuJsonObj.secondmenus.length; i++) {
        if (firstMenuJsonObj.secondmenus[i] != undefined
            && secondmenu == firstMenuJsonObj.secondmenus[i].name) {
            secondMenuObj = firstMenuJsonObj.secondmenus[i];
            break;
        }
    }

    for (var i = 0; i < secondMenuObj.thirdmenus.length; i++) {
        if (secondMenuObj.thirdmenus[i] != undefined) {
            dynamicHTML += "<div id='sub_third_menu_" + firstmenu + "_" + secondmenu + "_" + secondMenuObj.thirdmenus[i].name + "' class='sub_second_menu_both_third' onclick='changeSubThirdMenu(\"" + firstmenu + "\", \"" + secondmenu + "\", \"" + secondMenuObj.thirdmenus[i].name + "\")'>";
            dynamicHTML += secondMenuObj.thirdmenus[i].title.i18n();
            dynamicHTML += "</div>";
        }
    }

    $("#" + firstmenu + "_sub_third_menu_div").html(dynamicHTML);
}

var heartbeatApiUrl = "/fh_api/t" + "mp/hea" + "rtbeat"
function webCheckLogin() {
    $.ajax({
        url: heartbeatApiUrl,
        async: true,
        error: function (data) {
            if (data.status == 418) {
                realLogout();
            }
        }
    });
}

var g_timeoutinterval;
function checkSessionTimeout() {
    clearInterval(g_timeoutinterval);
    webCheckLogin();
    g_timeoutinterval = setInterval(function () {
        webCheckLogin();
    }, 15000)
}

function getPortRateArray(lanData) {
    var arr = [];
    for (var i=1; i<=lanData.lan_port_num; i++) {
        var item = lanData["LAN"+i+"_rate"];
        if (item && item != undefined) {
            arr.push({
                value: item,
                name: ""
            });
        } else {
            arr.push({
                value: "",
                name: "未知LAN口"
            });
        }
    }
    var num_1 = 0;
    var num_2 = 0;
    var num_3 = 0;
    var num_4 = 0;

    var idx_1 = 0;
    var idx_2 = 0;
    var idx_3 = 0;
    var idx_4 = 0;

    for (var i=0; i < arr.length; i++){
        var itemValue = arr[i].value;
        if (itemValue == 1) {
            num_1++;
        }
        if (itemValue == 2) {
            num_2++;
        }
        if (itemValue == 3) {
            num_3++;
        }
        if (itemValue == 4) {
            num_4++;
        }
    }

    for (var i=0; i< arr.length; i++){
        var item = arr[i];

        if (item.value == 1) {
            idx_1++;
            item.name = num_1 > 1 ? "百兆口" + idx_1 : "百兆口";
        }

        if (item.value == 2) {
            idx_2++;
            if (num_2 + num_4 + num_3 > 1) {
                item.name = "千兆口" + (idx_2+idx_4+idx_3);
            } else {
                item.name = "千兆口";
            }
        }

        if (item.value == 3) {
            idx_3++;
            item.name = num_3 > 1 ? "万兆口" + idx_3 : "万兆口";
        }

        if (item.value == 4) {
            idx_4++;
            item.name = num_4 > 1 ? "2.5G口" + idx_4 : "2.5G口";
        }
    }

    return arr;
}

function reinitIframe()
{
	$("iframe").each(function()
	{
		if ($(this).is(":visible"))
		{
			var idstr = $(this).attr("id");
			var iframe = document.getElementById(idstr);
			var height = iframe.contentWindow.document.body.scrollHeight;
			if (!height || height < 498)
			{
				height = 498;
			}
			$(this).parent().css("height", height);
			$(this).parent().prev().css("height", height);
			$("#main_body_div").css("height", height + 43);
		}
	});
}

function testUa(regexp)
{
	return regexp.test(ua);
}

