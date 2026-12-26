var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    $("#anonymity_checkbox").bind("click", function () {
        checkDisableElement();
    });

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/usb_device", initPage);
    }
    else {
        XHR.get("get_usb_device", null, initPage);
    }

    checkDisableElement();
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    $("#DownloadState_text").html("");

    var usb_device = getdata.usb.split("\n");

    var dynamicHTML = '';

    if (undefined != usb_device[0] && '' != usb_device[0]) {
        for (var i = 0; i < usb_device.length; i++) {
            if (undefined != usb_device[i] && '' != usb_device[i]) {
                dynamicHTML += '<option value="' + usb_device[i] + '">' +getdata.path+ usb_device[i] + '</option>';
            }
        }
        $("#SaveAsPath_text").html(dynamicHTML);
        $("#SaveAsPath_suffix").html('/xdown');
    }
    else {
        dynamicHTML += '<option value="0">' + "无USB存储设备" + '</option>';
        $("#SaveAsPath_text").html(dynamicHTML);
        $("#SaveAsPath_suffix").html('');
    }
}

function checkDisableElement() {
    if ($("#anonymity_checkbox").attr('checked')) {
        $("#user_text").attr("disabled", true);
        $("#usbpp").attr("disabled", true);
    }
    else {
        $("#user_text").removeAttr("disabled");
        $("#usbpp").removeAttr("disabled");
    }
}

function checkUsbcrtFields() {
    if (0 == $('#SaveAsPath_text').val()) {
        alert("无USB存储设备");
        return false;
    }

    if (!isValidDomain($('#ServerUrl_text').val())) {
        alert("服务器地址无效");
        return false;
    }

    return true;
}


function startdownload() {
    if (checkUsbcrtFields())
    {
        var postdata = usbcrtPrepareJSON();
        XHR.post("setusbcrt", postdata, initPage);
        showOrHideLoadingWindowFromIframe("show");
    }
    $("#DownloadState_lab").css("display", "none");

    $("#Btn_StartDownload_button").attr('disabled', true);
    setTimeout(function(){
         $("#Btn_StartDownload_button").attr('disabled', false);
    }, 3000)
}

function refreshdownload() {
    var postdata = new Object();
    postdata.func = 'refresh';
    postdata.sessionid = sessionidstr;
    XHR.post("setusbcrt", postdata, refreshDownloadReceived);
    showOrHideLoadingWindowFromIframe("show");
    //setPageInfo(null, refreshDownloadReceived, 'cgi-bin/usbdownload.cgi');
}

function cancledownload() {
    var postdata = new Object();
    postdata.func = 'stop';
    XHR.post("setusbcrt", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
    $("#DownloadState_lab").css("display", "none");
    $("#Btn_StartDownload_button").attr('disabled', false);
}

function refreshDownloadReceived(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata && getdata.fileok != undefined && getdata.fileok == 1) {
        $("#DownloadState_lab").css("display", "");
        var dynamicHTML = "";
        var rowcount = getdata.rowcount;
        for(var i=1; i<=rowcount; i++) {
            dynamicHTML += "<tr>";
            dynamicHTML += "<td colspan='3'>" + eval("getdata.row" + i) + "</td>";
            dynamicHTML += "</tr>";
        }
        $("#DownloadState_text").html(dynamicHTML);
    } else {
        $("#DownloadState_lab").css("display", "none");
    }
}

function usbcrtPrepareJSON() {
    var usbcrtdata = new Object();

    usbcrtdata.func = 'start';
    usbcrtdata.protocol = $("#protocal").val();
    usbcrtdata.remoteUrl = $("#ServerUrl_text").val();
    usbcrtdata.port = $("#ServerPort_text").val();
    if ($("#user_text").val() == "" || $('#anonymity_checkbox').attr('checked')) {
        usbcrtdata.username = "anonymous";
    }
    else {
        usbcrtdata.username = $("#user_text").val();
        usbcrtdata.usbcrtpd = $("#usbpp").val();
    }
    usbcrtdata.path = $("#downloadpath_text").val();
    var index = usbcrtdata.path.lastIndexOf('/');
    usbcrtdata.filename = usbcrtdata.path.substr(index + 1);

    usbcrtdata.localdev = $("#SaveAsPath_text").val();

    return usbcrtdata;
}


