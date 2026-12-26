var g_data;
var isCanSet = true;
var MLOEnable;

var IntervalListHtml = "<option value='800nsec'>短</option><option value='1600nsec'>长</option>";
var IntervalListHtml_wifi6 = "<option value='800nsec'>0.8us</option><option value='1600nsec'>1.6us</option><option value='3200nsec'>3.2us</option>";
var IntervalListHtml_wifi6_n = "<option value='400nsec'>0.4us</option><option value='800nsec'>0.8us</option>";

//v2 n,g
var wlanModeListHtml = "<option value='b'>802.11b</option>\
                        <option value='g'>802.11g</option>\
                        <option value='b,g'>802.11bg Mixed</option>\
                        <option value='n'>802.11n</option>\
                        <option value='g,n'>802.11gn Mixed</option>\
                        <option value='b,g,n'>802.11bgn Mixed</option>";
var wlanModeListHtml_wifi6 = "<option value='b,g,n'>802.11b/g/n Mixed</option>\
                        <option value='ax'>802.11ax only</option>\
                        <option value='n,ax'>802.11n/ax Mixed</option>\
                        <option value='b,g,n,ax'>802.11b/g/n/ax Mixed</option>";
var wlanModeListHtml_wifi7 = "<option value='b,g,n'>802.11b/g/n Mixed</option>\
                        <option value='ax'>802.11ax only</option>\
                        <option value='n,ax'>802.11n/ax Mixed</option>\
                        <option value='b,g,n,ax'>802.11b/g/n/ax Mixed</option>\
                        <option value='b,g,n,ax,be'>802.11be</option>";

var g_data_5g;
var channelListHTML_5g = "<option value='0'>自动</option><option value='36'>36</option><option value='40'>40</option><option value='44'>44</option><option value='48'>48</option><option value='52'>52</option><option value='56'>56</option><option value='60'>60</option><option value='64'>64</option><option value='149'>149</option><option value='153'>153</option><option value='157'>157</option><option value='161'>161</option><option value='165'>165</option>";

//v3 a,n,ac  v2 11ac
var wlanModeListHtml_5g = "<option value='a'>802.11a only</option>\
                        <option value='a,n'>802.11a/n Mixed</option>\
                        <option value='ac'>802.11 ac only</option>\
                        <option value='n,ac'>802.11n/ac mixed</option>\
                        <option value='a,n,ac'>802.11a/n/ac Mixed</option>";
//v3 a,n,ac,ax   v2 n,ac,ax
var wlanModeListHtml_wifi6_5g = "<option value='n,ac'>802.11n/ac Mixed</option>\
                        <option value='ax'>802.11ax only</option>\
                        <option value='ac,ax'>802.11ac/ax Mixed</option>\
                        <option value='a,n,ac,ax'>802.11n/ac/ax Mixed</option>";
var wlanModeListHtml_wifi7_5g = "<option value='n,ac'>802.11n/ac Mixed</option>\
                        <option value='ax'>802.11ax only</option>\
                        <option value='ac,ax'>802.11ac/ax Mixed</option>\
                        <option value='a,n,ac,ax'>802.11n/ac/ax Mixed</option>\
                        <option value='a,n,ac,ax,be'>802.11be</option>";

//var IntervalListHtml = "<option value='800nsec'>短</option><option value='1600nsec'>长</option>";
//var IntervalListHtml_wifi6 = "<option value='800nsec'>0.8us</option><option value='1600nsec'>1.6us</option><option value='3200nsec'>3.2us</option>";
//var IntervalListHtml_wifi6_n = "<option value='400nsec'>0.4us</option><option value='800nsec'>0.8us</option>";

var bandWidthListHtml_5g = "<option value='160MHz'>160MHz</option><option value='80MHz'>80MHz</option><option value='Auto'>20MHz/40MHz</option><option value='40MHz'>40MHz</option><option value='20MHz'>20MHz</option>";

