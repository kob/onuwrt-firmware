var g_allData;
var g_data;
var g_ssid_index = "1";
var g_validater;

var g_allData_5g;
var g_data_5g;
var g_ssid_index_5g = "9";
var g_validater_5g;

var MLOEnable;
var BandSteeringEnable;
var SameSSIDEnable;
var fgindex;
var isCanSet = true;
var isCanSet5g = true;

var gPwdStrength = 0;
var gPwdStrength_5g = 0;

var pwdModeListHtml =  "<option value='TKIPandAES'>TKIP+AES</option>\
                        <option value='TKIP'>TKIP</option>\
                        <option value='AES'>AES</option>";

var wlan_ssid_index = "<option value='1'>1</option><option value='2'>2</option><option value='3'>3</option><option value='4'>4</option>";
var wlan_ssid_index_5g = "<option value='9'>9</option><option value='10'>10</option><option value='11'>11</option><option value='12'>12</option>";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    if (parent.g_wifi6_device == 1 || parent.g_pol_flag == 1 || parent.g_wifi_cap_enable >= 1) {
        $("#ModeEnabled").prepend('<option value="WPA3-Personal">WPA3-SAE</option><option value="WPA3-Personal-Transition">WPA2-PSK/WPA3-SAE</option>');
    }

    if (parent.g_wifi5g_enable == 1)
    {
        $(".wlan_5g").show();
            
        if (parent.g_wifi6_device == 1 || parent.g_wifi_5g_cap_enable >= 1) {
           
            $("#ModeEnabled_5g").prepend('<option value="WPA3-Personal">WPA3-SAE</option><option value="WPA3-Personal-Transition">WPA2-PSK/WPA3-SAE</option>');
        }
    }
    else
    {
        $(".wlan_5g").hide();
    }

    customSwitchInit();
    customPasswordInit();
    //validate and submit
    initPage();
    initValidate();

    //bind WIFI switch click event
    $("#Enable").bind("click", function () {
        changeDisCondition("");
    });

    $("#ModeEnabled").change(function () {
        checkShowHideElement("");
    });

    $("#ssid_index").change(function () {
        g_validater.resetForm();
        g_ssid_index = $("#ssid_index").val();
        initData();
        gPwdStrength = checkPasswordStrength($("#PreSharedKey").val(), "password_tips");
    });
    
    $("#Enable_5g").bind("click", function () {
        changeDisCondition("_5g");
    });

    $("#ModeEnabled_5g").change(function () {
        checkShowHideElement("_5g");
    });
    
    if(parent.area_code == "Jiangsu" || parent.area_code == "Hunan")
    {
        $("#WlanSsidindex_5g_div").show();

        //$("#ssid_index_5g").html(wlan_ssid_index_5g);
        $("#ssid_index_5g").change(function () {
            g_validater_5g.resetForm();
            g_ssid_index_5g = $("#ssid_index_5g").val();
            initData_5g();
            gPwdStrength_5g = checkPasswordStrength($("#PreSharedKey_5g").val(), "password_tips_5g");
        });
    }
    else
    {
        $("#WlanSsidindex_5g_div").hide();
    }
    
    gPwdStrength = checkPasswordStrength($("#PreSharedKey").val(), "password_tips");
    gPwdStrength_5g = checkPasswordStrength($("#PreSharedKey_5g").val(), "password_tips_5g");
    $("#PreSharedKey").bind("keyup", function () {
        gPwdStrength = checkPasswordStrength($(this).val(), "password_tips");
    });
    
    $("#PreSharedKey_5g").bind("keyup", function () {
        gPwdStrength_5g = checkPasswordStrength($(this).val(), "password_tips_5g");
    });
    
});

function changeDisCondition(idmode) {
    if ($("#Enable"+idmode).prop("checked") && !(BandSteeringEnable == "1" && SameSSIDEnable == "1" && $("#ssid_index_5g").val() == fgindex && idmode == "_5g")) {
        $("#SSID"+idmode).attr("disabled", false);
        $("#ModeEnabled"+idmode).attr("disabled", false);
        $("#EncryptionMode"+idmode).attr("disabled", false);
        $("#PreSharedKey"+idmode).attr("disabled", false);
        if (idmode == "_5g")
        {
            $(".password_content_5g > .password_switch_5g").css("background-color", "");
        }
        else
        {
            $(".password_content > .password_switch").css("background-color", "");
        }
    }
    else {
        $("#SSID"+idmode).attr("disabled", true);
        $("#ModeEnabled"+idmode).attr("disabled", true);
        $("#EncryptionMode"+idmode).attr("disabled", true);
        $("#PreSharedKey"+idmode).attr("disabled", true);
        if (idmode == "_5g")
        {
            $(".password_content_5g > .password_switch_5g").css("background-color", $(".password_content_5g > input[type='password']").css("background-color"));
        }
        else
        {
            $(".password_content > .password_switch").css("background-color", $(".password_content > input[type='password']").css("background-color"));
        }
    }
}

