var sessionidstr = "";
var voicedata;
var garea_code;
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
    });

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    $("input:checkbox").bind("click", function () {
        displayControl();
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/voice_advance", initPage);
    }
    else {
        XHR.get("get_voice_advance_info", null, initPage);
    }
});

function initValidate() {
    $("#voice_advance_form").validate({
        debug: true,
        rules: {
            "SipLocalPort_text": { required: true, range_int: [1025, 65535] },
            "RegisterExpires_text": { required: true, range_int: [20,65535] },
            "TelephoneEventPayloadType": { required: true, range_int: [96,127] },
            "RegisterRetryInterval_text": { required: true, range_int: [1, 65535] },
            "SessionExpires_text": { required: true, range_int: [120,3600] },
            "RtpPortStart_text": { required: true, range_int: [1026, 65494] },
            "RtpPortEnd_text": { required: true, range_int: [1032, 65535] },
            "SipDSCPMark_text": { required: true, range_int: [0, 63] },
            "RtpDSCPMark_text": { required: true, range_int: [0, 63] },
            "RTP_DSCPMark_text": { required: true, range_int: [0, 63] },
            "DSPRXGain_text_1": { required: true, range: [-14,6] },
            "DSPRXGain_text_2": { required: true, range: [-14,6] },
            "DSPRXGain_text_3": { required: true, range: [-14,6] },
            "DSPRXGain_text_4": { required: true, range: [-14,6] },
            "DSPTXGain_text_1": { required: true, range_int: [-14,6] },
            "DSPTXGain_text_2": { required: true, range_int: [-14,6] },
            "DSPTXGain_text_3": { required: true, range_int: [-14,6] },
            "DSPTXGain_text_4": { required: true, range_int: [-14,6] },
            "FlashMin_text": { required: true, range_int: [50,500] },
            "FlashMax_text": { required: true, range_int: [50,2000] },
            "RingVoltage_text": { required: true, range_int: [45, 65] },
            "Jitterbuffer_min": { required: true },
            "Jitterbuffer_max": { required: true },
            "JBFaxSize": { required: true, range_int: [30,200] },
            "G722Priority_text_1": { required: true, range_int: [1,4] },
            "G722Priority_text_2": { required: true, range_int: [1,4] },
            "G722Priority_text_3": { required: true, range_int: [1,4] },
            "G722Priority_text_4": { required: true, range_int: [1,4] },
            "G722RtpPackageInterval_text_1": { required: true },
            "G722RtpPackageInterval_text_2": { required: true },
            "G722RtpPackageInterval_text_3": { required: true },
            "G722RtpPackageInterval_text_4": { required: true },
            "G711aPriority_text_1": { required: true, range_int: [1, 4] },
            "G711aPriority_text_2": { required: true, range_int: [1, 4] },
            "G711aPriority_text_3": { required: true, range_int: [1, 4] },
            "G711aPriority_text_4": { required: true, range_int: [1, 4] },
            "G711aRtpPackageInterval_text_1": { required: true },
            "G711aRtpPackageInterval_text_2": { required: true },
            "G711aRtpPackageInterval_text_3": { required: true },
            "G711aRtpPackageInterval_text_4": { required: true },
            "G711uPriority_text_1": { required: true, range_int: [1, 4] },
            "G711uPriority_text_2": { required: true, range_int: [1, 4] },
            "G711uPriority_text_3": { required: true, range_int: [1, 4] },
            "G711uPriority_text_4": { required: true, range_int: [1, 4] },
            "G711uRtpPackageInterval_text_1": { required: true },
            "G711uRtpPackageInterval_text_2": { required: true },
            "G711uRtpPackageInterval_text_3": { required: true },
            "G711uRtpPackageInterval_text_4": { required: true },
            "G729Priority_text_1": { required: true, range_int: [1, 4] },
            "G729Priority_text_2": { required: true, range_int: [1, 4] },
            "G729Priority_text_3": { required: true, range_int: [1, 4] },
            "G729Priority_text_4": { required: true, range_int: [1, 4] },
            "G729RtpPackageInterval_text_1": { required: true },
            "G729RtpPackageInterval_text_2": { required: true },
            "G729RtpPackageInterval_text_3": { required: true },
            "G729RtpPackageInterval_text_4": { required: true }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate voice_advance ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate voice_advance failed.....");
            return false;
        }
    });
}

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.voice_advance) {
        voicedata = getdata.voice_advance;
        $("#URIType_select").val(voicedata.URIType);
        $("#DTMFMethod_select").val(voicedata.DTMFMethod);
        $("#SipLocalPort_text").val(voicedata.UserAgentPort);
        $("#RegisterExpires_text").val(voicedata.RegisterExpires);
        $("#RegisterRetryInterval_text").val(voicedata.RegisterRetryInterval);
        $("#SessionExpires_text").val(voicedata.SessionExpires);
        $("#RtpPortStart_text").val(voicedata.LocalPortMin);
        $("#RtpPortEnd_text").val(voicedata.LocalPortMax);
        setCheckbox("PRACKEnable_checkbox", voicedata.sendReliableResponse);
        setCheckbox("BootDeRegisterEnable_checkbox", voicedata.BootDeRegisterEnable);
        
        if(voicedata.TimeSyncMode == '0')
        {
            $("#TimeSyncMode_checkbox").prop("checked", false);
        }
        else
        {
            $("#TimeSyncMode_checkbox").prop("checked", true);
        }
        
        $("#SipDSCPMark_text").val(voicedata.SIPDSCPMark);
        $("#RtpDSCPMark_text").val(voicedata.RTPDSCPMark);
        $("#RTP_DSCPMark").val(voicedata.RTPDSCPMark);
        $("#FlashMin_text").val(voicedata.FlashMin);
        $("#FlashMax_text").val(voicedata.FlashMax);
        $("#RingVoltage_text").val(voicedata.ring_vol);
        setCheckbox("ECEnable", voicedata.HighFaxECEnable);
        $("#Jitterbuffer_min").val(voicedata.JBMinSize);
        $("#Jitterbuffer_max").val(voicedata.JBMaxSize);
        $("#JBFaxSize").val(voicedata.JBFaxSize);
        setCheckbox("TimeEnable", voicedata.bEnabledate);
        //setCheckbox("DisplayName", voicedata.DisplayName);
        $("#Polarity_select").val(voicedata.PolarityReversalMode);
        $("#codecprior_select").val(voicedata.CodecPrior);

        for(var i=1; i<=voicedata.voice_port_num; i++) {
            $("#DSPRXGain_text_" + i).val(eval("voicedata.ReceiveGain" + i));
            $("#DSPTXGain_text_" + i).val(eval("voicedata.TransmitGain" + i));
            setCheckbox("EchoCancelEnable_checkbox_" + i, eval("voicedata.EchoCancellationEnable" + i));
            setCheckbox("VadCngEnable_checkbox_" + i, eval("voicedata.SilenceSuppression" + i));

            setCheckbox("G722Enable_checkbox_" + i, eval("voicedata.g722_Enable" + i));
            $("#G722Priority_text_" + i).val(eval("voicedata.g722_Priority" + i));
            $("#G722RtpPackageInterval_text_" + i).val(eval("voicedata.g722_PacketizationPeriod" + i));
            setCheckbox("G711aEnable_checkbox_" + i, eval("voicedata.g711a_Enable" + i));
            $("#G711aPriority_text_" + i).val(eval("voicedata.g711a_Priority" + i));
            $("#G711aRtpPackageInterval_text_" + i).val(eval("voicedata.g711a_PacketizationPeriod" + i));
            setCheckbox("G711uEnable_checkbox_" + i, eval("voicedata.g711u_Enable" + i));
            $("#G711uPriority_text_" + i).val(eval("voicedata.g711u_Priority" + i));
            $("#G711uRtpPackageInterval_text_" + i).val(eval("voicedata.g711u_PacketizationPeriod" + i));
            setCheckbox("G729Enable_checkbox_" + i, eval("voicedata.g729_Enable" + i));
            $("#G729Priority_text_" + i).val(eval("voicedata.g729_Priority" + i));
            $("#G729RtpPackageInterval_text_" + i).val(eval("voicedata.g729_PacketizationPeriod" + i));
        }
    }
    
    if (garea_code == "Jiangxi") 
    {
        $('.Jxlab').show();
        $("#TelephoneEventPayloadType").val(voicedata.TelephoneEventPayloadType);
        $("#Jitterbuffer_select").val(voicedata.adaptiveJutterBufferEnable);
    }
    else
    {
        $('.Jxlab').hide();
    }
    
    displayControl();
}


