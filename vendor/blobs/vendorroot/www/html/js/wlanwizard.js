var gPwdStrength = 0;
var gPwdStrength_5g = 0;
var gIsShow5G = 1;
var gData;
$(document).ready(function(){
    //优化滚动条，无需改动
    customScrollBar("html");

    $("#save_button").bind("click", function(){
        saveApply();
    });

    showOrHideLoadingWindow("show");
    XHR.get("get_wlanwizard_info", null, initPage);

    customPasswordInit();

    gPwdStrength = checkPasswordStrength($("#wlsecurity_WPAkeys").val(), "password_tips");
    $("#wlsecurity_WPAkeys").bind("keyup", function(){
        gPwdStrength = checkPasswordStrength($(this).val(), "password_tips");
    });

    gPwdStrength_5g = checkPasswordStrength($("#wlsecurity_WPAkeys_5g").val(), "password_tips_5g");
    $("#wlsecurity_WPAkeys_5g").bind("keyup", function(){
        gPwdStrength_5g = checkPasswordStrength($(this).val(), "password_tips_5g");
    });
});

function initPage(getdata)
{
    showOrHideLoadingWindow("hide");
    
    if (getdata != null)
    {
        if ( getdata.result != "1" )
        {
            window.location.href = "/index.html";
        }
        else
        {
            gData = getdata;
            $("#SSID24G").val(getdata.SSID24G);
            $("#SSID5G").val(getdata.SSID5G);
            $("#wlsecurity_WPAkeys").val("");
            $("#wlsecurity_WPAkeys_5g").val("");
            
            if ( getdata.BeaconType24G.toUpperCase() == "NONE" )
            {
                $(".BeaconType").hide();
                $(".note").html("2.4G无线当前为OPEN模式");
            }
            else
            {
                $(".BeaconType").show();
                $(".note").html("");
            }
            
            if ((getdata.Enable == "1" && getdata.SameSSIDEnable == "1") || getdata.wifi_5g_enable == "0" || getdata.MLOEnable == "1")
            {
                $(".5g_tr").hide();
                gIsShow5G = 0;
                if (getdata.MLOEnable == "1")
                {
                    $(".note_same").html("MLO已开启，5G主SSID无线参数以2.4G主SSID配置为准！");
                }
                else if (getdata.Enable == "1" && getdata.SameSSIDEnable == "1")
                {
                    $(".note_same").html("双频合一已开启！");
                }
                else
                {
                    $(".note_same").html("");
                }
            }
            else
            {
                $(".5g_tr").show();
                $(".note_same").html("");
                gIsShow5G = 1;
                if ( getdata.BeaconType5G.toUpperCase() == "NONE" )
                {
                    $(".BeaconType5g").hide();
                    $(".note_5g").html("5G无线当前为OPEN模式");
                }
                else
                {
                    $(".BeaconType5g").show();
                    $(".note_5g").html("");
                }
            }
            
            if ( $("#wlsecurity_WPAkeys").is(":visible") || $("#wlsecurity_WPAkeys_5g").is(":visible") )
            {
                $(".note_key").html("该页面密钥只可修改，无法查看密钥。密钥建议至少8位且包括数字、小写字母、大写字母、特殊符号4类中的至少3类！");
            }
            else
            {
                $(".note_key").html("");
            }
        }
    }
}

function saveApply()
{
    if (true != checkData())
    {
        return false;
    }

    showOrHideLoadingWindow("show");

    var postdata = new Object();
    postdata.SSID24G = $("#SSID24G").val();
    postdata.PreSharedKey = $("#wlsecurity_WPAkeys").val();
    if (gIsShow5G == 1)
    {
        postdata.SSID5G = $("#SSID5G").val();
        postdata.PreSharedKey2 = $("#wlsecurity_WPAkeys_5g").val();
    }
    else
    {
        postdata.SSID5G = $("#SSID24G").val();
        postdata.PreSharedKey2 = $("#wlsecurity_WPAkeys").val();
    }
    XHR.post("set_wlanwizard_info", postdata, function(response) {
        alert("保存成功");
        initPage(response);
    });
}

