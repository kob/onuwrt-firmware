var sessionidstr = "";
var ModelName = "";
var isCanSet = true;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    initPage();

});

function initPage() {
    if (parent.g_wifi_enable == 1 && parent.g_wifi5g_enable == 0) //单频
    {
        $("#wifi_switch_div2").hide();
    }
    
    if (gDebug) {
        getDataByAjax("../fake/getWlanTotalEnableCfg", fillData);
    } else {
        XHR.get("getWlanTotalEnableCfg", null, fillData);
    }
}


function saveApply() {
    if( !isCanSet )
    {
        return;
    }
    var data = buildData();
    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) {
        postDataByAjax("../fake/post", JSON.stringify(data));
    } else {
        data.sessionid = sessionidstr;
        XHR.post("setWlanTotalEnableCfg", data, reloadData);
    }

}

function reloadData(responseData) {
    if (responseData.success == "true") {
        fiberlog("post data success!");
        initPage();
    }
    else {
        alert("提交wifi开关参数失败！");
    }
}

function fillData(data) {
    showOrHideLoadingWindowFromIframe("hide");
    if (data.success == 'true') {
        if (data.data.totalEnable2g == 1) {
            $("#2gssid_Enable").attr("checked", true);
        }
        else {
            $("#2gssid_Enable").attr("checked", false);
        }


        if (data.data.totalEnable5g == 1) {
            $("#5gssid_Enable").attr("checked", true);
        }
        else {
            $("#5gssid_Enable").attr("checked", false);
        }
    } else {
        console.log("get WlanTotalEnableCfg failed!");
    }

    //FTTR子网关mesh开关使能时，显示提示
    if (parent.gateway_type == "fttr_sub" && parent.g_mesh_enable)
    {
        $(":text,:password,:checkbox, select, :button").attr("disabled", true);
        $("#tips_div").show();
        $("#tips_content").html("当前处于mesh组网模式，请通过主设备修改WiFi配置。如需修改请关闭组网！");
        isCanSet = false;
    }
    else
    {
        if(data.data.MLOEnable == "1")
        {
            $(":text,:password,:checkbox, select, :button").attr("disabled", true);
            $("#tips_div").show();
            $("#tips_content").html("MLO已开启，该页面参数限制配置！");
            isCanSet = false;
        }
        else
        {
            $(":text,:password,:checkbox, select, :button").removeAttr("disabled");
            $("#tips_div").hide();
            isCanSet = true;
        }
    }

}

function buildData() {
    var data = new Object();

    if ($("#2gssid_Enable").prop("checked")) {
        data.totalEnable2g = "1";

    }
    else {
        data.totalEnable2g = "0";
    }

    if ($("#5gssid_Enable").prop("checked")) {
        data.totalEnable5g = "1";
    }
    else {
        data.totalEnable5g = "0";
    }

    return data;
}
