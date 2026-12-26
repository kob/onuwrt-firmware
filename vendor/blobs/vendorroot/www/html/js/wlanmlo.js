var g_data;
var gPwdStrength = 0;

var pwdModeListHtml =  "<option value='TKIPandAES'>TKIP+AES</option>\
                        <option value='TKIP'>TKIP</option>\
                        <option value='AES'>AES</option>";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");


    $("#ModeEnabled").prepend('<option value="WPA3-Personal">WPA3-SAE</option><option value="WPA3-Personal-Transition">WPA2-PSK/WPA3-SAE</option>');
    

    customSwitchInit();
    customPasswordInit();
    //validate and submit
    initPage();
    initValidate();

    //bind WIFI switch click event
    $("#Enable").bind("click", function () {
        changeDisCondition();
    });

    $("#ModeEnabled").change(function () {
        checkShowHideElement();
    });
    
    gPwdStrength = checkPasswordStrength($("#PreSharedKey").val(), "password_tips");
   
    $("#PreSharedKey").bind("keyup", function () {
        gPwdStrength = checkPasswordStrength($(this).val(), "password_tips");
    });
    
});



function changeDisCondition() {
    if (g_data.Enable == "0" && $("#Enable").prop("checked")) {
        $("#ModeEnabled").val("WPA3-Personal-Transition");
    }

    if ($("#Enable").prop("checked")) {
        //if (!(parent.gateway_type == "fttr_sub" && parent.area_code != "Trunk"))
        
            $("#SSID").attr("disabled", false);
            $("#ModeEnabled").attr("disabled", false);
            $("#EncryptionMode").attr("disabled", false);
            $("#PreSharedKey").attr("disabled", false);
            $(".password_content > .password_switch").css("background-color", "");
        
            $("#ModeEnabled option").each(function(){
                if ( $(this).val() == "WPA-Personal" || $(this).val() == "None" )
                {
                    $(this).remove();
                }
            });
            
        // else
        // {
            // $("#SSID").attr("disabled", true);
            // $("#ModeEnabled").attr("disabled", true);
            // $("#EncryptionMode").attr("disabled", true);
            // $("#PreSharedKey").attr("disabled", true);
            // $(".password_content > .password_switch").css("background-color", $(".password_content > input[type='password']").css("background-color"));
        // }
    }
    else {
        $("#SSID").attr("disabled", true);
        $("#ModeEnabled").attr("disabled", true);
        $("#EncryptionMode").attr("disabled", true);
        $("#PreSharedKey").attr("disabled", true);
        $(".password_content > .password_switch").css("background-color", $(".password_content > input[type='password']").css("background-color"));
       
        if (!parent.g_mesh_enable){
            // 检查选项是否已存在，避免重复添加
            if (!$("#ModeEnabled").has('option[value="WPA3-Personal"]').length) {
                $("#ModeEnabled").append('<option value="WPA3-Personal">WPA3-SAE</option>');
            }
            if (!$("#ModeEnabled").has('option[value="WPA-Personal"]').length) {
                $("#ModeEnabled").append('<option value="WPA-Personal">WPA-PSK</option>');
            }
        }
        
        if (!$("#ModeEnabled").has('option[value="None"]').length) {
            $("#ModeEnabled").append('<option value="None">None</option>');
        }
    }
    
}

function initPage() {

    XHR.get("wlanMLOSettings", null, fillData);
}

