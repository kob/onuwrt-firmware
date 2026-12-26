var sessionidstr = "";
var voicedata;
var garea_code;
var FXSPortEnable_checkbox_disabled = false;
var PS_PortID_disabled = [];
var line_enable_disabled = false;

var DirectoryNumber_text_disabled = [];
var AuthUserName_text_disabled = [];
var AuthPassword_password_disabled = [];

var mmstrchange;
var mmstrchangeArr = new Array();

for (var i = 0; i < parent.g_voice_port_num; i++) {
     DirectoryNumber_text_disabled[i] = "false";
     AuthUserName_text_disabled[i] = "false";
     AuthPassword_password_disabled[i] = "false";
     PS_PortID_disabled[i] = "false";
}

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
    });


    $(".main_item_name").each(function (i) {
        $(this).css('width', "210px");
    });

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    $("input:checkbox").bind("click", function () {
        displayControl();
    });

    $("#servicevoip_H248ConfigMethod").bind("click", function () {
        displayControl();
    });

    $("#ServerType_select").bind("change", function () {
        $("#ServerType_select").attr("disabled", true);
        serverTypeChange();
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/voice_base", initPage);
    }
    else {
        XHR.get("get_voice_base_info", null, initPage);
    }

    if (garea_code == "Yunnan") {
        //$("#DeviceID_text")[0].type = 'password';
        document.getElementById('DeviceID_YNtext').style.display = '';
        document.getElementById('DeviceID_text').style.display = 'none';
    }
    else {
        //$("#DeviceID_text")[0].type = 'text';
        document.getElementById('DeviceID_YNtext').style.display = 'none';
        document.getElementById('DeviceID_text').style.display = '';
    }

});

