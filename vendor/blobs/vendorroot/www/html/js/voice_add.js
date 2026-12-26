var sessionidstr = "";
var voicedata = '';

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    $("input:checkbox").bind("click", function () {
        displayControl();
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/voice_add", initPage);
    }
    else {
        XHR.get("get_voice_add_info", null, initPage);
    }
});

function initValidate() {
    $("#voice_add_form").validate({
        debug: true,
        rules: {
            "conferenceuri_1": { required: true, maxlength: 64 },
            "conferenceuri_2": { required: true, maxlength: 64 },
            "conferenceuri_3": { required: true, maxlength: 64 },
            "conferenceuri_4": { required: true, maxlength: 64 },
            "hotlineuri_1": { required: true, maxlength: 64 },
            "hotlineuri_2": { required: true, maxlength: 64 },
            "hotlineuri_3": { required: true, maxlength: 64 },
            "hotlineuri_4": { required: true, maxlength: 64 },
            "L1_HotlineTimer": { required: true, min: 0 },
            "L2_HotlineTimer": { required: true, min: 0 },
            "L3_HotlineTimer": { required: true, min: 0 },
            "L4_HotlineTimer": { required: true, min: 0 },
            "HeartbeatCycle": { required: true, min: 1 },
            "HeartbeatCount": { required: true, min: 1 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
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


function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.voice_add) {
        voicedata = getdata.voice_add;

        $("#TimeSyncMode").val(voicedata.TimeSyncMode);
        if ("SDMF" == voicedata.CountryRegion) {
            $("#CountryRegion").val("MDMF");
        }
        else {
            $("#CountryRegion").val(voicedata.CountryRegion);
        }
        if (voicedata.ServerType == 0) {
            setCheckbox("PolarityReversalMode", voicedata.PolarityReversalMode);
            $("#ThreePartyInIMS").val(voicedata.ThreePartyInIMS);
            
            for(var i=1; i<=voicedata.voice_port_num; i++) {
                setCheckbox("EnableSubsAfterReg_" + i, eval("voicedata.EnableSubsAfterReg" + i));
                $("#conferenceuri_" + i).val(eval("voicedata.conferenceuri" + i));
                $("#hotlineuri_" + i).val(eval("voicedata.hotlineuri" + i));
            } 
        }
        else if (voicedata.ServerType == 1) {
            setCheckbox("PolarityReversalMode", voicedata.PolarityReversalMode);
            
            for(var i=1; i<=voicedata.voice_port_num; i++) {
                $("#L" + i + "_HotlineTimer").val(eval("voicedata.L" + i + "_HotlineTimer"));
                $("#hotlineuri_" + i).val(eval("voicedata.HotlineNumber" + i));
                setCheckbox("HotlineEnable_" + i, eval("voicedata.HotlineEnable" + i));
                setCheckbox("ThreeWayCallingEnable_" + i, eval("voicedata.ThreeWayCallingEnable" + i));
                setCheckbox("CallWaitingEnable_" + i, eval("voicedata.CallWaitingEnable" + i));
            }
        }
        else if (voicedata.ServerType == 2) {
            setCheckbox("HeartbeatMode", voicedata.HeartbeatMode);
            $("#HeartbeatCycle").val(voicedata.HeartbeatCycle);
            $("#HeartbeatCount").val(voicedata.HeartbeatCount);
            $("#heartbeatstyle").val(voicedata.heartbeatstyle);
        }

        if(parent.area_code == "Zhejiang" && (voicedata.ServerType == 0 || voicedata.ServerType == 1))
        {
            setCheckbox("HeartbeatMode", voicedata.HeartbeatMode);
            $("#HeartbeatCycle").val(voicedata.HeartbeatCycle);
            $("#HeartbeatCount").val(voicedata.HeartbeatCount);
            $("#heartbeatstyle").val(voicedata.heartbeatstyle);
        }
    }

    displayControl();
}



function extraValidCheck() {
    var error_num = 0;


    if (error_num > 0) {
        return false;
    }
    return true;
}

function displayControl() {    
    $(".sip_item,.h248_item,.ims_item").each(function (i) {
        $(this).hide();
    });
    if (voicedata.ServerType == 0) {
        $(".ims_item").each(function (i) {
            $(this).show();
        });
        $(".ims_line2_item").hide();
        $(".ims_line3_item").hide();
        $(".ims_line4_item").hide();
        if (voicedata.voice_port_num > 1) {
            $(".ims_line2_item").show();
        }
        if (voicedata.voice_port_num > 2) {
            $(".ims_line3_item").show();
        }
        if (voicedata.voice_port_num > 3) {
            $(".ims_line4_item").show();
        }
    }
    else if (voicedata.ServerType == 1) {
        $(".sip_item").each(function (i) {
            $(this).show();
        });
        $(".sip_line2_item").hide();
        $(".sip_line3_item").hide();
        $(".sip_line4_item").hide();
        if (voicedata.voice_port_num > 1) {
            $(".sip_line2_item").show();
        }
        if (voicedata.voice_port_num > 2) {
            $(".sip_line3_item").show();
        }
        if (voicedata.voice_port_num > 3) {
            $(".sip_line4_item").show();
        }
        for(var i=1; i<=voicedata.voice_port_num; i++) {
            if (getCheckbox("HotlineEnable_" + i) == 0) {
                $("#L" + i + "_HotlineTimer").attr("disabled", true);
                $("#hotlineuri_" + i).attr("disabled", true);
            }
            else {
                $("#L" + i + "_HotlineTimer").attr("disabled", false);
                $("#hotlineuri_" + i).attr("disabled", false);
            }
        }   
    }
    else if (voicedata.ServerType == 2) {
        $(".h248_item").each(function (i) {
            $(this).show();
        });
        if (getCheckbox("HeartbeatMode") == 0) {
            $("#HeartbeatCycle").attr("disabled", true);
            $("#HeartbeatCount").attr("disabled", true);
        }
        else {
            $("#HeartbeatCycle").attr("disabled", false);
            $("#HeartbeatCount").attr("disabled", false);
        }
        if (parent.area_code == "Jiangxi" || parent.area_code == "Zhejiang") {
            if (parent.area_code == "Zhejiang") {
                $("#heartbeatstyle").children(".option_2").html("主动心跳检测");
            }
            $("#h248_item_heartbeatstyle").show();
        }
        else {
            $("#h248_item_heartbeatstyle").hide();
        }
        if (parent.area_code == "Jiangxi") {
            $("#heartbeatswitch_title").html("主动心跳开关");
        }
    }

    if(parent.area_code == "Zhejiang" && (voicedata.ServerType == 0 || voicedata.ServerType == 1))
    {
        $(".h248_item").each(function (i){
            $(this).show();
        });
        $("#heartbeatstyle").children(".option_2").html("主动心跳检测");
        if ( getCheckbox("HeartbeatMode") == 0 )
        {
            $("#HeartbeatCycle").attr("disabled", true);
            $("#HeartbeatCount").attr("disabled", true);
        }
        else
        {
            $("#HeartbeatCycle").attr("disabled", false);
            $("#HeartbeatCount").attr("disabled", false);
        }
    }

    if (parent.area_code == "Zhejiang") {
        $("#HeartbeatPeriod").html("心跳时长");
    } else {
        $("#HeartbeatPeriod").html("心跳周期");
    }
}

function saveApply() {
    if (!$("#voice_add_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();
    postdata.ServerType = voicedata.ServerType;
    postdata.TimeSyncMode = $("#TimeSyncMode").val();
    postdata.CountryRegion = $("#CountryRegion").val();
    if (voicedata.ServerType == 0) {
        postdata.PolarityReversalMode = getCheckbox("PolarityReversalMode");
        postdata.ThreePartyInIMS = $("#ThreePartyInIMS").val();
        
        for(var i=1; i<=voicedata.voice_port_num; i++) {
            postdata["EnableSubsAfterReg" + i] = getCheckbox("EnableSubsAfterReg_" + i);
            postdata["conferenceuri" + i] = $("#conferenceuri_" + i).val();
            postdata["hotlineuri" + i] = $("#hotlineuri_" + i).val();
        }
    }
    else if (voicedata.ServerType == 1) {
        postdata.PolarityReversalMode = getCheckbox("PolarityReversalMode");
        for(var i=1; i<=voicedata.voice_port_num; i++) {
            postdata["L" + i + "_HotlineTimer"] = $("#L" + i + "_HotlineTimer").val();
            postdata["HotlineNumber" + i] = $("#hotlineuri_" + i).val();
            postdata["HotlineEnable" + i] = getCheckbox("HotlineEnable_" + i);
            postdata["ThreeWayCallingEnable" + i] = getCheckbox("ThreeWayCallingEnable_" + i);
            postdata["CallWaitingEnable" + i] = getCheckbox("CallWaitingEnable_" + i);
        }
    }
    else if (voicedata.ServerType == 2) {
        postdata.HeartbeatMode = getCheckbox("HeartbeatMode");
        postdata.HeartbeatCycle = $("#HeartbeatCycle").val();
        postdata.HeartbeatCount = $("#HeartbeatCount").val();

        if ($("#h248_item_heartbeatstyle").is(":visible")) {
            postdata.heartbeatstyle = $("#heartbeatstyle").val();
        }
    }

    if(parent.area_code == "Zhejiang" && (voicedata.ServerType == 0 || voicedata.ServerType == 1))
    {
        postdata.heartbeatstyle = $("#heartbeatstyle").val();
        postdata.HeartbeatMode = getCheckbox("HeartbeatMode");
        postdata.HeartbeatCycle = $("#HeartbeatCycle").val();
        postdata.HeartbeatCount = $("#HeartbeatCount").val();
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_voice_add_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


