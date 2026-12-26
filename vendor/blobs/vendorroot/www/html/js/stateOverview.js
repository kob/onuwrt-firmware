var sessionidstr = "";
var garea_code = "";
var wifi_5g_enable;
var lan_ge_num;
var port_rate_array = parent.g_port_rate_array;
var flashTotal;

function wifigoto(mode) 
{
    if ((garea_code == "Jiangxi" || garea_code == "Jiangsu" || garea_code == "Hunan" || garea_code == "Ningxia" || garea_code == "Guizhou") && parent.login_user == "2")
    {
        window.location.href="../html/wlanMultiBasicSettings2.html";//hebing suoyin
    }
    else
    {
        window.location.href="../html/wlanBasicSettings2.html";//hebing
    }
}

function secondsFormat(msd) {
    var time = msd
    if (null != time && "" != time) {
        if (time > 60 && time < 60 * 60) {
            time = parseInt(time / 60.0) + "分钟" + parseInt((parseFloat(time / 60.0) -
                parseInt(time / 60.0)) * 60) + "秒";
        }
        else if (time >= 60 * 60 && time < 60 * 60 * 24) {
            time = parseInt(time / 3600.0) + "小时" + parseInt((parseFloat(time / 3600.0) -
                parseInt(time / 3600.0)) * 60) + "分钟" +
                parseInt((parseFloat((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60) -
                    parseInt((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60)) * 60) + "秒";
        } else if (time >= 60 * 60 * 24) {
            time = parseInt(time / 3600.0 / 24) + "天" + parseInt((parseFloat(time / 3600.0 / 24) -
                parseInt(time / 3600.0 / 24)) * 24) + "小时" + parseInt((parseFloat(time / 3600.0) -
                    parseInt(time / 3600.0)) * 60) + "分钟" +
                parseInt((parseFloat((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60) -
                    parseInt((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60)) * 60) + "秒";
        }
        else {
            time = parseInt(time) + "秒";
        }
    }
    return time;
}

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    
    if(parent.gateway_type == "fttr_sub"){
        $('#olt_status_title').html("光路认证");
    }

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
            if (garea_code == "Gansu") {
                $("#HARDINFO").show();
            }
        }
    });

    getData();
});

