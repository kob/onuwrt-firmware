var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
});

function saveApply() {
    var postdata = new Object();
    postdata.sessionid = sessionidstr;
    XHR.post("webframeworkreboot", postdata, reloadData);
    showOrHideLoadingWindowFromIframe("show");
}

function reloadData() {
    showOrHideLoadingWindowFromIframe('hide');
}



