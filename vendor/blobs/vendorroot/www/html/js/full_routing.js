var sessionidstr = "";
var wan_data = '';
var splitchar = '_';

var g_customized_ty4 = 0;
var mmstrchange_cloud = "";
var mmstrchange_iptv = "";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
    initValidate()

    $("#wan_select").bind("change", function () {
        selectWanChange();
    });

    showOrHideLoadingWindowFromIframe("show");

    if ( parent.area_code == "Chongqing" )
    {
        $("#iptv_form").hide();
    }
    else
    {
        $("#iptv_form").show();
    }   

    XHR.get("get_web_customised", null, function (getdata) {
        if (getdata.customized_ty4 != undefined) {
            g_customized_ty4 = getdata.customized_ty4;
        }
    });
    if (g_customized_ty4 == 1) {
        $("#multicast_wan").hide();
    }
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/full_routing", initPage);
    }
    else {
        XHR.get("get_full_routing", null, initPage);
    }

});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.routing) {
        setCheckbox("IPForwardModeEnabled", getdata.routing.IPForwardModeEnabled);

        setCheckbox("cloudvr_enable", getdata.routing.cloudvr_enable);
        $("#cloudvr_userid").val(getdata.routing.cloudvr_userid);
        mmstrchange_cloud = new fhHidePassword('cloudvr_pwd', getdata.routing.cloudvr_pwd);

        if ( parent.area_code != "Chongqing" )
        {
            $("#iptv_userid").val(getdata.routing.iptv_userid);
            mmstrchange_iptv = new fhHidePassword('iptv_pwd', getdata.routing.iptv_pwd);

        }
        wan_data = getdata.routing.wan;
        initWanName();
        selectWanChange();
    }
}

function initValidate() {
    $("#cloudvr_form").validate({
        debug: true,
        rules: {
            "cloudvr_userid": { required: true, maxlength: 64 },
            "cloudvr_pwd": { required: true, maxpasslength: 64 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate broadband ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate broadband failed.....");
            return false;
        }
    });
    $("#iptv_form").validate({
        debug: true,
        rules: {
            "iptv_userid": { required: true, maxlength: 64 },
            "iptv_pwd": { required: true, maxpasslength: 64 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate broadband ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate broadband failed.....");
            return false;
        }
    });
}

function initWanName() {
    var dynamicHTML = '';
    if (wan_data.length > 0) {
        for (i = 0; i < wan_data.length; i++) {
            var single = wan_data[i];
            dynamicHTML += '<option value="' + single.wan_index + splitchar + single.wan_session_index + splitchar + single.iporppp + '">' + single.Name + '</option>';
        }
    }
    $("#wan_select").html(dynamicHTML);
    if ($("#wan_select option").size() == 0) {
        $("#wansave").addClass("input_button_disabled");
        $("#wansave").attr("disabled", true);
    }
    else {
        $("#wansave").removeClass("input_button_disabled");
        $("#wansave").attr("disabled", false);
    }
}

function selectWanChange() {
    if ($("#wan_select option").size() > 0) {
        var select_wan_index = $("#wan_select").val().split(splitchar)[0];
        var select_wan_session_index = $("#wan_select").val().split(splitchar)[1];
        var select_iporppp = $("#wan_select").val().split(splitchar)[2];
        if (wan_data.length > 0) {
            for (i = 0; i < wan_data.length; i++) {
                var single = wan_data[i];
                if (single.wan_index == select_wan_index
                    && single.wan_session_index == select_wan_session_index
                    && single.iporppp == select_iporppp) {
                    $("#IPForwardList").val(single.IPForwardList);
                    if (g_customized_ty4 == 0) {
                        setCheckbox("UpstreamWAN", single.UpstreamWAN);
                    }
                    break;
                }
            }
        }
    }
}

function saveApply(action) {
    var postdata = new Object();
    postdata.action = action;

    if (action == 'enable') {
        postdata.IPForwardModeEnabled = getCheckbox("IPForwardModeEnabled");
    }
    else if (action == 'servercloudvr') {
        if (!$("#cloudvr_form").valid()) {
            alert("某些项的值无效，请重新填写");
            return;
        }
        postdata.cloudvr_enable = getCheckbox("cloudvr_enable");
        postdata.cloudvr_userid = $("#cloudvr_userid").val();
        postdata.cloudvr_pwd = mmstrchange_cloud.getSubmitVal();
    }
    else if (action == 'serveriptv') {
        if (!$("#iptv_form").valid()) {
            alert("某些项的值无效，请重新填写");
            return;
        }
        postdata.iptv_userid = $("#iptv_userid").val();
        postdata.iptv_pwd = mmstrchange_iptv.getSubmitVal();
    }
    // else if ( action == "wan" )
    // {
    // 	if ( $("#wan_select option").size() > 0 )
    // 	{
    // 		postdata.IPForwardList = $("#IPForwardList").val();

    // 		if("" == document.getElementById('IPForwardList').style.display)
    // 		{
    // 			if($("#IPForwardList").val().length > 8192)
    // 			{
    // 				alert("网段长度超过8K，请重新输入！");
    // 				return;
    // 			}
    // 		}

    // 		if(g_customized_ty4 == 0)
    // 		{
    // 			postdata.UpstreamWAN = getCheckbox("UpstreamWAN");
    // 		}
    // 		postdata.wan_index = $("#wan_select").val().split(splitchar)[0];
    // 		postdata.wan_session_index = $("#wan_select").val().split(splitchar)[1];
    // 		postdata.wan_iporppp = $("#wan_select").val().split(splitchar)[2];
    // 	}
    // 	else
    // 	{
    // 		return;
    // 	}
    // }
    else {
        return;
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_full_routing", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

