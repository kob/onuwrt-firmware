var sessionidstr = "";
var all_wan_info = '';
var selectwan = '';

var splitchar = '_';

var bindListLanHead = "dev.eth.";
var bindListWifiHead = "dev.wla.";

var v4V6ModeAarry = new Array('1', '2', '3');
var ipv4ModeHTML = "<option value='1'>IPv4</option>";
var ipv6ModeHTML = "<option value='2'>IPv6</option>";
var ipv4AndIPv6ModeHTML = "<option value='1'>IPv4</option><option value='2'>IPv6</option><option value='3'>IPv4&IPv6</option>";

var serviceModesArray = new Array('TR069', 'VOIP', 'INTERNET', 'OTHER', "SPECIAL_SERVICE_1", "SPECIAL_SERVICE_2", "SPECIAL_SERVICE_3", "SPECIAL_SERVICE_4"); //1 2 4 8 16 32 64 128
//var serviceModesArray = new Array('TR069', 'VOIP', 'INTERNET', 'OTHER'); //1 2 4 8

var routeServiceListHTML = "<option value='4'>上网</option><option value='1'>管理</option><option value='2'>语音</option><option value='6'>上网+语音</option><option value='5'>上网+管理</option><option value='3'>语音+管理</option><option value='7'>上网+语音+管理</option><option value='8'>其它</option>";//路由模式是否需要其它？

routeServiceListHTML += "<option value='16'>SPECIAL_SERVICE_1</option>";
routeServiceListHTML += "<option value='32'>SPECIAL_SERVICE_2</option>";
routeServiceListHTML += "<option value='64'>SPECIAL_SERVICE_3</option>";
routeServiceListHTML += "<option value='128'>SPECIAL_SERVICE_4</option>";


var bridgeServiceListHTML = "<option value='4'>上网</option><option value='8'>其它</option>";

var connectModeAarry = new Array('route', 'bridge');
var ipoeConnectModeHTML = "<option value='route'>路由</option>";
var pppoeConnectModeHTML = "<option value='route'>路由</option><option value='bridge'>桥接</option>";

//IPoE和PPPoE下的ipv4 address的值无重叠部分，所以不加
var addressTypeArray = new Array('DHCP', 'Static', 'PPPoE');
var ipoeIPv4AddressHTML = "<option value='DHCP'>DHCP</option><option value='Static'>Static</option>";
var pppoeIPv4AddressHTML = "<option value='PPPOE'>PPPoE</option>";

var ipv6AddressArray = new Array('AutoConfigured', 'DHCPv6', 'Static', 'None');
var ipoeIPv6AddressHTML = "<option value='AutoConfigured'>AutoConfigured</option><option value='DHCPv6'>DHCPv6</option><option value='Static'>Static</option><option value='None'>None</option>";
var pppoeIPv6AddressHTML = "<option value='AutoConfigured'>AutoConfigured</option><option value='DHCPv6'>DHCPv6</option><option value='None'>None</option>";
var ipoeIPv6AddressHTML_Sichuan = "<option value='AutoConfigured'>自动配置</option><option value='Static'>静态配置</option><option value='None'>无</option>";
var pppoeIPv6AddressHTML_Sichuan = "<option value='AutoConfigured'>自动配置</option><option value='None'>无</option>";



var ipv6PrefixTypeArray = new Array('PrefixDelegation', 'Static', 'PPPOE', 'None');
var ipoeIPv6PrefixTypeHTML = "<option value='PrefixDelegation'>PrefixDelegation</option><option value='Static'>Static</option><option value='None'>None</option>";
var pppoeIPv6PrefixTypeHTML = "<option value='PrefixDelegation'>PrefixDelegation</option><option value='PPPOE'>PPPoE</option><option value='None'>None</option>";
var ipoeIPv6PrefixTypeHTML_Sichuan = "<option value='PrefixDelegation'>DHCPV6-PD</option><option value='Static'>Static</option><option value='None'>None</option>";
var pppoeIPv6PrefixTypeHTML_Sichuan = "<option value='PrefixDelegation'>DHCPV6-PD</option><option value='PPPOE'>PPPoE</option><option value='None'>None</option>";

var lanPortsHTML = "<span id='LAN1enable' class='lanport'><input type='checkbox' name='portbind' value='eth0' id='Wan_Port_checkbox1'><span type='text' id='lantext1'></span></span>";
lanPortsHTML += "<span id='LAN2enable' class='lanport'><input type='checkbox' name='portbind' value='eth1' id='Wan_Port_checkbox2'><span type='text' id='lantext2'></span></span>";
lanPortsHTML += "<span id='LAN3enable' class='lanport'><input type='checkbox' name='portbind' value='eth2' id='Wan_Port_checkbox3'><span type='text' id='lantext3'></span></span>";
lanPortsHTML += "<span id='LAN4enable' class='lanport'><input type='checkbox' name='portbind' value='eth3' id='Wan_Port_checkbox4'><span type='text' id='lantext4'></span></span>";


var portbind_num;
var lanportbind_num;
var wifiportbind_num;
var garea_code;
var wifi_5g_enable;

var tr69_wan_modify_enable = 1; //default 


var gvlanbindData;
var lanportbindarr = new Array('dev.eth.1', 'dev.eth.2', 'dev.eth.3', 'dev.eth.4');
var wlanportbindarr = new Array('dev.wla.1', 'dev.wla.2', 'dev.wla.3', 'dev.wla.4', 'dev.wla.5', 'dev.wla.6', 'dev.wla.7', 'dev.wla.8', 'dev.wla.9', 'dev.wla.10', 'dev.wla.11', 'dev.wla.12', 'dev.wla.13', 'dev.wla.14', 'dev.wla.15', 'dev.wla.16');

var g_customized_coloud_vr = 0;
var g_customized_ty4 = 0;
var port_rate_array = parent.g_port_rate_array;

var mmstrchange;
var mmstrchange_o60;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    customPasswordInit();
    initValidate();
    constructlanPortHtml();
    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
    });

    XHR.get("get_web_customised", null, function (getdata) {
        if (getdata.customized_cloud_vr != undefined) {
            g_customized_coloud_vr = getdata.customized_cloud_vr;
            if (g_customized_coloud_vr == "1") {
                serviceModesArray.push("SPECIAL_SERVICE_VR");
                routeServiceListHTML += "<option value='256'>SPECIAL_SERVICE_VR</option>";
            }
        }
        if (getdata.customized_ty4 != undefined) {
            g_customized_ty4 = getdata.customized_ty4;
        }
    });

    if (garea_code == "Sichuan") {
        $("#WanMTU_text").attr("disabled", true);
    }

    if (garea_code == "Gansu") {
        $("#ppp_pwd_show").show();
    }

    $("#WanConnectName_select").bind("change", function () {
        selectWanChange();
        checkWanConnectModeAh();
        WanConnectAddressHTML();
    });

    if(garea_code == "Guangdong")
    {
        serviceModesArray.push("CLOUDLAN");
        bridgeServiceListHTML += "<option value='512'>CLOUDLAN</option>";
    }

    $("#WanAddress_select").bind("change", function () {
        initIPorPPPInnerHTML();
        initServiceList();
        checkWanConnectModeAh();
        if ($("#WanConnectName_select").val().indexOf("3_Other_") >= 0 && garea_code == "Hunan")
        {
            $("#WanServiceList_select").val("8");
        } 
    });

    $("#WanConnectMode_select").bind("change", function () {
        WanConnectAddressHTML();
        initServiceList();
        checkWanConnectModeAh();
        if ($("#WanConnectName_select").val().indexOf("3_Other_") >= 0 && garea_code == "Hunan")
        {
            $("#WanServiceList_select").val("8");
        }

        if(parent.gateway_type == "fttr_sub")
        {
            route_mix_hide_noval();
        }

    });

    $("#WanServiceList_select").bind("change", function () {
        //fttr子网关要求other业务类型的wan，去掉子路由选项
        if(parent.gateway_type == "fttr_sub")
        {
            route_mix_hide();
        }
    
        if (garea_code == "Anhui" && parent.g_pol_flag == 0 && $("#WanServiceList_select").val() == "4") {
            $("#WanConnectMode_select").val("route");
        }
        secServiceList();
        checkWanConnectModeAh();
        WanConnectAddressHTML();
    });

    $("select").bind("change", function () {
        checkShowHideElement();
    });

    $("input:checkbox").bind("click", function () {
        checkShowHideElement();
    });

    //隐藏错误提示
    $(".main_item_error_hint").each(function (i) {
        $(this).hide();
    });

    //Construct  Wifi Port Html
    if (gDebug) {
        getDataByAjax("../fake/vlanbind", constructWifiPortHtml);
    } else {
        XHR.get("vlanbind", null, constructWifiPortHtml);
    }

    portbind_num = $("input[name='portbind']").length;
    lanportbind_num = $(".lanport").length;
    wifiportbind_num = $(".wifiport").length;

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/wan_info", initPage);
    }
    else {
        XHR.get("get_allwan_info", null, initPage);
    }

    checkWanConnectModeAh();

    if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main" && parent.area_code == "Hubei" && parent.g_ac_flag == 0 && parent.g_ModelName != "AN4473-G" && parent.g_ModelName != "AN4473-U") {
        if (localStorage.getItem("uplinkMode") != null) {
            $("#UplinkMode_select").val(localStorage.getItem("uplinkMode"));
        }
        $(".UplinkMode").show();
    }

});

function checkWanConnectModeAh() {
    if (garea_code == "Anhui" && $("#WanAddress_select").val() == "PPPoE"
        && $("#WanConnectMode_select").val() == "route" && $("#WanServiceList_select").val() == '4') {
        if (parent.g_pol_flag == 1) {
            $("#WanConnectMode_select").attr("disabled", false);
        } else {
            $("#WanConnectMode_select").attr("disabled", true);
        }
    }
    else {
        $("#WanConnectMode_select").attr("disabled", false);
    }
    
    if(garea_code == "Guangdong" && $("#WanAddress_select").val() == "PPPoE")
    {
        $("#WanServiceList_select option").each(function(){
            if ( $(this).val() == "512" )
            {
                $(this).remove();
            }
            
        });
    }
    
    if(garea_code == "Guangdong")
    {
        cloud_hide();
    }
    
}

