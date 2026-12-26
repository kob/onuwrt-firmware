
var g_mac_arr = [];
var g_del_arr = [];
var maxRecordIndex = 1; 
var MAC_LIST_NUM = 16;
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/mac_filter", initPage);
    }
    else {
        XHR.get("get_mac_whitefilter_info", null, initPage);
    }
});

function disableButtons() {
    if (g_del_arr.length <= 0) {
        $("#MACDelete_button").attr('disabled', true);
        if (maxRecordIndex < MAC_LIST_NUM)
        {
            $("#MACSave_button").attr('disabled', false);
            $("#add_text").attr("disabled", false);
        }
        else
        {
            $("#MACSave_button").attr("disabled", true);
            $("#add_text").attr('disabled', true);
        }
    }
    else {
        $("#MACDelete_button").attr('disabled', false);
        $("#MACSave_button").attr('disabled', true);
        $("#add_text").attr("disabled", true);
    }
}

function delete_arr_param(mac) {
    var arr = [];
    for (var i = 0; i < g_del_arr.length; i++) {
        if (g_del_arr[i] != mac) {
            arr.push(g_del_arr[i])
        }
    }
    g_del_arr = arr;
}

function deleteEntry(cb, mac) {
    if (cb.checked) {
        g_del_arr.push(mac);
    } else {
        delete_arr_param(mac);
    }
    disableButtons();
}

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");
    var all_num = 0;
    if (getdata != null) {

        setCheckbox("enable_checkbox", getdata.Enable);

        if (getdata.Enable == "1") {
            document.getElementById('mac_filter_list_form').style.display = '';
        }
        else {
            document.getElementById('mac_filter_list_form').style.display = 'none';
        }

        var dynamicHTML = "";
        g_mac_arr = [];
        if (getdata.mac_filter.length > 0) {
            g_mac_arr = getdata.mac_filter.split(",");
            for (var i = 0; i < g_mac_arr.length; i++) {
                dynamicHTML += '<tr>';
                dynamicHTML += '<td class="table_body" id="MACAddress_' + all_num + '_1_table">' + htmlencode(g_mac_arr[i].toUpperCase()) + '</td>';
                dynamicHTML += '<td class="table_body"><input type="checkbox" id="MACAddress_' + all_num + '_2_table" onclick="deleteEntry(this, \''+g_mac_arr[i]+'\')"></td>';
                dynamicHTML += '</tr>';
                all_num++;
            }
        }
        maxRecordIndex = all_num;
        $("#mac_list").html(dynamicHTML);
    }
    $("#add_text").val('');

    g_del_arr = [];

    disableButtons();

}

function getmacArr() {
    var macArr = [];
    for (var i=0; i<g_mac_arr.length; i++) {
        macArr.push(g_mac_arr[i]);
    }
    return macArr;
}

function doDelete() {
    var postdata = new Object();
    postdata.mode = "white";
    postdata.action = "edit";
    
    var mac = "";
    
    for (var i=0; i< maxRecordIndex; i++)
    {
        var checkboxElement = $('#MACAddress_' + i + '_2_table');

        if (checkboxElement && !checkboxElement.attr('checked'))
        {
            mac = mac + g_mac_arr[i] + ",";
        }
    }
    if(mac.lastIndexOf(',') > 0)
    {
        mac = mac.substring(0, mac.lastIndexOf(','));
    }
    postdata.mac = mac;
    
    XHR.post("set_mac_wbfilter_info", postdata, initPage);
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
    postdata.mode = "white";
    postdata.action = "edit";
    var macArr = getmacArr();
    macArr.push($("#add_text").val().toUpperCase());
    postdata.mac = macArr.toString();
    showOrHideLoadingWindowFromIframe("show");
    XHR.post("set_mac_wbfilter_info", postdata, initPage);
}

function extraValidCheck() {
    var error_num = 0;
    if ($("#add_text").val() == '') {
        error_num++;
        $("#add_text_error").html("必须填写");
    }
    else {
        if (!isValidMacAddress($("#add_text").val())) {
            error_num++;
            $("#add_text_error").html("MAC地址无效，格式为xx:xx:xx:xx:xx:xx");
        }
        for (var i = 0; i < g_mac_arr.length; i++) {
            if ($("#add_text").val().toUpperCase() == g_mac_arr[i].toUpperCase()) {
                error_num++;
                $("#add_text_error").html("该MAC已存在");
            }
        }
    }

    if (error_num > 0) {
        return false;
    }
    return true;
}

function saveApply() {
    var postdata = new Object();
    postdata.mode = "white";
    postdata.action = "mode";
    postdata.Enable = getCheckbox("enable_checkbox");
    XHR.post("set_mac_wbfilter_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


