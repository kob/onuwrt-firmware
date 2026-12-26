var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/elink", initPage);
    }
    else {
        XHR.get("get_elink_info", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.elink) {
        setCheckbox("Enable_checkbox", getdata.elink.Enable);
    }
}

function saveApply() {
    var postdata = new Object();
    postdata.Enable = getCheckbox("Enable_checkbox");
    postdata.sessionid = sessionidstr;
    XHR.post("set_elink_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