function initValidate() {
    $("#voice_base_form").validate({
        debug: true,
        rules: {
            "ProxyServer_text": { required: true, maxlength: 256 },
            "ProxyServerPort_text": { required: true, range_int: [1025, 65535] },
            "RegistrarServer_text": { required: true, maxlength: 256 },
            "RegistrarServerPort_text": { required: true, range_int: [1025, 65535] },
            "OutboundProxy_text": { required: true, maxlength: 256 },
            "OutboundProxyPort_text": { required: true, range_int: [1025, 65535] },
            "StandbyProxyServer_text": { required: true, maxlength: 256 },
            "StandbyProxyServerPort_text": { required: true, range_int: [1025, 65535] },
            "StandbyRegistrarServer_text": { required: true, maxlength: 256 },
            "StandbyRegistrarServerPort_text": { required: true, range_int: [1025, 65535] },
            "StandbyOutboundProxy_text": { required: true, maxlength: 256 },
            "StandbyOutboundProxyPort_text": { required: true, range_int: [1025, 65535] },

            "AuthUserName_text_1": { required: true, maxlength: 64 },
            "AuthPassword_password_1": { required: true, maxpasslength: 64 },           
            "AuthUserName_text_2": { required: true, maxlength: 64 },
            "AuthPassword_password_2": { required: true, maxpasslength: 64 },
            "AuthUserName_text_3": { required: true, maxlength: 64 },
            "AuthPassword_password_3": { required: true, maxpasslength: 64 },
            "AuthUserName_text_4": { required: true, maxlength: 64 },
            "AuthPassword_password_4": { required: true, maxpasslength: 64 },

            "MediaGatewayPort_text": { range_int: [1025, 65535] },
            "MediaGatewayControler_text": { maxlength: 64 },
            "MediaGatewayControlerPort_text": { range_int: [1025, 65535] },
            "StandbyMediaGatewayControler_text": { maxlength: 64 },
            "StandbyMediaGatewayControlerPort_text": { range_int: [1025, 65535] },
            "DeviceID_text": { maxlength: 64 },
            "DeviceID_YNtext": { maxpasslength: 64 },
            "PhysicalTermIDPrefix_text": { maxlength: 64 },
            "PhysicalTermIDStart_text": { range: [0, 'f'] },
            "PhysicalTermIDAddLen_text": { range: [1, 'f'] },
            "RTPPrefix_text": { maxlength: 64 },
            "EphemeralTermIDStart_text": { range: [0, 'f'] },
            "EphemeralTermIDAddLen_text": { range: [1, 'f'] },
            "PS_PortID_1": { maxlength: 64 },
            "PS_PortID_2": { maxlength: 64 },
            "PS_PortID_3": { maxlength: 64 },
            "PS_PortID_4": { maxlength: 64 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "PhysicalTermIDStart_text": "请输入大于0的值",
            "PhysicalTermIDAddLen_text": "请输入大于1的值",
            "EphemeralTermIDStart_text": "请输入大于0的值",
            "EphemeralTermIDAddLen_text": "请输入大于1的值"
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate mac filter ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate mac filter failed.....");
            return false;
        }
    });
}

function disableLine() {
    if ($("#ServerType_select").val() != 2) //H.248
    {
        for (i = 1; i <= voicedata.voice_port_num; i++) {
            $("#line_enable_" + i).attr("disabled", true);
            line_enable_disabled = true;
        }
    }
}

function enableLine() {
    if ($("#ServerType_select").val() != 2) //H.248
    {
        for (i = 1; i <= voicedata.voice_port_num; i++) {
            $("#line_enable_" + i).attr("disabled", false);
        }
    }
}

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    setTimeout(function () { $("#ServerType_select").attr("disabled", false); }, 15000);

    if (getdata && getdata.voice_base) {
        voicedata = getdata.voice_base;
        $("#ServerType_select").val(voicedata.ServerType);
        if (voicedata.ServerType == 2) {
            $("#MediaGatewayPort_text").val(voicedata.MediaGatewayPort);
            $("#MediaGatewayControler_text").val(voicedata.MediaGatewayControler);
            $("#MediaGatewayControlerPort_text").val(voicedata.MediaGatewayControlerPort);
            $("#StandbyMediaGatewayControler_text").val(voicedata.StandbyMediaGatewayControler);
            $("#StandbyMediaGatewayControlerPort_text").val(voicedata.StandbyMediaGatewayControlerPort);
            $("#DeviceIDType_text").val(voicedata.DeviceIDType);
            if (garea_code == "Yunnan") {
                mmstrchange = new fhHidePassword('DeviceID_YNtext', voicedata.DeviceID);
            }
            else {
                $("#DeviceID_text").val(voicedata.DeviceID);
            }

            if (garea_code == "Zhejiang") {
                $("#register_type").css("display", "");
            }
            else {
                $("#register_type").css("display", "none");
            }
            $("#MessageEncodingType_text").val(voicedata.MessageEncodingType);
            $("#PhysicalTermIDPrefix_text").val(voicedata.PhysicalTermIDPrefix);
            $("#PhysicalTermIDStart_text").val(voicedata.PhysicalTermIDStart);
            $("#PhysicalTermIDAddLen_text").val(voicedata.PhysicalTermIDAddLen);
            $("#RTPPrefix_text").val(voicedata.RTPPrefix);
            $("#EphemeralTermIDStart_text").val(voicedata.EphemeralTermIDStart);
            $("#EphemeralTermIDAddLen_text").val(voicedata.EphemeralTermIDAddLen);
            $("#servicevoip_H248ConfigMethod").val(voicedata.PhysicalTermIDConfigMethod);
            for (i = 1; i <= voicedata.voice_port_num; i++) {
                var eid = "FXSPortEnable_checkbox_" + i;
                setCheckbox(eid, eval("voicedata.Enable" + i));

                $("#PS_PortID_" + i).val(eval("voicedata.PhysicalTermID" + i));
            }
        }
        else //sip, ims
        {
            $("#ProxyServer_text").val(voicedata.ProxyServer);
            $("#ProxyServerPort_text").val(voicedata.ProxyServerPort);
            $("#RegistrarServer_text").val(voicedata.RegistrarServer);
            $("#RegistrarServerPort_text").val(voicedata.RegistrarServerPort);
            $("#OutboundProxy_text").val(voicedata.OutboundProxy);
            $("#OutboundProxyPort_text").val(voicedata.OutboundProxyPort);

            $("#StandbyProxyServer_text").val(voicedata.StandbyProxyServer);
            $("#StandbyProxyServerPort_text").val(voicedata.StandbyProxyServerPort);
            $("#StandbyRegistrarServer_text").val(voicedata.StandbyRegistrarServer);
            $("#StandbyRegistrarServerPort_text").val(voicedata.StandbyRegistrarServerPort);
            $("#StandbyOutboundProxy_text").val(voicedata.StandbyOutboundProxy);
            $("#StandbyOutboundProxyPort_text").val(voicedata.StandbyOutboundProxyPort);

            for (i = 1; i <= voicedata.voice_port_num; i++) {
                var eid = "line_enable_" + i;
                setCheckbox(eid, eval("voicedata.Enable" + i));
                $("#DirectoryNumber_text_" + i).val(eval("voicedata.DirectoryNumber" + i));
                $("#AuthUserName_text_" + i).val(eval("voicedata.AuthUserName" + i));
                mmstrchangeArr["mmstrchange" + i] = new fhHidePassword('AuthPassword_password_' + i, eval("voicedata.AuthPassword" + i));
            }
        }
    }

    displayControl();

    if (garea_code == "Sichuan") {
        if (parent.g_pol_flag == 1) {
            enableLine();
        } else {
            disableLine();
        }
    }

}

