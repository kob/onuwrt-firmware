
var old_status = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    $("input[type='radio']").bind("click", function () {
        saveApply(this);
    });

    XHR.get("get_ledswitch", null, initPage);

});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    old_status = getdata.led_switch;
    setRadio("led_switch", getdata.led_switch);
}

function saveApply(element) {
    var postdata = new Object();

    if (old_status == getRadio(element.name)) {
        return;
    }
    postdata.led_switch = getRadio(element.name);
    XHR.post("set_ledswitch", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

