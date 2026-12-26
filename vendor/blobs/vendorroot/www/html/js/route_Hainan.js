var sessionidstr = "";
var garea_code;
var wan_index = "0";
var wan_session_index = "0";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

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
        getDataByAjax("../fake/alg", initPage);
    }
    else {
        XHR.get("get_Route_waninfo", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata) {
        if (getdata.dail == '2' || garea_code != 'Hainan') {
            $("#broadbandusername").attr("disabled", true);
            $("#customerID").attr("disabled", true);
            $("#changeroute").attr("disabled", true);
            $("#changebridge").attr("disabled", true);
        }
        else if (getdata.dail == '1') {
            $("#broadbandusername").attr("disabled", true);
            $("#customerID").attr("disabled", true);
            $("#changeroute").attr("disabled", true);
            $("#changebridge").attr("disabled", false);
            wan_index = getdata.wan_index;
            wan_session_index = getdata.wan_session_index;
        }
        else if (getdata.dail == '0') {
            $("#broadbandusername").attr("disabled", false);
            $("#customerID").attr("disabled", false);
            $("#changeroute").attr("disabled", false);
            $("#changebridge").attr("disabled", true);
            wan_index = getdata.wan_index;
            wan_session_index = getdata.wan_session_index;
        }

    }
}


function btnApply(a) {
    var b = a;
    if (a == "1") {
        if ($("#broadbandusername").val() == '' || $("#customerID").val() == '') {
            alert('上网帐号及密码不能为空！');
            return;
        }
    }
    var postdata = buildData(b);
    postdata.sessionid = sessionidstr;
    XHR.post("set_Route_waninfo", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


function buildData(b) {
    var data = new Object();
    if (b == "1") {
        data.action = 'saveroute';
        data.broadbandusername = $("#broadbandusername").val();
        data.customerID = $("#customerID").val();
        //window.location="../html/changeroute_hainan.html";
        setTimeout(function () {
            window.location = "../html/changeroute_hainan.html";
        }, 800);
    }
    else if (b == "2") {
        data.action = 'savebridge';
        //window.location="../html/changebridge_hainan.html";
        setTimeout(function () {
            window.location = "../html/changebridge_hainan.html";
        }, 800);

    }
    data.wan_index = wan_index;
    data.wan_session_index = wan_session_index;
    return data;
}