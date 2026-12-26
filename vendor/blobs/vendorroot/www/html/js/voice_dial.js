var sessionidstr = "";
var voicedata;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/voice_dial", initPage);
    }
    else {
        XHR.get("get_voice_dial_info", null, initPage);
    }
});

function initValidate() {
    $("#voice_dial_form").validate({
        debug: true,
        rules: {
            "DigitMap_text": { required: true, maxlength: 4096 },
            "RingNoAnswerTimer": { required: true, min: 1 },
            "HowlerToneTimer": { required: true, min: 1 },
            "BusyToneTimer": { required: true, min: 1 },
            "StartDialingTimer_text": { required: true, range_int: [10,20] },
            "LongTimerValue_text": { required: true, range: [1, 100] },
            "ShortTimerValue_text": { required: true, range: [1, 100] }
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

    if (getdata != null && getdata.voice_dial) {
        voicedata = getdata.voice_dial;
        // 广东显示定时器
        if((voicedata.area_code == "Guangdong" || voicedata.area_code == "Zhejiang") && voicedata.ServerType != 2){
            $("#voice_timing_div").show();
        };
        if (voicedata.ServerType != 2) {
            setCheckbox("DigitMapEnable_checkbox", voicedata.DigitMapEnable);
            if (voicedata.area_code == "Sichuan") {
                $("#DigitMap_text").attr("disabled", true);
            }
            else {
                $("#DigitMap_text").attr("disabled", false);
            }
            $("#DigitMap_text").val(voicedata.DigitMap);
            $("#DigitMapMode_select").val(voicedata.DigitMapType);
            $("#TWaitTime_select").val(voicedata.TWaitTime);
            $("#DotWaitTime_select").val(voicedata.DotWaitTime);
            $("#OutNumberContainImmediateDialKey_select").val(voicedata.LocalRuleType);
            $("#StartDialingTimer_text").val(parseInt(voicedata.OffHookNoDailTimer / 1000));
            $("#ShortTimerValue_text").val(parseInt(voicedata.InterDigitTimerStd / 1000));
            $("#RingNoAnswerTimer").val(parseInt(voicedata.RingNoAnswerTimer / 1000));
            $("#HowlerToneTimer").val(parseInt(voicedata.HowlerToneTimer / 1000));
            $("#BusyToneTimer").val(parseInt(voicedata.BusyToneTimer / 1000));
            $("#LongTimerValue_text").val(voicedata.InterDigitTimerLong);
        }
        else {
            $("#StartDialingTimer_text").val(voicedata.StartDigitTimer);
            $("#ShortTimerValue_text").val(voicedata.InterDigitTimerShort);
            $("#LongTimerValue_text").val(voicedata.InterDigitTimerLong);
        }
    }

    displayControl();
    
    if(parent.area_code == "Jiangxi"){
        $("#voice_timing_div").show();
        $("#voice_timing2_div").show();
        if ( voicedata.ServerType != 2 )
        {
            $("#RingNoAnswerTimer").val( parseInt(voicedata.RingNoAnswerTimer/1000));
            $("#HowlerToneTimer").val( parseInt(voicedata.HowlerToneTimer/1000));
            $("#BusyToneTimer").val( parseInt(voicedata.BusyToneTimer/1000));
            $("#HowlerToneTimer2").val( parseInt(voicedata.HowlerToneTimer/1000));
        }
        else
        {
            $("#RingNoAnswerTimer").val(voicedata.RingNoAnswerTimer); //久叫不应时间
            $("#HowlerToneTimer").val(voicedata.HowlerToneTimer); //催挂音时间
            $("#BusyToneTimer").val(voicedata.BusyToneTimer); //放忙音时间
            $("#HowlerToneTimer2").val(voicedata.HowlerToneTimer);
        }
    };
    
}


function displayControl() {
    if (voicedata.ServerType != 2) {
        $("#ims_sip_div").show();
    }
    else {
        $("#ims_sip_div").hide();
    }
}

function saveApply() {
    if (!$("#voice_dial_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();
    postdata.ServerType = voicedata.ServerType;
    if (voicedata.ServerType != 2) {
        postdata.DigitMapEnable = getCheckbox("DigitMapEnable_checkbox");
        postdata.DigitMap = $("#DigitMap_text").val();
        postdata.DigitMapType = $("#DigitMapMode_select").val();
        postdata.TWaitTime = $("#TWaitTime_select").val();
        postdata.DotWaitTime = $("#DotWaitTime_select").val();
        postdata.LocalRuleType = $("#OutNumberContainImmediateDialKey_select").val();
        postdata.OffHookNoDailTimer = parseInt($("#StartDialingTimer_text").val()) * 1000;
        postdata.InterDigitTimerStd = parseInt($("#ShortTimerValue_text").val()) * 1000;
        postdata.RingNoAnswerTimer = parseInt($("#RingNoAnswerTimer").val()) * 1000;
        postdata.HowlerToneTimer = parseInt($("#HowlerToneTimer").val()) * 1000;
        postdata.BusyToneTimer = parseInt($("#BusyToneTimer").val()) * 1000;
        postdata.InterDigitTimerLong = $("#LongTimerValue_text").val();
    }
    else {
        postdata.StartDigitTimer = $("#StartDialingTimer_text").val();
        postdata.InterDigitTimerShort = $("#ShortTimerValue_text").val();
        postdata.InterDigitTimerLong = $("#LongTimerValue_text").val();
        
        if(parent.area_code == "Jiangxi")
        {
            postdata.RingNoAnswerTimer = $("#RingNoAnswerTimer").val();
            postdata.HowlerToneTimer = $("#HowlerToneTimer").val();
            postdata.BusyToneTimer = $("#BusyToneTimer").val();
        }
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_voice_dial_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


