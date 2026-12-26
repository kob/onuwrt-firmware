
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    getData();
});

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/base_info", parseGetData);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_base_info", null, parseGetData);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseGetData(data) {
    if (data) {
        if (data.authStatus == 0) {
            $("#pon_status").html("未注册未认证");
        }
        else if (data.authStatus == 1) {
            $("#pon_status").html("已注册未认证");
        }
        else if (data.authStatus == 2) {
            $("#pon_status").html("已注册已认证");
        }
        else {
            $("#pon_status").html("未知");
        }

        if (data.fecStatus == 2) {
            $("#fec_status").html("开启");
        }
        else {
            $("#fec_status").html("关闭");
        }
        $("#pon_send_pack").html(htmlencode(data.ponPacketsSent));
        $("#pon_recv_pack").html(htmlencode(data.ponPacketsReceived));
        $("#pon_recv_byte").html(htmlencode(data.ponBytesReceived));
        $("#pon_send_byte").html(htmlencode(data.ponBytesSent));
        $("#send_power").html(htmlencode(formatdecimalplaces(data.txpower)));
        $("#recv_power").html(htmlencode(formatdecimalplaces(data.rxpower)));
        $("#votage").html(htmlencode(formatdecimalplaces(data.supplyvottage)));
        $("#tempreature").html(htmlencode(formatdecimalplaces(data.transceivertemperature)));
        $("#current").html(htmlencode(formatdecimalplaces(data.biascurrent)));
        
        if ( data.ponmode == 2 )
        {
            $("#pon_error").show();
            $(".fec_info").show();
            $(".tc_info").hide();
            $("#fec_uncorrectable_codewords").html(data.fec_uncorrectable_codewords);
        }
        else if ( data.ponmode == 4 )
        {
            $("#pon_error").show();
            $(".fec_info").hide();
            $(".tc_info").show();
            $("#psbd_hec_error").html(data.psbd_hec_error);
            $("#xgtc_hec_error").html(data.xgtc_hec_error);
            $("#xgem_key_error").html(data.xgem_key_error);
        }
        else
        {
            $("#pon_error").hide();
        }
        
    }
}
