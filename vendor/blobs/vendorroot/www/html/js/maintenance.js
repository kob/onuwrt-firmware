var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
});

function mainteanance() {
    var postdata = new Object();
    postdata.action = "accountchange";
    postdata.sessionid = sessionidstr;
    XHR.post("do_moremgt", postdata, reloadData);
    showOrHideLoadingWindowFromIframe("show");
}

function reloadData() {
    showOrHideLoadingWindowFromIframe('hide');
}