function initPage() {
    XHR.get("getWlanTotalEnableCfg", null, function (getdata) {
        MLOEnable = getdata.data.MLOEnable;
        BandSteeringEnable = getdata.data.BandSteeringEnable;
        SameSSIDEnable = getdata.data.SameSSIDEnable;
        fgindex = getdata.data.fgindex;
    });
    
    XHR.get("getMultiWlanBasicSettings", null, fillData);
    XHR.get("getMultiWlanBasicSettings_5G", null, fillData_5g);
    
}

function disConfig() {
   //FTTR子网关mesh开关使能时，显示提示
    if (parent.gateway_type == "fttr_sub" && parent.g_mesh_enable)
    {
        //$(":button").attr("disabled", true);
        $(":text,:password,:checkbox, select, :button").attr("disabled", true);
        $("#ssid_index").removeAttr("disabled");
        $("#ssid_index_5g").removeAttr("disabled");
        $("#tips_div").show();
        $("#tips_content").html("当前处于mesh组网模式，请通过主设备修改WiFi配置。如需修改请关闭组网！");
        isCanSet = false;
        isCanSet5g = false;
    }
    else
    {
        if(MLOEnable == "1")
        {
            if($("#ssid_index").val() == "1")
            {
                for (var i = 0; i < document.getElementById('wlan_basic_settings').elements.length; i++) {
                    document.getElementById('wlan_basic_settings').elements[i].disabled = true;
                }
                $("#ssid_index").removeAttr("disabled");
                $("#tips_div").show();
                $("#tips_content").html("MLO已开启，主SSID参数限制配置！");
            }
            else
            {
                for (var i = 0; i < document.getElementById('wlan_basic_settings').elements.length; i++) {
                    document.getElementById('wlan_basic_settings').elements[i].disabled = false;
                }
            }
            if($("#ssid_index_5g").val() == fgindex)
            {
                for (var i = 0; i < document.getElementById('wlan_basic_settings_5g').elements.length; i++) {
                    document.getElementById('wlan_basic_settings_5g').elements[i].disabled = true;
                }
                $("#ssid_index_5g").removeAttr("disabled");
                $("#tips_div").show();
                $("#tips_content").html("MLO已开启，主SSID参数限制配置,5G主SSID无线参数以2.4G主SSID配置为准！");
            }
            else
            {
                for (var i = 0; i < document.getElementById('wlan_basic_settings_5g').elements.length; i++) {
                    document.getElementById('wlan_basic_settings_5g').elements[i].disabled = false;
                }
            }

            if($("#ssid_index").val() == "1" && $("#ssid_index_5g").val() == fgindex)
            {
                $(":button").attr("disabled", true);
                isCanSet = false;
                isCanSet5g = false;
            }
            else if($("#ssid_index").val() == "1")
            {
                $(":button").attr("disabled", false);
                isCanSet = false;
                isCanSet5g = true;
            }
            else if($("#ssid_index_5g").val() == fgindex)
            {
                $(":button").attr("disabled", false);
                isCanSet = true;
                isCanSet5g = false;
            }
            else
            {
                $(":button").attr("disabled", false);
                $("#tips_div").hide();
                isCanSet = true;
                isCanSet5g = true;
            }
        }
        else if(BandSteeringEnable == "1" && SameSSIDEnable == "1" && $("#ssid_index_5g").val() == fgindex)
        {
            for (var i = 0; i < document.getElementById('wlan_basic_settings_5g').elements.length; i++) {
                document.getElementById('wlan_basic_settings_5g').elements[i].disabled = true;
            }
            $("#ssid_index_5g").removeAttr("disabled");
            $("#Enable_5g").removeAttr("disabled");
            $("#tips_div").show();
            $("#tips_content").html("双频合一已开启，5G主SSID基本配置限制配置！");
            isCanSet = true;
            isCanSet5g = true;
        }
        else
        {
            $("#tips_div").hide();
            isCanSet = true;
            isCanSet5g = true;
        }
    }
    
    if (parent.g_mesh_enable)
    {
        $("#ModeEnabled option").each(function(){
            if ( $(this).val() == "WPA-Personal" || $(this).val() == "WPA3-Personal" )
            {
                $(this).remove();
            }
        });
        $("#ModeEnabled_5g option").each(function(){
            if ( $(this).val() == "WPA-Personal" || $(this).val() == "WPA3-Personal" )
            {
                $(this).remove();
            }
        });
    }
    
    if(MLOEnable == "1")
    {
        $("#ModeEnabled option").each(function(){
            if ( $(this).val() == "WPA-Personal" || $(this).val() == "None" )
            {
                $(this).remove();
            }
        });
        $("#ModeEnabled_5g option").each(function(){
            if ( $(this).val() == "WPA-Personal" || $(this).val() == "None" )
            {
                $(this).remove();
            }
        });
    }
}