function displayControl() {
    $(".line2_item").hide();
    $(".line3_item").hide();
    $(".line4_item").hide();
    if (voicedata.voice_port_num > 1) {
        $(".line2_item").show();
    }
    if (voicedata.voice_port_num > 2) {
        $(".line3_item").show();
    }
    if (voicedata.voice_port_num > 3) {
        $(".line4_item").show();
    }

    for(var i=1; i<=voicedata.voice_port_num; i++) {
        if (getCheckbox("G722Enable_checkbox_" + i)) {
            $("#G722Priority_text_" + i).attr("disabled", false);
            $("#G722RtpPackageInterval_text_" + i).attr("disabled", false);
        }
        else {
            $("#G722Priority_text_" + i).attr("disabled", true);
            $("#G722RtpPackageInterval_text_" + i).attr("disabled", true);
        }


        if (getCheckbox("G729Enable_checkbox_" + i)) {
            $("#G729Priority_text_" + i).attr("disabled", false);
            $("#G729RtpPackageInterval_text_" + i).attr("disabled", false);
        }
        else {
            $("#G729Priority_text_" + i).attr("disabled", true);
            $("#G729RtpPackageInterval_text_" + i).attr("disabled", true);
        }

        if (getCheckbox("G711aEnable_checkbox_" + i)) {
            $("#G711aPriority_text_" + i).attr("disabled", false);
            $("#G711aRtpPackageInterval_text_" + i).attr("disabled", false);
        }
        else {
            $("#G711aPriority_text_" + i).attr("disabled", true);
            $("#G711aRtpPackageInterval_text_" + i).attr("disabled", true);
        }

        if (getCheckbox("G711uEnable_checkbox_" + i)) {
            $("#G711uPriority_text_" + i).attr("disabled", false);
            $("#G711uRtpPackageInterval_text_" + i).attr("disabled", false);
        }
        else {
            $("#G711uPriority_text_" + i).attr("disabled", true);
            $("#G711uRtpPackageInterval_text_" + i).attr("disabled", true);
        }
    }
    if (voicedata.ServerType == 2) {
        $(".sip_item").each(function (i) {
            $(this).hide();
        });
        if (garea_code == "Jiangxi" || garea_code == "Zhejiang") {
            $('#TOS_text').show();
        }
    }
    else {
        $(".sip_item").each(function (i) {
            $(this).show();
        });
    }

    if (garea_code == "Zhejiang") {
        $("#DTMFMethod_title").html("DTMF转移模式");

        document.getElementById('dtmf_secdail_table').style.display = '';

        document.getElementById('Sip_TOS_Mark').style.display = '';
        document.getElementById('Rtp_TOS_Mark').style.display = '';
        document.getElementById('sip_expires').style.display = '';

        document.getElementById('Sip_DSCP_Mark').style.display = 'none';
        document.getElementById('Rtp_DSCP_Mark').style.display = 'none';
        document.getElementById('Register_Expires').style.display = 'none';

    }
    else {
        document.getElementById('dtmf_secdail_table').style.display = 'none';

        document.getElementById('Sip_TOS_Mark').style.display = 'none';
        document.getElementById('Rtp_TOS_Mark').style.display = 'none';
        document.getElementById('sip_expires').style.display = 'none';

        document.getElementById('Sip_DSCP_Mark').style.display = '';
        document.getElementById('Rtp_DSCP_Mark').style.display = '';
        document.getElementById('Register_Expires').style.display = '';
    }

    if (garea_code == "Jiangsu") {
        document.getElementById('codecprior_select_table').style.display = 'none';
    }
    if (garea_code == "Jiangxi") {
        //$("#DTMFMethod_select").children(".option_2").html("透传方式");
        document.getElementById('TimeSyncMode_div').style.display = '';
        $("#DTMFMethod_title").html("DTMF转移模式");
        document.getElementById('dtmf_secdail_Fulltable').style.display = '';
        $("#DTMFMethodFull_select").val(voicedata.DTMFMethod);
    }
    else
    {
        document.getElementById('TimeSyncMode_div').style.display = 'none';
        document.getElementById('dtmf_secdail_Fulltable').style.display = 'none';
    }
}

