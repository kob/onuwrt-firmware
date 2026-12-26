var sessionidstr = "";
var all_wan_info;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    $("#wan_connect").bind("change", function () {
        displayControl();
    });

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/wan_info", initPage);
    }
    else {
        XHR.get("get_allwan_info", null, initPage);
    }
});

function initValidate() {
    $("#ping_form").validate({
        debug: true,
        rules: {
            "address": { required: true, domain: true },
            "count": { required: true, range_int: [1, 10] }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate loid ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate loid failed.....");
            return false;
        }
    });
}


function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata) {
        all_wan_info = getdata;
    }

    var wan_num = 0;
    var dynamicHtml = '';

    if (all_wan_info != '' && all_wan_info.wan) {
        wan_num = all_wan_info.wan.length;
    }
    if (wan_num > 0) {
        for (i = 0; i < wan_num; i++) {
            var single_wan = all_wan_info.wan[i];
            if (single_wan.Name.indexOf('_R_') >= 0 || single_wan.ConnectionType == "IP_Mix" || (single_wan.CloudCPEEnable != undefined && single_wan.CloudCPEEnable == "1")){
                dynamicHtml += '<option value="' + single_wan.wan_index + '_' + single_wan.wan_session_index + '_' + single_wan.IPMode + '_' + single_wan.Dslite_Enable + '">' + single_wan.Name + '</option>';
            }
        }
    }
    $("#wan_connect").html(dynamicHtml);

    displayControl();
}

function displayControl() {
    if ($("#wan_connect option").size() > 0) {
        var select_wan_ip_version = $("#wan_connect").val().split("_")[2];
        var select_wan_Dslite_Enable = $("#wan_connect").val().split("_")[3];
        var dynamicHtml = '';
        if (select_wan_ip_version == 1 || select_wan_ip_version == 3 || select_wan_Dslite_Enable == 1) {
            dynamicHtml += "<option value='4'>IPv4</option>";
        }
        if (select_wan_ip_version == 2 || select_wan_ip_version == 3) {
            dynamicHtml += "<option value='6'>IPv6</option>";
        }
        $("#ip_version").html(dynamicHtml);

        $(".main_save").show();
    }
    else {
        $(".main_save").hide();
    }
}

function saveApply() {
    if (!$("#ping_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var host = $("#address").val();
    var isIPv4Addr = isIPv4Address(host), isIPv6Addr = isIPv6Address(host), isDomain = isDomainName(host);
    var ipversion = $("#ip_version").val();

    if (!isIPv4Addr && !isIPv6Addr && !isDomain) {
        alert("您输入的目的地址无效，请重新输入");
        return;
    }

    if ((6 == ipversion && isIPv4Addr) || (4 == ipversion && isIPv6Addr)) {
        alert("目的地址的IP版本错误");
        return;
    }

    var postdata = new Object();
    postdata.address = $("#address").val();
    postdata.count = parseInt($("#count").val());
    postdata.ipversion = $("#ip_version").val();
    postdata.wan_index = $("#wan_connect").val().split("_")[0];

    var select_wan_info = getSingleWanInfo($("#wan_connect").val());
    postdata.ipmode = select_wan_info.IPMode;
    postdata.dsliteflag = select_wan_info.Dslite_Enable;
    postdata.wan_session_index = select_wan_info.wan_session_index;
    postdata.iporppp = select_wan_info.iporppp;
    var selectname = select_wan_info.Name.toUpperCase();
    if (selectname.indexOf("INTERNET") >= 0) {
        postdata.wantype = 2;
    }
    else if (selectname.indexOf("VOIP") >= 0 || selectname.indexOf("VOICE") >= 0) {
        postdata.wantype = 1;
    }
    else if (selectname.indexOf("TR069") >= 0) {
        postdata.wantype = 0;
    }
    else {
        postdata.wantype = 2;
    }

    if ($("#ip_version").val() == 4) {
        if (select_wan_info.ConnectionStatus == "Connected") {
            postdata.iface_ip = select_wan_info.ExternalIPAddress;
        }
        else {
            if (select_wan_info.vlanid > 0) {
                postdata.iface_ip = "wan." + select_wan_info.vlanid;
            }
            else {
                postdata.iface_ip = "wan";
            }
        }
    }
    else if ($("#ip_version").val() == 6) {
        if (select_wan_info.IPv6ConnStatus == "Connected") {
            postdata.iface_ip = select_wan_info.IPv6IPAddress;
        }
        else {
            if (select_wan_info.vlanid > 0) {
                postdata.iface_ip = "wan." + select_wan_info.vlanid;
            }
            else {
                postdata.iface_ip = "wan";
            }
        }
    }

    postdata.sessionid = sessionidstr;
    XHR.post("do_ping", postdata, showPingResult);
    showOrHideLoadingWindowFromIframe("show");
}

function showPingResult(data) {
    showOrHideLoadingWindowFromIframe("hide");
    var dynamicHtml = htmlencode(data.result).split('\n').join('<br/>');
    $("#result").html(dynamicHtml);
}

function getSingleWanInfo(selectwan_index) {
    var select_wan_index = selectwan_index.split('_')[0];
    var select_wan_session_index = selectwan_index.split('_')[1];
    var wan_num = all_wan_info.wan.length;
    var select_wan_info = '';

    if (wan_num > 0) {
        for (i = 0; i < wan_num; i++) {
            var single_wan = all_wan_info.wan[i];
            if (single_wan.wan_index == select_wan_index
                && single_wan.wan_session_index == select_wan_session_index) {
                select_wan_info = single_wan;
                break;
            }
        }
    }

    return select_wan_info;
}