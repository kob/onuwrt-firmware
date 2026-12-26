var gtimeddata = "";
var gdatatype = "checkbox";
$(document).ready(function(){
    //优化滚动条，无需改动
    customScrollBar("html");
    showOrHideLoadingWindowFromIframe("show");

    if ( gDebug ) //调试模式读取本地数据
    {
        getDataByAjax("../fake/usb_device", initPage);
    }
    else
    {
        XHR.get("get_timed_restart", null, initPage);
    }
});


function initPage(getdata)
{
    showOrHideLoadingWindowFromIframe("hide");
    $(".add").hide();
    if (getdata != null)
    {
        gtimeddata = getdata.timedrestart;
        if(parseInt(getdata.cur_numbers) >= parseInt(getdata.max_account))
        {
            $("#timed_button").hide();
        }
        else
        {
            $("#timed_button").show();
        }
        var timed_tbody_html = "";
        for(var i = 0; i < getdata.timedrestart.length; i++)
        {
            timed_tbody_html += "<tr>";
            timed_tbody_html += "<td>" + (i + 1) + "</td>";
            timed_tbody_html += "<td>" + (getdata.timedrestart[i].Enable == "1" ? "开启" : "关闭") + "</td>";
            timed_tbody_html += "<td>" + getdata.timedrestart[i].Time + "</td>";
            timed_tbody_html += "<td>" + changeDay(getdata.timedrestart[i].Day) + "</td>";
            timed_tbody_html += "<td>";
            timed_tbody_html += "	<input type='button' class='input_short_button' onclick=\"doModify('timed', '" + i + "')\" value='编辑'>";
            timed_tbody_html += " <input type='button' class='input_short_button' onclick=\"deleteApply('timed', '" + getdata.timedrestart[i].url + "')\" value='删除'>";
            timed_tbody_html += "</td>";
            timed_tbody_html += "</tr>";
        }
        $("#timed_tbody").html(timed_tbody_html);
    }
}

function dataCheck()
{
    if($("#add_timed input[name='repeatDay']:checked").length <= 0) {
        alert("星期，请选择至少勾选一个生效日期");
        return false;
    }
    
    return true;
}

function addApply()
{
    if (true != dataCheck())
    {
        return;
    }
    var postdata = new Object();

    postdata.actionstr = "add";
    postdata.url = $("#timed_url").val();
    if (getCheckbox("timed_checkbox") == "1")
    {
        postdata.Enable = "1";
    }
    else
    {
        postdata.Enable = "0";
    }
    postdata.Time = $("#timed_hour").val() + ":" + $("#timed_minute").val();

    var repeatDay = new Array();
    $("input[name='repeatDay']:checked").each(function() {
        repeatDay.push($(this).val());
    });
    postdata.Day = repeatDay.join(",");

    XHR.post("set_timed_restart", postdata, initPage)
    showOrHideLoadingWindowFromIframe("show");
}

function deleteApply(delstr, eleurl)
{
    var postdata = new Object();
    postdata.actionstr = "delete";
    postdata.delobj = "InternetGatewayDevice.LANDevice.1.AutoResetConfig.";
    postdata.delindex = eleurl.split(".")[4];
    XHR.post("set_timed_restart", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function doModify(modifystr, arr_index)
{
    doAdd(modifystr);
    var dataArr = "";

    dataArr = gtimeddata[parseInt(arr_index)];
    $("#timed_url").val(dataArr.url);
    $("#timed_id").html(parseInt(arr_index) + 1);
    setCheckbox("timed_checkbox", dataArr.Enable);
    var timearr = dataArr.Time.split(":");
    $("#timed_hour").val(timearr[0].length == 1 ? ("0"+timearr[0]) : timearr[0]);
    $("#timed_minute").val(timearr[1].length == 1 ? ("0"+timearr[1]) : timearr[1]);

    var checkDayArr = dataArr.Day.split(",");
    $("#add_timed input[name='repeatDay']").each(function() {
        for(i = 0; i < checkDayArr.length; i++) {
            if($(this).val() == checkDayArr[i]) {
                $(this).attr("checked", true);
                break;
            }
        }
    });

}

function doAdd(addstr)
{
    var desid = "#add_" + addstr;
    if($(desid).is(":visible"))
    {
        return;
    }
    doCanle();
    $(desid + " .id_span").html("新增");
    $(desid + " input[type='text']").val("");
    $(desid + " input[type='radio']").each(function(){
        if ( $(this).val() == '1' )
        {
            $(this).attr("checked", "checked");
            return;
        }
    });
    $(desid + " select").val(0);
    $(desid + " input[type='checkbox']").attr("checked", false);
    $(desid).show();
}

function doCanle()
{
    $(".add").hide();
}

function changeDay(str)
{
    var changedstr = "";
    var strarr = str.split(",");
    for(var i = 0; i < strarr.length; i++)
    {
        if(strarr[i] == "Monday")
        {
            strarr[i] = "一";
        }
        else if(strarr[i] == "Tuesday")
        {
            strarr[i] = "二";
        }
        else if(strarr[i] == "Wednesday")
        {
            strarr[i] = "三";
        }
        else if(strarr[i] == "Thursday")
        {
            strarr[i] = "四";
        }
        else if(strarr[i] == "Friday")
        {
            strarr[i] = "五";
        }
        else if(strarr[i] == "Saturday")
        {
            strarr[i] = "六";
        }
        else if(strarr[i] == "Sunday")
        {
            strarr[i] = "天";
        }
    }
    return strarr.join(",");
}