function fillData(data) {
    showOrHideLoadingWindowFromIframe("hide");
    g_allData = data;
    
    wlan_ssid_index = "";
    if(g_allData.ssid1 && g_allData.ssid1 != undefined)
    {
        wlan_ssid_index += "<option value='1'>1</option>";
    }
    if(g_allData.ssid2 && g_allData.ssid2 != undefined)
    {
        wlan_ssid_index += "<option value='2'>2</option>";
    }
    if(parent.area_code == "Jiangsu")
    {
        for(var i = 3; i <= 15; i++)
        {
            var gData_index = "g_allData.ssid" + eval(i);
            if(eval(gData_index) && eval(gData_index) != undefined && eval(gData_index).radioidx == "1")
            {
                wlan_ssid_index += "<option value='" + i + "'>" + i + "</option>";
            }
        }
    }
    $("#ssid_index").html(wlan_ssid_index);
    $("#ssid_index").val(g_ssid_index)
    initData();
}

function fillData_5g(data) {
    showOrHideLoadingWindowFromIframe("hide");

    g_allData_5g = data;

    if(parent.area_code == "Jiangsu")
    {
        wlan_ssid_index_5g = "";
        
        for(var i = 1; i <= 15; i++)
        {
            var gData_index = "g_allData_5g.ssid" + eval(i);
            if(eval(gData_index) && eval(gData_index) != undefined && eval(gData_index).radioidx == "2")
            {
                wlan_ssid_index_5g += "<option value='" + i + "'>" + i + "</option>";
            }
        }
        
        $("#ssid_index_5g").html(wlan_ssid_index_5g);
    }
    else if(parent.area_code == "Hunan")
    {
        wlan_ssid_index_5g = "";
        
        for(var i = 9; i <= 10; i++)
        {
            var gData_index = "g_allData_5g.ssid" + eval(i);
            if(eval(gData_index) && eval(gData_index) != undefined && eval(gData_index).radioidx == "2")
            {
                wlan_ssid_index_5g += "<option value='" + i + "'>" + i + "</option>";
            }
        }
        
        $("#ssid_index_5g").html(wlan_ssid_index_5g);
    }

    $("#ssid_index_5g").val(g_ssid_index_5g)

    initData_5g();
}

function initData() {
    g_data = g_allData["ssid" + g_ssid_index];
    if (g_data.Enable == 1) {
        $("#Enable").prop("checked", true);
    } else {
        $("#Enable").prop("checked", false);
    }
    $("#SSID").val(g_data.SSID);

    $("#ModeEnabled").val(g_data.ModeEnabled);
    if(g_data.ModeEnabled.toUpperCase() == "NONE")
    {
        $("#ModeEnabled").val("None");
    }
    $("#EncryptionMode").val(g_data.EncryptionMode);

    $("#PreSharedKey").val(fhdecrypt(g_data.PreSharedKey));

    checkShowHideElement("");
    changeDisCondition("");
    disConfig();
}

function initData_5g() {
    if(parent.area_code == "Jiangsu")
    {
        //g_data_5g = g_allData_5g["ssid" + (g_ssid_index_5g-8)];
        g_data_5g = g_allData_5g["ssid" + (g_ssid_index_5g)];
    }
    else
    {
         //g_data_5g = g_allData_5g["ssid1"];
         g_data_5g = g_allData_5g["ssid" + (g_ssid_index_5g)];
    }
    if (g_data_5g.Enable == 1) {
        $("#Enable_5g").prop("checked", true);
    } else {
        $("#Enable_5g").prop("checked", false);
    }
    $("#SSID_5g").val(g_data_5g.SSID);

    $("#ModeEnabled_5g").val(g_data_5g.ModeEnabled);
    if(g_data_5g.ModeEnabled.toUpperCase() == "NONE")
    {
        $("#ModeEnabled_5g").val("None");
    }
    $("#EncryptionMode_5g").val(g_data_5g.EncryptionMode);

    $("#PreSharedKey_5g").val(fhdecrypt(g_data_5g.PreSharedKey));

    checkShowHideElement("_5g");
    changeDisCondition("_5g");
    disConfig();
}