function displayControl() {
    if ($("#ServerType_select").val() == 2) //H.248
    {
        $("#h248_div").show();
        $("#sip_div").hide();
        for (i = 1; i <= voicedata.voice_port_num; i++) {
            $("#h248_line_" + i).show();
            if (parent.g_pol_flag == 1) {
                if (getCheckbox("FXSPortEnable_checkbox_" + i) == 0) {
                    $("#PS_PortID_" + i).attr("disabled", true);
                }
                else {
                    $("#PS_PortID_" + i).attr("disabled", false);
                }
            } else {
                if (getCheckbox("FXSPortEnable_checkbox_" + i) == 0) {
                    $("#PS_PortID_" + i).attr("disabled", true);
                    PS_PortID_disabled[i-1] = true;
                }
                else {
                    $("#PS_PortID_" + i).attr("disabled", false);
                    PS_PortID_disabled[i-1] = false
                }                
            }
        }
        if ($("#servicevoip_H248ConfigMethod").val() == 0) {
            $("#physicalterm_div").show();
            $(".portid_div").hide();
        }
        else {
            $("#physicalterm_div").hide();
            $(".portid_div").show();
        }
    }
    else //sip ims
    {
        $("#h248_div").hide();
        $("#sip_div").show();
        if (garea_code == "Zhejiang") 
        {
            $("#terminal_register").css("display", "");
        }
        else 
        {
            $("#terminal_register").css("display", "none");
        }
        for (i = 1; i <= voicedata.voice_port_num; i++) {
            $("#line_div_" + i).show();
            if (parent.g_pol_flag == 1) {
                if (getCheckbox("line_enable_" + i) == 0) {
                    $("#DirectoryNumber_text_" + i).attr("disabled", true);
                    $("#AuthUserName_text_" + i).attr("disabled", true);
                    $("#AuthPassword_password_" + i).attr("disabled", true);
                } else {
                    $("#DirectoryNumber_text_" + i).attr("disabled", false);
                    $("#AuthUserName_text_" + i).attr("disabled", false);
                    $("#AuthPassword_password_" + i).attr("disabled", false);
                }
            } else {
                if (garea_code == "Sichuan") {
                    $("#DirectoryNumber_text_" + i).attr("disabled", true);
                    $("#AuthUserName_text_" + i).attr("disabled", true);
                    $("#AuthPassword_password_" + i).attr("disabled", true);
                    DirectoryNumber_text_disabled[i-1] = true;
                    AuthUserName_text_disabled[i-1] = true;
                    AuthPassword_password_disabled[i-1] = true;
                }
                else if (garea_code == "Yunnan") {
                    if ($("#DirectoryNumber_text_" + i).val() == "" || $("#DirectoryNumber_text_" + i).val() == "NULL") {
                        $("#DirectoryNumber_text_" + i).attr('disabled', false);
                        DirectoryNumber_text_disabled[i-1] = false;
                    }
                    else {
                        $("#DirectoryNumber_text_" + i).attr('disabled', true);
                        DirectoryNumber_text_disabled[i-1] = true;
                    }
                    if ($("#AuthUserName_text_" + i).val() == "" || $("#AuthUserName_text_" + i).val() == "NULL") {
                        $("#AuthUserName_text_" + i).attr('disabled', false);
                        AuthUserName_text_disabled[i-1] = false;
                    }
                    else {
                        $("#AuthUserName_text_" + i).attr('disabled', true);
                        AuthUserName_text_disabled[i-1] = true;
                    }
                    if ($("#AuthPassword_password_" + i).val() == "" || $("#AuthPassword_password_" + i).val() == "NULL") {
                        $("#AuthPassword_password_" + i).attr('disabled', false);
                        AuthPassword_password_disabled[i-1] = false;
                    }
                    else {
                        $("#AuthPassword_password_" + i).attr('disabled', true);
                        AuthPassword_password_disabled[i-1] = true;
                    }
                }
                else {
                    if (getCheckbox("line_enable_" + i) == 0) {
                        $("#DirectoryNumber_text_" + i).attr("disabled", true);
                        $("#AuthUserName_text_" + i).attr("disabled", true);
                        $("#AuthPassword_password_" + i).attr("disabled", true);
                        DirectoryNumber_text_disabled[i-1] = true;
                        AuthUserName_text_disabled[i-1] = true;
                        AuthPassword_password_disabled[i-1] = true;
                    }
                    else {
                        $("#DirectoryNumber_text_" + i).attr("disabled", false);
                        $("#AuthUserName_text_" + i).attr("disabled", false);
                        $("#AuthPassword_password_" + i).attr("disabled", false);
                        DirectoryNumber_text_disabled[i-1] = false;
                        AuthUserName_text_disabled[i-1] = false;
                        AuthPassword_password_disabled[i-1] = false;
                    }
                }
            }
        }
    }
}