function fillData(data) {
    showOrHideLoadingWindowFromIframe("hide");

    g_data = data.data;
    g_data.PreSharedKey = fhdecrypt(g_data.PreSharedKey);
    if (g_data.Enable == 1) {
        $("#Enable").prop("checked", true);
    } else {
        $("#Enable").prop("checked", false);
    }
    $("#SSID").val(g_data.SSID);

    $("#ModeEnabled").val(g_data.ModeEnabled);

    $("#EncryptionMode").val(g_data.EncryptionMode);
    $("#PreSharedKey").val(g_data.PreSharedKey);
    

    
    checkShowHideElement();
    changeDisCondition();
    
    //FTTR子网关，显示提示
    if (parent.gateway_type == "fttr_sub" && parent.g_mesh_enable)
    {
        $(":text,:password,:checkbox, select, :button").attr("disabled", true);
        $("#mlo_tips_div").show();
        $("#mlo_tips_lab").html("当前处于mesh组网模式，请通过主设备修改WiFi配置。如需修改请关闭组网！");
    }
    else
    {
        if(g_data.totalEnable2g == "0" || g_data.totalEnable5g == "0" || g_data.Enable2g == "0" || g_data.Enable5g == "0"
            || g_data.OperatingStandards2g.indexOf("be") == -1 
            || g_data.OperatingStandards5g.indexOf("be") == -1 
            || g_data.ModeEnabled == "WPA-Personal" || g_data.ModeEnabled.toUpperCase() == "NONE"
            || g_data.ModeEnabled5g == "WPA-Personal" || g_data.ModeEnabled5g.toUpperCase() == "NONE") //wifi模块处理联动关闭mlo开关功能        
        {
            $(":text,:password,:checkbox, select, :button").attr("disabled", true);
            $("#mlo_tips_div").show();
            $("#mlo_tips_lab").html("无线模式为802.11be且WiFi开关和主SSID均开启，同时认证模式不为WPA-PSK、NONE时，MLO参数才可配置");
        }
        else
        {
            $(":text,:password,:checkbox, select, :button").removeAttr("disabled");
            $("#mlo_tips_div").hide();
            changeDisCondition();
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
    }
    
}


function saveApply() {
    if (parent.gateway_type == "fttr_sub" && parent.g_mesh_enable)
    {
        return false;
    }
    else
    {
        if (!$("#wlan_basic_settings").valid()) {
            alert("某些项的值无效，请重新填写");
            fiberlog("validate wlanBasicSettings_5G error.");
            return false;
        }
        else {
            var ssidmun = $("#SSID").val();
            var ssidmunidfir = $("#SSID").val().substring(0, 9);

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
            var data = buildData();
            showOrHideLoadingWindowFromIframe("show");
            XHR.post("setWlanMLOCfg", data, initPage);
        }
    }
}

function initValidate() {
    $("#wlan_basic_settings").validate({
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

function checkShowHideElement() {
    var BeaconType = $("#ModeEnabled").val();//认证模式 WlanAuthMode_select

    switch(BeaconType){
        case "None":
            $("#EncryptionMode").attr("disabled", false);//
            //hide("wap_div");
            $("#wap_div").hide();
            break;
        case "WPA3-Personal":
        case "WPA3-Personal-Transition":
            var selectMode = $("#EncryptionMode").val();//加密模式 WlanPwdMode_select
            $("#EncryptionMode").html(pwdModeListHtml);
            $("#EncryptionMode option").each(function(){
                if ( $(this).val() != "AES" )
                {
                    $(this).remove();
                }
            });
            $("#EncryptionMode").val(selectMode);
            //show("wap_div");
            $("#wap_div").show();
            $("#EncryptionMode").attr("disabled", false);//
            break;
        default:
            var selectMode = $("#EncryptionMode").val();
            $("#EncryptionMode").html(pwdModeListHtml);            
            $("#EncryptionMode").val(selectMode);
            //show("wap_div");
            $("#wap_div").show();
            $("#EncryptionMode").attr("disabled", false);//
            break;
    }
    
}

function buildData() {
    var data = new Object();
    data.Enable = $("#Enable").prop("checked") ? 1 : 0;
    if (data.Enable == 1) {
        data.SSID = $("#SSID").val();
        data.ModeEnabled = $("#ModeEnabled").val();
        if (data.ModeEnabled == "None") {
            data.EncryptionMode = g_data.EncryptionMode;
            data.PreSharedKey = g_data.PreSharedKey;
        }
        else {
            data.EncryptionMode = $("#EncryptionMode").val();
            data.PreSharedKey = $("#PreSharedKey").val();
        }
    }
    else {
        data.SSID = g_data.SSID;
        data.ModeEnabled = g_data.ModeEnabled;
        data.EncryptionMode = g_data.EncryptionMode;
        data.PreSharedKey = g_data.PreSharedKey;
    }

    return data;
}