var wifinameobj;
var lanportnum;

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/base_info", parseBaseInfo);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_base_info", null, parseBaseInfo);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseBaseInfo(data) {
    sessionidstr = data.sessionid;
    var tr69_wan_exist = 0;

    if (data.area_code == "Sichuan") {
        document.getElementById('size').style.display = "";
        document.getElementById('compileTime').style.display = "";
        var build_time = "";
        var build_tmp = data.build.trim().split(" ");
        build_time = build_tmp[0].replace(/-/g, "/") + "/ " + build_tmp[1];
        if ("" != data.build_sc) {
            $("#Table_base8_2_table").html(htmlencode(data.build_sc));
        }
        else {
            $("#Table_base8_2_table").html(htmlencode(build_time));//请求时间接口
        }

    }
    else {
        document.getElementById('size').style.display = "none";
        document.getElementById('compileTime').style.display = "none";
    }
    if (data.area_code == "Tianjin") {
        document.getElementById('onumac_tr').style.display = "";
        $("#onumac").html(htmlencode(data.onu_mac));
    }

    XHR.get("get_allwan_name", null, function (data) {
        if (data && data.wan) {
            sessionidstr = data.sessionid;
            for (var i = 0; i < data.wan.length; i++) {
                var singlename = data.wan[i].Name.toUpperCase();
                if (singlename.indexOf("TR069") >= 0) {
                    tr69_wan_exist = 1;
                    break;
                }
            }
        }
    });

    //wan, todo
    XHR.get("get_allwan_info", null, function (data) {
        if (data != null) {
            wifi_5g_enable = data.wifi_5g_enable;

            lan_ge_num = data.lan_ge_num;

            if (wifi_5g_enable == 0) {
                $("#5g_wifi_status").hide();
            }

            wifi_2g_enable = data.wifi_device;
            if (wifi_2g_enable == 0) {
                $("#2g_wifi_status").hide();
            }
            sessionidstr = data.sessionid;
            wifinameobj = data.wifi_obj_enable;

            var wan_num = 0;
            lanportnum = data.lan_port_num;
            all_wan_info = data;
            if (all_wan_info != '' && all_wan_info.wan) {
                wan_num = all_wan_info.wan.length;
            }
            
            var tr069_wan_flag = 0;
            var tr069_wan_html = ""
            var intenet_wan_flag = 0;
            var intenet_wan_html = "";
            var voice_wan_flag = 0;
            var voice_wan_html = "";
            var itv_wan_flag = 0;
            var itv_wan_html = "";

            var wan_info_html = "<tr>";
            wan_info_html += "<td>业务类型</td>";
            wan_info_html += "<td>状态</td>";
            wan_info_html += "<td>IP协议</td>";
            wan_info_html += "<td>连接方式</td>";
            wan_info_html += "<td>可用端口</td>";
            wan_info_html += "<td>连接名称</td></tr>";

            if ( wan_num > 0 )
            {
                for (var i=0; i< wan_num; i++)
                {
                    var single_wan = all_wan_info.wan[i];
                    var singlename = single_wan.Name.toUpperCase();

                    //INTERNET WAN
                    if ( singlename.indexOf("INTERNET") >= 0 || singlename.indexOf("SPECIAL") >= 0)
                    {
                        intenet_wan_flag++;
                        var internetport="";
                        var IPMode="";
                        if(single_wan.LanInterface != "")
                        {
                            internetport=PORTBAND(single_wan.LanInterface);
                        }
                        IPMode=IPModevalue(single_wan.IPMode);
                        var wan1_2 = "<td>&nbsp;</td>";
                        var wan1_3 = "<td>" + IPMode + "</td>";
                        var wan1_4 = "<td>&nbsp;</td>";
                        var wan1_5 = "<td>" + internetport + "</td>";
                        var wan1_6 = "<td>" + single_wan.Name + "</td>";
                        if(single_wan.ConnectionStatus == "Connected" || single_wan.IPv6ConnStatus == "Connected")
                        {
                            wan1_2 = "<td>可用</td>";
                        }
                        else
                        {
                            wan1_2 = "<td>不可用</td>";
                        }
                        if(singlename.indexOf('_B') >0)
                        {
                            wan1_4 = "<td>桥接(电脑拨号)</td>";
                        }
                        else if(singlename.indexOf('_R') >0 && single_wan.ConnectionType == "PPPoE_Routed")
                        {
                            wan1_4 = "<td>路由(网关拨号)</td>";
                        }
                        else if(singlename.indexOf('_R') >0 && (single_wan.ConnectionType == "IP_Routed" || single_wan.ConnectionType == "IP_Mix"))
                        {
                            wan1_4 = "<td>路由</td>";
                        }
                        else
                        {
                            wan1_2 = "<td>未配置</td>";
                        }
                        if (intenet_wan_flag == 1){
                            intenet_wan_html += wan1_2 + wan1_3 + wan1_4 + wan1_5 + wan1_6 + "</tr>";
                        }else{
                            intenet_wan_html += "<tr>" + wan1_2 + wan1_3 + wan1_4 + wan1_5 + wan1_6 + "</tr>";
                        }
                    }
        
                    //ITV WAN
                    if ( singlename.indexOf("OTHER") >= 0 )
                    {
                        var itvport="";
                        var IPMode="";
                        itv_wan_flag++;
                        if(single_wan.LanInterface != "")
                        {
                            itvport=PORTBAND(single_wan.LanInterface);
                        }
                        IPMode=IPModevalue(single_wan.IPMode);
                        var wan3_2 = "<td>&nbsp;</td>";
                        var wan3_3 = "<td>" + IPMode + "</td>";
                        var wan3_4 = "<td>&nbsp;</td>";
                        var wan3_5 = "<td>" + itvport + "</td>";
                        var wan3_6 = "<td>" + single_wan.Name + "</td>";
                        if(single_wan.ConnectionStatus == "Connected" || single_wan.IPv6ConnStatus == "Connected")
                        {
                            wan3_2 = "<td>可用</td>";
                        }
                        else
                        {
                            wan3_2 = "<td>不可用</td>";
                        }
                        if(singlename.indexOf('OTHER_R') >0)
                        {
                            wan3_4 = "<td>路由</td>";
                        }
                        else 
                        {
                            wan3_4 = "<td>桥接</td>";
                        }
                        if (itv_wan_flag == 1){
                            itv_wan_html += wan3_2 + wan3_3 + wan3_4 + wan3_5 + wan3_6 + "</tr>";
                        }else{
                            itv_wan_html += "<tr>" + wan3_2 + wan3_3 + wan3_4 + wan3_5 + wan3_6 + "</tr>";
                        }
                    }
                    
                    //VOICE WAN
                    if ( singlename.indexOf("VOICE") >= 0 )
                    {
                        var IPMode="";
                        IPMode=IPModevalue(single_wan.IPMode);
                        voice_wan_flag++;
                        var wan5_2 = "<td>&nbsp;</td>";
                        var wan5_3 = "<td>" + IPMode + "</td>";
                        var wan5_4 = "<td>路由</td>";
                        var wan5_5 = "<td>电话</td>";
                        var wan5_6 = "<td>" + single_wan.Name + "</td>";
                        if(single_wan.ConnectionStatus == "Connected" || single_wan.IPv6ConnStatus == "Connected")
                        {
                            wan5_2 = "<td>可用</td>";
                        }
                        else
                        {
                            wan5_2 = "<td>不可用</td>";
                        }
                        if (voice_wan_flag == 1){
                            voice_wan_html += wan5_2 + wan5_3 + wan5_4 + wan5_5 + wan5_6 + "</tr>";
                        }else{
                            voice_wan_html += "<tr>" + wan5_2 + wan5_3 + wan5_4 + wan5_5 + wan5_6 + "</tr>";
                        }
                    }
                    
                    //TR069 WAN
                    if ( singlename.indexOf("TR069") >= 0 )
                    {
                        var IPMode="";
                        IPMode=IPModevalue(single_wan.IPMode);
                        tr069_wan_flag++;
                        var wan6_2 = "<td>&nbsp;</td>";
                        var wan6_3 = "<td>" + IPMode + "</td>";
                        var wan6_4 = "<td>路由</td>";
                        var wan6_5 = "<td>&nbsp;</td>";
                        var wan6_6 = "<td>" + single_wan.Name + "</td>";
                        if(single_wan.ConnectionStatus == "Connected" || single_wan.IPv6ConnStatus == "Connected")
                        {
                            wan6_2 = "<td>可用</td>";
                        }
                        else
                        {
                            wan6_2 = "<td>不可用</td>";
                        }
                        if (tr069_wan_flag == 1){
                            tr069_wan_html += wan6_2 + wan6_3 + wan6_4 + wan6_5 + wan6_6 + "</tr>";
                        }else{
                            tr069_wan_html += "<tr>" + wan6_2 + wan6_3 + wan6_4 + wan6_5 + wan6_6 + "</tr>";
                        }
                    }
                }
                if(tr069_wan_flag == 0)
                {
                    tr069_wan_html += "<tr id=\"tr69_service_tr\">";
                    tr069_wan_html += "<td>管理</td>";
                    tr069_wan_html += "<td>未配置</td>";
                    tr069_wan_html += "<td>&nbsp;</td>";
                    tr069_wan_html += "<td>&nbsp;</td>";
                    tr069_wan_html += "<td>&nbsp;</td>";
                    tr069_wan_html += "<td>&nbsp;</td></tr>";
                }
                else{
                    tr069_wan_html = "<tr id=\"tr69_service_tr\"><td rowspan=\"" + tr069_wan_flag +"\">管理</td>" + tr069_wan_html;
                }
                
                if(intenet_wan_flag == 0)
                {
                    intenet_wan_html += "<tr>";
                    intenet_wan_html += "<td>上网</td>";
                    intenet_wan_html += "<td>未配置</td>";
                    intenet_wan_html += "<td>&nbsp;</td>";
                    intenet_wan_html += "<td>&nbsp;</td>";
                    intenet_wan_html += "<td>&nbsp;</td>";
                    intenet_wan_html += "<td>&nbsp;</td></tr>";
                }
                else
                {
                    intenet_wan_html = "<tr><td rowspan=\"" + intenet_wan_flag +"\">上网</td>" + intenet_wan_html;
                }
                if(voice_wan_flag == 0)
                {
                    voice_wan_html += "<tr id=\"voice_service_tr\">";
                    voice_wan_html += "<td>语音</td>";
                    voice_wan_html += "<td>未配置</td>";
                    voice_wan_html += "<td>&nbsp;</td>";
                    voice_wan_html += "<td>&nbsp;</td>";
                    voice_wan_html += "<td>&nbsp;</td>";
                    voice_wan_html += "<td>&nbsp;</td></tr>";
                }
                else
                {
                    voice_wan_html = "<tr id=\"voice_service_tr\"><td rowspan=\"" + voice_wan_flag +"\">语音</td>" + voice_wan_html;
                }
                if(itv_wan_flag == 0)
                {
                    itv_wan_html += "<tr>";
                    itv_wan_html += "<td>iTV</td>";
                    itv_wan_html += "<td>未配置</td>";
                    itv_wan_html += "<td>&nbsp;</td>";
                    itv_wan_html += "<td>&nbsp;</td>";
                    itv_wan_html += "<td>&nbsp;</td>";
                    itv_wan_html += "<td>&nbsp;</td></tr>";
                }else{
                    itv_wan_html = "<tr><td rowspan=\"" + itv_wan_flag +"\">iTV</td>" + itv_wan_html;
                }
                wan_info_html += intenet_wan_html + itv_wan_html + voice_wan_html + tr069_wan_html;

                $("#wan_info").html(wan_info_html);
            }
            else
            {
                $("#wan_table").hide();
            }
        }
    });
    
    //wifi, todo
    if (wifi_2g_enable != 0) {
        XHR.get("wlanBasicSettings", null, function (data) {
            if (data && data.success == 'true') {
                $("#wifiname").html(htmlencode(data.data.SSID));
                $("#wifipwd").html(htmlencode(fhdecrypt(data.data.PreSharedKey)));
                if (data.data.TotalEnable == '1') {
                    $("#wifistatus").html("开启");
                }
                else {
                    $("#wifistatus").html("关闭");
                }
                if (data.data.ModeEnabled.toUpperCase() == "NONE") {
                    $("#wifisecurity").html("关闭");
                }
                else {
                    $("#wifisecurity").html("开启");
                }
            }
        });
    }

    //wifi, todo
    if (wifi_5g_enable != 0) {
        XHR.get("wlanBasicSettings_5G", null, function (data) {
            if (data && data.success == 'true') {
                $("#wifiname_5g").html(htmlencode(data.data.SSID));
                $("#wifipwd_5g").html(htmlencode(fhdecrypt(data.data.PreSharedKey)));
                if (data.data.TotalEnable == '1') {
                    $("#wifistatus_5g").html("开启");
                }
                else {
                    $("#wifistatus_5g").html("关闭");
                }
                if (data.data.ModeEnabled.toUpperCase() == "NONE") {
                    $("#wifisecurity_5g").html("关闭");
                }
                else {
                    $("#wifisecurity_5g").html("开启");
                }
            }
        });
    }


    if (parent.g_pol_flag == 1) {
        if(parent.g_gateway_type == "fttr_main")
        {
            $("#pontype").html(getPonName(parent.g_uplink_mode));
        }
        else if(parent.g_gateway_type == "fttr_sub")
        {
            $("#pontype").html(getPonNamePol(parent.g_pon_mode));
        }
    } else {
        //base
        switch (data.ponmode) {
            case "0":
                $("#pontype").html('EPON');
                break;
            case "1":
                $("#pontype").html('GPON');
                break;
            case "2":
                $("#pontype").html('10G-EPON');
                break;
            case "4":
                $("#pontype").html('XG-PON');
                break;
            case "5":
                if(data.ModelName.toUpperCase() == "HG7148HV" && data.gateway_type == "nofttr_ty")
                {
                    $("#pontype").html('50G-PON');
                }
                else
                {
                    $("#pontype").html('XGSPON');
                }
                break;
            case "9":
                $("#pontype").html('50G-PON');
                break;
            default:
                $("#pontype").html(data.WANAccessType);
                break;
        }
    }

    if (garea_code == "Yunnan") {
        document.getElementById('devicetype_YN').style.display = "";
        $("#devicetypeyn").html(htmlencode(data.DeviceTypeYN));
        document.getElementById('area_tr').style.display = "";
        $("#area_code").html(htmlencode(garea_code));
    }
    else {
        document.getElementById('devicetype_YN').style.display = "none";
        document.getElementById('area_tr').style.display = "none";
    }

    if (garea_code == "Gansu") {
        if (data.ponmode == "0" || data.ponmode == "1") {
            $("#cpu_core").html("2");
            
            if (wifi_5g_enable != 0) {
                //$("#cpu_model").html("hi5662y");
                $("#cpu_freq").html("800MHz");
                $("#ram").html("4G bit");
            }
            else {
                //$("#cpu_model").html("hi5663h");
                $("#cpu_freq").html("600MHz");
                $("#ram").html("2G bit");
                $("#5g_model_tr").hide();
            }
            
            if (data.cpu_type.toUpperCase().indexOf('HI5662YV300') >= 0 || data.cpu_type.toUpperCase().indexOf('EN7529') >= 0) 
            {
                $("#cpu_freq").html("1GHz");
            }
            if (data.ponmode == "1" 
            && (data.cpu_type.toUpperCase().indexOf('HI5662FV600') >= 0 || data.cpu_type.toUpperCase().indexOf('HI5662FV700') >= 0))
            {
                $("#cpu_freq").html("1.1GHz");
            }
        }
        else if (data.ponmode == "2" || data.ponmode == "4") {
            //$("#cpu_model").html("hi5681");

            if (data.cpu_type.toUpperCase().indexOf('HI5682') >= 0) {
                $("#cpu_freq").html("1GHz");
                
                if (data.cpu_type.toUpperCase().indexOf('HI5682TV600') >= 0  || data.cpu_type.toUpperCase().indexOf('HI5682TV700') >= 0) 
                {
                    $("#cpu_freq").html("1.3GHz");
                }
                
                $("#cpu_core").html("2");

                ramTotal = parseInt(data.MemTotal) / 1024;
                if (parseInt(ramTotal) <= 128) {
                    $("#ram").html("1G bit");
                }
                else if (parseInt(ramTotal) > 128 && parseInt(ramTotal) <= 256) {
                    $("#ram").html("2G bit");
                }
                else if (parseInt(ramTotal) > 256 && parseInt(ramTotal) <= 512) {
                    $("#ram").html("4G bit");
                }
                if (wifi_2g_enable == 0) {
                    $("#WiFi_model_tr").hide();
                }
                if (wifi_2g_enable == 1) {
                    if (parent.g_wifi6_device == 1) {
                        $("#2g_model").html("Hi5622");
                    }
                    else {
                        $("#2g_model").html("Hi5620");
                    }
                }
                else {
                    $("#2g_model_tr").hide();
                }
                if (wifi_5g_enable == 1) {
                    if (parent.g_wifi6_device == 1) {
                        $("#5g_model").html("Hi5622");
                    }
                    else {
                        $("#5g_model").html("Hi5621");
                    }
                }
                else {
                    $("#5g_model_tr").hide();
                }
            }
            else {
                $("#cpu_freq").html("1GHz");
                $("#cpu_core").html("4");
                $("#ram").html("4G bit");
                $("#2g_model").html("Hi5620");
                $("#5g_model").html("Hi5621");
            }
        }
        
        flashTotal = data.flash_total;

        if (flashTotal == 128) {
            $("#flash").html("1G bit");
        }
        else if (flashTotal == 256) {
            $("#flash").html("2G bit");
        }
        else if (flashTotal == 512) {
            $("#flash").html("4G bit");
        }
        else {
            $("#flash").html("");
        }
        
        $("#cpu_manufacturer").html("海思");
        $("#wifi_manufacturer").html("海思");
        
        if (parent.g_pol_flag == 0) 
        {
            if (data.cpu_type.indexOf('FSL') >= 0) 
            {
                $("#cpu_manufacturer").html("飞思灵");
                if (data.cpu_type.toUpperCase().indexOf('FSL61167P') >= 0) 
                {
                    $("#cpu_core").html("4");
                    $("#cpu_freq").html("1.2GHz");
                }
                else if (data.cpu_type.toUpperCase().indexOf('FSL61168D') >= 0) 
                {
                    $("#cpu_core").html("2");
                    $("#cpu_freq").html("1.2GHz");
                }
                else
                {
                    $("#cpu_core").html("4");
                    $("#cpu_freq").html("1.2GHz");
                }
            }
            else if (data.cpu_type.toUpperCase().indexOf('EN7529') >= 0)
            {
                $("#cpu_manufacturer").html("MTK");
            } 
            
            $("#wifi_manufacturer").html("MTK");   
            
            if (wifi_2g_enable == 0) 
            {
                $("#WiFi_model_tr").hide();
            }       
            if (wifi_2g_enable == 1) 
            {
                if (data.cpu_type.toUpperCase().indexOf('FSL61167P') >= 0 && (data.ponmode == "2" || data.ponmode == "4")) 
                {
                    $("#2g_model").html("MT7916");
                }
                else if ((data.cpu_type.toUpperCase().indexOf('HI5682TV') >= 0 && (data.ponmode == "2" || data.ponmode == "4")) || (data.cpu_type.toUpperCase().indexOf('HI5662FV') >= 0 && data.ponmode == "1"))
                {
                    $("#2g_model").html("Hi6W22");
                    $("#wifi_manufacturer").html("海思");
                }
                else if (data.cpu_type.toUpperCase().indexOf('EN7529') >= 0 && (data.ponmode == "0" || data.ponmode == "1")) 
                {
                    $("#2g_model").html("MT7916");
                }
                else
                {
                    $("#2g_model").html("EN7976");
                }
            }
            else 
            {
                $("#2g_model_tr").hide();
            }
            
            if (wifi_5g_enable == 1 && wifi_2g_enable == 1) 
            {
                if (data.cpu_type.toUpperCase().indexOf('FSL61167P') >= 0 && (data.ponmode == "2" || data.ponmode == "4")) 
                {
                    $("#5g_model").html("MT7916");
                }
                else if ((data.cpu_type.toUpperCase().indexOf('HI5682TV') >= 0 && (data.ponmode == "2" || data.ponmode == "4")) 
                    || (data.cpu_type.toUpperCase().indexOf('HI5662FV') >= 0 && data.ponmode == "1"))
                {
                    $("#5g_model").html("Hi6W25");
                    $("#wifi_manufacturer").html("海思");
                }
                else if (data.cpu_type.toUpperCase().indexOf('EN7529') >= 0 && (data.ponmode == "0" || data.ponmode == "1")) 
                {
                    $("#5g_model").html("MT7916");
                }
                else
                {
                    $("#5g_model").html("EN7976");
                }
            }
            else 
            {
                $("#5g_model_tr").hide();
            }     
        } 
        
        $("#os_system").html('linux ' + htmlencode(data.os_system));
        $("#cpu_model").html(htmlencode(data.cpu_type));
    }
    
    $("#Manufacturer").html(htmlencode(data.Manufacturer));
    $("#HardwareVersion").html(htmlencode(data.HardwareVersion));
    $("#SoftwareVersion").html(htmlencode(data.SoftwareVersion));
    $("#SerialNumber").html(htmlencode(data.ManufacturerOUI + '-' + data.SerialNumber));
    
    if ((garea_code == "Jiangsu" && parent.gateway_type == "fttr_main") || (garea_code == "Guangdong" && parent.gateway_type != "fttr_sub"))
    {
        $("#ModelName").html(htmlencode(data.ModelName + '-' + data.WANAccessType));
        
    }
    else
    {
        $("#ModelName").html(htmlencode(data.ModelName));
    }
    
    //pon
    $("#pon_protocol").html(htmlencode(data.WANAccessType));
    if (data.isLos == 1) {
        $("#pon_link_state").html('光纤已连接');
    }
    else {
        $("#pon_link_state").html('光纤未连接');
    }
    //todo, pon_linktime
    if (data.regSuccTime > 0) {
        $("#pon_linktime").html(secondsFormat(parseInt(data.uptime) - parseInt(data.regSuccTime)));
    }
    else {
        $("#pon_linktime").html('');
    }
    // $("#pon_linktime").html(data.pon_linktime);

    $("#power_send").html(htmlencode(formatdecimalplaces(data.txpower)));
    if (data.pol_ct_jicai_flag == 1 && data.pon_link_state == 7) {
        $("#power_send").html("-40");
    }
    $("#power_receive").html(htmlencode(formatdecimalplaces(data.rxpower)));
    //register info
    $("#loid").html(htmlencode(data.loid));

    if (garea_code == "Guangdong" || garea_code == "Jiangsu") {
        if (data.isLos != 1) {
            $("#olt_status").html('失败-未注册未认证');
        }
        else {
            if (data.authStatus == 2) {
                $("#olt_status").html('成功-已注册已认证');
            }
            else if (data.authStatus == 1) {
                $("#olt_status").html('失败-已注册未认证');
            }
            else {
                $("#olt_status").html('失败-未注册未认证');
            }
        }
    }
    else {
        if (data.isLos == 1) {
            if (data.authStatus == 1) {
                $("#olt_status").html('已注册未认证');
            }
            else if (data.authStatus == 2) {
                $("#olt_status").html('已注册已认证');
            }
            else {
                $("#olt_status").html('未注册未认证');
            }
        }
        else {
            $("#olt_status").html('光纤未连接');
        }
    }

    if (tr69_wan_exist == 1) {
        if (garea_code != "Jiangsu") {
            if (data.loid_result == 99) {
                $("#itms_status").html('未注册');
            }
            else if (data.loid_result == 1) {
                if (data.tr069ipstatus == 1 && data.informstatus == 8) {
                    $("#itms_status").html('注册成功');
                }
                else {
                    $("#itms_status").html('未注册');
                }
            }
            else {
                $("#itms_status").html('注册失败');
            }
        }
        else {
            if (data.tr069ipstatus == 1 && data.informstatus == 8) {
                $("#itms_status").html('注册成功');
            }
            else {
                $("#itms_status").html('未注册');
            }
        }
    }
    else {
        $("#itms_status").html('未注册(没有TR069连接)');
    }

    //lanport
    var dynamicHTML = '';
    // lanport_info
    for (i = 1; i <= data.lan_port_num; i++) {
        var lan_status = eval('data.lan_status_' + i);
        var lan_mac = eval('data.lan_mac_' + i).replace(/;/g, "\n");
        dynamicHTML += '<tr>';
        if (2 == i) {
            dynamicHTML += '<td width="38%">iTV</td>';
        }
        else {
            if (3 == i && ((parent.area_code == "Anhui" && !(parent.g_cpu_type.toUpperCase().indexOf('HI') >= 0 || parent.g_linux_606 == 1)) 
                || parent.area_code == "Shandong")) {
                dynamicHTML += '<td width="38%">iTV</td>';
            }
            else {
                dynamicHTML += '<td width="38%">网口' + i + '</td>';
            }

        }
        if (lan_status.toLowerCase() == 'up') {
            dynamicHTML += '<td width="31%">已连接设备</td>';
            dynamicHTML += '<td width="31%">' + htmlencode(lan_mac) + '</td>';
        }
        else {
            dynamicHTML += '<td width="31%">未连接设备</td>';
            dynamicHTML += '<td width="31%">&nbsp;</td>';
        }
        dynamicHTML += '</tr>';
    }
    $("#lanport_info").html(dynamicHTML);
    
    if(parent.g_voice_enable == false)
    {        
        $("#voice_service_tr").hide();
    }
    else
    {
        $("#voice_service_tr").show();       
    }
    //fttr sub
    if (parent.gateway_type == "fttr_sub")
    {
        $("#voice_service_tr").hide();
        if (parent.tr069mode == "0")
        {
            $("#itms_status_tr").hide();
            $("#tr69_service_tr").hide();
        }
    }
}

