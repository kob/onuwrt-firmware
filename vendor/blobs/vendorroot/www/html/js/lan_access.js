
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/wifi_info", parseGetData);
    }
    else {
        XHR.get("get_services", null, initPage);
    }

});

function initPage(data) {
    showOrHideLoadingWindowFromIframe("hide");
    packinfoHTML = '';
    ssidinfoHTML = '';

    if (data && data.services) {
        var services = data.services;
        if (services.access == 1) {

            $("#access_limit").html("启用");
        }
        else {
            $("#access_limit").html("禁用");
        }
        $("#access_number").html(services.terminal_number);
    }
}
