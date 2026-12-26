var sessionidstr = "";
var all_ddns_info = '';
var all_wan_info = '';
var selectwan = '';

var splitchar = '_';

var wan_array = [];
var garea_code;
var mmstrchange = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    $("#DDNSWANInterface_select").bind("change", function () {
        initDdnsIndex();
        selectDdnsChange();
        displayControl();
    });

    $("#ddns_index").bind("change", function () {
        selectDdnsChange();
        displayControl();
    });

    $("#DDNSCfgEnabled").bind("click", function () {
        displayControl();
    });

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/ddns", initPage);
    }
    else {
        XHR.get("get_ddns_info", null, initPage);
    }
});


function initValidate() {
    $("#ddns_form").validate({
        debug: true,
        rules: {
            "DDNSProvider_text": { required: true, maxlength: 63 },
            "ServicePort_text": { required: true, range_int: [0, 65535] },
            "DDNSUsername_text": { required: true, maxlength: 31 },
            "DDNSPd": { required: true, maxpasslength: 31 },
            "DDNSDomainName_text": { required: true, maxlength: 63, domain: true },
            "DDNSHostName_text": { required: true, maxlength: 63 }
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

    if (getdata != null && getdata.ddns) {
        all_ddns_info = getdata.ddns;
        all_wan_info = getdata.wan;
    }

    mmstrchange = new fhHidePassword('DDNSPd', "");

    initConnectName();
    initDdnsIndex();
    selectDdnsChange();
    displayControl();
}

function initDdnsIndex() {
    var i;
    var ddns_number = 0;
    var cur_dns_index = 1;
    //先清空所有的ssid
    $("#ddns_index").html("");
    var wanname = $("#DDNSWANInterface_select option:checked").text();

    //var number = ssidNumArray.length;
    for (i = 0; i < all_ddns_info.length; i++) {
        if (all_ddns_info[i].ddns_index != undefined && all_ddns_info[i].ddns_index != "" && all_ddns_info[i].Name == wanname) {
            $("#ddns_index").append("<option value='" + all_ddns_info[i].ddns_index + "'>" + all_ddns_info[i].ddns_index + "</option>");
            ddns_number++;
            if (1 == ddns_number) {
                cur_dns_index = all_ddns_info[i].ddns_index;
            }
        }
        if (ddns_number >= 4) {
            break;
        }
    }
    $("#ddns_index").append("<option value='0'>增加</option>");
    if (ddns_number >= 4) {
        $("#ddns_index").find("option:[value='0']").remove();
    }
    $("#ddns_index").val(cur_dns_index);
}

function getSingleDdnsInfo(wanname, ddns_index) {
    // var select_wan_index = selectwan.split(splitchar)[0];
    // var select_wan_session_index = selectwan.split(splitchar)[1];
    var ddns_num = all_ddns_info.length;
    var select_info = '';

    if (ddns_num > 0) {
        for (i = 0; i < ddns_num; i++) {
            var single_ddns = all_ddns_info[i];
            if (single_ddns.Name == wanname
                && single_ddns.ddns_index == ddns_index) {
                select_info = single_ddns;
                break;
            }
        }
    }

    return select_info;
}


function selectDdnsChange() {
    $(".main_item_error_hint").each(function (i) {
        $(this).hide();
    });

    var wanname = $("#DDNSWANInterface_select option:checked").text();
    var ddnsindex = $("#ddns_index").val();
    if (selectwan != '' && selectwan != null && selectwan != 'undefined' && ddnsindex != "0") {
        var selectddns_info = getSingleDdnsInfo(wanname, ddnsindex);

        if (selectddns_info != '') {
            loadSpecifiedDdns(selectddns_info);
        }
        $("#delete").attr("disabled", false);
    }
    else {
        if (garea_code == "Hubei") {
            setCheckbox("DDNSCfgEnabled", 1);
        }
        else {
            setCheckbox("DDNSCfgEnabled", 0);
        }
        $("#DDNSProvider_text").val('ORAY');
        $("#ServicePort_text").val('');
        $("#DDNSUsername_text").val('');
        mmstrchange = new fhHidePassword('DDNSPd', "");
        $("#DDNSDomainName_text").val('');
        $("#DDNSHostName_text").val('');
        $("#delete").attr("disabled", true);
    }

}



function loadSpecifiedDdns(select_info) {
    // fiberlog(select_info);
    setCheckbox("DDNSCfgEnabled", select_info.DDNSCfgEnabled);
    $("#DDNSProvider_text").val(select_info.DDNSProvider);
    $("#ServicePort_text").val(select_info.ServicePort);
    $("#DDNSUsername_text").val(select_info.DDNSUsername);
    mmstrchange = new fhHidePassword('DDNSPd', select_info.DDNSPassword);
    $("#DDNSDomainName_text").val(select_info.DDNSDomainName);
    $("#DDNSHostName_text").val(select_info.DDNSHostName);
}


function initConnectName() {
    var wan_num = 0;
    var dynamicHtml = '';

    if (all_wan_info != '') {
        wan_num = all_wan_info.length;
    }
    if (wan_num > 0) {
        for (i = 0; i < wan_num; i++) {
            var single_wan = all_wan_info[i];
            dynamicHtml += '<option value="' + single_wan.wan_index + '_' + single_wan.wan_session_index + '_' + single_wan.iporppp + '">' + single_wan.Name + '</option>';
            if (i == 0) {
                selectwan = single_wan.wan_index + '_' + single_wan.wan_session_index + '_' + single_wan.iporppp;
            }
        }
    }

    $("#DDNSWANInterface_select").html(dynamicHtml);
    $("#DDNSWANInterface_select").val(selectwan);
}

function displayControl() {
    if (selectwan == '') {
        setCheckbox("DDNSCfgEnabled", 0);
        $("#DDNSProvider_text").val('');
        $("#ServicePort_text").val('');
        $("#DDNSUsername_text").val('');
        mmstrchange = new fhHidePassword('DDNSPd', "");
        $("#DDNSDomainName_text").val('');
        $("#DDNSHostName_text").val('');
    }

    if (getCheckbox("DDNSCfgEnabled") == 0) {
        $("#DDNSProvider_text").attr("disabled", true);
        $("#ServicePort_text").attr("disabled", true);
        $("#DDNSUsername_text").attr("disabled", true);
        $("#DDNSPd").attr("disabled", true);
        $("#DDNSDomainName_text").attr("disabled", true);
        $("#DDNSHostName_text").attr("disabled", true);
    }
    else {
        $("#DDNSProvider_text").attr("disabled", false);
        $("#ServicePort_text").attr("disabled", false);
        $("#DDNSUsername_text").attr("disabled", false);
        $("#DDNSPd").attr("disabled", false);
        $("#DDNSDomainName_text").attr("disabled", false);
        $("#DDNSHostName_text").attr("disabled", false);
    }
    if (selectwan != '' && selectwan != null && selectwan != 'undefined') {
        $(".main_save").show();
    }
    else {
        $(".main_save").hide();
    }
}

function saveApply() {
    if (!$("#ddns_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();
    var selectwan = $("#DDNSWANInterface_select").val();
    postdata.wan_index = selectwan.split("_")[0];
    postdata.wan_session_index = selectwan.split("_")[1];
    postdata.wan_iporppp = selectwan.split("_")[2];
    postdata.ddns_index = $("#ddns_index").val();
    postdata.action = "modify";
    postdata.DDNSCfgEnabled = getCheckbox("DDNSCfgEnabled");
    if (postdata.DDNSCfgEnabled == 1) {
        postdata.DDNSProvider = $("#DDNSProvider_text").val();
        postdata.ServicePort = $("#ServicePort_text").val();
        postdata.DDNSUsername = $("#DDNSUsername_text").val();
        postdata.DDNSPassword = mmstrchange.getSubmitVal();
        postdata.DDNSDomainName = $("#DDNSDomainName_text").val();
        postdata.DDNSHostName = $("#DDNSHostName_text").val();
    }
    XHR.post("set_ddns_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
    setTimeout(function () {
        showOrHideLoadingWindowFromIframe("hide");
    }, 500);
}


function deleteApply() {
    if ($("#ddns_index").val() == 0) {
        return;
    }
    if (confirm("您确定要删除这条配置吗？") == true) {
        var postdata = new Object();
        var selectwan = $("#DDNSWANInterface_select").val();
        postdata.wan_index = selectwan.split("_")[0];
        postdata.wan_session_index = selectwan.split("_")[1];
        postdata.wan_iporppp = selectwan.split("_")[2];
        postdata.ddns_index = $("#ddns_index").val();
        postdata.action = "del";
        postdata.sessionid = sessionidstr;
        XHR.post("set_ddns_info", postdata, initPage);
        showOrHideLoadingWindowFromIframe("show");
        setTimeout(function () {
            showOrHideLoadingWindowFromIframe("hide");
        }, 500);
    }
}