var glogin_user = 0;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
    showOrHideLoadingWindowFromIframe("show");
    
    if (parent.g_wifi5g_enable == 1)
    {
        $(".wlanAdv_5g").show();
    }
    else
    {
        $(".wlanAdv_5g").hide();
    }
    
    XHR.get("get_login_user", null, function(getdata){
        glogin_user = getdata.login_user;
        if(glogin_user == "2")
        {
            $("#TransmitPower").attr("disabled", false);
            $("#TransmitPower_5g").attr("disabled", false);
        }
        else if(parent.area_code == "Sichuan")
        {
            $("#TransmitPower").attr("disabled", true);
            $("#TransmitPower_5g").attr("disabled", true);
        }
    });
    generateHtml("");
    generateHtml("_5g");
    initPage();
    customSwitchInit();
    customPasswordInit();

    $("#OperatingStandards").bind("change", function () {
        displayControl();
        displayControl_wifi6();
    });
    
    $("#OperatingStandards_5g").bind("change", function () {
        displayControl_5g();
        displayControl_wifi6_5g();
    });

    $("#OperatingChannelBandwidth_5g").bind("change", function () {
        handleChannel();
    });
    
});

function displayControl_wifi6() {
    if (parent.g_wifi_cap_enable >= 1) {
        if ($("#OperatingStandards").val().indexOf("ax") >= 0) {
            $("#GuardInterval").html(IntervalListHtml_wifi6);
        }
        else {
            $("#GuardInterval").html(IntervalListHtml_wifi6_n);
        }
    }
}

function displayControl_wifi6_5g() {
    if (parent.g_wifi_5g_cap_enable >= 1) {
        if ($("#OperatingStandards_5g").val().indexOf("ax") >= 0) {
            $("#GuardInterval_5g").html(IntervalListHtml_wifi6);
        }
        else {
            $("#GuardInterval_5g").html(IntervalListHtml_wifi6_n);
        }
    }
}

function generateHtml(idmode) {
    if (parent.g_wifi_cap_enable >= 2) {
        $("#OperatingStandards"+idmode).html(eval("wlanModeListHtml_wifi7" + idmode));
    } 
    else if (parent.g_wifi_cap_enable >= 1 || parent.g_pol_flag == 1) {
        $("#OperatingStandards"+idmode).html(eval("wlanModeListHtml_wifi6" + idmode));
    }else {
        $("#OperatingStandards"+idmode).html(eval("wlanModeListHtml" + idmode));
        $("#GuardInterval"+idmode).html(IntervalListHtml);
    }
    
}

function initPage() {

    XHR.get("getWlanTotalEnableCfg", null, function (getdata) {
        MLOEnable = getdata.data.MLOEnable;
    });
    XHR.get("wlanAdvancedSettings", null, fillData);
    XHR.get("wlanAdvancedSettings_5G", null, fillData_5g);

}

function fillData(data) {
    showOrHideLoadingWindowFromIframe("hide");
    g_data = data.data;
    if (g_data.SSIDAdvertisementEnabled == "0") {
        fhSetSwitch("SSIDAdvertisementEnabled", "1");
    } else {
        fhSetSwitch("SSIDAdvertisementEnabled", "0");
    }
    $("#OperatingStandards").val(g_data.OperatingStandards);
    $("#Channel").val(g_data.Channel);
    $("#OperatingChannelBandwidth").val(g_data.OperatingChannelBandwidth);
    if (Number(g_data.TransmitPower) <= 100){
        $("#TransmitPower").val(g_data.TransmitPower);
    } else {
        $("#TransmitPower").val("200");
    }
    displayControl_wifi6();
    $("#GuardInterval").val(g_data.GuardInterval);
    displayControl();
}