function initValidate() {
    $("#broadband_form").validate({
        debug: true,
        rules: {
            "WanMTU_text": { required: true, range_int: [0, 1540] },
            "WanVlanID_text": { required: true, range_int: [0, 4095] },
            "WanUserName_text": { required: true, maxlength: 63 },
            "POED": { required: true, maxpasslength: 63 },
            "OPTION60_Password": { maxpasslength: 64 },
            "idleDisconnectTime_text": { required: true, range_int: [0, 65535] },
            "WanMAXUser_text": { required: true, range_int: [0, 65535] },
            "ipforward_text": { maxlength: 8192 },
            "WanIPv4Address_text": { required: true, ipv4: true },
            "WanSubmask_text": { required: true, subnetMask: true },
            "WanGateway_text": { required: true, ipv4: true },
            "WanPri_DNS_text": { required: true, ipv4: true },
            "WanSec_DNS_text": { ipv4: true },
            "WanIPv6Address_Pre_text": { required: true, ipv6PrefixMask: [0, 64] },
            "WanIPv6Address_text": { required: true, ipv6OrMask: true },
            "WanIPv6_Gateway_text": { required: true, ipv6: true },
            "WanIPv6Pri_DNS_text": { required: true, ipv6: true },
            "WanIPv6Sec_DNS_text": { ipv6: true },
            "Multicast_text": { required: true, range_int: [-1, 4095] },
            "option60_valuemode": { required: true, range_int: [0, 2] },
            "option60_type": { required: true, range_int: [1, 255] },
            "aftr_text": { required: true }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate broadband ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate broadband failed.....");
            return false;
        }
    });
}

//Construct  LAN Port Html
function constructlanPortHtml()
{
    var i = 0;
    var dynamicHTML = '';
    for (i=0; i< parent.g_lan_port_num; i++)
    {
        var idx = i+1;
        dynamicHTML += "<span id='LAN"+idx+"enable' class='lanport'><input type='checkbox' name='portbind' value='eth"+i+"' id='Wan_Port_checkbox"+idx+"'><span type='text' id='lantext"+idx+"'></span></span>";
    }

    if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main") 
    {
        var idx = parent.g_lan_port_num + 1;
        dynamicHTML += "<span id='LAN"+idx+"enable' class='lanport'><input type='checkbox' name='portbind' value='eth"+(idx-1)+"' id='Wan_Port_checkbox"+idx+"'><span type='text' id='lantext"+idx+"'>下联PON口</span></span>";
    }
    $("#lan_ports_div").html(dynamicHTML);
}

//Construct  Wifi Port Html
function constructWifiPortHtml(data) {
    gvlanbindData = data;
    sessionidstr = data.sessionid;
    if (data.success != 'true') {
        console.log("get wifi port bind failed!");
        return false;
    }

    if (data.wifi_5g_enable != undefined) {
        wifi_5g_enable = data.wifi_5g_enable;
    }

    gWifiData = data;

    //wifi port
    var i = 0;
    //var index2g = 0;
    //var index5g = 0;
    var wifinum = 0;
    var dynamicHTML = '';
    //var dynamicHTML5g = '';
    for (i = 0; i < 16; i++) {
        var singlewlanvlanbind = data.wlanVlanBindList[i];
        if (garea_code == "Ningxia")
        {
            if (wifi_5g_enable != 0) {
                wifinum++;
                dynamicHTML += '<span class="wifiport"><input type="checkbox" name="portbind" value="'+ i +'" id="Wan_SSID_checkbox' + (i + 1);
                if (i < 8){
                    dynamicHTML += '">2.4G-' + eval(i+1);
                } else {
                    dynamicHTML += '">5G-' + eval(i-8+1);
                }
                dynamicHTML += '</span>';
                if (i == 7){
                    dynamicHTML += '</br>';
                }
            } else {
                if (i >= 8){
                    break;
                }
                wifinum++;
                dynamicHTML += '<span class="wifiport"><input type="checkbox" name="portbind" value="'+ i +'" id="Wan_SSID_checkbox' + (i + 1) + '">2.4G-' + eval(i + 1) + '</span>';
            }
        }
        else
        {
            if (eval("singlewlanvlanbind.ssid" + eval(i + 1)) == 1)//wifi 实例存在
            {
                wifinum++;
                if (wifi_5g_enable != 0) {
                    dynamicHTML += '<span class="wifiport"><input type="checkbox" name="portbind" value="' + i + '" id="Wan_SSID_checkbox' + (i + 1) + '">SSID-' + eval(i + 1) + '(' + eval("singlewlanvlanbind.SSIDAlias" + eval(i + 1)) + ')' + '</span>';
                }
                else if (wifi_5g_enable == 0 && eval("singlewlanvlanbind.SSIDAlias" + eval(i + 1)).indexOf("5G") < 0) {
                    dynamicHTML += '<span class="wifiport"><input type="checkbox" name="portbind" value="' + i + '" id="Wan_SSID_checkbox' + (i + 1) + '">SSID-' + eval(i + 1) + '(' + eval("singlewlanvlanbind.SSIDAlias" + eval(i + 1)) + ')' + '</span>';
                }
            }
        }
        continue;
    }
    $("#wifi_div").html(dynamicHTML);
    if (wifinum <= 4) {
        document.getElementById('wifi_ports_div2').style.height = 0 + 'px';
    }
    else if (wifinum <= 8) {
        document.getElementById('wifi_ports_div2').style.height = 50 + 'px';
    }
    else if (wifinum <= 12) {
        document.getElementById('wifi_ports_div2').style.height = 100 + 'px';
    }
    else {
        document.getElementById('wifi_ports_div2').style.height = 150 + 'px';
    }
    //$("#5g_wifi_div").html(dynamicHTML5g);

}

function checkShowHideElement() {
    var selectListValue = $("#WanServiceList_select").val();
    if (($("#WanConnectMode_select").val() == connectModeAarry[0] || $("#WanConnectMode_select").val() == "route_mix")
        && ($("#WanIP_Mode_select").val() == v4V6ModeAarry[0] || $("#WanIP_Mode_select").val() == v4V6ModeAarry[2])
        && (4 == (4 & selectListValue) || 8 == selectListValue || selectListValue >= 16)) {
        $("#NAT_Setting").show();
    }
    else {
        $("#NAT_Setting").hide();
    }

    if (g_customized_coloud_vr == "1") {
        if (($("#WanConnectMode_select").val() == connectModeAarry[0] || $("#WanConnectMode_select").val() == "route_mix")
            && ($("#WanIP_Mode_select").val() == v4V6ModeAarry[1] || $("#WanIP_Mode_select").val() == v4V6ModeAarry[2])) {
            $("#IPv6_NAT_Setting").show();
        }
        else {
            $("#IPv6_NAT_Setting").hide();
        }
    }

    if ($("#WanVlan_Enable").attr('checked')) {
        $("#VLAN_Setting").show();
    }
    else {
        $("#VLAN_Setting").hide();
    }

    if ($("#option60_enable").attr('checked')) {
        $("#option60_valuemode_div").show();
        $("#option60_type_div").show();
    }
    else {
        $("#option60_valuemode_div").hide();
        $("#option60_type_div").hide();
    }
    if ($("#WanAddress_select").val() == "PPPoE" && $("#WanConnectMode_select").val() == "route") {
        $("#Address_PPPoE_Setting").show();
        if ($("#dialMode_select").val() == 'OnDemand') {
            $("#idleDisconnectTime_Setting").show();
        }
        else {
            $("#idleDisconnectTime_Setting").hide();
        }
    }
    else {
        $("#Address_PPPoE_Setting").hide();
    }

    //仅在pppoe模式下显示
    // if ( $("#WanAddress_select").val() == "PPPoE")
    // {
        // $("#CloudCPE_Setting").show();
    // }
    // else
    // {
        // $("#CloudCPE_Setting").hide();
    // }

    //天翼网关/主网关，pppoe internet bridge模式下显示
    if ($("#WanAddress_select").val() == "PPPoE" && 4 == (4 & $("#WanServiceList_select").val()) && $("#WanConnectMode_select").val() == 'bridge' && parent.gateway_type != "fttr_sub")
    {
        $("#CloudCPE_Setting").show();
    }
    else
    {
        $("#CloudCPE_Setting").hide();
    }

    if ($("#WanConnectMode_select").val() == 'route' || $("#WanConnectMode_select").val() == 'route_mix') {
        if ($("#WanIP_Mode_select").val() == '1') //ipv4
        {
            $("#IPv4_Settings").show();
            $("#IPv6_Settings").hide();
        }
        else if ($("#WanIP_Mode_select").val() == '2') //ipv6
        {
            $("#IPv4_Settings").hide();
            $("#IPv6_Settings").show();
        }
        else {
            $("#IPv4_Settings").show();
            $("#IPv6_Settings").show();
        }
    }
    else {
        $("#IPv4_Settings").hide();
        $("#IPv6_Settings").hide();
    }

    if ($("#WanIPv4Address_select").val() == 'Static') {
        $("#IPv4_Address_Static_Settings").show();
    }
    else {
        $("#IPv4_Address_Static_Settings").hide();
    }

    if ($("#WanPrefix_checkbox").attr('checked')) {
        $("#IPv6_Address_Prefix_Type_Tr").show();
    }
    else {
        $("#IPv6_Address_Prefix_Type_Tr").hide();
    }

    if ($("#WanPrefix_checkbox").attr('checked') && $("#WanPrefix_select").val() == 'Static') {
        $("#IPv6_Address_Prefix_Tr").show();
    }
    else {
        $("#IPv6_Address_Prefix_Tr").hide();
    }

    if ($("#WanIPv6Address_select").val() == 'Static') {
        $("#IPv6_Address_Static_Settings").show();
    }
    else {
        $("#IPv6_Address_Static_Settings").hide();
    }

    if ($("#WanServiceList_select").val() == '1' || $("#WanServiceList_select").val() == '2' || $("#WanServiceList_select").val() == '3') {
        // $("#lan_ports").hide();
        // $("#wifi_ports").hide();
        $("#port_div").hide();
    }
    else {
        // $("#lan_ports").show();
        // $("#wifi_ports").show();
        $("#port_div").show();
    }

    if ($("#WanDslite_checkbox").attr('checked')) {
        $("#aftr_check_div").show();
    }
    else {
        $("#aftr_check_div").hide();
    }

    if ($("#WanDslite_checkbox").attr('checked') && $("#aftr_checkbox").attr('checked')) {
        $("#aftr_value_div").show();
    }
    else {
        $("#aftr_value_div").hide();
    }

    // 包含Internet且IP模式为IPv6的连接才能配置DS-Lite信息
    if (4 == (4 & $("#WanServiceList_select").val())
        && $("#WanIP_Mode_select").val() == v4V6ModeAarry[1]) {
        $("#IPv6_Dslite_Settingstotal").show();
    }
    else {
        $("#IPv6_Dslite_Settingstotal").hide();
    }

    if ($("#WanConnectName_select").val() == '0')//新建
    {
        $("#delete_button").hide();
    }
    else {
        $("#delete_button").show();
    }

    if (all_wan_info.wifi_device != 0) {
        $(".wifi_ports").show();
        /*    if ( all_wan_info.wifi_5g_enable == 1 )
            {
                $("#wifi_ports_div2").show();
            }
            else
            {
                $("#wifi_ports_div2").hide();
            }*/
        $(".wifiport").hide();
        if (garea_code == "Ningxia") {
            for (i = 0; i < 16; i++) {
                $(".wifiport:eq(" + i + ")").show();
            }
        } else {
            for (i = 0; i < all_wan_info.wifi_port_num; i++) {
                $(".wifiport:eq(" + i + ")").show();
            }
        }
    }
    else {
        $(".wifi_ports").hide();
    }

    if (($("#WanConnectMode_select").val() == "route" || $("#WanConnectMode_select").val() == 'route_mix')
    && $("#WanAddress_select").val() == "IPoE") {
        $("#option60_div").show();
    }
    else {
        $("#option60_div").hide();
    }

    //江苏要求显示IPTV鉴权账号密码
    if((garea_code == "Jiangsu" || garea_code == "Chongqing" || garea_code == "Hunan")
       && ($("#WanConnectMode_select").val() == "route" || $("#WanConnectMode_select").val() == 'route_mix')
       && $("#WanAddress_select").val() == "IPoE"
       && selectListValue == 8)
    {
        $("#option60_acc_pwd_div").show();
    }
    else
    {
        $("#option60_acc_pwd_div").hide();
    }

    enableMulticast();
    
    var addressType =  $("#WanAddress_select").val();
    var connectionType = $("#WanConnectMode_select").val();
    if(g_customized_ty4 == "1")
    {
        if (addressType == 'PPPoE' && connectionType == 'route' && 4 == (4 & $("#WanServiceList_select").val()))
        {
            document.getElementById('pppToBridgeId').style.display = '';
        }
        else
        {
            document.getElementById('pppToBridgeId').style.display = 'none';
        }
    }
    else
    {
        //pppoe passthrough功能目前沟通3.0暂时不需要支持，单独开关隔开，后续如果要支持，需要确认是否还是只有浙江和江苏才需要支持
        if (addressType == 'PPPoE' && connectionType == 'route' && 4 == (4 & $("#WanServiceList_select").val()) && (garea_code == 'Zhejiang' || garea_code == 'Jiangsu'))
        {
            document.getElementById('pppToBridgeId').style.display = '';
        }
        else
        {
            document.getElementById('pppToBridgeId').style.display = 'none';
        }
    }
    
}

