
var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/alg", initPage);
    }
    else {
        XHR.get("get_Qoe_info", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    $("#Intelligent_url").html(getdata.Qoe.TsetUrl);

    if (getdata.Qoe.Enable == 1) {
        $("#open").show();
        $("#close").hide();
        $("#Closediv").show();
    }
    else {
        $("#open").hide();
        $("#close").show();
        $("#Closediv").hide();
    }

}

function saveApply() {
    var postdata = new Object();
    postdata.action = "close";
    postdata.enable = "0";

    postdata.sessionid = sessionidstr;
    XHR.post("set_Qoe_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