function PORTBAND(portband) {
    var aa = "有线:";
    portband += ",";

    if (portband.indexOf('dev.eth.1') >= 0) {
        aa += port_rate_array[0];
        aa += ",";
    }
    if ((portband.indexOf('dev.eth.2') >= 0) && (lanportnum >= 2)) {
        aa += "iTV";
        aa += ",";
    }
    if ((portband.indexOf('dev.eth.3') >= 0) && (lanportnum >= 3)) {
        if ((garea_code == "Anhui" && !(parent.g_cpu_type.toUpperCase().indexOf('HI') >= 0 || parent.g_linux_606 == 1)) || garea_code == "Shandong") {
            aa += "iTV";
        } else {
            aa += port_rate_array[2];
        }
        aa += ",";
    }
    if ((portband.indexOf('dev.eth.4') >= 0) && (lanportnum == 4)) {
        aa += port_rate_array[3];
    }
    if (parent.g_wifi_enable == 1) {
        aa += "<br>";
        aa += "无线:";

        if (portband.indexOf('dev.wla.1,') >= 0) {
            aa += htmlencode(wifinameobj.ssid1);
            if (wifinameobj.ssid1 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.2') >= 0) {
            aa += htmlencode(wifinameobj.ssid2);
            if (wifinameobj.ssid2 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.3') >= 0) {
            aa += htmlencode(wifinameobj.ssid3);
            if (wifinameobj.ssid3 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.4') >= 0) {
            aa += htmlencode(wifinameobj.ssid4);
            if (wifinameobj.ssid4 != "") {
                aa += ",";
            }
        }

        if (portband.indexOf('dev.wla.5') >= 0) {
            aa += htmlencode(wifinameobj.ssid5);
            if (wifinameobj.ssid5 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.6') >= 0) {
            aa += htmlencode(wifinameobj.ssid6);
            if (wifinameobj.ssid6 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.7') >= 0) {
            aa += htmlencode(wifinameobj.ssid7);
            if (wifinameobj.ssid7 != "") {
                aa += ",";
            }
        }
        if (portband.indexOf('dev.wla.8') >= 0) {
            aa += htmlencode(wifinameobj.ssid8);
            if (wifinameobj.ssid8 != "") {
                aa += ",";
            }
        }
        if (parent.g_wifi5g_enable == 1) {
            if (portband.indexOf('dev.wla.9') >= 0) {
                aa += htmlencode(wifinameobj.ssid9);
                if (wifinameobj.ssid9 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.10') >= 0) {
                aa += htmlencode(wifinameobj.ssid10);
                if (wifinameobj.ssid10 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.11') >= 0) {
                aa += htmlencode(wifinameobj.ssid11);
                if (wifinameobj.ssid11 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.12') >= 0) {
                aa += htmlencode(wifinameobj.ssid12);
                if (wifinameobj.ssid12 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.13') >= 0) {
                aa += htmlencode(wifinameobj.ssid13);
                if (wifinameobj.ssid13 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.14') >= 0) {
                aa += htmlencode(wifinameobj.ssid14);
                if (wifinameobj.ssid14 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.15') >= 0) {
                aa += htmlencode(wifinameobj.ssid15);
                if (wifinameobj.ssid15 != "") {
                    aa += ",";
                }
            }
            if (portband.indexOf('dev.wla.16') >= 0) {
                aa += htmlencode(wifinameobj.ssid16);
                if (wifinameobj.ssid16 != "") {
                    aa += ",";
                }
            }
        }
    }
    return aa;
}

function IPModevalue(Mode)
{
    var value = "";

    if (Mode == 1)
    {
        value="IPv4";
    }
    else if (Mode == 2)
    {
        value="IPv6";
    }
    else if (Mode == 3)
    {
        value="IPv4&IPv6";
    }
    return value;
}



