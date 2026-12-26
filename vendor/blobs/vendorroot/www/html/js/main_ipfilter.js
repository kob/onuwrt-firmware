
var ipfilter_data;
var wan_data;
var IPFEnable;
var IPFMode;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/ipfilter_lan", initPage);
    }
    else {
        XHR.get("get_ipfilter_info", null, initPage);
    }
});

function initValidate() {
    $("#ip_filter_list_form").validate({
        debug: true,
        rules: {
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate mac filter ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate mac filter failed.....");
            return false;
        }
    });
}


function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.ipfilter_lan) {
        wan_data = getdata.ipfilter_lan.wan;
        ipfilter_data = getdata.ipfilter_lan.ipfilterout;
        IPFEnable = getdata.ipfilter_lan.IPFEnable;
        IPFMode = getdata.ipfilter_lan.IPFMode;

        var dynamicClsListHTML = '';
        var all_num = 0;

        setCheckbox("enable_checkbox", IPFEnable);
        $("#mode_select").val(IPFMode);  //black黑名单，white白名单

        //ipfilter list
        if (getdata.ipfilter_lan.ipfilterout != null && getdata.ipfilter_lan.ipfilterout != "") {
            for (var m = 0; m < ipfilter_data.length; m++) {
                var single = ipfilter_data[m];
                dynamicClsListHTML += '<tr>';
                dynamicClsListHTML += '<td>' + htmlencode(single.Protocol) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.SourceIPStart) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.SourceIPEnd) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.DestIPStart) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.DestIPEnd) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.SourcePortStart) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.SourcePortEnd) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.DestPortStart) + '</td>';
                dynamicClsListHTML += '<td>' + htmlencode(single.DestPortEnd) + '</td>';
                dynamicClsListHTML += '<td><input type="button" value="删除" onclick="doDelete(' + single.ipfilterout_index + ')"></td>';
                dynamicClsListHTML += '</tr>';
                all_num++;
            }
        }
        $("#Outflow_List").html(dynamicClsListHTML);
    }
    $("#ipfilter_AddAgreement").val("TCP/UDP");
    $(".input_text").each(function (i) {
        $(this).val('');
    });
    $("#ipfilter_AddAgreement").val("TCP/UDP");
    displayControl();
    if (all_num >= 8) {
        $("#add_div").hide();
    }
    else {
        $("#add_div").show();
    }
}

