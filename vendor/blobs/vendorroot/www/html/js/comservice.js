var sessionidstr = "";
var pre_comservice_enable = 0;
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/alg", initPage);
    }
    else {
        XHR.get("get_comservice_info", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.comservice) {
        setCheckbox("comserviceEnable_checkbox", getdata.comservice.Enable);
        pre_comservice_enable = getdata.comservice.Enable;
    }
}

function reloadValue(data) {
    var cur_val = getCheckbox("comserviceEnable_checkbox");
    if (cur_val != pre_comservice_enable) {
        top.location.reload();
    }
    else {
        initPage(data);
    }

}

function saveApply() {
    var postdata = new Object();
    postdata.Enable = getCheckbox("comserviceEnable_checkbox");
    postdata.sessionid = sessionidstr;
    XHR.post("set_comservice_info", postdata, reloadValue);
    showOrHideLoadingWindowFromIframe("show");
}

