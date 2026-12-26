
var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    if (window.parent.area_code == 'Shan_xi') {
        $("#default_url").hide();
        $("#default_notice1").hide();
        $("#default_notice2").hide();
        $("#default_url_shanxi").show();
        $("#default_notice1_shanxi").show();
        $("#default_notice2_shanxi").show();
    }
    XHR.get("get_MonitorCollector", null, initPage);

});

function initPage(getdata) {
    if (getdata.sessionid != undefined) {
        sessionidstr = getdata.sessionid;
    }
    showOrHideLoadingWindowFromIframe("hide");


    if (getdata != null && getdata.MonitorData) {
        $("#Intelligent_url").html(getdata.MonitorData.ServerUrl);
        if (getdata.MonitorData.Enable == "1") {
            $("#Intelligent_state").html("开启");
            $("#Closediv").show()
        }
        else {
            $("#Intelligent_state").html("关闭");
            $("#Closediv").hide()
        }

    }

}

function saveApply() {
    var postdata = new Object();
    postdata.enable = 0;
    postdata.sessionid = sessionidstr;
    XHR.post("set_MonitorCollector", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