function doDelete(index) {
    var postdata = new Object();
    postdata.action = "delete";
    postdata.index = index;
    XHR.post("set_ipfilter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function doAdd() {
    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (!extraValidCheck()) {
        return;
    }
    var postdata = new Object();
    postdata.action = "add";
    postdata.Protocol = $("#ipfilter_AddAgreement").val();
    postdata.SourceIPStart = $("#ipfilter_MinSourceAddress").val();
    postdata.SourceIPEnd = $("#ipfilter_MaxSourceAddress").val();
    postdata.SourcePortStart = $("#ipfilter_MinSourcePort").val();
    postdata.SourcePortEnd = $("#ipfilter_MaxSourcePort").val();
    postdata.DestIPStart = $("#ipfilter_MinDestinationAddress").val();
    postdata.DestIPEnd = $("#ipfilter_MaxDestinationAddress").val();
    postdata.DestPortStart = $("#ipfilter_MinDestinationPort").val();
    postdata.DestPortEnd = $("#ipfilter_MaxDestinationPort").val();
    XHR.post("set_ipfilter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function extraValidCheck() {
    var SourceIPStart = $("#ipfilter_MinSourceAddress").val();
    var SourceIPEnd = $("#ipfilter_MaxSourceAddress").val();
    var DestIPStart = $("#ipfilter_MinDestinationAddress").val();
    var DestIPEnd = $("#ipfilter_MaxDestinationAddress").val();
    var SourcePortStart = $("#ipfilter_MinSourcePort").val();
    var SourcePortEnd = $("#ipfilter_MaxSourcePort").val();
    var DestPortStart = $("#ipfilter_MinDestinationPort").val();
    var DestPortEnd = $("#ipfilter_MaxDestinationPort").val();

    if (SourceIPStart != "" && !isIPv4Address(SourceIPStart)) {
        $("#MinSourceAddress-error").html("LAN侧IP地址(最小值)无效");
        return false;
    }
    if (SourceIPEnd != "" && !isIPv4Address(SourceIPEnd)) {
        $("#MaxSourceAddress-error").html("LAN侧IP地址(最大值)无效");
        return false;
    }
    if (SourceIPStart == "" && SourceIPEnd != "") {
        $("#MinSourceAddress-error").html("地址(最大值)不为空时，地址(最小值)不能为空");
        return false;
    }
    if (SourceIPStart != "" && SourceIPEnd == "") {
        $("#MaxSourceAddress-error").html("地址(最小值)不为空时，地址(最大值)不能为空");
        return false;
    }
    if (!isValidIPv4AddressRange(SourceIPStart, SourceIPEnd)) {
        $("#MaxSourceAddress-error").html("地址(最小值)不能大于地址(最大值)");
        return false;
    }

    if (DestIPStart != "" && !isIPv4Address(DestIPStart)) {
        $("#MinDestinationAddress-error").html("WAN侧IP地址(最小值)无效");
        return false;
    }
    if (DestIPEnd != "" && !isIPv4Address(DestIPEnd)) {
        $("#MaxDestinationAddress-error").html("WAN侧IP地址(最大值)无效");
        return false;
    }
    if (DestIPStart == "" && DestIPEnd != "") {
        $("#MinDestinationAddress-error").html("地址(最大值)不为空时，地址(最小值)不能为空");
        return false;
    }
    if (DestIPStart != "" && DestIPEnd == "") {
        $("#MaxDestinationAddress-error").html("地址(最小值)不为空时，地址(最大值)不能为空");
        return false;
    }
    if (!isValidIPv4AddressRange(DestIPStart, DestIPEnd)) {
        $("#MaxDestinationAddress-error").html("地址(最小值)不能大于地址(最大值)");
        return false;
    }

    if (SourcePortStart != "" && !isValidNumberRange(SourcePortStart, 1, 65535)) {
        $("#MinSourcePort-error").html("LAN侧端口(最小值)无效");
        return false;
    }
    if (SourcePortEnd != "" && !isValidNumberRange(SourcePortEnd, 1, 65535)) {
        $("#MaxSourcePort-error").html("LAN侧端口(最大值)无效");
        return false;
    }
    if (SourcePortStart == "" && SourcePortEnd != "") {
        $("#MinSourcePort-error").html("端口(最大值)不为空时，端口(最小值)不能为空");
        return false;
    }
    if (SourcePortStart != "" && SourcePortEnd == "") {
        $("#MaxSourcePort-error").html("端口(最小值)不为空时，端口(最大值)不能为空");
        return false;
    }
    if (Number(SourcePortStart) > Number(SourcePortEnd)) {
        $("#MaxSourcePort-error").html("端口(最小值)不能大于端口(最大值)");
        return false;
    }

    if (DestPortStart != "" && !isValidNumberRange(DestPortStart, 1, 65535)) {
        $("#MinDestinationPort-error").html("WAN侧端口(最小值)无效");
        return false;
    }
    if (DestPortEnd != "" && !isValidNumberRange(DestPortEnd, 1, 65535)) {
        $("#MaxDestinationPort-error").html("WAN侧端口(最大值)无效");
        return false;
    }
    if (DestPortStart == "" && DestPortEnd != "") {
        $("#MinDestinationPort-error").html("端口(最大值)不为空时，端口(最小值)不能为空");
        return false;
    }
    if (DestPortStart != "" && DestPortEnd == "") {
        $("#MaxDestinationPort-error").html("端口(最小值)不为空时，端口(最大值)不能为空");
        return false;
    }
    if (Number(DestPortStart) > Number(DestPortEnd)) {
        $("#MaxDestinationPort-error").html("端口(最小值)不能大于端口(最大值)");
        return false;
    }

    if (SourceIPStart == "" && DestIPStart == "" && SourcePortStart == "" && DestPortStart == "") {
        alert("LAN侧IP地址、LAN侧端口、WAN侧IP地址、WAN侧端口不能同时为空");
        return false;
    }

    return true;
}

function displayControl() {
    if (IPFEnable == '1') {
        $("#ip_filter_list_form").show();
    }
    else {
        $("#ip_filter_list_form").hide();
    }
}

function saveApply() {
    var wannum = 0;
    if (!$("#ipfilter_LAN_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    if (wan_data.length > 0) {
        for (i = 0; i < wan_data.length; i++) {
            var single = wan_data[i];
            if (single.Enable == "1"
                && single.Name.toUpperCase().indexOf('INTERNET') >= 0
                && single.Name.toUpperCase().indexOf('_R_') >= 0) {
                wannum++;
            }
        }
    }

    if ((getCheckbox("enable_checkbox") == 1) && (parseInt(wannum) <= "0")) {
        alert("当前没有Internet路由连接");
        return;
    }

    var postdata = new Object();
    postdata.action = "mode";
    postdata.IPFEnable = getCheckbox("enable_checkbox");
    postdata.IPFMode = $("#mode_select").val();
    XHR.post("set_ipfilter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}
