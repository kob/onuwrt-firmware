var g_landata = null;
var sessionidstr = "";
var g_index = "";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    if (parent.gateway_type == "fttr_main" || parent.gateway_type == "fttr_sub")
    {
        $(".lan_Hx").show();
    }
    else
    {
        $(".lan_Hx").hide();
    }

    if (parent.area_code == "Jiangxi" && (parent.gateway_type == "fttr_main" || parent.gateway_type == "fttr_sub"))
    {
        $(".lan_Jx").show();
    }
    else
    {
        $(".lan_Jx").hide();
    }

    getData();
    
    if (parent.g_pol_flag == 1 && parent.g_ac_flag == 1) {
        $("#roam_action").show();
    }
});

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/statslan", parseGetData);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_lan_status", null, parseGetData);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseGetData(data) {
    var portHTML = '';
    var hostHTML = '';
    if (data && data.lan_status) {
        var landata = data.lan_status;
        g_landata = data.lan_status;
        for (i = 1; i <= landata.max_lan_host_num; i++) {
            if (eval('landata.MACAddress' + i) && eval('landata.Active' + i) == 1) {
                hostHTML += '<tr>';
                hostHTML += '<td>' + htmlencode(eval('landata.IPAddress' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.MACAddress' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.DeviceType' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.HostName' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.DevName' + i)) + '</td>';
                var connectionType = eval('landata.ConnectionType' + i);
                var portid = "";
                var port = eval('landata.Port' + i);
                var place;
                if (connectionType == "0") {
                    if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main") {
                        if (parent.g_ModelName == "AN4473-G" && port == 5) {
                            portid = "2.5GE";
                        } else if (parent.g_ModelName == "AN4473-U" && port == 5) {
                            portid = "XGE";
                        } else {
                            portid = "LAN" + port;
                        }
                    } else {
                        portid = "LAN" + port;
                    }
                }
                else if (connectionType == "1") {
                    portid = "SSID" + port;
                }
                else if (connectionType == "2") {
                   portid = "PON";
                } 
                hostHTML += '<td>' + htmlencode(portid) + '</td>';

                /*var day = parseInt(eval('landata.LeaseTimeRemaining' + i)/86400);
                var day2 = eval('landata.LeaseTimeRemaining' + i)%86400;
                var hours = parseInt(day2/3600);
                var hours2 = day2%3600;
                var minutes = parseInt(hours2/60);
                var minutes2 = hours2%60;
                var second = eval('landata.LeaseTimeRemaining' + i)%60;
                hostHTML += '<td>' + day + '天' + hours + '时' + minutes + '分' + second + '秒</td>';*/
                hostHTML += '<td>' + htmlencode(eval('landata.Brand' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.OS' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.RxBytes' + i)) + '</td>';
                hostHTML += '<td>' + htmlencode(eval('landata.TxBytes' + i)) + '</td>';
                if (eval('landata.Active' + i) == 1) {
                    hostHTML += '<td>在线</td>';
                }
                else {
                    hostHTML += '<td>离线</td>';
                }
                
                if (parent.gateway_type == "fttr_main" || parent.gateway_type == "fttr_sub")
                {
                    hostHTML += '<td>' + eval('landata.OnlineTime' + i) + '</td>';
                    hostHTML += '<td>' + Math.floor(eval('landata.NegoRate' + i)/1000) + '</td>';
                }
                
                if (parent.g_pol_flag == 1 && parent.g_ac_flag == 1) {
                    hostHTML += '<td><button type="button" onclick="viewRoaming(' + i + ')">漫游记录</button></td>';
                }
                hostHTML += '</tr>';
            }
        }

        for (i = 1; i <= landata.lan_port_num; i++) {
            portHTML += '<tr>';
            portHTML += '<td>' + i + '</td>';
            
            if (parent.area_code == "Jiangxi" && (parent.gateway_type == "fttr_main" || parent.gateway_type == "fttr_sub"))
            {
                portHTML += '<td>' + eval('landata.LastUpTime' + i) + '</td>';
                portHTML += '<td>' + eval('landata.LastDownTime' + i) + '</td>';
            }
            
            if (eval('landata.Status' + i) == "Up") {
                if (eval('landata.LinkDuplex' + i) == "Full") {
                    portHTML += '<td>全双工</td>';
                }
                else if (eval('landata.LinkDuplex' + i) == "Half") {
                    portHTML += '<td>半双工</td>';
                }
                else {
                    portHTML += '<td>自动协商</td>';
                }

                if (eval('landata.LinkSpeed' + i) == "2.5G") {
                    portHTML += '<td>2500M</td>';
                }
                else {
                    portHTML += '<td>' + htmlencode(eval('landata.LinkSpeed' + i)) + '</td>';
                }

                portHTML += '<td>已连接设备</td>';
                portHTML += '<td>' + htmlencode(eval('landata.BytesReceived' + i)) + '</td>';
                portHTML += '<td>' + htmlencode(eval('landata.PacketsReceived' + i)) + '</td>';
                portHTML += '<td>' + htmlencode(eval('landata.BytesSent' + i)) + '</td>';
                portHTML += '<td>' + htmlencode(eval('landata.PacketsSent' + i)) + '</td>';
            }
            else {
                portHTML += '<td></td>';
                portHTML += '<td></td>';
                portHTML += '<td>未连接设备</td>';
                portHTML += '<td></td>';
                portHTML += '<td></td>';
                portHTML += '<td></td>';
                portHTML += '<td></td>';
            }
            portHTML += '</tr>';
        }
    }

    $("#port_info").html(portHTML);
    $("#lan_host").html(hostHTML);
}

