var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
});

function saveApply() {
    var postdata = new Object();
    postdata.pausetime = $("#pause_time").val();
    postdata.sessionid = sessionidstr;
    XHR.post("webframeworkpause", postdata, reloadData);
    showOrHideLoadingWindowFromIframe("show");
}

function reloadData() {
    showOrHideLoadingWindowFromIframe('hide');
}