function initPage(getdata) {
    // 清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });
    document.documentElement.scrollTop = 0;
    getdata = JSON.parse(JSON.stringify(getdata).replace(/_point_/g, "."));
    if (getdata == null) {
        return;
    }
    all_wan_info = '';
    // selectwan = '';
    if (getdata != null) {
        all_wan_info = getdata;
        if (getdata.tr69wan_modify != undefined) {
            tr69_wan_modify_enable = getdata.tr69wan_modify;
        }
    }

    //初始化wan连接名称
    initConnectName();
    //初始化IP模式
    initIpProtocol();
    //根据封装类型初始化配置项的内容
    initIPorPPPInnerHTML();
    //根据连接模式初始化业务类型列表
    initServiceList();
    
    if (garea_code != "Gansu") {
        mmstrchange = new fhHidePassword('POED', "");
    }
    
    mmstrchange_o60 = new fhHidePassword('OPTION60_Password', "");

    selectWanChange();
    
    if (parent.g_wifi_enable == 1)
    {
        checkWifiEnable();
    }

    $("#lantext1").html(port_rate_array[0]);
    $("#lantext2").html("iTV");

    if ((getdata.areacode == "Anhui" && !(parent.g_cpu_type.toUpperCase().indexOf('HI') >= 0 || parent.g_linux_606 == 1)) 
        || getdata.areacode == "Shandong") {
        $("#lantext3").html("iTV");
    } else {
        $("#lantext3").html(port_rate_array[2]);
    }
    $("#lantext4").html(port_rate_array[3]);
    
    if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main" && parent.g_lan_port_num > 4) {
        if (parent.g_ModelName == "AN4473-G") {
            $("#lantext5").html("2.5GE口");
        } else if (parent.g_ModelName == "AN4473-U") {
            $("#lantext5").html("XGE口");
        }
    }

    showOrHideLoadingWindowFromIframe('hide');

    // 四川显示使能wan
    if (getdata.areacode == "Sichuan") {
        $("#Enabling_Enable").show();
    }

    if(garea_code == "Guangdong")
    {
        cloud_hide();
    }

    WanConnectAddressHTML();

    //    if(getdata.areacode == "Fujian" || g_customized_ty4 == 1)
    // {
    //      $("#multicast_upstream_table").show();
    // }
    //    if (getdata.areacode == "Fujian")
    //    {
    //        $("#ipforward_list_text").show();
    //    }
}

function checkWifiEnable() {
    for (var i = 1; i <= 16; i++) {
        var singlewlanvlanbind = gWifiData.wlanVlanBindList[i - 1];
        if (eval("singlewlanvlanbind.ssid" + i) == 1)//wifi 实例存在
        {      
            if (eval("all_wan_info.wifi_obj_enable") != undefined && eval("all_wan_info.wifi_obj_enable.ConfigActive" + i) != undefined && eval("all_wan_info.wifi_obj_enable.ConfigActive" + i) == 0) {
                $("#Wan_SSID_checkbox" + i).attr("disabled", true);
            }
        }
        else
        {
            if (garea_code == "Ningxia") {
                $("#Wan_SSID_checkbox" + i).attr("disabled", true);
            }
        }

        continue;
    }

    //ssid16 作为backhaul灰显
    $("#Wan_SSID_checkbox16").attr("disabled", true);
}

function selectWanChange() {
    $(".main_item_error_hint").each(function (i) {
        //$(this).hide();
        $("#broadband_form").validate().resetForm();
    });

    selectwan = $("#WanConnectName_select").val();
    if (selectwan == 0)//新增WAN连接
    {
        loadNewWan();
    }
    else {
        var select_wan_info = getSingleWanInfo(selectwan);
        //alert(select_wan_info);
        if (select_wan_info != '') {
            loadSpecifiedWan(select_wan_info);
        }
    }

    checkShowHideElement();
}

function getSingleWanInfo(selectwan) {
    var select_wan_index = selectwan.split(splitchar)[0];
    var select_wan_session_index = selectwan.split(splitchar)[1];
    var select_iporppp = selectwan.split(splitchar)[2];
    //alert(selectwan);
    var wan_num = all_wan_info.wan.length;
    //alert(wan_num);
    var select_wan_info = '';

    if (wan_num > 0) {
        for (i = 0; i < wan_num; i++) {
            var single_wan = all_wan_info.wan[i];
            if (single_wan.wan_index == select_wan_index
                && single_wan.wan_session_index == select_wan_session_index
                && single_wan.iporppp == select_iporppp) {
                select_wan_info = single_wan;
                break;
            }
        }
    }

    return select_wan_info;
}


//加载新增WAN连接的参数
function loadNewWan() {
    $("#WanAddress_select").val("IPoE");//封装类型默认选择IPoE
    initIPorPPPInnerHTML();

    $("#WanConnectMode_select").val(connectModeAarry[0]);//连接模式默认选择路由
    initServiceList();

    $("#WanServiceList_select").val(4); //业务类型默认选择上网

    //v4V6ModeAarry is "1_2_3";
    if (garea_code == 'Gansu' || garea_code == "Fujian") {
        $("#WanIP_Mode_select").val(v4V6ModeAarry[2]);//Gansu IP模式默认选择IPv4+IPv6
    }
    else {
        $("#WanIP_Mode_select").val(v4V6ModeAarry[0]);//IP模式默认选择IPv4
    }


    /*if(garea_code == 'Sichuan')
    {
        $("#dialMode_select").val('OnDemand');
    }
    else
    {
        $("#dialMode_select").val('AlwaysOn');
    }*/
    //alert(garea_code);
    if (garea_code == "Sichuan") {
        $("#WanMTU_text").val('1492');
        $("#WanMTU_text").attr("disabled", true);
    }
    else {
        $("#WanMTU_text").val('1500'); //默认MTU为1500
    }

    $("#Multicast_text").val('-1');

    //默认使能NAT
    $("#NAT_Enable").prop("checked", true);

    if (g_customized_coloud_vr == "1") {
        $("#IPv6_NAT_Enable").prop("checked", false);
    }

    //默认禁用VLAN
    $("#WanVlan_Enable").prop("checked", false);
    $("#WanVlanID_text").val('');

    //默认启用DHCP
    $("#wan_DHCP_enable").prop("checked", true);

    $("#Wan_802_1_P_select").val('0');

    $("#OPTION60_Account").val("");
    mmstrchange_o60 = new fhHidePassword('OPTION60_Password', "");

    $("#option60_enable").prop("checked", false);
    $("#option60_valuemode").val("");
    $("#option60_type").val("");

    unCheckAllBindPorts();//去除所有端口绑定

    // IPv4信息
    // addressTypeArray is ('DHCP', 'Static', 'PPPoE')
    $("#WanIPv4Address_select").val(addressTypeArray[0]);//默认选择DHCP
    clearIpv4StaticIpInfo();
    clearPPPoEInfo();

    // IPv6信息
    if (garea_code == 'Gansu' || garea_code == "Fujian") {
        $("#WanPrefix_checkbox").prop("checked", true); //甘肃v6时默认获取前缀
    }
    else {
        $("#WanPrefix_checkbox").prop("checked", false); //默认不获取前缀
    }
    // ipv6PrefixTypeArray is ('PrefixDelegation', 'Static', 'PPPoE', 'None');
    $("#WanIPv6Address_Pre_text").val(ipv6PrefixTypeArray[0]);
    $("#WanIPv6Address_Pre_text").val('');
    //ipv6DNS配置暂缺
    if (garea_code == 'Zhejiang' || garea_code == 'Gansu' || garea_code == "Fujian") {
        $("#WanIPv6Address_select").val(ipv6AddressArray[0]);
    }
    else {
        $("#WanIPv6Address_select").val(ipv6AddressArray[1]);
    }

    clearIpv6StaticIpInfo();
    $("#WanDslite_checkbox").prop("checked", false);
    $("#aftr_checkbox").prop("checked", false);
    $("#aftr_text").val('');

    //tr069 wan不能修改，part 2
    $("#save_button, #delete_button").removeAttr("disabled");
    $("#save_button, #delete_button").removeClass("input_button_disabled");
    $("#tr69_wan_hint").hide();
    $("#vr_wan_hint").hide();

    // 新建wan 默认使能
    $("#Enable").prop("checked", true);

    // 新建wan 组播上行通道默认不开启
    $("#multicast_upstream_Enable").prop("checked", false);

    $("#ipforward_text").val("");
    $("#MAC_list_text").hide();

    if (garea_code == "Shanghai" || garea_code == "Trunk" || garea_code == "trunk")
    {
        $("#CloudCPE_Enable").prop("checked", true);// 新建wan 云网模式默认开启
    }
    else
    {
        $("#CloudCPE_Enable").prop("checked", false);// 新建wan 云网模式默认不开启
    }
    
    if (garea_code == "Hunan")
    {
        $("#WanAddress_select, #WanServiceList_select, #WanVlan_Enable, #WanVlanID_text, #delete_button").removeAttr("disabled");
    }
}

