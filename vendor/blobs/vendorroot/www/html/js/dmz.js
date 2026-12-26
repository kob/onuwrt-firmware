
var lan_ip = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");
    XHR.get("get_dmz_info", null, initPage);
});

function initValidate() {
    $("#dmz_form").validate({
        debug: true,
        rules: {
            "DMZ_text": { required: true, ipv4: true },
            "WANselect_select": { required: true }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate dmz ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate dmz failed.....");
            return false;
        }
    });
}

function initPage(getdata) {
    $("#DMZ_text").val("");
    showOrHideLoadingWindowFromIframe("hide");
    lan_ip = getdata.IPInterfaceIPAddress;
    var dhHtml = "";
    var index = 0;
    var optionHtml = "";
    for (var i = 0; i < getdata.dmz.length; i++) {
        var currData = getdata.dmz[i];
        if (currData.hasDmz == 0) {
            if (currData.Name.indexOf('INTERNET') >= 0 && currData.Name.indexOf('_B_') == -1) {
                optionHtml += '<option value="' + currData.iporppp + '_' + currData.wan_index + '_' + currData.wan_session_index + '">' + currData.Name + '</option>';
            }
        }
        else {
            var status = currData.Enable == "1" ? "已启用" : "未启用";        
            index++;
            dhHtml += '<tr>\
                <td>'+ htmlencode(index) + '</td>\
                <td>'+ htmlencode(currData.DMZHostIP) + '</td>\
                <td>'+ htmlencode(currData.Name) + '</td>\
                <td>'+ htmlencode(status) + '</td>\
                <td><input type="button" value="删除" onclick="delDmz('+ currData.iporppp + ', ' + currData.wan_index + ', ' + currData.wan_session_index + ')"/></td>\
            </tr>'
        }
    }
    $("#dmz_list").html(dhHtml);
    $("#WANselect_select").html(optionHtml);
}

function saveApply() {
    if (!$("#dmz_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }
    if ($("#DMZ_text").val() == lan_ip) {
        alert("IP地址不能为网关LAN地址，请重新填写");
        return;
    }

    var postdata = new Object();
    postdata.action = "add";
    postdata.DMZHostIP = $("#DMZ_text").val();
    postdata.Enable = "1";
    var wanArr = $("#WANselect_select").val().split("_");
    postdata.iporppp = wanArr[0];
    postdata.wan_index = wanArr[1];
    postdata.wan_session_index = wanArr[2];
    XHR.post("set_dmz_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function delDmz(iporppp, wan_index, wan_session_index) {
    if (confirm("是否确认删除该条规则！")) {
        var postdata = new Object();
        postdata.action = "del";
        postdata.iporppp = iporppp;
        postdata.wan_index = wan_index;
        postdata.wan_session_index = wan_session_index;
        XHR.post("set_dmz_info", postdata, initPage);
        showOrHideLoadingWindowFromIframe("show");
    }
}
