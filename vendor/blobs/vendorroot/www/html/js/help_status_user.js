
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
    var text = "用户侧信息包括";
    
    if (parent.g_wifi_enable >= 1) {
        text += "WLAN接口信息，";
    }
    text += "用户侧以太网口信息";
    if (parent.g_usb_enable) {
        text += "，USB接口信息";
    }
    text += "。";
     $("#help_status_text").html(text);
});