function setCheck(ajaxObject, ischecked) {
    if (ajaxObject) {
        if (ischecked == 1 || ischecked == '1' || true == ischecked || ischecked == 'Enable' || ischecked == 'Enabled') {
            ajaxObject.attr('checked', true);
        }
        else {
            ajaxObject.attr('checked', false);
        }
    }
}

function loadSpecifiedWan(select_wan_info) {
    //alert(select_wan_info.iporppp);
    if (select_wan_info.iporppp == '1') //1:ipoe  2:pppoe
    {
        if (!$("#WanAddress_select").has('option[value="IPoE"]').length) {
            $("#WanAddress_select").append('<option value="IPoE">IPoE</option>');
        }
        $("#WanAddress_select").val("IPoE");
    }
    else 
    {
        if (!$("#WanAddress_select").has('option[value="PPPoE"]').length) {
            $("#WanAddress_select").append('<option value="PPPoE">PPPoE</option>');
        }
        $("#WanAddress_select").val("PPPoE");
    }
    
    //这种直接赋值的无法触发select的change事件，需要手动调用
    initIPorPPPInnerHTML();
    
    if (select_wan_info.ConnectionType == "IP_Routed" || select_wan_info.ConnectionType == "PPPoE_Routed") 
    {
        if (!$("#WanConnectMode_select").has('option[value="route"]').length) {
            $("#WanConnectMode_select").append('<option value="route">路由</option>');
        }
        
        $("#WanConnectMode_select").val(connectModeAarry[0]);
    }
    else if (select_wan_info.ConnectionType == "IP_Mix")
    {
        if (!$("#WanConnectMode_select").has('option[value="route_mix"]').length 
        && $("#WanAddress_select").val() == "IPoE" && parent.gateway_type == "fttr_sub") {
            $("#WanConnectMode_select").append('<option value="route_mix">子路由</option>');
        }
        $("#WanConnectMode_select").val("route_mix");
    }
    else
    {
        if (!$("#WanConnectMode_select").has('option[value="bridge"]').length 
        && (($("#WanAddress_select").val() == "IPoE" && (garea_code == "Shandong" || garea_code == "Guangdong")) || $("#WanAddress_select").val() != "IPoE"))
        {
            $("#WanConnectMode_select").append('<option value="bridge">桥接</option>');
        }
        $("#WanConnectMode_select").val(connectModeAarry[1]);
    }

    initServiceList();

    var selectListValue = 0;
    var isTr69Wan = 0;

    var isVrWan = 0;
    //serviceModesArray is ('TR069', 'VOIP', 'INTERNET', 'OTHER');
    for (var i = 0; i < serviceModesArray.length; i++) {
        if (select_wan_info.ServiceList.toUpperCase().indexOf(serviceModesArray[i].toUpperCase()) >= 0) {
            selectListValue += Math.pow(2, i);
            if (i == 0) {
                isTr69Wan = 1;
            }
            if (i == 8) {
                isVrWan = 1;
            }
        }
    }
    //fiberlog('selectListValue is ' + selectListValue);
    $("#WanServiceList_select").val(selectListValue);

    //fttr子网关要求other业务类型的wan，去掉子路由选项
    if (parent.gateway_type == "fttr_sub")
    {
        route_mix_hide_noval();
    }
    
    displayProxy();

    $("#WanIP_Mode_select").val(select_wan_info.IPMode);

    //ipc和pppc的mtu管理量不同
    // if ( select_wan_info.iporppp == '1' )
    // {
    $("#WanMTU_text").val(select_wan_info.mtu);
    // }
    // else
    // {
    // $("#WanMTU_text").val(select_wan_info.mtu);
    // }

    if (select_wan_info.NATEnabled == '0') {
        $("#NAT_Enable").prop("checked", false);
    }
    else {
        $("#NAT_Enable").prop("checked", true);
    }

    if (g_customized_coloud_vr == "1") {
        if (select_wan_info.NPTv6Enable == '0') {
            $("#IPv6_NAT_Enable").prop("checked", false);
        }
        else {
            $("#IPv6_NAT_Enable").prop("checked", true);
        }
    }

    $("#Multicast_text").val(select_wan_info.MulticastVlan);

    if (select_wan_info.iporppp == '2' && parent.gateway_type != "fttr_sub")
    {
        setCheckbox("CloudCPE_Enable", select_wan_info.CloudCPEEnable);
    }

    if (getOperator() == "CU") {
        if (select_wan_info.VLANEnabled == '1')
            $("#WanVlan_Enable").prop("checked", true);
        else
            $("#WanVlan_Enable").prop("checked", false);
        $("#WanVlanID_text").val(select_wan_info.vlanid);
    }
    else if (getOperator() == "CM") {
        if (select_wan_info.VLANEnabled == '2')
            $("#WanVlan_Enable").prop("checked", true);
        else
            $("#WanVlan_Enable").prop("checked", false);
        $("#WanVlanID_text").val(select_wan_info.vlanid);
    }
    else {
        if (select_wan_info.vlanid == '0') {
            $("#WanVlan_Enable").prop("checked", false);
            $("#WanVlanID_text").val('');
        }
        else {
            $("#WanVlan_Enable").prop("checked", true);
            $("#WanVlanID_text").val(select_wan_info.vlanid);
        }
    }

    if (select_wan_info.wan_DHCP_enable == '1') {
        $("#wan_DHCP_enable").prop("checked", true);
    }
    else {
        $("#wan_DHCP_enable").prop("checked", false);
    }

    if ( garea_code == "Jiangsu" || garea_code == "Chongqing" || garea_code == "Hunan" )
    {
        $("#OPTION60_Account").val(select_wan_info.OPTION60Account);
        if( select_wan_info.OPTION60Password )
        {
            mmstrchange_o60 = new fhHidePassword('OPTION60_Password', select_wan_info.OPTION60Password);
        }
        else
        {
            mmstrchange_o60 = new fhHidePassword('OPTION60_Password', "");
        }
    }

    if (select_wan_info.option60_enable == '1') {
        $("#option60_enable").prop("checked", true);
    }
    else {
        $("#option60_enable").prop("checked", false);
    }
    if (select_wan_info.option60_valuemode) {
        $("#option60_valuemode").val(select_wan_info.option60_valuemode);
    }
    else {
        $("#option60_valuemode").val("0");
    }
    if (select_wan_info.option60_type) {
        $("#option60_type").val(select_wan_info.option60_type);
    }
    else {
        $("#option60_type").val("0");
    }

    $("#Wan_802_1_P_select").val(select_wan_info.p8021);

    var bindlist = select_wan_info.LanInterface;
    //fiberlog('bindlist is ' + bindlist);
    unCheckAllBindPorts();
    if (bindlist != '') {
        var bindlist_array = bindlist.split(',');
        for (var i = 0; i < bindlist_array.length; i++) {
            var singlebind = bindlist_array[i];
            //fiberlog('singlebind is ' + singlebind);
            if (singlebind.indexOf(bindListLanHead) >= 0) {
                var singleport = singlebind.split('.')[2]; //dev.eth.1-4
                var elementIndex = "eth" + eval(singleport - 1);          
                $("input[name='portbind']").each(function (i){
                    if (singlebind.split('.').length == 3 && $(this).val() == elementIndex)
                    {
                        $(this).prop("checked", true);
                    }
                });
            }
            if (singlebind.indexOf(bindListWifiHead) >= 0) {
                var singleport = singlebind.split('.')[2]; //dev.wla.1-4
                var elementIndex = singleport - 1;
                $("input[name='portbind']").each(function (i){
                    if (singlebind.split('.').length == 3 && $(this).val() == elementIndex)
                    {
                        $(this).prop("checked", true);
                    }
                });
            }
        }
    }

    // IPv4信息
    $("#WanIPv4Address_select").val(select_wan_info.AddressingType);
    if (select_wan_info.AddressingType == addressTypeArray[1]) {
        //填充static信息
        $("#WanIPv4Address_text").val(select_wan_info.ExternalIPAddress);
        $("#WanSubmask_text").val(select_wan_info.SubnetMask);
        $("#WanGateway_text").val(select_wan_info.DefaultGateway);
        var dns = select_wan_info.DNSServers;
        if (dns.indexOf(',') >= 0) {
            $("#WanPri_DNS_text").val(dns.split(',')[0]);
            $("#WanSec_DNS_text").val(dns.split(',')[1]);
        }
        else {
            $("#WanPri_DNS_text").val(dns);
            $("#WanSec_DNS_text").val('');
        }
    }
    else {
        clearIpv4StaticIpInfo();
    }
    if (select_wan_info.AddressingType == addressTypeArray[2]) {
        //填充pppoe信息
        $("#WanUserName_text").val(select_wan_info.Username);
        
        if (garea_code == "Gansu")
        {
            $("#POED").val(fhdecrypt(select_wan_info.Password));
        }
        else 
        {
            mmstrchange = new fhHidePassword('POED', select_wan_info.Password);
        }
        
        $("#dialMode_select").val(select_wan_info.ConnectionTrigger);
        $("#idleDisconnectTime_text").val(select_wan_info.IdleDisconnectTime);

        setCheck($("#WanProxyEnable_text"), select_wan_info.pppProxyEnable);
        $("#WanMAXUser_text").val(select_wan_info.pppMAXUser);
        enableProxy();

        setCheck($("#BROADBUND_ppptobridge"), select_wan_info.pppToBridge);
    }
    else {
        clearPPPoEInfo();
    }

    // IPv6信息
    if (select_wan_info.IPv6PrefixDelegationEnabled == '1') {
        $("#WanPrefix_checkbox").prop("checked", true);
        $("#WanPrefix_select").val(select_wan_info.IPv6PrefixOrigin);
        if (select_wan_info.IPv6PrefixOrigin == 'Static') {
            $("#WanIPv6Address_Pre_text").val(select_wan_info.IPv6Prefix);
        }
        else {
            $("#WanIPv6Address_Pre_text").val('');
        }
    }
    else {
        $("#WanPrefix_checkbox").prop("checked", false);
        // ipv6PrefixTypeArray is ('PrefixDelegation', 'Static', 'PPPoE', 'None');
        $("#WanIPv6Address_Pre_text").val(ipv6PrefixTypeArray[0]);
        $("#WanIPv6Address_Pre_text").val('');
    }
    //ipv6DNS配置暂缺
    $("#WanIPv6Address_select").val(select_wan_info.IPv6IPAddressOrigin);
    //fiberlog(select_wan_info.IPv6IPAddressOrigin);
    // ipv6AddressArray is ('AutoConfigured', 'DHCPv6', 'Static', 'None')
    if (select_wan_info.IPv6IPAddressOrigin == ipv6AddressArray[2]) {
        $("#WanIPv6Address_text").val(select_wan_info.IPv6IPAddress);
        $("#WanIPv6_Gateway_text").val(select_wan_info.DefaultIPv6Gateway);
        var dns = select_wan_info.IPv6DNSServers;
        if (dns.indexOf(',') >= 0) {
            $("#WanIPv6Pri_DNS_text").val(dns.split(',')[0]);
            $("#WanIPv6Sec_DNS_text").val(dns.split(',')[1]);
        }
        else {
            $("#WanIPv6Pri_DNS_text").val(dns);
            $("#WanIPv6Sec_DNS_text").val('');
        }
    }
    else {
        clearIpv6StaticIpInfo();
    }
    if (select_wan_info.Dslite_Enable == '1') {
        $("#WanDslite_checkbox").prop("checked", true);
        if (select_wan_info.AftrMode == '1') {
            $("#aftr_checkbox").prop("checked", true);
            $("#aftr_text").val(select_wan_info.Aftr);
        }
        else {
            $("#aftr_checkbox").prop("checked", false);
            $("#aftr_text").val('');
        }
    }
    else {
        $("#WanDslite_checkbox").prop("checked", false);
        $("#aftr_checkbox").prop("checked", false);
        $("#aftr_text").val('');
    }

    //tr069 wan不能修改，part 1
    if (isTr69Wan == 1 && tr69_wan_modify_enable == 0 && !(parent.gateway_type == "fttr_sub" && garea_code != "Yunnan")) {
        $("#save_button, #delete_button").attr("disabled", "disabled");
        $("#save_button, #delete_button").addClass("input_button_disabled");
        $("#tr69_wan_hint").show();
        $("#vr_wan_hint").hide();
    }
    else {
        $("#tr69_wan_hint").hide();
        //trunk下 vr wan不能删除和修改
        //if(isVrWan == 1 && garea_code == "Trunk")
        if (isVrWan == 1) {
            $("#save_button, #delete_button").attr("disabled", "disabled");
            $("#save_button, #delete_button").addClass("input_button_disabled");
            $("#vr_wan_hint").show();
        }
        else {
            $("#save_button, #delete_button").removeAttr("disabled");
            $("#save_button, #delete_button").removeClass("input_button_disabled");
            $("#vr_wan_hint").hide();
        }
    }

    // 使能开关
    if (select_wan_info.Enable == '1') {
        $("#Enable").prop("checked", true);
    }
    else {
        $("#Enable").prop("checked", false);
    }

    // 使能开关
    if (select_wan_info.multi_upstream_enable == '1') {
        $("#multicast_upstream_Enable").prop("checked", true);
    }
    else {
        $("#multicast_upstream_Enable").prop("checked", false);
    }


    $("#ipforward_text").val(select_wan_info.IPForwardList);

    if (garea_code == "Chongqing")
    {
        $("#MACforward_text").val(select_wan_info.MACForwardList);
    }

    if (garea_code == "Hunan")
    {
        if (select_wan_info.Name.indexOf("1_TR069_R_VID_46") >= 0 || select_wan_info.Name.indexOf("2_INTERNET_") >= 0
        || select_wan_info.Name.indexOf("4_VOICE_R_VID_43") >= 0)
        {
            $("#WanAddress_select, #WanServiceList_select, #WanVlan_Enable, #WanVlanID_text, #delete_button").attr("disabled", "disabled");
        }
        else
        {
            $("#WanAddress_select, #WanServiceList_select, #WanVlan_Enable, #WanVlanID_text, #delete_button").removeAttr("disabled");
        }
    }

}

