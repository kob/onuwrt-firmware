
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    if (parent.g_usb_enable) {
        $("#usb_lab1").show();
        $("#usb_lab2").show();
    }

});