function saveApply() {
    if ((!$("#wlan_basic_settings").valid() && isCanSet) || (! $("#wlan_basic_settings_5g").valid() && isCanSet5g)) {
        alert("某些项的值无效，请重新填写");
        fiberlog("validate wlanBasicSettings_5G error.");
        return false;
    }
    else {
        var ssidmun = $("#SSID").val();
        var ssidmunidfir = $("#SSID").val().substring(0, 9);
        
        if (isCanSet) 
        {
            if ((parent.area_code == "Sichuan" || parent.area_code == "Henan" || parent.area_code == "Qinghai")
                && ssidmun != "ChinaNet-" && ssidmunidfir != "ChinaNet-") {
                alert("SSID名称必须以ChinaNet-开头!");
                return false;
            }

            for (var i = 0; i < $("#SSID").val().length; i++) {
                var ch = $("#SSID").val().charAt(i);
                if (!((ch == '.') || (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A') && (ch <= 'Z')) || (ch == '@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)))) /* 0-9,a-z,A-Z,-,_,@ */ {
                    alert("WiFi名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
                    return false;
                }
            }

            if ($("#PreSharedKey").is(":visible")) {
                var wlanPass = $("#PreSharedKey").val();
                if (wlanPass.length < 8 || wlanPass.length > 63) {
                    alert('无线网络密钥长度范围应为8-63');
                    return false;
                }
                if (isCnInclude(wlanPass)) {
                    alert('无线网络密钥不能包含中文字符');
                    return false;
                }
            }
        }
        
        var ssidmun_5g = $("#SSID_5g").val();
        var ssidmunidfir_5g = $("#SSID_5g").val().substring(0, 9);

        if (isCanSet5g) 
        {
            if ((parent.area_code == "Sichuan" || parent.area_code == "Henan" || parent.area_code == "Qinghai")
                && ssidmun_5g != "ChinaNet-" && ssidmunidfir_5g != "ChinaNet-") {
                alert("5G无线SSID名称必须以ChinaNet-开头!");
                return false;
            }

            for (var i = 0; i < $("#SSID_5g").val().length; i++) {
                var ch = $("#SSID_5g").val().charAt(i);
                if (!((ch == '.') || (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A') && (ch <= 'Z')) || (ch == '@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)))) /* 0-9,a-z,A-Z,-,_,@ */ {
                    alert("5G WiFi名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
                    return false;
                }
            }

            if ($("#PreSharedKey_5g").is(":visible")) {
                var wlanPass_5g = $("#PreSharedKey_5g").val();
                if (wlanPass_5g.length < 8 || wlanPass_5g.length > 63) {
                    alert('无线网络密钥长度范围应为8-63');
                    return false;
                }
                if (isCnInclude(wlanPass_5g)) {
                    alert('无线网络密钥不能包含中文字符');
                    return false;
                }
            }
        }
        
        var data = buildData();
        var data_5g = buildData_5g();
        showOrHideLoadingWindowFromIframe("show");
        XHR.post("setMultiWlanBasicSettings", data, function(){
            XHR.post("setMultiWlanBasicSettings_5G", data_5g, initPage);
        });
        
    }
}