function viewRoaming(index) {
    parent.refreshTimeout();
    g_index = index;
    var IPAddress = g_landata["IPAddress" + index];
    var MACAddress = g_landata["MACAddress" + index];
    var DeviceType = g_landata["DeviceType" + index];
    showOrHideLoadingWindowFromIframe("show");
    XHR.get("getOnuSsidStationInfo", null, function(data){
        if (data.sessionid != undefined) {
            sessionidstr = data.sessionid;
        }
        if (data.success == "true") {
            var ponlist = data.ponlist;
            var postdata = new Object();
            postdata.MACAddress = MACAddress;
            postdata.sessionid = sessionidstr;
            XHR.post("getRoamInfo", postdata, function(data){
                showOrHideLoadingWindowFromIframe("hide");
                var arr_data = data.arr_data;
                handleResponse(ponlist, arr_data, IPAddress, MACAddress, DeviceType);
                $("#RoamInfoList").show();
                $("#container").hide();
            });
        }
    });
}

function reback() {
    parent.refreshTimeout();
    $("#RoamInfoList").hide();
    $("#container").show();
}

function refresh() {
    viewRoaming(g_index);
}

function handleResponse(ponlist, arr_data, IPAddress, MACAddress, DeviceType) {
    $("#ssid").html("--");
    $("#device_type").html(DeviceType);
    $("#device_mac").html(MACAddress);
    $("#device_ip").html(IPAddress);
    $("#average_signal_strength").html("--");
    $("#average_delay").html("--");
    for(var i=0; i<ponlist.length; i++) {
        var Ssid = ponlist[i].Ssid;
        var StaMac = ponlist[i].StaMac;
        if (MACAddress.toLowerCase().replace(/:/g, "") == StaMac.toLowerCase().replace(/:/g, "") && Ssid != "") {
            $("#ssid").html(Ssid);
            break;
        }
    }
    var count = 0;
    var RoamInfoHTML = "";
    if (arr_data.length > 1) {
        var total_strength = 0, total_period = 0;
        
        for (var i=0; i<arr_data.length; i++) {
            total_strength += Number(arr_data[i].Rssi);
        }
        
        for(var i=0; i < arr_data.length - 1; i++) {
            var start_record = arr_data[i];
            var end_record = arr_data[i+1];
            var mac = start_record.APMac + "/" + end_record.APMac;
            var channel = start_record.Channel + "/" + end_record.Channel;
            var signal = start_record.Rssi + "dBm/" + end_record.Rssi + "dBm";
            var time = timestampToDatetime(Number(start_record.OfflineTime));
            var period = transformNumber(Number(end_record.OnlineTime) - Number(start_record.OfflineTime));
            var reason = getReason(end_record.Reason);
            count++;
            RoamInfoHTML += '<tr align="center">';
            RoamInfoHTML += '<td>' + mac + '</td>';
            RoamInfoHTML += '<td>' + channel + '</td>';
            RoamInfoHTML += '<td>' + signal + '</td>';
            RoamInfoHTML += '<td>' + time + '</td>';
            RoamInfoHTML += '<td>' + period + '</td>';
            RoamInfoHTML += '<td>' + reason + '</td>';
            RoamInfoHTML += '</tr>';
            
            total_period += Number(period);
        }
        
        $("#average_signal_strength").html(transformNumber(total_strength/arr_data.length) + "dBm");
        $("#average_delay").html(transformNumber(total_period/count) + "ms");
    }
    $("#roaming_number").html(count);
    $("#RoamInfoContent").html(RoamInfoHTML);
}

function getReason(type){
    var result = "--";
    if (type == 0) {
        result = "终端主动断开";
    } else if (type == 1) {
        result = "AC发送802.11v";
    }
    return result;
}
