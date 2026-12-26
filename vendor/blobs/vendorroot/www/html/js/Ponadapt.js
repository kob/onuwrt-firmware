var ogArray = [
    ["0", "EPON"],
    ["1", "GPON"]
];
var sgArray = [
    ["2", "10G-EPON"],
    ["4", "XG-PON"]
];
var g_getdata;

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
        XHR.get("get_Ponadapt_info", null, initPage);
    }
});

function generateSelect(selectId, optionArray)
{
    for(var i = 0; i < optionArray.length; i++)
    {
        $("#" + selectId).append("<option value='"+ optionArray[i][0] +"'>"+ optionArray[i][1] + "</option>");
    }
}

function initPage(getdata)
{
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata)
    {
        g_getdata = getdata;
        
        if(getdata.PONMode == "2" || getdata.PONMode == "4")
        {
            generateSelect("PONMode", sgArray);
        }
        else
        {
            generateSelect("PONMode", ogArray);		
        }
        
        $("#PONMode").val(getdata.PONMode);

        if (getdata.Enable == 0){
            $("#X_FH_SwitchAutoEnable").prop("checked", true);
        }else{
            $("#X_FH_SwitchAutoEnable").prop("checked", false);
        }
    };
}

function saveApply()
{
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;

    var postdata = new Object();

    //填充内容
    $("#pop_window_title", parentObj).html("PON模式切换确认");
    $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_help"></div>');
    $("#pop_window_message", parentObj).html("该操作会强制重启设备生效，确定要切换PON模式吗？");
    
    //更改确认操作函数
    var eid = parentObj.getElementById("confirm");
    eid.onclick = function(){
        $("#pop_window_title", parentObj).html("PON模式切换提醒");
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');

        $("#pop_window_message", parentObj).html("设备正在切换PON模式，请耐心等待");
        
        
        $("#pop_window_option", parentObj).hide();
        if (1 == getCheckbox("X_FH_SwitchAutoEnable"))
        {
            postdata.Enable = "0";
        }
        else
        {
            postdata.Enable = "1";
        }
        postdata.PONMode = $("#PONMode").val();
        XHR.post("set_Ponadapt_info", postdata, reloadData);
    };

    showOrHidePopWindowFromIframe("show");

}

function reloadData(responseData)
{
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;
    //填充内容
    $("#pop_window_title", parentObj).html("PON模式切换提醒");
    $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');

    $("#pop_window_message", parentObj).html("设备正在切换PON模式，请耐心等待");

    $("#pop_window_option", parentObj).hide();
    showOrHidePopWindowFromIframe("show");
    jumpToLoginPage(true);
}