function fillData_5g(data) {
    showOrHideLoadingWindowFromIframe("hide");
    g_data_5g = data.data;
    if (g_data_5g.SSIDAdvertisementEnabled == "0") {
        fhSetSwitch("SSIDAdvertisementEnabled_5g", "1");
    } else {
        fhSetSwitch("SSIDAdvertisementEnabled_5g", "0");
    }
    $("#OperatingStandards_5g").val(g_data_5g.OperatingStandards);
    if (Number(g_data_5g.TransmitPower) <= 100){
        $("#TransmitPower_5g").val(g_data_5g.TransmitPower);
    } else {
        $("#TransmitPower_5g").val("200");
    }
    $("#RetryTimeout_5g").val(g_data_5g.RetryTimeout);
    displayControl_wifi6_5g();
    $("#GuardInterval_5g").val(g_data_5g.GuardInterval);
    displayControl_5g();
    $("#OperatingChannelBandwidth_5g").val(g_data_5g.OperatingChannelBandwidth);
    handleChannel();
    $("#Channel_5g").val(g_data_5g.Channel);

    if (parent.gateway_type == "nofttr_ty")
    {
        $(".wlan_Specific").show();
        if(g_data_5g.Specific == "txop_adjust:1")
        {
            $("#WlanSpecific_checkbox_5g").prop("checked", true);
        }
        else
        {
            $("#WlanSpecific_checkbox_5g").prop("checked", false);
        }
    }
    else
    {
        $(".wlan_Specific").hide();
    }

    //FTTR子网关mesh开关使能时，显示提示
    if (parent.gateway_type == "fttr_sub" && parent.g_mesh_enable)
    {
        $(":text,:password,:checkbox, select, :button").attr("disabled", true);
        $("#tips_div").show();
        $("#tips_content").html("当前处于mesh组网模式，请通过主设备修改WiFi配置。如需修改请关闭组网！");
        isCanSet = false;
    }
    else
    {
        if(MLOEnable == "1")
        {
            $(":text,:password,:checkbox, select, :button").attr("disabled", true);
            $("#tips_div").show();
            $("#tips_content").html("MLO已开启，该页面参数限制配置！");
            isCanSet = false;
        }
        else
        {
            $(":text,:password,:checkbox, select, :button").removeAttr("disabled");
            $("#tips_div").hide();
            isCanSet = true;
        }
    }

}

function saveApply() {
    var RetryTimeout = $("#RetryTimeout_5g").val();
    if (!isValidNumberRange(RetryTimeout, 0, "")) {
        alert("最大延迟时间不合法！");
        return;
    }
    var postdata = buildData();
    var postdata_5g = buildData_5g();
    showOrHideLoadingWindowFromIframe("show");
    XHR.post("setWlanAdvancedCfg", postdata, function(){
        XHR.post("setWlanAdvancedCfg_5G", postdata_5g, initPage);
    });
}

function buildData() {
    var data = new Object();
    data.SSIDAdvertisementEnabled_1 = $("#SSIDAdvertisementEnabled").prop("checked") ? 0 : 1;
    data.OperatingStandards_1 = $("#OperatingStandards").val();
    data.Channel_1 = $("#Channel").val();
    
    if (data.OperatingStandards_1.indexOf("n") >= 0 || data.OperatingStandards_1.indexOf("ax") >= 0) {
        data.OperatingChannelBandwidth_1 = $("#OperatingChannelBandwidth").val();
    } else {
        data.OperatingChannelBandwidth_1 = g_data.OperatingChannelBandwidth;
    }
    data.GuardInterval_1 = $("#GuardInterval").val();
    data.TransmitPower_1 = $("#TransmitPower").val();
    data.Enable_1 = g_data.Enable;
    return data;
}

