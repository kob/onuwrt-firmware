
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    getData();
});

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/wifi_info", parseGetData);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_wifi_status", null, parseGetData);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseGetData(data) {
    packinfoHTML = '';
    ssidinfoHTML = '';

    if (data && data.wifi_status) {
        var wifidata = data.wifi_status;
        if (wifidata.wifi_5g_support == 1) {
            if (wifidata.totalenable5g == 1) {
                $("#enable5g").html("开启");
            }
            else {
                $("#enable5g").html("关闭");
            }
            if (wifidata.totalenable2g == 1) {
                $("#enable").html("开启");
            }
            else {
                $("#enable").html("关闭");
            }
            $("#channel").html(htmlencode(wifidata.channel));
            $("#channel5g").html(htmlencode(wifidata.channel5g));
        }
        else {
            $("#des5g").hide();
            $("#deschannel5g").hide();
            if (wifidata.totalenable2g == 1) {
                $("#enable").html("开启");
            }
            else {
                $("#enable").html("关闭");
            }
            $("#channel").html(htmlencode(wifidata.channel));
        }

        for (i = 1; i <= 2; i++) {
            if (eval("wifidata.ConfigActive" + i) == 1) {
                packinfoHTML += '<tr>';
                // packinfoHTML += '<td>' + i + '</td>';
                if (i <= 1) //2g wifi
                {
                    packinfoHTML += '<td>2.4G-' + i + '</td>';
                }
                else //5g wifi
                {
                    packinfoHTML += '<td>5G-' + (i - 1) + '</td>';
                }
                
                packinfoHTML += '<td>' + htmlencode(eval("wifidata.SSID" + i)) + '</td>';
                packinfoHTML += '<td>' + htmlencode(eval("wifidata.TotalBytesReceived" + i)) + '</td>';
                packinfoHTML += '<td>' + htmlencode(eval("wifidata.TotalPacketsReceived" + i)) + '</td>';
                packinfoHTML += '<td>' + htmlencode(eval("wifidata.TotalBytesSent" + i)) + '</td>';
                packinfoHTML += '<td>' + htmlencode(eval("wifidata.TotalPacketsSent" + i)) + '</td>';
                packinfoHTML += '</tr>';

                ssidinfoHTML += '<tr>';
                // ssidinfoHTML += '<td>' + i + '</td>';
                if (i <= 1) //2g wifi
                {
                    ssidinfoHTML += '<td>2.4G-' + i + '</td>';
                }
                else //5g wifi
                {
                    ssidinfoHTML += '<td>5G-' + (i - 1) + '</td>';
                }
                ssidinfoHTML += '<td>' + htmlencode(eval("wifidata.SSID" + i)) + '</td>';
                if (eval("wifidata.ModeEnabled" + i).toUpperCase() == "NONE") {
                    ssidinfoHTML += '<td>未配置</td>';
                }
                else {
                    ssidinfoHTML += '<td>已配置</td>';
                }

                if (eval("wifidata.ModeEnabled" + i).toUpperCase() == "NONE"
                    || eval("wifidata.ModeEnabled" + i) == "BOTH-NONE"
                    || eval("wifidata.ModeEnabled" + i) == "WEP-NONE") {
                    ssidinfoHTML += '<td>OpenSystem</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "BOTH-64" || eval("wifidata.ModeEnabled" + i) == "BOTH-128") {
                    ssidinfoHTML += '<td>Both</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WEP-64" || eval("wifidata.ModeEnabled" + i) == "WEP-128") {
                    ssidinfoHTML += '<td>SharedKey</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WPA-Personal") {
                    ssidinfoHTML += '<td>WPA Pre-Share Key</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WPA2-Personal") {
                    ssidinfoHTML += '<td>WPA2 Pre-Share Key</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WPA-WPA2-Personal") {
                    ssidinfoHTML += '<td>WPA/WPA2 Pre-Share Keys</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WPA3-Personal") {
                    ssidinfoHTML += '<td>WPA3 Pre-Share Keys</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "WPA3-Personal-Transition") {
                    ssidinfoHTML += '<td>WPA2/WPA3 Pre-Share Keys</td>';
                }
                else {
                    ssidinfoHTML += '<td></td>';
                }

                if (eval("wifidata.ModeEnabled" + i).toUpperCase() == "NONE") {
                    ssidinfoHTML += '<td></td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "BOTH-64" || eval("wifidata.ModeEnabled" + i) == "BOTH-128"
                    || eval("wifidata.ModeEnabled" + i) == "WEP-64" || eval("wifidata.ModeEnabled" + i) == "WEP-128") {
                    ssidinfoHTML += '<td>WEP</td>';
                }
                else if (eval("wifidata.ModeEnabled" + i) == "BOTH-NONE" || eval("wifidata.ModeEnabled" + i) == "BOTH-NONE") {
                    ssidinfoHTML += '<td>None</td>';
                }
                else if (eval("wifidata.WPAEncryptionModes" + i) == "AES") {
                    ssidinfoHTML += '<td>AES</td>';
                }
                else if (eval("wifidata.WPAEncryptionModes" + i) == "TKIP" || eval("wifidata.WPAEncryptionModes" + i) == "TKIPEncryption") {
                    ssidinfoHTML += '<td>TKIP</td>';
                }
                else if (eval("wifidata.WPAEncryptionModes" + i) == "AES+TKIP" || eval("wifidata.WPAEncryptionModes" + i) == "TKIPandAES" || eval("wifidata.WPAEncryptionModes" + i) == "TKIP+AESEncryption") {
                    ssidinfoHTML += '<td>TKIP&AES</td>';
                }
                else {
                    ssidinfoHTML += '<td></td>';
                }
                ssidinfoHTML += '</tr>';
            }
        }
    }

    $("#packinfo").html(packinfoHTML);
    $("#ssidinfo").html(ssidinfoHTML);
}