function clearIpv6StaticIpInfo() {
    $("#WanIPv6Address_text").val('');
    $("#WanIPv6_Gateway_text").val('');
    $("#WanIPv6Pri_DNS_text").val('');
    $("#WanIPv6Sec_DNS_text").val('');
}
function clearIpv4StaticIpInfo() {
    $("#WanIPv4Address_text").val('');
    $("#WanSubmask_text").val('');
    $("#WanGateway_text").val('');
    $("#WanPri_DNS_text").val('');
    $("#WanSec_DNS_text").val('');
}
function clearPPPoEInfo() {
    $("#WanUserName_text").val('');
    
    if (garea_code == "Gansu")
    {
        $("#POED").val('');
    }
    else 
    {
        mmstrchange = new fhHidePassword('POED', "");
    }
}

function unCheckAllBindPorts() {
    $("input[name='portbind']").prop("checked", false);
}

function WanConnectAddressHTML()
{
    if ( $("#WanAddress_select").val() == "IPoE" )
    {
        if ( $("#WanConnectMode_select").val() == "route_mix" && parent.gateway_type == "fttr_sub" )
        {
            $("#WanIPv4Address_select option").each(function(){
                if ( $(this).val() == "Static" )
                {
                    $(this).remove();
                    if ( $("#WanIPv4Address_select").val() == "Static" )
                    {
                        $("#WanIPv4Address_select").val(addressTypeArray[0]);
                    }
                }
            });
            $("#WanPrefix_select option").each(function(){
                if ( $(this).val() == "Static" )
                {
                    $(this).remove();
                    if ( $("#WanPrefix_select").val() == "Static" )
                    {
                        $("#WanPrefix_select").val(ipv6PrefixTypeArray[0]);
                    }
                }
            });
            $("#WanIPv6Address_select option").each(function(){
                if ( $(this).val() == "Static" )
                {
                    $(this).remove();
                    if ( $("#WanIPv6Address_select").val() == "Static" )
                    {
                        $("#WanIPv6Address_select").val(ipv6AddressArray[0]);
                    }
                }
            });
        }
        else if ( $("#WanConnectMode_select").val() == "route" )
        {
            if (!$("#WanIPv4Address_select").has('option[value="Static"]').length) {
                $("#WanIPv4Address_select").append('<option value="Static">Static</option>');
            }
            if (!$("#WanPrefix_select").has('option[value="Static"]').length) {
                $("#WanPrefix_select").append('<option value="Static">Static</option>');
            }
            if (!$("#WanIPv6Address_select").has('option[value="Static"]').length) {
                if(garea_code == "Sichuan")
                {
                    $("#WanIPv6Address_select").append('<option value="Static">静态配置</option>');
                }
                else
                {
                    $("#WanIPv6Address_select").append('<option value="Static">Static</option>');
                }
            }
        }
    }
    
}

function initIPorPPPInnerHTML() {
    //fiberlog("in initIPorPPPInnerHTML");
    if ($("#WanAddress_select").val() == "IPoE") {
        $("#WanPrefix_select").html(ipoeIPv6PrefixTypeHTML);
        $("#WanIPv4Address_select").html(ipoeIPv4AddressHTML);
        $("#WanConnectMode_select").html(ipoeConnectModeHTML);
        
        //fttr子网关要求增加IPoE类型下的，IP_Mix
        if(parent.gateway_type == "fttr_sub")
        {
            if (!$("#WanConnectMode_select").has('option[value="route_mix"]').length) {
                $("#WanConnectMode_select").append("<option value='route_mix'>" + "子路由" + "</option>");
            }
        }
        
        //山东要求Other wan增加IPoE桥
        if(garea_code == "Shandong" || garea_code == "Guangdong")
        {
            if (!$("#WanConnectMode_select").has('option[value="bridge"]').length) {
                $("#WanConnectMode_select").append("<option value='bridge'>" + "桥接" + "</option>");
            }
           
            if(garea_code == "Guangdong")
            {
                cloud_hide();
            }
        }
        
        $("#WanIPv6Address_select").html(ipoeIPv6AddressHTML);

        if (garea_code == "Sichuan") {
            $("#WanMTU_text").val('1492');
            $("#WanPrefix_select").html(ipoeIPv6PrefixTypeHTML_Sichuan);
            $("#WanIPv6Address_select").html(ipoeIPv6AddressHTML_Sichuan);
        }
        else {
            $("#WanMTU_text").val('1500'); //IPoE默认MTU为1500
        }

    }
    else {
        $("#WanPrefix_select").html(pppoeIPv6PrefixTypeHTML);
        $("#WanIPv4Address_select").html(pppoeIPv4AddressHTML);
        $("#WanConnectMode_select").html(pppoeConnectModeHTML);
        $("#WanIPv6Address_select").html(pppoeIPv6AddressHTML);

        if (garea_code == "Sichuan") {
            $("#WanMTU_text").val('1492');
            $("#WanPrefix_select").html(pppoeIPv6PrefixTypeHTML_Sichuan);
            $("#WanIPv6Address_select").html(pppoeIPv6AddressHTML_Sichuan);
        }
        else {
            $("#WanMTU_text").val('1492'); //PPPoE默认MTU为1492
        }
    }
}

function displayProxy() {
    var serviceList = $("#WanServiceList_select").val();
    var addressType = $("#WanAddress_select").val();
    var connectionType = $("#WanConnectMode_select").val();
    if (addressType == 'PPPoE' && connectionType == 'route'
        && (serviceList == 4 || serviceList == 5 || serviceList == 6 || serviceList == 7)
        && (garea_code == 'Zhejiang' || garea_code == 'Jiangsu')) {
        document.getElementById('PROXY_Setting').style.display = '';
    }
    else {
        document.getElementById('PROXY_Setting').style.display = 'none';
    }
}

function initServiceList() {
    var addressType = $("#WanAddress_select").val();
    var connectionType = $("#WanConnectMode_select").val();


    if ($("#WanConnectMode_select").val() == "route" || $("#WanConnectMode_select").val() == "route_mix") {
        if(garea_code == "Sichuan")
        {
            $("#ipforward_list_text").hide();
        }
        else
        {
            $("#ipforward_list_text").show();
        }

        if ($("#WanConnectMode_select").val() == "route" && garea_code == "Chongqing" && parent.gateway_type != "fttr_sub" && $(WanConnectName_select).val() != "0")
        {
            $("#MAC_list_text").show();
        }
        else
        {
            $("#MAC_list_text").hide();
        }
        
        $("#WanServiceList_select").html(routeServiceListHTML);
        if ($("#WanAddress_select").val() == "IPoE") {
            if (garea_code == "Sichuan") {
                $("#WanMTU_text").val('1492');
            }
            else {
                $("#WanMTU_text").val('1500');
            }
        }
        else {
            if (garea_code == "Sichuan") {
                $("#WanMTU_text").val('1492');
            }
            else {
                $("#WanMTU_text").val('1492');
            }
        }
        $("#NAT_Enable").prop("checked", true);

        if (g_customized_coloud_vr == "1") {
            $("#IPv6_NAT_Enable").prop("checked", false);
        }
    }
    else {
        $("#ipforward_list_text").hide();
        $("#MAC_list_text").hide();
        $("#WanServiceList_select").html(bridgeServiceListHTML);

        //山东要求Other wan，支持IPoE桥
        if ((garea_code == "Shandong" || garea_code == "Guangdong") && $("#WanAddress_select").val() == "IPoE")
        {
            $("#WanServiceList_select option").each(function(){
                if (garea_code == "Guangdong")
                {
                    if ($(this).val() != "8" && $(this).val() != "512")
                    {
                        $(this).remove();
                    }
                }
                else
                {
                    if ( $(this).val() != "8" )
                    {
                        $(this).remove();
                    }
                }
            });
        }

        if (garea_code == "Anhui" && parent.g_pol_flag == 0) {
            $("#WanServiceList_select").val("8");
        }

        if (garea_code == "Sichuan") {
            $("#WanMTU_text").val('1492');
        }
        else {
            $("#WanMTU_text").val('1500');
        }

    }

    displayProxy();

    //if(selectwan == '0' && garea_code == 'Trunk')  //新建wan不允许配置cloudvr wan
    if (selectwan == '0') {
        $("#WanServiceList_select option").each(function () {
            if ($(this).val() == 256) {
                $(this).remove();
            }
            if(parent.g_voice_enable == false && ($(this).val() == 2 || $(this).val() == 3 || $(this).val() == 6 || $(this).val() == 7))
            {
                $(this).remove();
            }  
        });
    }
    else
    {
        $("#WanServiceList_select option").each(function () {
            if(parent.g_voice_enable == false && ($(this).val() == 2 || $(this).val() == 3 || $(this).val() == 6 || $(this).val() == 7) && $("#WanConnectName_select").val().indexOf('VOICE') < 0)
            {
                $(this).remove();
            } 
        });        

    }
}

