var gwlanbak = 0;
var gwlanbak2 = 0;
var gPwdStrength = 0;
var gPwdStrength_5g = 0;

$(document).ready(function(){
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    if ( top.g_wifi_enable == "1" && (top.g_wifi_cap_enable == "1" || top.g_wifi_cap_enable == "2") )
    {
        $("#wifi_switch_div1").show();
    }
    else
    {
        $("#wifi_switch_div1").hide();
    }
    if ( top.g_wifi5g_enable == "1" && (top.g_wifi_5g_cap_enable == "1" || top.g_wifi_5g_cap_enable == "2") )
    {
        $("#wifi_switch_div2").show();
    }
    else
    {
        $("#wifi_switch_div2").hide();
    }

    $("#bakEnabled24g").bind("click", function(){
        if (getCheckbox("bakEnabled24g") == 1)
        {
            $("#wifi_ssid2_div").show();
        }
        else
        {
            $("#wifi_ssid2_div").hide();
        }
    });

    $("#bakEnabled5g").bind("click", function(){
        if (getCheckbox("bakEnabled5g") == 1)
        {
            $("#wifi_ssid6_div").show();
        }
        else
        {
            $("#wifi_ssid6_div").hide();
        }
    });

    initPage();
    initValidate();
    customPasswordInit();
    
    gPwdStrength = checkPasswordStrength($("#wlsecurity_WPAkeys").val(), "password_tips");
    gPwdStrength_5g = checkPasswordStrength($("#wlsecurity_WPAkeys6").val(), "password_tips_5g");
    $("#wlsecurity_WPAkeys").bind("keyup", function () {
        gPwdStrength = checkPasswordStrength($(this).val(), "password_tips");
    });
    
    $("#wlsecurity_WPAkeys6").bind("keyup", function () {
        gPwdStrength_5g = checkPasswordStrength($(this).val(), "password_tips_5g");
    });
});

function initPage()
{
    XHR.get("getWlanBakCfg", null, fillData);
}

function saveApply()
{
    if (!$("#wlanbak_settings").valid()) 
    {
        alert("某些项的值无效，请重新填写");
        fiberlog("validate wlanbak error.");
        return false;
    }   
    if (true != dataCheck())
    {
        return;
    }
    showOrHideLoadingWindowFromIframe("show");
    var data = buildData();
    XHR.post("setWlanBakCfg", data, fillData);
}

