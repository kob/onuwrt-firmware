
var url_filter_data;
var addindex = '';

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
        getDataByAjax("../fake/url_filter", initPage);
    }
    else {
        XHR.get("get_url_filter_info", null, initPage);
    }
});

function initValidate() {
    $("#url_filter_list_form").validate({
        debug: true,
        rules: {
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate url filter ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate url filter failed.....");
            return false;
        }
    });
}


function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.url_filter) {
        url_filter_data = getdata.url_filter;
        $("#maxnum").html(url_filter_data.maxnum);
        setCheckbox("enable_checkbox", url_filter_data.URLFEnable);
        $("#mode_select").val(url_filter_data.URLFMode);

        //url list
        var dynamicHTML = '';
        addindex = '';
        for (var i = 1; i <= url_filter_data.maxnum; i++) {
            var single = eval("url_filter_data.url_" + i);
            if (single != undefined) {
                dynamicHTML += '<tr>';
                dynamicHTML += '<td><span value="0">' + htmlencode(single) + '</span></td>';
                dynamicHTML += '<td width="40%"><input type="button" class="input_button input_button_heightwidth_unset" onclick="doDelete(' + i + ')" value="删除"></td>';
                dynamicHTML += '</tr>';
            }
            else {
                if (addindex == '') {
                    addindex = i;
                }
            }
        }
        $("#url_list").html(dynamicHTML);
    }
    $("#add_text").val('');
    displayControl();
}

function doDelete(index) {
    var postdata = new Object();
    postdata.action = "delete";
    postdata.index = index;
    XHR.post("set_url_filter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function doAdd() {
    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (!extraValidCheck()) {
        alert("URL地址无效，请重新填写");
        return;
    }

    if ($("#add_text").val().length >= 256) {
        alert("URL地址的长度要求小于256！请重新输入");
        $("#add_text").val("");
        return;
    }

    var postdata = new Object();
    postdata.action = "add";
    postdata.URLFMode = url_filter_data.URLFMode;
    postdata.url = $("#add_text").val();
    XHR.post("set_url_filter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function extraValidCheck() {
    var error_num = 0;
    var add_text = $("#add_text").val();
    if (add_text == '') {
        error_num++;
        $("#add_text_error").html("必须填写");
    }
    else {
        for (var i = 1; i <= url_filter_data.maxnum; i++) {
            var single = eval("url_filter_data.url_" + i);
            if (single != '' && single != undefined && add_text == single) {
                error_num++;
                $("#add_text_error").html("该URL已存在");
            }
        }

        if (!isValidDomain(add_text)) {
            error_num++;
            $("#add_text_error").html("请仅输入主机名(如www.test.com)");
        }
    }

    if (error_num > 0) {
        return false;
    }
    return true;
}

function displayControl() {
    if (url_filter_data.URLFEnable == '1') {
        $("#url_filter_list_form").show();
    }
    else {
        $("#url_filter_list_form").hide();
    }

    if (addindex == '') {
        $("#add_div").hide();
    }
    else {
        $("#add_div").show();
    }
}

function saveApply() {
    if (!$("#url_filter_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();
    postdata.action = "mode";
    postdata.URLFEnable = getCheckbox("enable_checkbox");
    postdata.URLFMode = $("#mode_select").val();
    console.log(postdata)
    XHR.post("set_url_filter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