function secServiceList() {
    var addressType = $("#WanAddress_select").val();
    var connectionType = $("#WanConnectMode_select").val();
    var serviceList = $("#WanServiceList_select").val();

    if (addressType == 'PPPoE' && connectionType == 'route'
        && (serviceList == 4 || serviceList == 5 || serviceList == 6 || serviceList == 7)
        && (garea_code == 'Zhejiang' || garea_code == 'Jiangsu')) {
        document.getElementById('PROXY_Setting').style.display = '';
    }
    else {
        document.getElementById('PROXY_Setting').style.display = 'none';
    }
    if (garea_code == "Sichuan") {
        if (4 == (4 & $("#WanServiceList_select").val())) {
            $("#WanMTU_text").val('1492');
        }
        else {
            $("#WanMTU_text").val('1460');
        }
    }
    if (serviceList == 8 && garea_code == "Guangdong") {
        $("#Wan_802_1_P_select").val(5);
    }
    else {
        $("#Wan_802_1_P_select").val(0);
    }
    
    if(garea_code == "Guangdong")
    {
        cloud_hide();
    }
}

function initConnectName() {
    //fiberlog('got ' + all_wan_info.wan.length + ' wan');
    var wan_num = 0;
    var dynamicHtml = '';

    if (all_wan_info.show_wan) {
        selectwan = all_wan_info.show_wan;
    }

    if (all_wan_info != '' && all_wan_info.wan) {
        wan_num = all_wan_info.wan.length;
    }
    if (wan_num > 0) {
        for (i = 0; i < wan_num; i++) {
            var single_wan = all_wan_info.wan[i];
            //if(garea_code == "Anhui" && single_wan.ConnectionType == "PPPoE_Bridged" && single_wan.ServiceList == "INTERNET")
            //{
            //    continue;
            //}
            dynamicHtml += '<option value="' + single_wan.wan_index + '_' + single_wan.wan_session_index + '_' + single_wan.iporppp + '_' + single_wan.Name + '">' + single_wan.Name + '</option>';
            if (selectwan == '') {
                selectwan = single_wan.wan_index + '_' + single_wan.wan_session_index + '_' + single_wan.iporppp + '_' + single_wan.Name;
            }

            //兼容AddressingType为PPPoE和PPPOE的情况
            if (single_wan.AddressingType.toUpperCase() == addressTypeArray[2].toUpperCase()) {
                all_wan_info.wan[i].AddressingType = addressTypeArray[2];
            }
        }
    }
    dynamicHtml += '<option value="0">新增WAN连接</option>';
    if (selectwan == '') {
        selectwan = '0';
    }
    // fiberlog('selectwan is ' + selectwan);

    $("#WanConnectName_select").html(dynamicHtml);
    $("#WanConnectName_select").val(selectwan);
}

function initIpProtocol() {
    if (all_wan_info.ip_protocol_version == 1) //ipv4
    {
        $("#WanIP_Mode_select").html(ipv4ModeHTML);
    }
    else if (all_wan_info.ip_protocol_version == 2) //ipv6
    {
        $("#WanIP_Mode_select").html(ipv6ModeHTML);
    }
    else {
        $("#WanIP_Mode_select").html(ipv4AndIPv6ModeHTML);//v4&v6
    }
}

function deleteValidCheck() {
    var str = $("#WanConnectName_select")[0].value;

    //alert(str);
    if (str.indexOf('TR069') > 0 && tr69_wan_modify_enable == 0 && !(parent.gateway_type == "fttr_sub" && garea_code != "Yunnan")) {
        alert("不能修改含tr069的WAN连接");
        return false;
    }
    if ((str.indexOf('VOICE') > 0) && (garea_code == "Sichuan") && (parent.gateway_type != "fttr_sub")) {
        alert("不能修改含VOICE的WAN连接");
        return false;
    }
    if ((str.indexOf('Other') > 0) && (garea_code == "Sichuan") && (parent.gateway_type != "fttr_sub"))
    {
        var wan_num = 0;
        if ( all_wan_info != '' && all_wan_info.wan )
        {
            wan_num = all_wan_info.wan.length;
        }
        if ( wan_num > 0 )
        {
            for ( i=0; i< wan_num; i++ )
            {
                var single_wan = all_wan_info.wan[i];
                if ( str.indexOf(single_wan.Name) >= 0 && single_wan.ConnectionType == "PPPoE_Bridged" && single_wan.vlanid == "43" )
                {
                    alert("不能修改该条Other WAN连接");
                    return false;
                }
            }
        }
    }

    //if ((str.indexOf('VR') > 0) && (garea_code == "Trunk"))
    if (str.indexOf('VR') > 0) {
        alert("不能修改含VR的WAN连接");
        return false;
    }

    return true;
}

function extraValidCheck() {
    var wan_index = 0;
    var wan_session_index = 0;
    var wan_num;
    var str = $("#WanConnectName_select")[0].value;
    var TR069vlanid = 0;
    if ($("#WanConnectName_select").val() != '0') //not new
    {
        wan_index = $("#WanConnectName_select").val().split(splitchar)[0];
        wan_session_index = $("#WanConnectName_select").val().split(splitchar)[1];
    }

    if (all_wan_info != '' && all_wan_info.wan) {
        wan_num = all_wan_info.wan.length;
    }
    if (wan_num > 0) {
        var bindList = calcBindList();
        for (var wan_num_i = 0; wan_num_i < wan_num; wan_num_i++) {
            var single_wan = all_wan_info.wan[wan_num_i];
            var saveBindListAarry = bindList.split(',');
            if (!(single_wan.wan_index == wan_index && single_wan.wan_session_index == wan_session_index)) {
                /*//检查是否有重复的vlan
                if ( getCheckbox("WanVlan_Enable") == 1 
                    && single_wan.vlanid == $("#WanVlanID_text").val() 
                    && single_wan.vlanid > 0 
                    && ((single_wan.ConnectionType == "IP_Routed" && $("#WanConnectMode_select").val() == connectModeAarry[0]) 
                        || (single_wan.ConnectionType == "PPPoE_Routed" && $("#WanConnectMode_select").val() == connectModeAarry[0])
                        || (single_wan.ConnectionType == "PPPoE_Bridged" && $("#WanConnectMode_select").val() == connectModeAarry[1])) )
                {
                    alert("已存在VLAN ID为" + $("#WanVlanID_text").val() + "的连接，请修改后重试");
                    return false;
                }*/

                if ( single_wan.ServiceList.indexOf(serviceModesArray[0]) >= 0 && single_wan.Name.indexOf(serviceModesArray[0]) >= 0 )
                {
                    TR069vlanid = single_wan.vlanid;
                    if (str.indexOf('TR069') == -1 && $("#WanConnectMode_select").val() != connectModeAarry[0]
                    && getCheckbox("WanVlan_Enable") == 1 && TR069vlanid > 0 && TR069vlanid == $("#WanVlanID_text").val())
                    {
                        alert("已存在VLAN ID为" + $("#WanVlanID_text").val() + "的TR069连接，请修改VLAN ID后重试");
                        return false;
                    }
                }

                //只能有一条TR069/VOIP的wan
                if (Math.pow(2, 0) == ($("#WanServiceList_select").val() & Math.pow(2, 0)) && single_wan.ServiceList.indexOf(serviceModesArray[0]) >= 0) {
                    alert("已存在管理连接，请修改后重试");
                    return false;
                }
                if (Math.pow(2, 1) == ($("#WanServiceList_select").val() & Math.pow(2, 1)) && single_wan.ServiceList.indexOf(serviceModesArray[1]) >= 0) {
                    alert("已存在语音连接，请修改后重试");
                    return false;
                }
                
                if (parent.g_voice_enable == false && Math.pow(2, 1) == ($("#WanServiceList_select").val() & Math.pow(2, 1))) {
                    alert("该设备没有语音接口，不能配置语音连接，请修改后重试");
                    return false;
                }
                //if(garea_code == "Trunk")
                //{
                if (Math.pow(2, 8) == ($("#WanServiceList_select").val() & Math.pow(2, 8)) && single_wan.ServiceList.indexOf(serviceModesArray[8]) >= 0) {
                    alert("已存在VR连接，请修改后重试");
                    return false;
                }
                //}

                //端口不能重复绑定
                /*if ( $("#port_div").is(":visible") && single_wan.LanInterface != '' && bindList != '' && garea_code != "Jiangsu")
                {
                    var wanBindListAarry = single_wan.LanInterface.split(',');
                    for ( var i=0; i<= saveBindListAarry.length; i++ )
                    {
                        if ( saveBindListAarry[i] != undefined && saveBindListAarry[i] != '' )
                        {
                            for ( var j=0; j<= wanBindListAarry.length; j++ )
                            {
                                if ( wanBindListAarry[j] != undefined && wanBindListAarry[j] != '' )
                                {
                                    if ( saveBindListAarry[i] == wanBindListAarry[j] )
                                    {
                                        alert("您绑定的端口和连接" + single_wan.Name + "有冲突，请修改后重试");
                                        return false;
                                    }
                                }
                            }
                        }
                    }
                }*/
            }
        }
    }

    if ($("#aftr_text").is(":visible")) {
        var aftr = $("#aftr_text").val();
        if (!isIPv6Address(aftr) && !isDomainName(aftr)) {
            $("#aftr_text-error").html("AFTR不合法， 请输入合法的IPv6地址或者域名");
            return false;
        }
    }

    if (str.indexOf('TR069') > 0 && tr69_wan_modify_enable == 0 && !(parent.gateway_type == "fttr_sub" && garea_code != "Yunnan")) {
        alert("不能修改含tr069的WAN连接");
        return false;
    }

    if ((str.indexOf('VOICE') > 0) && (garea_code == "Sichuan") && (parent.gateway_type != "fttr_sub")) {
        alert("不能修改含VOICE的WAN连接");
        return false;
    }
    if ((str.indexOf('Other') > 0) && (garea_code == "Sichuan") && (parent.gateway_type != "fttr_sub"))
    {
        var wan_num = 0;
        if ( all_wan_info != '' && all_wan_info.wan )
        {
            wan_num = all_wan_info.wan.length;
        }
        if ( wan_num > 0 )
        {
            for ( i=0; i< wan_num; i++ )
            {
                var single_wan = all_wan_info.wan[i];
                if ( str.indexOf(single_wan.Name) >= 0 && single_wan.ConnectionType == "PPPoE_Bridged" && single_wan.vlanid == "43" )
                {
                    alert("不能修改该条Other WAN连接");
                    return false;
                }
            }
        }
    }

    //if(garea_code == "Trunk")
    //{
    if (str.indexOf('VR') > 0) {
        alert("不能修改含VR的WAN连接");
        return false;
    }
    if ($("#WanServiceList_select").val() == 256) {
        alert("不能修改为VR的WAN连接");
        return false;
    }

    var arr = $("#ipforward_text").val().split(",");
    var isErr = false;
    for (var i=0; i<arr.length; i++){
        var arr2 = arr[i].split("-");
        for (var j=0; j<arr2.length; j++){
            if (arr2[j] != "" && !isIPv4Address(arr2[j]) && !isIPv6Address(arr2[j])) {
                isErr = true;
            }
        }
    }
    if (isErr) {
        alert('请输入有效目的IP转发列表网段');
        $("#ipforward_text").focus();
        return false;
    }
    //}
    return true;
}