function serverTypeChange() {
    var postdata = new Object();
    postdata.action = "typechange";
    postdata.ServerType = $("#ServerType_select").val();
    XHR.post("set_voice_base_info", postdata, null);
    showOrHideLoadingWindowFromIframe("show");
    setTimeout(function () {
        XHR.get("get_voice_base_info", null, initPage);
    }, 2000);
}

function saveApply() {
    if (!$("#voice_base_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();
    postdata.action = "setvalue";
    postdata.ServerType = $("#ServerType_select").val();
    if ($("#ServerType_select").val() == 2)//h248
    {
        $("#MediaGatewayPort_text").val() == '' ? postdata.MediaGatewayPort = '0' : postdata.MediaGatewayPort = $("#MediaGatewayPort_text").val();
        $("#MediaGatewayControler_text").val() == '' ? postdata.MediaGatewayControler = '0.0.0.0' : postdata.MediaGatewayControler = $("#MediaGatewayControler_text").val();
        $("#MediaGatewayControlerPort_text").val() == '' ? postdata.MediaGatewayControlerPort = '0' : postdata.MediaGatewayControlerPort = $("#MediaGatewayControlerPort_text").val();
        $("#StandbyMediaGatewayControler_text").val() == '' ? postdata.StandbyMediaGatewayControler = '0.0.0.0' : postdata.StandbyMediaGatewayControler = $("#StandbyMediaGatewayControler_text").val();
        $("#StandbyMediaGatewayControlerPort_text").val() == '' ? postdata.StandbyMediaGatewayControlerPort = '0' : postdata.StandbyMediaGatewayControlerPort = $("#StandbyMediaGatewayControlerPort_text").val();
        $("#PhysicalTermIDPrefix_text").val() == '' ? postdata.PhysicalTermIDPrefix = 'NULL' : postdata.PhysicalTermIDPrefix = $("#PhysicalTermIDPrefix_text").val();
        $("#PhysicalTermIDStart_text").val() == '' ? postdata.PhysicalTermIDStart = 'NULL' : postdata.PhysicalTermIDStart = $("#PhysicalTermIDStart_text").val();
        $("#PhysicalTermIDAddLen_text").val() == '' ? postdata.PhysicalTermIDAddLen = '0' : postdata.PhysicalTermIDAddLen = $("#PhysicalTermIDAddLen_text").val();
        $("#RTPPrefix_text").val() == '' ? postdata.RTPPrefix = 'NULL' : postdata.RTPPrefix = $("#RTPPrefix_text").val();
        $("#EphemeralTermIDStart_text").val() == '' ? postdata.EphemeralTermIDStart = 'NULL' : postdata.EphemeralTermIDStart = $("#EphemeralTermIDStart_text").val();
        $("#EphemeralTermIDAddLen_text").val() == '' ? postdata.EphemeralTermIDAddLen = '0' : postdata.EphemeralTermIDAddLen = $("#EphemeralTermIDAddLen_text").val();

        postdata.DeviceIDType = $('#DeviceIDType_text').val();

        var DeviceID = garea_code == "Yunnan" ? $('#DeviceID_YNtext').val() : $('#DeviceID_text').val();
        if (DeviceID == '') {
            if ('0' == $('#DeviceIDType_text').val()) {
                DeviceID = '0.0.0.0';
                $('#DeviceID_YNtext').val('0.0.0.0');
            }
            else {
                DeviceID = 'NULL';
            }
        }
        else {
            DeviceID = DeviceID;
        }
        
        if ( garea_code == "Yunnan" )
        {
            postdata.DeviceID = mmstrchange.getSubmitVal();
        }
        else
        {
            postdata.DeviceID = DeviceID;
        }

        postdata.MessageEncodingType = $('#MessageEncodingType_text').val();
        postdata.PhysicalTermIDConfigMethod = $('#servicevoip_H248ConfigMethod').val();

        for (i = 1; i <= voicedata.voice_port_num; i++) {
            if (parent.g_pol_flag == 1) {
                if (getCheckbox("FXSPortEnable_checkbox_" + i)) {
                    postdata["Enable" + i] = "Enabled";
                    postdata["PhysicalTermID" + i] = $("#PS_PortID_" + i).val();
                }
                else {
                    postdata["Enable" + i] = "Disabled";
                    postdata["PhysicalTermID" + i] = eval("voicedata.PhysicalTermID" + i);
                }
            } else {
                if (!FXSPortEnable_checkbox_disabled) {
                    if (getCheckbox("FXSPortEnable_checkbox_" + i)) {
                        postdata["Enable" + i] = "Enabled";
                    }
                    else {
                        postdata["Enable" + i] = "Disabled";
                    }
                } else {
                    postdata["Enable" + i] = eval("voicedata.Enable" + i);
                }
                if (!PS_PortID_disabled[i-1]) {
                    postdata["PhysicalTermID" + i] = $("#PS_PortID_" + i).val();
                } else {
                    postdata["PhysicalTermID" + i] = eval("voicedata.PhysicalTermID" + i);
                }
            }
        }
    }
    else //sip ims
    {
        if (garea_code == "Zhejiang") {
            var ProxyServer_text = $("#ProxyServer_text").val();
            var reg = /^(?=^.{3,255}$)[a-zA-Z0-9][-a-zA-Z0-9]{0,62}(\.[a-zA-Z0-9][-a-zA-Z0-9]{0,62})+$/;   //域名校验

            if ((ProxyServer_text == '0.0.0.0') || (false == isValidIpAddress(ProxyServer_text) && false == reg.test(ProxyServer_text))) {
                alert("输入的代理服务器不合法");
                return;
            }
        }

        //服务器地址不能包含空格
        if ($("#ProxyServer_text").val().indexOf(' ') != -1 || $("#RegistrarServer_text").val().indexOf(' ') != -1
            || $("#OutboundProxy_text").val().indexOf(' ') != -1 || $("#StandbyProxyServer_text").val().indexOf(' ') != -1
            || $("#StandbyRegistrarServer_text").val().indexOf(' ') != -1 || $("#StandbyOutboundProxy_text").val().indexOf(' ') != -1) {
            alert("输入的服务器地址不允许包含空格");
            return;
        }
        postdata.ProxyServer = $("#ProxyServer_text").val();
        postdata.ProxyServerPort = $("#ProxyServerPort_text").val();
        postdata.RegistrarServer = $("#RegistrarServer_text").val();
        postdata.RegistrarServerPort = $("#RegistrarServerPort_text").val();
        postdata.OutboundProxy = $("#OutboundProxy_text").val();
        postdata.OutboundProxyPort = $("#OutboundProxyPort_text").val();
        postdata.StandbyProxyServer = $("#StandbyProxyServer_text").val();
        postdata.StandbyProxyServerPort = $("#StandbyProxyServerPort_text").val();
        postdata.StandbyRegistrarServer = $("#StandbyRegistrarServer_text").val();
        postdata.StandbyRegistrarServerPort = $("#StandbyRegistrarServerPort_text").val();
        postdata.StandbyOutboundProxy = $("#StandbyOutboundProxy_text").val();
        postdata.StandbyOutboundProxyPort = $("#StandbyOutboundProxyPort_text").val();
        for (i = 1; i <= voicedata.voice_port_num; i++) {
            if (parent.g_pol_flag == 1) {
                if (getCheckbox("line_enable_" + i)) {
                    postdata["Enable" + i] = "Enabled";
                    postdata["DirectoryNumber" + i] = $("#DirectoryNumber_text_" + i).val();
                    postdata["AuthUserName" + i] = $("#AuthUserName_text_" + i).val();
                    postdata["AuthPassword" + i] = mmstrchangeArr["mmstrchange" + i].getSubmitVal();
                }
                else {
                    postdata["Enable" + i] = "Disabled";
                    postdata["DirectoryNumber" + i] = eval("voicedata.DirectoryNumber" + i);
                    postdata["AuthUserName" + i] = eval("voicedata.AuthUserName" + i);
                }
            } else {
                if (!line_enable_disabled) {
                    if (getCheckbox("line_enable_" + i)) {
                        postdata["Enable" + i] = "Enabled";
                    }
                    else {
                        postdata["Enable" + i] = "Disabled";
                    }
                } else {
                    postdata["Enable" + i] = eval("voicedata.Enable" + i);
                }
                if (!DirectoryNumber_text_disabled[i-1]) {
                    postdata["DirectoryNumber" + i] = $("#DirectoryNumber_text_" + i).val();
                } else {
                    postdata["DirectoryNumber" + i] = eval("voicedata.DirectoryNumber" + i);
                }
                if (!AuthUserName_text_disabled[i-1]) {
                    postdata["AuthUserName" + i] = $("#AuthUserName_text_" + i).val();
                } else {
                    postdata["AuthUserName" + i] = eval("voicedata.AuthUserName" + i);
                }
                
                if (!AuthPassword_password_disabled[i-1]) 
                {
                    postdata["AuthPassword" + i] = mmstrchangeArr["mmstrchange" + i].getSubmitVal();
                }
            }
        }
    }

    postdata.sessionid = sessionidstr;
    XHR.post("set_voice_base_info", postdata, null);
    showOrHideLoadingWindowFromIframe("show");
    setTimeout(function () {
        XHR.get("get_voice_base_info", null, initPage);
    }, 2000);
}