function buildData_5g() {
    var data = new Object();
    data["SSIDAdvertisementEnabled_" + g_data_5g.MainSSIDIndex_58G] = $("#SSIDAdvertisementEnabled_5g").prop("checked") ? 0 : 1;
    data["OperatingStandards_" + g_data_5g.MainSSIDIndex_58G] = $("#OperatingStandards_5g").val();
    data["Channel_" + g_data_5g.MainSSIDIndex_58G] = $("#Channel_5g").val();
    if (data["OperatingStandards_" + g_data_5g.MainSSIDIndex_58G].indexOf("n") >= 0
        || data["OperatingStandards_" + g_data_5g.MainSSIDIndex_58G].indexOf("ax") >= 0) {
        data["OperatingChannelBandwidth_" + g_data_5g.MainSSIDIndex_58G] = $("#OperatingChannelBandwidth_5g").val();
    } else {
        data["OperatingChannelBandwidth_" + g_data_5g.MainSSIDIndex_58G] = g_data_5g.OperatingChannelBandwidth;//a only ac only cannot set
    }

    data["GuardInterval_" + g_data_5g.MainSSIDIndex_58G] = $("#GuardInterval_5g").val();
    data["TransmitPower_" + g_data_5g.MainSSIDIndex_58G] = $("#TransmitPower_5g").val();
    data["RetryTimeout_" + g_data_5g.MainSSIDIndex_58G] = $("#RetryTimeout_5g").val();
    data["Enable_" + g_data_5g.MainSSIDIndex_58G] = g_data_5g.Enable;

    if($("#WlanSpecific_checkbox_5g").prop("checked"))
    {
        data.Specific = "txop_adjust:1";
    }
    else
    {
        data.Specific = "txop_adjust:0";
    }

    return data;
}

function handleChannel() {
    //处理信道
    var channel = $("#Channel_5g").val();
    $("#Channel_5g").html(channelListHTML_5g);

    var showValueArray;
    if ($("#OperatingChannelBandwidth_5g").is(":visible")) {
        if ($("#OperatingChannelBandwidth_5g").val() == '20MHz') {
            showValueArray = new Array(0, 36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161, 165);
        }
        else if ($("#OperatingChannelBandwidth_5g").val() == '80MHz') {
            showValueArray = new Array(0, 36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161);
        }
        else if ($("#OperatingChannelBandwidth_5g").val() == '160MHz') {
            showValueArray = new Array(0, 36, 40, 44, 48, 52, 56, 60, 64);
        }
        else if ($("#OperatingChannelBandwidth_5g").val() == 'Auto' || $("#OperatingChannelBandwidth_5g").val() == '40MHz') {
            showValueArray = new Array(0, 36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161);
        }
    }
    else {
        showValueArray = new Array(0, 36, 40, 44, 48, 52, 56, 60, 64, 149, 153, 157, 161, 165);
    }

    $("#Channel_5g option").each(function () {
        var singlevalue = $(this).val();
        var found = false;
        for (var i = 0; i < showValueArray.length; i++) {
            if (singlevalue == showValueArray[i]) {
                found = true;
            }
        }
        if (!found) {
            $("#Channel_5g option[value='" + singlevalue + "']").remove();
        }
    });

    $("#Channel_5g").val(channel);
}

function displayControl() {
    if ($("#OperatingStandards").val().indexOf("n") >= 0 || $("#OperatingStandards").val().indexOf("ax") >= 0) {
        $(".mode_n").show();
    }
    else {
        $(".mode_n").hide();
    }
}

function displayControl_5g() {
    var bandWidth = $("#OperatingChannelBandwidth_5g").val();//频宽
    $("#OperatingChannelBandwidth_5g").html(bandWidthListHtml_5g);
    if (!parent.g_ax3000_flag && $("#OperatingStandards_5g").val().indexOf('ax') < 0)//无线模式
    {
        $("#OperatingChannelBandwidth_5g option[value='160MHz']").remove();
    }
    // if ($("#OperatingStandards_5g").val() != "a") {
        // $(".mode_n").show();
    // }
    // else {
        // $(".mode_n").hide();
    // }

    if ($("#OperatingStandards_5g").val().indexOf('ac') < 0 && $("#OperatingStandards_5g").val().indexOf('ax') < 0) //只有ac或ax模式可选80M频宽
    {
        $("#OperatingChannelBandwidth_5g option[value='80MHz']").remove();
    }

    if ($("#OperatingStandards_5g").val().indexOf('ax') < 0)
    {
        $("#OperatingChannelBandwidth_5g option[value='160MHz']").remove();
    }
   $("#OperatingChannelBandwidth_5g").val(bandWidth);
}