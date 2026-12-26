var sessionidstr = "";
var wan5_7 = "<td>/</td>";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
    });

    getData();
});


function getData() {
    showOrHideLoadingWindowFromIframe("hide");
    
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/base_info", parseBaseInfo);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_base_info", null, parseBaseInfo);
    }

}

function parseGetVoiceData(data) {
    if (data && data.voice_status && data.voice_status.voice_port_num > 0) {
        var lineenable = eval('data.voice_status.EnableLine' + 1);
        if (lineenable == "Disabled") {
            wan5_7 = "<td>未注册</td>";
        }
        else {
            var regstatus = eval('data.voice_status.RegStatus' + 1);

            if (regstatus == "Unconfig") {
                wan5_7 = "<td>未完成配置</td>";
            }
            else if (regstatus == "Disabled") {
                wan5_7 = "<td>未启用</td>";
            }
            else if (regstatus == "Registering") {
                wan5_7 = "<td>注册中</td>";
            }
            else if (regstatus == "Online") {
                wan5_7 = "<td>注册成功</td>";
            }
            else {
                if (data.voice_status.ServerType == 2) //ServerType 0:IMS 1:SIP 2:H248
                {
                    var reason248 = eval("data.voice_status.RegStatusReason" + 1);
                    if (reason248 == 716) {
                        wan5_7 = "<td>配置错误</td>";
                    }
                    else if (reason248 == 702) {
                        wan5_7 = "<td>服务器无响应</td>";
                    }
                    else {
                        wan5_7 = "<td>未知错误原因</td>";
                    }

                }
                else {
                    var reason = eval("data.voice_status.RegStatusReason" + 1);
                    if (reason == 710) {
                        wan5_7 = "<td>OLT注册失败</td>";
                    }
                    else if (reason == 711) {
                        wan5_7 = "<td>无语音通道</td>";
                    }
                    else if (reason == 712) {
                        wan5_7 = "<td>语音通道获取IP地址失败</td>";
                    }
                    else if (reason == 702) {
                        wan5_7 = "<td>网络(SBC)不可达或SIP服务器无响应</td>";
                    }
                    else if (reason == 713) {
                        wan5_7 = "<td>配置信息不全</td>";
                    }
                    else if (reason == 714) {
                        wan5_7 = "<td>用户被禁用</td>";
                    }
                    else if (reason == 403) {
                        wan5_7 = "<td>注册鉴权失败</td>";
                    }
                    else if (reason == 715) {
                        wan5_7 = "<td>注册超时</td>";
                    }
                    else if (reason >= 300 && reason <= 600) {
                        wan5_7 = "<td>服务器返回错误响应</td>";
                    }
                    else {
                        wan5_7 = "<td>未知错误原因</td>";
                    }
                }
            }
        }
    }
}

