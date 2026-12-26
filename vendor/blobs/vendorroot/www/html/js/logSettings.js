
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
    customSwitchInit();

    showOrHideLoadingWindowFromIframe("show");
    initPage();
});

function initPage() {
    XHR.get("getLogSettings", null, fillData);
}

function fillData(data) {
    showOrHideLoadingWindowFromIframe("hide");
    setSwitchValue("LogEnable_checkbox", data.enable);
    $("#LogEnable_checkbox_value").val(data.enable);
    $("#LevelLog_select").val(data.loglevel);
    $("#LevelDisplay_select").val(data.logviewlevel);
}

function saveApply() {
    var data = new Object();
    data.enable = $("#LogEnable_checkbox_value").val();
    data.loglevel = $("#LevelLog_select").val();
    data.logviewlevel = $("#LevelDisplay_select").val();

    showOrHideLoadingWindowFromIframe("show");
    XHR.post("setLogSettings", data, fillData);

}
