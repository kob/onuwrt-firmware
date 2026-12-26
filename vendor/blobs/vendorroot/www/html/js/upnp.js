var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/upnp", initPage);
    }
    else {
        XHR.get("get_upnp_info", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.upnp) {
        setCheckbox("Enable_checkbox", getdata.upnp.Enable);
    }
}

function saveApply() {
    var postdata = new Object();
    postdata.Enable = getCheckbox("Enable_checkbox");
    postdata.sessionid = sessionidstr;
    XHR.post("set_upnp_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