function initValidate() {
    g_validater = $("#wlan_basic_settings").validate({
        debug: false,
        rules: {
            "data.SSID": { required: true, maxlength: 32 },
            "data.PreSharedKey": { required: true, maxlength: 63, minlength: 8 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "data.SSID": { required: ssidRequiredHint, maxlength: maxLength32 },
            "data.PreSharedKey": { required: passwordRequiredHint, maxlength: maxLength63 }
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate wifi basic settings ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate wifi basic settings failed.....");
            return false;
        }
    });
    
    g_validater_5g = $("#wlan_basic_settings_5g").validate({
        debug: false,
        rules: {
            "data.SSID": { required: true, maxlength: 32 },
            "data.PreSharedKey": { required: true, maxlength: 63, minlength: 8 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "data.SSID": { required: ssidRequiredHint, maxlength: maxLength32 },
            "data.PreSharedKey": { required: passwordRequiredHint, maxlength: maxLength63 }
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate wifi basic settings ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate wifi basic settings failed.....");
            return false;
        }
    });
    
}


function checkShowHideElement(idmode) {
    var BeaconType = $("#ModeEnabled"+idmode).val();//认证模式 WlanAuthMode_select

    switch(BeaconType){
        case "None":
            $("#EncryptionMode"+idmode).attr("disabled", false);//
            //hide("wap_div");
            $("#wap_div"+idmode).hide();
            break;
        case "WPA3-Personal":
        case "WPA3-Personal-Transition":
            var selectMode = $("#EncryptionMode"+idmode).val();//加密模式 WlanPwdMode_select
            $("#EncryptionMode"+idmode).html(pwdModeListHtml);
            if (idmode == "_5g")
            {
                $("#EncryptionMode_5g option").each(function(){
                    if ( $(this).val() != "AES" )
                    {
                        $(this).remove();
                    }
                });
            }
            else
            {
                $("#EncryptionMode option").each(function(){
                    if ( $(this).val() != "AES" )
                    {
                        $(this).remove();
                    }
                });
            }
            $("#EncryptionMode"+idmode).val(selectMode);
            //show("wap_div");
            $("#wap_div"+idmode).show();
            $("#EncryptionMode"+idmode).attr("disabled", false);//
            break;
        default:
            var selectMode = $("#EncryptionMode"+idmode).val();
            $("#EncryptionMode"+idmode).html(pwdModeListHtml);            
            $("#EncryptionMode"+idmode).val(selectMode);
            
            if (idmode == "_5g")
            {
                $("#EncryptionMode_5g option").each(function(){
                    //去掉TKIP加密方式
                    if ( $(this).val() != "AES" )
                    {
                        $(this).remove();
                    }
                });
            }
            else
            {
                $("#EncryptionMode option").each(function(){
                    //fttr网关，去掉TKIP加密方式
                    if ( $(this).val() != "AES" )
                    {
                        $(this).remove();
                    }
                });
            }
            
            //show("wap_div");
            $("#wap_div"+idmode).show();
            $("#EncryptionMode"+idmode).attr("disabled", false);//
            break;
    }
}


function buildData() {
    var data = new Object();
    data.ssid_index = g_data.node_idx;
    data["Enable_" + g_ssid_index] = $("#Enable").prop("checked") ? 1 : 0;
    if (data["Enable_" + g_ssid_index] == 1) {
        data["SSID_" + g_ssid_index] = $("#SSID").val();
        data["ModeEnabled_" + g_ssid_index] = $("#ModeEnabled").val();
        if (data["ModeEnabled_" + g_ssid_index] == "None") {
            data["EncryptionMode_" + g_ssid_index] = g_data.EncryptionMode;
            data["PreSharedKey_" + g_ssid_index] = fhdecrypt(g_data.PreSharedKey);
        }
        else {
            data["EncryptionMode_" + g_ssid_index] = $("#EncryptionMode").val();
            data["PreSharedKey_" + g_ssid_index] = $("#PreSharedKey").val();
        }
    }
    else {
        data["SSID_" + g_ssid_index] = g_data.SSID;
        data["ModeEnabled_" + g_ssid_index] = g_data.ModeEnabled;
        data["EncryptionMode_" + g_ssid_index] = g_data.EncryptionMode;
        data["PreSharedKey_" + g_ssid_index] = fhdecrypt(g_data.PreSharedKey);
    }

    return data;
}


function buildData_5g() {
    var data = new Object();
    data.ssid_index = g_data_5g.node_idx;

    data["Enable_" + g_ssid_index_5g] = $("#Enable_5g").prop("checked") ? 1 : 0;
    if (data["Enable_" + g_ssid_index_5g] == 1) {
        data["SSID_" + g_ssid_index_5g] = $("#SSID_5g").val();
        data["ModeEnabled_" + g_ssid_index_5g] = $("#ModeEnabled_5g").val();
        if (data["ModeEnabled_" + g_ssid_index_5g] == "None") {
            data["EncryptionMode_" + g_ssid_index_5g] = g_data_5g.EncryptionMode;
            data["PreSharedKey_" + g_ssid_index_5g] = fhdecrypt(g_data_5g.PreSharedKey);
        }
        else {
            data["EncryptionMode_" + g_ssid_index_5g] = $("#EncryptionMode_5g").val();
            data["PreSharedKey_" + g_ssid_index_5g] = $("#PreSharedKey_5g").val();
        }
    }
    else {
        data["SSID_" + g_ssid_index_5g] = g_data_5g.SSID;
        data["ModeEnabled_" + g_ssid_index_5g] = g_data_5g.ModeEnabled;
        data["EncryptionMode_" + g_ssid_index_5g] = g_data_5g.EncryptionMode;
        data["PreSharedKey_" + g_ssid_index_5g] = fhdecrypt(g_data_5g.PreSharedKey);
    }

    return data;
}