function saveUplinkMode() {
    showOrHideLoadingWindowFromIframe("show");
    localStorage.setItem("uplinkMode", $("#UplinkMode_select").val());
    setTimeout(function(){
        showOrHideLoadingWindowFromIframe("hide");
    }, 100);
}

function saveApply() {
    // 清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });
    if ($("#WanConnectMode_select").val() == "bridge") {
        $("#ipforward_text").val("");
    }

    if (garea_code == "Henan" && $("#WanServiceList_select").val() == 2) {
        $("#WanIPv4Address_text").rules("remove", 'required');
        $("#WanSubmask_text").rules("remove", 'required');
        $("#WanGateway_text").rules("remove", 'required');
        $("#WanPri_DNS_text").rules("remove", 'required');
    }
    else {
        $("#WanIPv4Address_text").rules("add", 'required');
        $("#WanSubmask_text").rules("add", 'required');
        $("#WanGateway_text").rules("add", 'required');
        $("#WanPri_DNS_text").rules("add", 'required');
    }

    if (!$("#broadband_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    if (!extraValidCheck()) {
        return;
    }
    var postdata = new Object();
    var action = '';
    var wanAddress = $("#WanAddress_select").val();
    var serviceList = $("#WanServiceList_select").val();
    var connectionMode = $("#WanConnectMode_select").val();

    if ($("#WanConnectName_select").val() == '0') {
        action = "wan_add_new";
    }
    else {
        action = "wan_modify";
        var wan_num = $("#WanConnectName_select").val();
        postdata.wan_index = wan_num.split("_")[0];
        postdata.wan_session_index = wan_num.split("_")[1];
        postdata.wan_iporppp_old = getSingleWanInfo($("#WanConnectName_select").val()).iporppp;
    }

    if ($("#WanAddress_select").val() == "IPoE") {
        postdata.wan_iporppp_new = "1";
    }
    else {
        postdata.wan_iporppp_new = "2";
    }

    if (getOperator() == "CM") {
        if ($("#WanConnectMode_select").val() == connectModeAarry[0] && $("#WanAddress_select").val() == "IPoE") {
            postdata.ConnectionType = "IP_Routed";
        }
        else if ($("#WanConnectMode_select").val() == connectModeAarry[0] && $("#WanAddress_select").val() == "PPPoE") {
            postdata.ConnectionType = "PPPoE_Routed";
        }
        else if ($("#WanConnectMode_select").val() == connectModeAarry[1] && $("#WanAddress_select").val() == "IPoE") {
            postdata.ConnectionType = "IP_Bridged";
        }
        else if ($("#WanConnectMode_select").val() == connectModeAarry[1] && $("#WanAddress_select").val() == "PPPoE") {
            postdata.ConnectionType = "PPPoE_Bridged";
        }
    }
    else {
        if ($("#WanConnectMode_select").val() == connectModeAarry[0]) {
            postdata.ConnectionType = "IP_Routed";
            /*if ($("#WanAddress_select").val() == "IPoE")
            {
                postdata.ConnectionType = "IP_Routed";
            }
            else
            {
                postdata.ConnectionType = "PPPoE_Routed";
            }*/

        }
        else if ( $("#WanConnectMode_select").val() == "route_mix" && $("#WanAddress_select").val() == "IPoE")
        {
            postdata.ConnectionType = "IP_Mix";
        }
        else if ((garea_code == "Shandong" || garea_code == "Guangdong") && $("#WanConnectMode_select").val() == "bridge" && $("#WanAddress_select").val() == "IPoE")
        {
            postdata.ConnectionType = "IP_Bridged";
        }
        else {
            postdata.ConnectionType = "PPPoE_Bridged";
        }
    }
    var selectListValue = $("#WanServiceList_select").val();
    var ServiceList = '';
    for (var i = 0; i < serviceModesArray.length; i++) {
        var j = Math.pow(2, i);
        if (j == (j & selectListValue)) {
            if ( serviceModesArray[i] == 'CLOUDLAN' )
            {
                 serviceModesArray[i] = "CloudLAN";
            }
            if (ServiceList == '') {
                ServiceList = serviceModesArray[i];
            }
            else {
                ServiceList += ',' + serviceModesArray[i];
            }
        }
    }
    postdata.ServiceList = ServiceList;

    postdata.IPMode = $("#WanIP_Mode_select").val();

    postdata.mtu = $("#WanMTU_text").val();

    postdata.MulticastVlan = $("#Multicast_text").val();

    if (getOperator() == "CU") {
        if ($("#WanVlan_Enable").attr("checked")) {
            postdata.VLANEnabled = 1;
            postdata.vlanid = $("#WanVlanID_text").val();
        }
        else {
            postdata.VLANEnabled = 0;
            postdata.vlanid = 0;
        }
    }
    else if (getOperator() == "CM") {
        if ($("#WanVlan_Enable").attr("checked")) {
            postdata.VLANEnabled = 2;
            postdata.vlanid = $("#WanVlanID_text").val();
        }
        else {
            postdata.VLANEnabled = 0;
            postdata.vlanid = 0;
        }
    }
    else {
        if ($("#WanVlan_Enable").attr("checked")) {
            postdata.VLANEnabled = 2;
            postdata.vlanid = $("#WanVlanID_text").val();
        }
        else {
            postdata.VLANEnabled = 0;
            postdata.vlanid = 0;
        }
    }
    postdata.p8021 = $("#Wan_802_1_P_select").val();

    postdata.LanInterface = calcBindList();

    if ($("#wan_DHCP_enable").attr("checked")) {
        postdata.wan_DHCP_enable = 1;
    }
    else {
        postdata.wan_DHCP_enable = 0;
    }

    if ( $("#option60_acc_pwd_div").is(":visible") )
    {
        postdata.isshowoption60_acc_pwd = 1;
        postdata.OPTION60Account = $("#OPTION60_Account").val();
        postdata.OPTION60Password = mmstrchange_o60.getSubmitVal();
    }
    
    if ($("#option60_div").is(":visible")) {
        postdata.isshowoption60 = 1;
        postdata.option60_enable = $("#option60_enable").attr('checked') ? 1 : 0;
        postdata.option60_valuemode = $("#option60_valuemode").val();
        postdata.option60_type = $("#option60_type").val();
    }

    if (garea_code == 'Jiangsu') {
        var lanbinddata;
        var wlanbinddata;
        var ifnamestr = "";
        if ((gvlanbindData.lanVlanBindList != "") || (gvlanbindData.lanVlanBindList != undefined)) {
            lanbinddata = gvlanbindData.lanVlanBindList;
        }
        if ((gvlanbindData.wlanVlanBindList != "") || (gvlanbindData.wlanVlanBindList != undefined)) {
            wlanbinddata = gvlanbindData.wlanVlanBindList;
        }

        for (var i = 0; i < lanportbind_num; i++) {
            if (lanbinddata[i].X_CT_COM_Mode == '1') {
                if (postdata.LanInterface.indexOf(lanportbindarr[i]) >= 0) {
                    if (ifnamestr == '') {
                        ifnamestr = lanbinddata[i].IfName;
                    }
                    else {
                        ifnamestr += ',' + lanbinddata[i].IfName;
                    }
                }
            }
        }

        for (var i = 0; i < wifiportbind_num; i++) {
            if (wlanbinddata[i].X_CT_COM_Mode == '1') {
                if (postdata.LanInterface.indexOf(wlanportbindarr[i]) >= 0) {
                    if (ifnamestr == '') {
                        ifnamestr = wlanbinddata[i].IfName;
                    }
                    else {
                        ifnamestr += ',' + wlanbinddata[i].IfName;
                    }
                }
            }
        }
        postdata.IfName = ifnamestr;
    }

    if ($("#WanAddress_select").val() == "IPoE") {
        if ($("#WanIP_Mode_select").val() == v4V6ModeAarry[1]) //ipv6
        {
            if ($("#WanIPv6Address_select").val() == ipv6AddressArray[2]) //Static
            {
                postdata.AddressingType = addressTypeArray[1]; //Static
            }
            else {
                postdata.AddressingType = addressTypeArray[0]; //DHCP
            }
        }
        else //v4&v6 ipv4 以ipv4的为准
        {
            postdata.AddressingType = $("#WanIPv4Address_select").val();
        }
    }
    else {
        //PPPoE可以设置云网模式
        if (parent.gateway_type != "fttr_sub")
        {
            postdata.CloudCPEEnable = getCheckbox("CloudCPE_Enable");
        }
        postdata.AddressingType = addressTypeArray[2]; //PPPoE
    }

    if ($("#IPv4_Address_Static_Settings").is(":visible")) {
        postdata.ExternalIPAddress = trims($("#WanIPv4Address_text").val());
        postdata.SubnetMask = trims($("#WanSubmask_text").val());
        postdata.DefaultGateway = trims($("#WanGateway_text").val());

        if ($("#WanSec_DNS_text").val() == '') {
            postdata.DNSServers = trims($("#WanPri_DNS_text").val());
        }
        else {
            postdata.DNSServers = trims($("#WanPri_DNS_text").val()) + ',' + trims($("#WanSec_DNS_text").val());
        }
    }

    if ($("#Address_PPPoE_Setting").is(":visible")) {
        postdata.Username = $("#WanUserName_text").val();
        
        if (garea_code == "Gansu")
        {
            postdata.WPd = $("#POED").val();
        }
        else 
        {
            postdata.WPd = mmstrchange.getSubmitVal();
        }
        
        postdata.ConnectionTrigger = $("#dialMode_select").val();
        if ($("#dialMode_select").val() == 'OnDemand') {
            postdata.IdleDisconnectTime = $("#idleDisconnectTime_text").val();
        }
    }

    if (wanAddress == 'PPPoE' && connectionMode == 'route' && (serviceList == 4 || serviceList == 5 || serviceList == 6 || serviceList == 7)) {
        if (document.getElementById('WanProxyEnable_text').checked == true) {
            postdata.pppProxyEnable = "1";
            postdata.pppMAXUser = $("#WanMAXUser_text").val();
        }
        else {
            //alert(postdata.pppMAXUserset);
            postdata.pppProxyEnable = "0";
        }
    }
    else {
        postdata.pppProxyEnable = 'NULL';
        postdata.pppMAXUser = 'NULL';
    }
    if (wanAddress == 'PPPoE' && connectionMode == 'route') {
        if (document.getElementById('BROADBUND_ppptobridge').checked == true) {
            postdata.pppToBridge = "Enabled";
        }
        else {
            postdata.pppToBridge = "Disabled";
        }
    }
    else if (wanAddress == 'PPPoE' && connectionMode == 'bridge') {
        postdata.pppToBridge = "Disabled";
    }
    else {
        postdata.pppToBridge = 'NULL';
    }

    if (g_customized_ty4 == "1") {
        if (postdata.pppToBridge == "Disabled") {
            postdata.pppToBridge = 0;
        }
        else if (postdata.pppToBridge == "Enabled") {
            postdata.pppToBridge = 1;
        }
    }
    if ($("#WanIP_Mode_select").val() == v4V6ModeAarry[1]
        || $("#WanIP_Mode_select").val() == v4V6ModeAarry[2]) {
        if ($("#WanPrefix_checkbox").attr('checked')) {
            postdata.IPv6PrefixDelegationEnabled = 1;
        }
        else {
            postdata.IPv6PrefixDelegationEnabled = 0;
        }

        postdata.IPv6PrefixOrigin = $("#WanPrefix_select").val();
        if ($("#WanPrefix_select").val() == 'Static') {
            postdata.IPv6Prefix = $("#WanIPv6Address_Pre_text").val();
        }

        postdata.IPv6IPAddressOrigin = $("#WanIPv6Address_select").val();
        if ($("#WanIPv6Address_select").val() == ipv6AddressArray[2]) //Static
        {
            postdata.IPv6IPAddress = trims($("#WanIPv6Address_text").val());
            postdata.DefaultIPv6Gateway = trims($("#WanIPv6_Gateway_text").val());
            if ($("#WanIPv6Sec_DNS_text").val() == '') {
                postdata.IPv6DNSServers = trims($("#WanIPv6Pri_DNS_text").val());
            }
            else {
                postdata.IPv6DNSServers = trims($("#WanIPv6Pri_DNS_text").val()) + ',' + trims($("#WanIPv6Sec_DNS_text").val());
            }
        }
    }

    if ($("#IPv6_Dslite_Settingstotal").is(":visible")) {
        if ($("#WanDslite_checkbox").attr('checked')) {
            postdata.Dslite_Enable = 1;
            if ($("#aftr_checkbox").attr('checked')) {
                postdata.AftrMode = 1;
                postdata.Aftr = $("#aftr_text").val();
            }
            else {
                postdata.AftrMode = 0;
            }
        }
        else {
            postdata.Dslite_Enable = 0;
        }
    }
    else {
        postdata.Dslite_Enable = 0;
    }

    //route ipv4/ipv4v6 internet
    if (($("#WanConnectMode_select").val() == connectModeAarry[0] || $("#WanConnectMode_select").val() == "route_mix")
        && ($("#WanIP_Mode_select").val() == v4V6ModeAarry[0] || $("#WanIP_Mode_select").val() == v4V6ModeAarry[2])
        && (4 == (4 & selectListValue) || 8 == selectListValue || selectListValue >= 16)) {
        if ($("#NAT_Enable").attr('checked'))
            postdata.NATEnabled = "1";
        else
            postdata.NATEnabled = "0";
    }
    else {
        postdata.NATEnabled = "0";
    }

    if (g_customized_coloud_vr == "1") {
        if (($("#WanConnectMode_select").val() == connectModeAarry[0] || $("#WanConnectMode_select").val() == "route_mix")
            && ($("#WanIP_Mode_select").val() == v4V6ModeAarry[1] || $("#WanIP_Mode_select").val() == v4V6ModeAarry[2])) {
            if ($("#IPv6_NAT_Enable").attr('checked'))
                postdata.NPTv6Enable = "1";
            else
                postdata.NPTv6Enable = "0";
        }
        else {
            postdata.NPTv6Enable = "0";
        }
    }


    // 使能wan
    if (garea_code == "Sichuan") {
        if ($("#Enable").attr('checked')) {
            postdata.enable = "1";
        }
        else {
            postdata.enable = "0";
        }
    }
    else {
        postdata.enable = "1";
    }

    // 使能wan
    // if(garea_code == "Fujian" || g_customized_ty4 == 1)
    // {
    if ($("#multicast_upstream_Enable").attr('checked')) {
        postdata.multi_upstream_enable = "1";
    }
    else {
        postdata.multi_upstream_enable = "0";
    }
    // }

    if(garea_code != "Sichuan")
    {
        postdata.IPForwardList = $("#ipforward_text").val();
    }

    postdata.sessionid = sessionidstr;
    XHR.post(action, postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
    if (garea_code == "Fujian") {
        //规避福建分省因dnsrelay功能导致修改静态wan loading框无法关闭问题
        setTimeout(function () {
            showOrHideLoadingWindowFromIframe("hide");
            console.log("post ok");
        }, 4000);
    }
}

function enableProxy() {
    var enable = $("#WanProxyEnable_text").attr('checked');

    if (enable) {
        document.getElementById('PROXY_Set').style.display = '';
    }
    else {
        document.getElementById('PROXY_Set').style.display = 'none';
    }
}

function deleteWan() {
    if (!deleteValidCheck()) {
        return;
    }
    if (confirm("您真的要删除该条连接么？") == true) {
        var postdata = new Object();
        // postdata.action = "wan_delete";
        var wan_num = $("#WanConnectName_select").val();
        postdata.wan_index = wan_num.split("_")[0];
        postdata.wan_session_index = wan_num.split("_")[1];
        postdata.wan_iporppp_old = getSingleWanInfo($("#WanConnectName_select").val()).iporppp;
        //fiberlog(postdata);
        selectwan = '';
        postdata.sessionid = sessionidstr;
        XHR.post("wan_delete", postdata, initPage);
        showOrHideLoadingWindowFromIframe("show");
    }
}

function calcBindList() {
    var bindlist = '';
    if ($("#port_div").is(":visible")) {
        for (var i = 0; i < portbind_num; i++) {
            var bindstr = '';
            var portnumber = '';
            if ($("input[name='portbind']:eq(" + i + ")").attr('checked')) {
                if (i < lanportbind_num) {
                    portnumber = $("input[name='portbind']:eq(" + i + ")").attr('value').replace(/eth/g, "");
                    portnumber = parseInt(portnumber) + 1;
                    bindstr = bindListLanHead + portnumber;
                }
                else {
                    portnumber = $("input[name='portbind']:eq(" + i + ")").attr('value');
                    portnumber = parseInt(portnumber) + 1;
                    bindstr = bindListWifiHead + portnumber;
                }
            }

            if (bindstr != '') {
                if (bindlist == '') {
                    bindlist = bindstr;
                }
                else {
                    bindlist += ',' + bindstr;
                }
            }
        }
    }

    return bindlist;
}

function enableMulticast() {
    var serviceList = $("#WanServiceList_select").val();
    var Mode_select = $("#WanConnectMode_select").val();
    if ((('route' == Mode_select || 'route_mix' == Mode_select) && (serviceList == 4 || serviceList == 5 || serviceList == 6 || serviceList == 7)) || (serviceList >= 8)) {
        document.getElementById('Multicast_Vlan').style.display = '';
    }
    else {
        document.getElementById('Multicast_Vlan').style.display = 'none';
    }
}

function route_mix_hide()
{
    var curWanConnectMode = $("#WanConnectMode_select").val();
    if ($("#WanServiceList_select").val() == "8")
    {
        $("#WanConnectMode_select option").each(function(){
            if ( $(this).val() == "route_mix" )
            {
                curWanConnectMode = curWanConnectMode == "route_mix" ? "route" : curWanConnectMode;
                $("#WanConnectMode_select").val(curWanConnectMode);
                $(this).remove();
            }
        });
    }
    else
    {
        if (!$("#WanConnectMode_select").has('option[value="route_mix"]').length && $("#WanAddress_select").val() == "IPoE" && parent.gateway_type == "fttr_sub" && $("#WanServiceList_select").val() != "8" && $("#WanServiceList_select").val() != "512") {
            $("#WanConnectMode_select").append('<option value="route_mix">子路由</option>');
        }
    }
}

function route_mix_hide_noval()
{
    if ($("#WanServiceList_select").val() == "8")
    {
        $("#WanConnectMode_select option").each(function(){
            if ( $(this).val() == "route_mix" )
            {
                $(this).remove();
            }
        });
    }
    else
    {
        if (!$("#WanConnectMode_select").has('option[value="route_mix"]').length && $("#WanAddress_select").val() == "IPoE" && parent.gateway_type == "fttr_sub" && $("#WanServiceList_select").val() != "8" && $("#WanServiceList_select").val() != "512") {
            $("#WanConnectMode_select").append('<option value="route_mix">子路由</option>');
        }
    }
}

function cloud_hide()
{
    if(garea_code == "Guangdong")
    {
        if ($("#WanServiceList_select").val() == "512")
        {
            $("#WanConnectMode_select option").each(function(){
                if ( $(this).val() == "route" || $(this).val() == "route_mix" )
                {
                    $(this).remove();
                }
            });
            $("#WanAddress_select option").each(function(){
                if ( $(this).val() == "PPPoE" )
                {
                    $(this).remove();
                }
            });
        }
        else
        {
            if (!$("#WanConnectMode_select").has('option[value="route"]').length) {
                $("#WanConnectMode_select").append('<option value="route">路由</option>');
            }
            if (!$("#WanConnectMode_select").has('option[value="route_mix"]').length && $("#WanAddress_select").val() == "IPoE" && parent.gateway_type == "fttr_sub" && $("#WanServiceList_select").val() != "8" && $("#WanServiceList_select").val() != "512") {
                $("#WanConnectMode_select").append('<option value="route_mix">子路由</option>');
            }
            if (!$("#WanAddress_select").has('option[value="PPPoE"]').length) {
                $("#WanAddress_select").append('<option value="PPPoE">PPPoE</option>');
            }
            
        }
    }
}