function initValidate() {
    $("#wlanbak_settings").validate({
        debug: false,
        rules: {
            "data.SSID1": { required: true, maxlength: 32 },
            "data.PreSharedKey1": { required: true, maxlength: 63, minlength: 8 },
            "data.SSID6": { required: true, maxlength: 32 },
            "data.PreSharedKey6": { required: true, maxlength: 63, minlength: 8 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "data.SSID1": { required: ssidRequiredHint, maxlength: maxLength32 },
            "data.PreSharedKey1": { required: passwordRequiredHint, maxlength: maxLength63 },
            "data.SSID6": { required: ssidRequiredHint, maxlength: maxLength32 },
            "data.PreSharedKey6": { required: passwordRequiredHint, maxlength: maxLength63 }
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

function fillData(data)
{
    showOrHideLoadingWindowFromIframe("hide");

    if ( top.g_wifi_enable == "1" && (top.g_wifi_cap_enable == "1" || top.g_wifi_cap_enable == "2") && data.ssid1 && data.PreSharedKey1 )
    {
        gwlanbak = (data.X_FH_Standard_Ex8 == "0" || data.X_FH_Standard_Ex8 == "" ? 0 : 1);
        setCheckbox("bakEnabled24g", gwlanbak);
        if (gwlanbak == 1)
        {
            $("#wlcfg_ssidmun").val(data.ssid8);
            $("#wlsecurity_WPAkeys").val(fhdecrypt(data.PreSharedKey8));
            $("#wifi_ssid2_div").show();
        }
        else
        {
            $("#wlcfg_ssidmun").val(data.ssid1 + "-WiFi5");
            $("#wlsecurity_WPAkeys").val(fhdecrypt(data.PreSharedKey1));
            $("#wifi_ssid2_div").hide();
        }
    }
    if ( top.g_wifi5g_enable == "1" && (top.g_wifi_5g_cap_enable == "1" || top.g_wifi_5g_cap_enable == "2") && data.ssid9 && data.PreSharedKey9 )
    {
        gwlanbak2 = (data.X_FH_Standard_Ex15 == "0" || data.X_FH_Standard_Ex15 == "" ? 0 : 1);
        setCheckbox("bakEnabled5g", gwlanbak2);
        if (gwlanbak2 == 1)
        {
            $("#wlcfg_ssidmun6").val(data.ssid15);
            $("#wlsecurity_WPAkeys6").val(fhdecrypt(data.PreSharedKey15));
            $("#wifi_ssid6_div").show();
        }
        else
        {
            $("#wlcfg_ssidmun6").val(data.ssid9 + "-WiFi5");
            $("#wlsecurity_WPAkeys6").val(fhdecrypt(data.PreSharedKey9));
            $("#wifi_ssid6_div").hide();
        }
    }

}

function dataCheck()
{
    if ($("#wifi_ssid2_div").is(":visible"))
    {
        var ssidmun=$("#wlcfg_ssidmun").val();
        var ssidmunid=$("#wlcfg_ssidmun").val().substring(5);
        var ssidmunidfir=$("#wlcfg_ssidmun").val().substring(0,5);
        var wpakeys = $("#wlsecurity_WPAkeys").val();
        var ssidbyte = getStrLeng(ssidmun);
        var pwdbyte = getStrLeng(wpakeys);   

        if (ssidmun == "")
        {
            alert("2.4G备用WiFi的SSID不能为空！");
            return false;
        }
        else if(ssidbyte < 1 || ssidbyte > 32)
        {
            alert("2.4G备用WiFi的SSID名称最少1个字节，最多32个字节");
            return false;
        }
        for(var i = 0; i < $("#wlcfg_ssidmun").val().length; i++)
        {
            var ch = $("#wlcfg_ssidmun").val().charAt(i);
            if (!((ch == '.') ||  (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A')&&(ch <= 'Z')) || (ch=='@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)) )) /* 0-9,a-z,A-Z,-,_,@ */
            {
                alert("2.4G备用WiFi的SSID名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
                return false;
            }
        }

        if (pwdbyte < 8 || pwdbyte > 63)
        {
            alert("2.4G备用WiFi的无线网络密钥的长度应为8-63字节");
            return false;
        }
        
        if (isCnInclude(wpakeys))
        {
            alert('2.4G备用WiFi的无线网络密钥不能包含中文字符集');
            return false;
        }
    }

    if ($("#wifi_ssid6_div").is(":visible"))
    {
        var ssidmun6=$("#wlcfg_ssidmun6").val();
        var ssidmunid6=$("#wlcfg_ssidmun6").val().substring(5);
        var ssidmunidfir6=$("#wlcfg_ssidmun6").val().substring(0,5);
        var wpakeys6 = $("#wlsecurity_WPAkeys6").val();
        var ssidbyte6 = getStrLeng(ssidmun6);
        var pwdbyte6 = getStrLeng(wpakeys6);
        
        if (ssidmun6 == "")
        {
            alert("5G备用WiFi的SSID不能为空！");
            return false;
        }
        else if(ssidbyte6 < 1 || ssidbyte6 > 32)
        {
            alert("5G备用WiFi的SSID名称最少1个字节，最多32个字节");
            return false;
        }
        for(var i = 0; i < $("#wlcfg_ssidmun6").val().length; i++)
        {
            var ch = $("#wlcfg_ssidmun6").val().charAt(i);
            if (!((ch == '.') ||  (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A')&&(ch <= 'Z')) || (ch=='@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)) )) /* 0-9,a-z,A-Z,-,_,@ */
            {
                alert("5G备用WiFi的SSID名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
                return false;
            }
        }

        if (pwdbyte6 < 8 || pwdbyte6 > 63)
        {
            alert("5G备用WiFi的无线网络密钥的长度应为8-63字节");
            return false;
        }
        
        if (isCnInclude(wpakeys6))
        {
            alert('5G备用WiFi的无线网络密钥不能包含中文字符集');
            return false;
        }

    }

    return true;
}

function buildData()
{
    var data = new Object();
    if ($("#wifi_ssid2_div").is(":visible"))
    {
        data.SSID8 = $("#wlcfg_ssidmun").val();
        data.PreSharedKey = $("#wlsecurity_WPAkeys").val();
        data.X_FH_Standard_Ex8 = "b,g,n";
    }
    else
    {
        data.X_FH_Standard_Ex8 = "0";
    }
    if ($("#wifi_ssid6_div").is(":visible"))
    {
        data.SSID15 = $("#wlcfg_ssidmun6").val();
        data.PreSharedKey2 = $("#wlsecurity_WPAkeys6").val();
        data.X_FH_Standard_Ex15 = "ac";
    }
    else
    {
        data.X_FH_Standard_Ex15 = "0";
    }

    return data;
}
