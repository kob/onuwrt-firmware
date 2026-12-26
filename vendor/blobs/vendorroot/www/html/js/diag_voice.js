var sessionidstr = "";
var voip_wan_exist = 0;
var g_lineIdx = 1;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_allwan_name", null, function (data) {
        showOrHideLoadingWindowFromIframe("hide");
        if (data && data.wan) {
            for (var i = 0; i < data.wan.length; i++) {
                var singlename = data.wan[i].Name.toUpperCase();
                if (singlename.indexOf("VOIP") >= 0 || singlename.indexOf("VOICE") >= 0) {
                    voip_wan_exist = 1;
                    break;
                }
            }
        }
    });

    if (parent.g_voice_port_num > 1) {
        $(".line2_item").show();
    } 
    if (parent.g_voice_port_num > 2) {
        $(".line3_item").show();
    } 
    if (parent.g_voice_port_num > 3) {
        $(".line4_item").show();
    }
    
    if (parent.g_pol_flag == 1) {
        $("#main_header_hint").html("本页面可以进行模拟主叫通话测试");
        $("#line_test_item").hide();
    } else {
        $("#main_header_hint").html("本页面可以进行语音线路测试、模拟主叫通话测试");
        $("#line_test_item").show();
    }
});

function initPage(data) {
    showOrHideLoadingWindowFromIframe("hide");

    if (data && data.DIAGPING) {
        var dynamicResultHTML = '';
        var dynamicConResultHTML = '';

        if (data.DIAGPING.voice_Conresult == "0") {
            document.getElementById('resultDiv3').style.display = 'none';
            document.getElementById('resultDiv4').style.display = 'none';

            if (data.DIAGPING.voice_result == "0") {
                document.getElementById('resultDiv1').style.display = 'none';
                document.getElementById('resultDiv2').style.display = 'none';
            }
            else if (data.DIAGPING.voice_result == "1" && voip_wan_exist == 1) {
                document.getElementById('resultDiv1').style.display = '';
                document.getElementById('resultDiv2').style.display = 'none';
                dynamicResultHTML = "正在进行诊断，请稍等…";
                $("#Ping_result_iframe").html(dynamicResultHTML);
                if (gDebug) //调试模式读取本地数据
                {
                    setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                } else {
                    setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                }
            }
            else if (data.DIAGPING.voice_result == "1" && voip_wan_exist != 1) {
                document.getElementById('resultDiv1').style.display = '';
                document.getElementById('resultDiv2').style.display = 'none';
                dynamicResultHTML = "没有语音WAN连接";
                $("#Ping_result_iframe").html(dynamicResultHTML);
            }
            else if (data.DIAGPING.voice_result == "2") {
                $("#voice_Voltage").val(data.DIAGPING.ABACVoltage + "mV");
                $("#voice_Resistance").val(data.DIAGPING.ABInsulationResistance + "Ohm");

                document.getElementById('resultDiv1').style.display = 'none';
                document.getElementById('resultDiv2').style.display = '';
            }
        }

        if (data.DIAGPING.voice_RegStatus != "Online") {
            $("#voice_number_" + g_lineIdx).attr("disabled", true);
            $("#voice_test_" + g_lineIdx).attr("disabled", true);
            $("#voice_number_confirm_" + g_lineIdx).attr("disabled", true);
            document.getElementById('resultDiv5').style.display = '';
        }
        else {
            $("#voice_number_" + g_lineIdx).attr("disabled", false);
            $("#voice_test_" + g_lineIdx).attr("disabled", false);
            $("#voice_number_confirm_" + g_lineIdx).attr("disabled", false);
            document.getElementById('resultDiv5').style.display = 'none';
            if (data.DIAGPING.voice_Conresult == "0") {
                document.getElementById('resultDiv3').style.display = 'none';
                document.getElementById('resultDiv4').style.display = 'none';
            }
            else if (data.DIAGPING.voice_Conresult == "1") {
                if (data.DIAGPING.Status == "Idle") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = 'none';
                    document.getElementById('voice_result3').style.display = 'none';
                    document.getElementById('voice_result4').style.display = 'none';
                    document.getElementById('voice_result5').style.display = 'none';
                    document.getElementById('voice_result6').style.display = 'none';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Off-hook") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = 'none';
                    document.getElementById('voice_result4').style.display = 'none';
                    document.getElementById('voice_result5').style.display = 'none';
                    document.getElementById('voice_result6').style.display = 'none';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Dialtone") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = 'none';
                    document.getElementById('voice_result5').style.display = 'none';
                    document.getElementById('voice_result6').style.display = 'none';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Receiving") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = '';
                    document.getElementById('voice_result5').style.display = 'none';
                    document.getElementById('voice_result6').style.display = 'none';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "ReceiveEnd") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = '';
                    document.getElementById('voice_result5').style.display = '';
                    document.getElementById('voice_result6').style.display = 'none';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Ringing-back") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = '';
                    document.getElementById('voice_result5').style.display = '';
                    document.getElementById('voice_result6').style.display = '';
                    document.getElementById('voice_result7').style.display = 'none';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Connected") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = '';
                    document.getElementById('voice_result5').style.display = '';
                    document.getElementById('voice_result6').style.display = '';
                    document.getElementById('voice_result7').style.display = '';
                    document.getElementById('voice_result8').style.display = 'none';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else if (data.DIAGPING.Status == "Testend") {
                    document.getElementById('voice_result1').style.display = '';
                    document.getElementById('voice_result2').style.display = '';
                    document.getElementById('voice_result3').style.display = '';
                    document.getElementById('voice_result4').style.display = '';
                    document.getElementById('voice_result5').style.display = '';
                    document.getElementById('voice_result6').style.display = '';
                    document.getElementById('voice_result7').style.display = '';
                    document.getElementById('voice_result8').style.display = '';
                    document.getElementById('conclusion').style.display = 'none';
                    document.getElementById('failreason').style.display = 'none';
                    document.getElementById('resultDiv4').style.display = '';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                else {
                    document.getElementById('resultDiv4').style.display = 'none';
                    if (gDebug) //调试模式读取本地数据
                    {
                        setTimeout(function () { getDataByAjax("../fake/diag_voice_info", initPage); }, 2000);
                    }
                    else {
                        setTimeout(function () { XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage); }, 2000);
                    }
                }
                dynamicConResultHTML = "正在进行诊断，请稍等…";
                $("#Conclusion_result_iframe").html(dynamicConResultHTML);

                document.getElementById('resultDiv3').style.display = '';

            }
            else if (data.DIAGPING.voice_Conresult == "2") {
                document.getElementById('conclusion').style.display = '';
                if (data.DIAGPING.Conclusion == "Success") {
                    $("#voice_Conresult").html("成功");
                    document.getElementById('failreason').style.display = 'none';
                }
                else if (data.DIAGPING.Conclusion == "Fail") {
                    $("#voice_Conresult").html("失败");
                    document.getElementById('failreason').style.display = '';
                    if (data.DIAGPING.Callerfailreason == "NoDailTone") {
                        $("#voice_reason").html("主叫无拨号音");
                    }
                    else if (data.DIAGPING.Callerfailreason == "OffhookRelease") {
                        $("#voice_reason").html("主叫摘机释放");
                    }
                    else if (data.DIAGPING.Callerfailreason == "DialingRelease") {
                        $("#voice_reason").html("主叫拨号时释放");
                    }
                    else if (data.DIAGPING.Callerfailreason == "AfterDialRelease") {
                        $("#voice_reason").html("主叫拨号后释放");
                    }
                    else if (data.DIAGPING.Callerfailreason == "NoAnswer") {
                        $("#voice_reason").html("主叫拨号后未通话");
                    }
                    else if (data.DIAGPING.Callerfailreason == "KeyError" || data.DIAGPING.Callerfailreason == "keyerror") {
                        $("#voice_reason").html("按键错误");
                    }
                    else if (data.DIAGPING.Callerfailreason == "abnormal") {
                        $("#voice_reason").html("异常");
                    }
                }
                document.getElementById('resultDiv3').style.display = 'none';
                document.getElementById('resultDiv4').style.display = '';
            }
        }
    }
}

function startPing(a,lineIdx) {
    if (a == 2) {
        if ($("#voice_number_"+lineIdx).val().getStringLength() > 32) {
            alert("线路"+ lineIdx +"呼叫号码长度不能大于32");
            return;
        }
    }
    g_lineIdx = lineIdx;
    var postdata = buildData(a,lineIdx);
    XHR.post("do_diag_voice", postdata, function(res){
        if (res.success == "true") {
            XHR.post("get_diag_voice_info", {index: g_lineIdx.toString()}, initPage);
        }
    });
    showOrHideLoadingWindowFromIframe("show");
}


function buildData(b,index) {
    var data = new Object();
    data.index = index.toString();
    if (b == "1") {
        data.action = 'start';
    }
    else if (b == "2") {
        data.action = 'Conclusion';
        data.voice_number = $("#voice_number_" + index).val();
        data.voice_number_confirm = $("#voice_number_confirm_" + index).val();
    }
    return data;
}