function checkData()
{
    var lowpwd = false;
    var lowpwd_5g = false;

    var ssidmun=$("#SSID24G").val();
    var ssidmunidfir=$("#SSID24G").val().substring(0,5);

    var ssidbyte = getStrLeng(ssidmun);
    if(ssidbyte < 1 || ssidbyte > 32 )
    {
        alert("2.4G无线SSID名称最少1个字节，最多32个字节");
        return false;
    }
    for(var i = 0; i < $("#SSID24G").val().length; i++)
    {
        var ch = $("#SSID24G").val().charAt(i);
        if (!((ch == '.') ||  (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A')&&(ch <= 'Z')) || (ch=='@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)) )) /* 0-9,a-z,A-Z,-,_,@ */
        {
            alert("2.4G无线SSID名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
            return false;
        }
    }
    
    if ( $("#wlsecurity_WPAkeys").is(":visible") )
    {
        var wpakeys = $("#wlsecurity_WPAkeys").val();
        var pwdbyte = getStrLeng(wpakeys);
        if ( pwdbyte < 8 || pwdbyte > 63 )
        {
            alert("2.4G SSID 密钥长度范围应为8-63字节");
            return false;
        }
        if (isCnInclude(wpakeys))
        {
            alert("2.4G SSID 密钥不能包含中文字符集");
            return false;
        }
        if(gPwdStrength <= 1)
        {
            lowpwd = true;
        }
    }


    if (gIsShow5G == 1)
    {
        var ssidmun_5g=$("#SSID5G").val();
        var ssidmunidfir_5g=$("#SSID5G").val().substring(0,5);

        var ssidbyte_5g = getStrLeng(ssidmun_5g);
        if(ssidbyte_5g < 1 || ssidbyte_5g > 32)
        {
            alert("5G SSID 名称最少1个字节，最多32个字节");
            return false;
        }
        for(var i = 0; i < $("#SSID5G").val().length; i++)
        {
            var ch = $("#SSID5G").val().charAt(i);
            if (!((ch == '.') ||  (ch == '-') || ((ch >= 0) && (ch <= 9)) || ((ch >= 'a') && (ch <= 'z')) || (ch == '_') || ((ch >= 'A')&&(ch <= 'Z')) || (ch=='@') || ((ch.charCodeAt(0) >= 0x4e00) && (ch.charCodeAt(0) <= 0x9fa5)) )) /* 0-9,a-z,A-Z,-,_,@ */
            {
                alert("5G SSID 名称格式错误，请输入0-9, a-z, A-Z, '.', '-', '_', '@'或中文");
                return false;
            }
        }
        
        if ( $("#wlsecurity_WPAkeys_5g").is(":visible") )
        {
            var wpakeys = $("#wlsecurity_WPAkeys_5g").val();
            var pwdbyte = getStrLeng(wpakeys);
            if ( pwdbyte < 8 || pwdbyte > 63 )
            {
                alert("5G SSID 密钥长度范围应为8-63字节");
                return false;
            }
            if (isCnInclude(wpakeys))
            {
                alert("5G SSID 密钥不能包含中文字符集");
                return false;
            }

            if(gPwdStrength_5g <= 1 && $("#wlsecurity_WPAkeys_5g").is(":visible"))
            {
                lowpwd_5g = true;
            }
        }
    }

    if (lowpwd == true || lowpwd_5g == true)
    {
        var lowpwdtip = "";
        if (lowpwd == true)
        {
            lowpwdtip += "2.4G";
        }
        if (lowpwd_5g == true)
        {
            if (lowpwd == true)
            {
                lowpwdtip += "和";
            }
            lowpwdtip += "5G";
        }
        if(confirm(lowpwdtip + " WiFi密码强度较弱，建议您改为更安全的密码，无论如何都要修改吗？") == false)
        {
            if (lowpwd == true)
            {
                $("#wlsecurity_WPAkeys").focus()
            }
            if (lowpwd_5g == true)
            {
                $("#wlsecurity_WPAkeys_5g").focus();
            }
            return false;
        }
    }
    return true;
}