function parseBaseInfo(data) {
    sessionidstr = data.sessionid;
    var tr69_wan_exist = 0;

    XHR.get("get_allwan_name", null, function (data) {
        if (data && data.wan) {
            sessionidstr = data.sessionid;
            for (var i = 0; i < data.wan.length; i++) {
                var singlename = data.wan[i].Name.toUpperCase();
                if (singlename.indexOf("TR069") >= 0) {
                    tr69_wan_exist = 1;
                    break;
                }
            }
        }
    });

    //wan, todo
    XHR.get("get_allwan_info", null, function (data) {
        if (data != null) {
            sessionidstr = data.sessionid;
            var wan_num = 0;
            all_wan_info = data;
            if (all_wan_info != '' && all_wan_info.wan) {
                wan_num = all_wan_info.wan.length;
            }
            var tr069_wan_flag = 0;
            var tr069_wan_html = ""
            var intenet_wan_flag = 0;
            var intenet_wan_html = "";
            var voice_wan_flag = 0;
            var voice_wan_html = "";
            var itv_wan_flag = 0;
            var itv_wan_html = "";
            var wan_info_html = "<tr>";
            wan_info_html += "<td></td>";
            wan_info_html += "<td>通道（WAN连接）状态</td>";
            wan_info_html += "<td>IP地址获取方式</td>";
            wan_info_html += "<td>连接名称</td>";
            wan_info_html += "<td>获取的IP地址</td>";
            wan_info_html += "<td>上网拔号状态</td>";
            wan_info_html += "<td>语音注册状态</td></tr>";
            if (wan_num > 0) {
                for (var i = 0; i < wan_num; i++) {
                    var single_wan = all_wan_info.wan[i];
                    var singlename = single_wan.Name.toUpperCase();
                    var ipaddr = "";

                    //INTERNET WAN
                    if (singlename.indexOf("INTERNET") >= 0 || singlename.indexOf("SPECIAL") >= 0) {
                        intenet_wan_flag++;
                        var wan1_2 = "<td>/</td>";
                        var wan1_3 = "<td>/</td>";
                        var wan1_4 = "<td>" + htmlencode(single_wan.Name) + "</td>";
                        var wan1_5 = "<td>/</td>";
                        var wan1_6 = "<td>/</td>";
                        var wan1_7 = "<td>/</td>";

                        if (single_wan.IPMode != 2) {
                            ipaddr = single_wan.ExternalIPAddress;
                        }
                        else {
                            ipaddr = single_wan.IPv6IPAddress;
                        }
                        if (single_wan.ConnectionStatus == 'Connected' || single_wan.AddressingType == 'Static' || single_wan.IPv6ConnStatus == 'Connected' || single_wan.IPv6IPAddressOrigin == 'Static') {
                            if (ipaddr != "") {
                                wan1_5 = "<td>" + htmlencode(ipaddr) + "</td>";
                            }
                            else {
                                wan1_5 = "<td>/</td>";
                            }
                            wan1_2 = "<td>正常</td>";
                        }
                        else {
                            wan1_2 = "<td>异常</td>";
                            wan1_5 = "<td>/</td>";
                        }
                        if (singlename.indexOf('_B') > 0) {
                            wan1_3 = "<td>桥接(电脑拨号)</td>";
                            wan1_6 = "<td>正常</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType == "DHCP") {
                            wan1_3 = "<td>路由(DHCP自动获取)</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            wan1_3 = "<td>路由(PPPOE拨号)</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType == "Static") {
                            wan1_3 = "<td>路由(静态获取)</td>";
                        }

                        if (singlename.indexOf('_R') > 0 && single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            if (single_wan.LastConnectionError == "ERROR_NONE") {
                                wan1_6 = "<td>正常</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ISP_TIME_OUT") {
                                wan1_6 = "<td>678(响应超时,服务器无应答)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ISP_DISCONNECT") {
                                wan1_6 = "<td>676(线路忙)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_RESTRICTED_LOGON_HOURS") {
                                wan1_6 = "<td>646(此时间不允许该帐户登录)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ACCT_DISABLED") {
                                wan1_6 = "<td>647(此帐户被禁用)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_PASSWD_EXPIRED") {
                                wan1_6 = "<td>648(该帐户的密码已过期)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_NO_DIALIN_PERMISSION") {
                                wan1_6 = "<td>649(帐户没有拨入的权限)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_AUTHENTICATION_FAILURE") {
                                wan1_6 = "<td>691(帐号密码错,认证失败)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_CHANGING_PASSWORD") {
                                wan1_6 = "<td>709(更改域上的密码时发生错误)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_IDLE_DISCONNECT") {
                                wan1_6 = "<td>617(连接断开)</td>";
                            }
                        }
                        if (intenet_wan_flag == 1) {
                            intenet_wan_html += wan1_2 + wan1_3 + wan1_4 + wan1_5 + wan1_6 + wan1_7 + "</tr>";
                        } else {
                            intenet_wan_html += "<tr>" + wan1_2 + wan1_3 + wan1_4 + wan1_5 + wan1_6 + wan1_7 + "</tr>";
                        }
                    }

                    //ITV WAN
                    if (singlename.indexOf("OTHER") >= 0) {
                        itv_wan_flag++;
                        var wan3_2 = "<td>/</td>";
                        var wan3_3 = "<td>/</td>";
                        var wan3_4 = "<td>" + htmlencode(single_wan.Name) + "</td>";
                        var wan3_5 = "<td>/</td>";
                        var wan3_6 = "<td>/</td>";
                        var wan3_7 = "<td>/</td>";

                        if (single_wan.IPMode != 2) {
                            ipaddr = single_wan.ExternalIPAddress;
                        }
                        else {
                            ipaddr = single_wan.IPv6IPAddress;
                        }
                        if (single_wan.ConnectionStatus == 'Connected' || single_wan.AddressingType == 'Static' || single_wan.IPv6ConnStatus == 'Connected' || single_wan.IPv6IPAddressOrigin == 'Static') {
                            if (ipaddr != "") {
                                wan3_5 = "<td>" + htmlencode(ipaddr) + "</td>";
                            }
                            else {
                                wan3_5 = "<td>/</td>";
                            }
                            wan3_2 = "<td>正常</td>";
                        }
                        else {
                            wan3_2 = "<td>异常</td>";
                            wan3_5 = "<td>/</td>";
                        }
                        if (singlename.indexOf('_B') > 0) {
                            wan3_3 = "<td>桥接(电脑拨号)</td>";
                            wan3_6 = "<td>正常</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType == "DHCP") {
                            wan3_3 = "<td>路由(DHCP自动获取)</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            wan3_3 = "<td>路由(PPPOE拨号)</td>";
                        }
                        else if (singlename.indexOf('_R') > 0 && single_wan.AddressingType == "Static") {
                            wan3_3 = "<td>路由(静态获取)</td>";
                        }
                        if (singlename.indexOf('_R') > 0 && single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            if (single_wan.LastConnectionError == "ERROR_NONE") {
                                wan3_6 = "<td>正常</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ISP_TIME_OUT") {
                                wan3_6 = "<td>678(响应超时,服务器无应答)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ISP_DISCONNECT") {
                                wan3_6 = "<td>676(线路忙)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_RESTRICTED_LOGON_HOURS") {
                                wan3_6 = "<td>646(此时间不允许该帐户登录)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_ACCT_DISABLED") {
                                wan3_6 = "<td>647(此帐户被禁用)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_PASSWD_EXPIRED") {
                                wan3_6 = "<td>648(该帐户的密码已过期)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_NO_DIALIN_PERMISSION") {
                                wan3_6 = "<td>649(帐户没有拨入的权限)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_AUTHENTICATION_FAILURE") {
                                wan3_6 = "<td>691(帐号密码错,认证失败)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_CHANGING_PASSWORD") {
                                wan3_6 = "<td>709(更改域上的密码时发生错误)</td>";
                            }
                            else if (single_wan.LastConnectionError == "ERROR_IDLE_DISCONNECT") {
                                wan3_6 = "<td>617(连接断开)</td>";
                            }
                        }
                        if (itv_wan_flag == 1) {
                            itv_wan_html += wan3_2 + wan3_3 + wan3_4 + wan3_5 + wan3_6 + wan3_7 + "</tr>";
                        } else {
                            itv_wan_html += "<tr>" + wan3_2 + wan3_3 + wan3_4 + wan3_5 + wan3_6 + wan3_7 + "</tr>";
                        }
                    }

                    //VOICE WAN
                    if (singlename.indexOf("VOICE") >= 0) {
                        voice_wan_flag++;
                        var wan5_2 = "<td>/</td>";
                        var wan5_3 = "<td>/</td>";
                        var wan5_4 = "<td>" + htmlencode(single_wan.Name) + "</td>";
                        var wan5_5 = "<td>/</td>";
                        var wan5_6 = "<td>/</td>";
                        wan5_7 = "<td>/</td>";

                        if (single_wan.IPMode != 2) {
                            ipaddr = single_wan.ExternalIPAddress;
                        }
                        else {
                            ipaddr = single_wan.IPv6IPAddress;
                        }
                        if ((single_wan.ConnectionStatus == 'Connected' || single_wan.AddressingType == 'Static' || single_wan.IPv6ConnStatus == 'Connected' || single_wan.IPv6IPAddressOrigin == 'Static') && ipaddr != "") {
                            wan5_5 = "<td>" + htmlencode(ipaddr) + "</td>";
                            wan5_2 = "<td>正常</td>";
                        }
                        else {
                            wan5_2 = "<td>异常</td>";
                            wan5_5 = "<td>/</td>";
                        }
                        if (single_wan.AddressingType == "DHCP") {
                            wan5_3 = "<td>路由(DHCP自动获取)</td>";
                        }
                        else if (single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            wan5_3 = "<td>路由(PPPOE拨号)</td>";
                        }
                        else if (single_wan.AddressingType == "Static") {
                            wan5_3 = "<td>路由(静态获取)</td>";
                        }
                        XHR.get("get_voice_status", null, parseGetVoiceData);
                        if (voice_wan_flag == 1) {
                            voice_wan_html += wan5_2 + wan5_3 + wan5_4 + wan5_5 + wan5_6 + wan5_7 + "</tr>";
                        } else {
                            voice_wan_html += "<tr>" + wan5_2 + wan5_3 + wan5_4 + wan5_5 + wan5_6 + wan5_7 + "</tr>";
                        }
                    }

                    //TR069 WAN
                    if (singlename.indexOf("TR069") >= 0) {
                        tr069_wan_flag++;
                        var wan6_2 = "<td>/</td>";
                        var wan6_3 = "<td>/</td>";
                        var wan6_4 = "<td>" + htmlencode(single_wan.Name) + "</td>";
                        var wan6_5 = "<td>/</td>";
                        var wan6_6 = "<td>/</td>";
                        var wan6_7 = "<td>/</td>";

                        if (single_wan.IPMode != 2) {
                            ipaddr = single_wan.ExternalIPAddress;
                        }
                        else {
                            ipaddr = single_wan.IPv6IPAddress;
                        }

                        if ((single_wan.ConnectionStatus == 'Connected' || single_wan.AddressingType == 'Static' || single_wan.IPv6ConnStatus == 'Connected' || single_wan.IPv6IPAddressOrigin == 'Static') && ipaddr != "") {
                            wan6_5 = "<td>" + htmlencode(ipaddr) + "</td>";
                            wan6_2 = "<td>正常</td>";
                        }
                        else {
                            wan6_5 = "<td>/</td>";
                            wan6_2 = "<td>异常</td>";
                        }
                        if (single_wan.AddressingType == "DHCP") {
                            wan6_3 = "<td>路由(DHCP自动获取)</td>";
                        }
                        else if (single_wan.AddressingType.toUpperCase() == "PPPOE") {
                            wan6_3 = "<td>路由(PPPOE拨号)</td>";
                        }
                        else if (single_wan.AddressingType == "Static") {
                            wan6_3 = "<td>路由(静态获取)</td>";
                        }
                        if (tr069_wan_flag == 1) {
                            tr069_wan_html += wan6_2 + wan6_3 + wan6_4 + wan6_5 + wan6_6 + wan6_7 + "</tr>";
                        } else {
                            tr069_wan_html += "<tr>" + wan6_2 + wan6_3 + wan6_4 + wan6_5 + wan6_6 + wan6_7 + "</tr>";
                        }
                    }
                }
                if (tr069_wan_flag == 0) {
                    tr069_wan_html += "<tr id=\"itms_service_tr\">";
                    tr069_wan_html += "<td>ITMS管理通道状态</td>";
                    tr069_wan_html += "<td>异常</td>";
                    tr069_wan_html += "<td>/</td>";
                    tr069_wan_html += "<td>/</td>";
                    tr069_wan_html += "<td>/</td>";
                    tr069_wan_html += "<td>/</td>";
                    tr069_wan_html += "<td>/</td></tr>";
                }
                else {
                    tr069_wan_html = "<tr id=\"itms_service_tr\"><td rowspan=\"" + tr069_wan_flag + "\">ITMS管理通道状态</td>" + tr069_wan_html;
                }
                if (intenet_wan_flag == 0) {
                    intenet_wan_html += "<tr>";
                    intenet_wan_html += "<td>INTERNET(上网业务）</td>";
                    intenet_wan_html += "<td>异常</td>";
                    intenet_wan_html += "<td>/</td>";
                    intenet_wan_html += "<td>/</td>";
                    intenet_wan_html += "<td>/</td>";
                    intenet_wan_html += "<td>/</td>";
                    intenet_wan_html += "<td>/</td></tr>";
                }
                else {
                    intenet_wan_html = "<tr><td rowspan=\"" + intenet_wan_flag + "\">INTERNET(上网业务）</td>" + intenet_wan_html;
                }
                if (voice_wan_flag == 0) {
                    voice_wan_html += "<tr id=\"voice_service_tr\">";
                    voice_wan_html += "<td>VOIP（语音业务）</td>";
                    voice_wan_html += "<td>异常</td>";
                    voice_wan_html += "<td>/</td>";
                    voice_wan_html += "<td>/</td>";
                    voice_wan_html += "<td>/</td>";
                    voice_wan_html += "<td>/</td>";
                    voice_wan_html += "<td>/</td></tr>";
                }
                else {
                    voice_wan_html = "<tr id=\"voice_service_tr\"><td rowspan=\"" + voice_wan_flag + "\">VOIP（语音业务）</td>" + voice_wan_html;
                }
                if (itv_wan_flag == 0) {
                    itv_wan_html += "<tr>";
                    itv_wan_html += "<td>ITV业务</td>";
                    itv_wan_html += "<td>异常</td>";
                    itv_wan_html += "<td>/</td>";
                    itv_wan_html += "<td>/</td>";
                    itv_wan_html += "<td>/</td>";
                    itv_wan_html += "<td>/</td>";
                    itv_wan_html += "<td>/</td></tr>";
                } else {
                    itv_wan_html = "<tr><td rowspan=\"" + itv_wan_flag + "\">ITV业务</td>" + itv_wan_html;
                }
                
                if(parent.g_voice_enable == false)
                {        
                    wan_info_html += tr069_wan_html + intenet_wan_html + itv_wan_html;
                }
                else
                {
                    wan_info_html += tr069_wan_html + intenet_wan_html + voice_wan_html + itv_wan_html;
                }   
                
                $("#wan_info").html(wan_info_html);
            }
        }
    });

    //base
    $("#HardwareVersion").html(data.HardwareVersion);
    $("#SoftwareVersion").html(data.SoftwareVersion);
    $("#SerialNumber").html(data.ManufacturerOUI + '-' + data.SerialNumber);
    $("#ModelName").html(data.ModelName);

    //register info
    if (data.isLos == 1 && data.authStatus == 2) {
        $("#olt_status").html('注册正常');
    }
    else {
        $("#olt_status").html('注册失败(请检查收光功率或确认LOID是否正确)');
    }

    if (tr69_wan_exist == 1) {
        if (data.loid_result == 99) {
            $("#itms_status").html('注册失败');
        }
        else if (data.loid_result == 1) {
            if (data.tr069ipstatus == 1 && data.informstatus == 8) {
                $("#itms_status").html('注册正常');
            }
            else {
                $("#itms_status").html('注册失败');
            }
        }
        else {
            $("#itms_status").html('注册失败');
        }
    }
    else {
        $("#itms_status").html('注册失败');
    }

    if (data.rxpower <= -40) {
        $('#power_receive').html(data.rxpower + "<FONT color=red>(光纤插接不正常，请检查光路或ODF是否有接错)</FONT>");
    }
    else if (data.rxpower < -24 && data.rxpower > -40) {
        $('#power_receive').html(formatdecimalplaces(data.rxpower) + "<FONT color=red>(光功率过低，请检查光路或ODF是否有接错)</FONT>");
    }
    else {
        $("#power_receive").html(formatdecimalplaces(data.rxpower));
    }
    
    //fttr sub
    if (parent.gateway_type == "fttr_sub")
    {
        if (parent.tr069mode == "0")
        {
            $("#itms_status_tr").hide();
            $("#itms_service_tr").hide();
        }
        $("#voice_service_tr").hide();
    }
    
}