function saveApply() {
    if (!$("#voice_advance_form").valid()) {
        alert("某些项的值无效，请重新填写");
        XHR.get("get_voice_advance_info", null, initPage);
        $(".main_item_error_hint").each(function (i){
            $(this).html('');
        });
        return;
    }
    if (parseInt($('#FlashMin_text').val()) > parseInt($('#FlashMax_text').val())) {
        alert("拍叉最短时间必须小于等于拍叉最长时间");
        return;
    }
    if (parseInt($('#Jitterbuffer_min').val()) > parseInt($('#Jitterbuffer_max').val())) {
        alert("Jitterbuffer的最小配置不能大于最大配置");
        return;
    }
    if (parseInt($('#RtpPortStart_text').val()) > parseInt($('#RtpPortEnd_text').val())) {
        alert("本地RTP端口号最小值必须小于等于本地RTP端口号最大值");
        return;
    }

    for(var i=1; i<=voicedata.voice_port_num; i++) {
        if ((parseInt($("#G722RtpPackageInterval_text_" + i).val()) % 10 != 0 && getCheckbox("G722Enable_checkbox_" + i))
            || (parseInt($("#G711aRtpPackageInterval_text_" + i).val()) % 10 != 0 && getCheckbox("G711aEnable_checkbox_" + i))
            || (parseInt($("#G711uRtpPackageInterval_text_" + i).val()) % 10 != 0 && getCheckbox("G711uEnable_checkbox_" + i))
            || (parseInt($("#G729RtpPackageInterval_text_" + i).val()) % 10 != 0 && getCheckbox("G729Enable_checkbox_" + i))) {
            alert("线路" + i + "的RTP打包间隔必须为10的整数倍");
            return;
        }
    }

    var postdata = new Object();
    postdata.ServerType = voicedata.ServerType;
    postdata.URIType = $("#URIType_select").val();
    postdata.DTMFMethod = $("#DTMFMethod_select").val();
    postdata.UserAgentPort = $("#SipLocalPort_text").val();
    postdata.RegisterExpires = $("#RegisterExpires_text").val();
    postdata.RegisterRetryInterval = $("#RegisterRetryInterval_text").val();
    postdata.SessionExpires = $("#SessionExpires_text").val();
    postdata.LocalPortMin = $("#RtpPortStart_text").val();
    postdata.LocalPortMax = $("#RtpPortEnd_text").val();
    postdata.sendReliableResponse = getCheckbox("PRACKEnable_checkbox");
    postdata.BootDeRegisterEnable = getCheckbox("BootDeRegisterEnable_checkbox");
    
    if (garea_code == "Jiangxi")
    {
        postdata.TimeSyncMode = getCheckbox("TimeSyncMode_checkbox");
        
        postdata.TelephoneEventPayloadType = $("#TelephoneEventPayloadType").val();
        
        if ($("#Jitterbuffer_select").val() == "0") 
        {
             postdata.staticJutterBufferEnable = "1";
             postdata.adaptiveJutterBufferEnable = "0";
        }
        else
        {
             postdata.staticJutterBufferEnable = "0";
             postdata.adaptiveJutterBufferEnable = "1";
        }
    }
    
    postdata.SIPDSCPMark = $("#SipDSCPMark_text").val();
    postdata.RTPDSCPMark = $("#RtpDSCPMark_text").val();
    if (voicedata.ServerType == "2" && (garea_code == "Jiangxi" || garea_code == "Zhejiang")) {
        postdata.RTPDSCPMark = $("#RTP_DSCPMark").val();
    }
    postdata.FlashMin = $("#FlashMin_text").val();
    postdata.FlashMax = $("#FlashMax_text").val();
    postdata.ring_vol = $("#RingVoltage_text").val();
    postdata.HighFaxECEnable = getCheckbox("ECEnable");
    postdata.JBMinSize = $("#Jitterbuffer_min").val();
    postdata.JBMaxSize = $("#Jitterbuffer_max").val();
    postdata.JBFaxSize = $("#JBFaxSize").val();
    postdata.bEnabledate = getCheckbox("TimeEnable");
    //postdata.DisplayName = getCheckbox("DisplayName");
    postdata.PolarityReversalMode = $("#Polarity_select").val();
    postdata.CodecPrior = $("#codecprior_select").val();
    
    for(var i=1; i<=voicedata.voice_port_num; i++) {
        postdata["ReceiveGain" + i] = $("#DSPRXGain_text_" + i).val();
        postdata["TransmitGain" + i] = $("#DSPTXGain_text_" + i).val();
        postdata["EchoCancellationEnable" + i] = getCheckbox("EchoCancelEnable_checkbox_" + i);
        postdata["SilenceSuppression" + i] = getCheckbox("VadCngEnable_checkbox_" + i);

        postdata["g722_Enable" + i] = getCheckbox("G722Enable_checkbox_" + i);
        if (getCheckbox("G722Enable_checkbox_" + i)) {
            postdata["g722_Priority" + i] = $("#G722Priority_text_" + i).val();
            postdata["g722_PacketizationPeriod" + i] = $("#G722RtpPackageInterval_text_" + i).val();
        } else {
            postdata["g722_Priority" + i] = eval("voicedata.g722_Priority" + i);
            postdata["g722_PacketizationPeriod" + i] = eval("voicedata.g722_PacketizationPeriod" + i);
        }
        postdata["g711a_Enable" + i] = getCheckbox("G711aEnable_checkbox_" + i);
        if (getCheckbox("G711aEnable_checkbox_" + i)) {
            postdata["g711a_Priority" + i] = $("#G711aPriority_text_" + i).val();
            postdata["g711a_PacketizationPeriod" + i] = $("#G711aRtpPackageInterval_text_" + i).val();
        } else {
            postdata["g711a_Priority" + i] = eval("voicedata.g711a_Priority" + i);
            postdata["g711a_PacketizationPeriod" + i] = eval("voicedata.g711a_PacketizationPeriod" + i);
        }
        postdata["g711u_Enable" + i] = getCheckbox("G711uEnable_checkbox_" + i);
        if (getCheckbox("G711uEnable_checkbox_" + i)) {
            postdata["g711u_Priority" + i] = $("#G711uPriority_text_" + i).val();
            postdata["g711u_PacketizationPeriod" + i] = $("#G711uRtpPackageInterval_text_" + i).val();
        } else {
            postdata["g711u_Priority" + i] = eval("voicedata.g711u_Priority" + i);
            postdata["g711u_PacketizationPeriod" + i] = eval("voicedata.g711u_PacketizationPeriod" + i);
        }
        postdata["g729_Enable" + i] = getCheckbox("G729Enable_checkbox_" + i);
        if (getCheckbox("G729Enable_checkbox_" + i)) {
            postdata["g729_Priority" + i] = $("#G729Priority_text_" + i).val();
            postdata["g729_PacketizationPeriod" + i] = $("#G729RtpPackageInterval_text_" + i).val();
        } else {
            postdata["g729_Priority" + i] = eval("voicedata.g729_Priority" + i);
            postdata["g729_PacketizationPeriod" + i] = eval("voicedata.g729_PacketizationPeriod" + i);
        }
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_voice_advance_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


