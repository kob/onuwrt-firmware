var sessionidstr = "";
var g_tr069ip = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    // customScrollBar("html");
    var postdata = new Object();
    postdata.action = "getenable";
    postdata.sessionid = sessionidstr;
    XHR.post("logview", postdata, parseDate);

    if (parent.area_code == "Jiangxi") 
    {
        $("#down_button").show();
    }
    else
    {
        $("#down_button").hide();  
    }   
 
});

function parseDate(data) {
    if (data) {
        if (data.action == "getenable") {
            if (data.logenable != undefined && data.logenable != "" && data.logenable == "1") {
                $("#logSwitch").html("日志已启用");
            }
            else {
                $("#logSwitch").html("日志未启用");
            }
        }
        else if (data.action == "showlog") {
            $("#logtable").html("");
            if (data.fileok == 0 || data.logcount == 0) {
                alert("当前没有日志记录");
                return;
            }
            loadLog(data);
            customScrollBar("html");
        }
        else if (data.action == "clearlog") {
            $("#logtable").html("");
            $("#logtable").hide();
            alert("日志清除成功");
        }
    }
}

function showLog() {
    var postdata = new Object();
    postdata.action = "showlog";
    postdata.sessionid = sessionidstr;
    XHR.post("logview", postdata, parseDate);
}
function downLog()
{
    var postdata = new Object();
    postdata.action = "down";
    postdata.logname = "log";
    postdata.ip = g_tr069ip;
    postdata.sessionid = sessionidstr;
    XHR.post("prepare_log_log", postdata, parseResult);
    //showOrHideLoadingWindowFromIframe("show");
}
function parseResult(data)
{
    showOrHideLoadingWindowFromIframe("hide");
    if ( data )
    {
        if ( data.prepare != undefined && data.prepare == '0' )
        {
            window.location="../cgi-bin/download?log";
            setTimeout(function() {
                var postdata = new Object();
                postdata.action = "del";
                XHR.post("prepare_log_log", postdata, null);
            }, 1000);
        }
        else
        {
            alert("log_download.notexsit".i18n());
        }
    }
}

function loadLog(data) {
    var dynamicHTML = "";
    var isEven; //是否是偶数行
    var tr069ip = "";

    //get tr069 wan ip
    XHR.get("get_allwan_info", null, function (getdata) {

        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }

        if (getdata && getdata.wan) {
            var wanAarry = getdata.wan;
            if (wanAarry.length > 0) {
                for (var i = 0; i < wanAarry.length; i++) {
                    var singleWan = wanAarry[i];
                    if (singleWan.Name.toUpperCase().indexOf("TR069") >= 0) {
                        if (singleWan.IPMode == 1 || singleWan.IPMode == 3) //ipv4
                        {
                            if (singleWan.ConnectionType == 'PPPoE_Bridged') {
                                tr069ip = "";
                            }
                            else {
                                if (singleWan.ConnectionStatus == 'Connected' || singleWan.AddressingType == 'Static') {
                                    tr069ip = singleWan.ExternalIPAddress;
                                }
                            }
                        }

                        if (singleWan.IPMode == 2) //ipv6
                        {
                            if (singleWan.ConnectionType == 'PPPoE_Bridged') {
                                tr069ip = "";
                            }
                            else {
                                if (singleWan.IPv6ConnStatus == 'Connected' || singleWan.IPv6IPAddressOrigin == 'Static') {
                                    tr069ip = singleWan.IPv6IPAddress;
                                }
                            }
                        }
                    }
                }
            }
        }


    });
    g_tr069ip = tr069ip;
    dynamicHTML += '<tr><td colspan="3">Manufacturer: ' + data.Manufacturer + ';</td></tr>';
    dynamicHTML += '<tr class="even"><td colspan="3">ProductClass: ' + data.ProductClass + ';</td></tr>';
    dynamicHTML += '<tr><td colspan="3">SerialNumber: ' + data.SerialNumber + ';</td></tr>';
    dynamicHTML += '<tr class="even"><td colspan="3">IP: ' + tr069ip + ';</td></tr>';
    dynamicHTML += '<tr><td colspan="3">HWVer: ' + data.HWVer + ';</td></tr>';
    dynamicHTML += '<tr class="even"><td colspan="3">SWVer: ' + data.SWVer + ';</td></tr>';
    //dynamicHTML += '<tr><td width="25%">时间</td><td width="15%">等级</td><td width="60%">内容</td></tr>';
    isEven = true;

    for (var i = 1; i <= data.logcount; i++) {
        if (isEven) {
            dynamicHTML += "<tr class='even'>";
            isEven = false;
        }
        else {
            dynamicHTML += "<tr>";
            isEven = true;
        }

        //log format: YYYY-MM-DD HH:MM:SS [level] Message
        //var singleLogArray = eval("data.log" + i).split(" ");
        dynamicHTML += "<td colspan='3'>" + eval("data.log" + i) + "</td>";
        /*	dynamicHTML += "<td>" + singleLogArray[0] + " " + singleLogArray[1] + "</td>"; //time
            dynamicHTML += "<td>" + singleLogArray[2].substr(1, singleLogArray[2].length - 2) + "</td>"; //level
        	
            //log message
            dynamicHTML += "<td>";
            for ( var j=3; j<singleLogArray.length; j++ )
            {
                if ( j > 3 )
                {
                    dynamicHTML += " ";
                }
                dynamicHTML += singleLogArray[j];
            }
            dynamicHTML += "</td>";
    	
            dynamicHTML += "</tr>";*/
        dynamicHTML += "</tr>";
    }

    $("#logtable").html(dynamicHTML);

    $("#logtable").show();
}