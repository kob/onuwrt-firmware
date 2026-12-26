var sessionidstr = "";
$(document).ready(function(){
    //优化滚动条，无需改动
    customScrollBar("html");
    
    showOrHideLoadingWindowFromIframe("show");
    if ( gDebug ) //调试模式读取本地数据
    {
        getDataByAjax("../fake/upnp", initPage);
    }
    else
    {
        XHR.get("get_net_access_info", null, initPage);
    }
});

function initPage(getdata)
{
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata.certificate_num && getdata.certificate_num.length > 0)
    {
        $(".accessDiv").show();
        $("#permitNumber").text(getdata.devicetype);
        $("#logoId").text(getdata.certificate_num);
    }
    else
    {
        $(".accessTips").show();
    }
}

function getResult(data)
{
    showOrHideLoadingWindowFromIframe("hide");
    if (data)
    {
        if (data.Result)
        {
            alert(data.Result);
        }
        else
        {
            alert("查询失败");
        }
    }
    else
    {
        alert("查询失败");
    }
}

function getCheckResult()
{
	var postdata = new Object();
	XHR.post("check_net_access_info", postdata, getResult);
	showOrHideLoadingWindowFromIframe("show");
}

