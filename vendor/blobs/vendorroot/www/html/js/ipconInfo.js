
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    getData();
});

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/wan_info", parseWanData);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_allwan_info", null, parseWanData);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseWanData(getdata) {
    var ipv4HTML = '';
    var ipv6HTML = '';
    var paltresult = -1;

    if (getdata && getdata.wan) {
        var wanAarry = getdata.wan;

        paltresult = getdata.plat_result; //0-omici;1-tr069

        if (wanAarry.length > 0) {
            for (var i = 0; i < wanAarry.length; i++) {
                var singleWan = wanAarry[i];

                if (paltresult != 'undefined' && paltresult == 0 && singleWan.ServiceList.indexOf('VOIP') > -1) {
                    continue;
                }
                else {
                    if (singleWan.IPMode == 1 || singleWan.IPMode == 3) //ipv4
                    {
                        ipv4HTML += '<tr>';
                        // 连接名称
                        ipv4HTML += '<td>' + htmlencode(singleWan.Name) + '</td>';
                        // 使能状态
                        if (singleWan.Enable == 1) {
                            ipv4HTML += '<td>启用</td>';
                        }
                        else {
                            ipv4HTML += '<td>未启用</td>';
                        }
                        // 连接状态
                        if (singleWan.ConnectionStatus == 'Unconfigured') {
                            ipv4HTML += '<td>未连接</td>';
                        }
                        else if (singleWan.ConnectionStatus == 'Connecting' || singleWan.ConnectionStatus == 'Authenticating') {
                            ipv4HTML += '<td>连接中</td>';
                        }
                        else if (singleWan.ConnectionStatus == 'Connected') {
                            ipv4HTML += '<td>已连接</td>';
                        }
                        else if (singleWan.ConnectionStatus == 'Disconnected') {
                            ipv4HTML += '<td>连接失败</td>';
                        }
                        else {
                            ipv4HTML += '<td>未连接</td>';
                        }
                        
                        if(singleWan.Name.toUpperCase().indexOf('_B') >0)
                        {
                            ipv4HTML += '<td>正常</td>';
                        }
                        else if (singleWan.Name.toUpperCase().indexOf('_R') >0 && singleWan.AddressingType.toUpperCase() == "PPPOE")
                        {
                            var LastConnectionErrorv4 = getError(singleWan.LastConnectionError);
                            ipv4HTML += '<td>' + LastConnectionErrorv4 + '</td>';
                        }
                        else
                        {
                            ipv4HTML += '<td></td>';
                        }
                        
                        // 地址获取方式
                        if (singleWan.AddressingType.toUpperCase() == "PPPOE") {
                            ipv4HTML += '<td>PPPoE</td>';
                        }
                        else {
                            ipv4HTML += '<td>' + htmlencode(singleWan.AddressingType) + '</td>';
                        }

                        if ((singleWan.ConnectionType == 'PPPoE_Bridged' && !parent.g_ty4_flag) || (singleWan.ConnectionType == 'PPPoE_Bridged' && parent.gateway_type == "fttr_sub") || (singleWan.ConnectionType == 'PPPoE_Bridged' && parent.g_ty4_flag && (parent.gateway_type == "nofttr_ty" || parent.gateway_type == "fttr_main") && singleWan.CloudCPEEnable != '1'))
                        {
                        
                            ipv4HTML += '<td></td>';
                            ipv4HTML += '<td></td>';
                            ipv4HTML += '<td></td>';
                            ipv4HTML += '<td></td>';
                            ipv4HTML += '<td></td>';
                        }
                        else {
                            if (singleWan.ConnectionStatus == 'Connected' || singleWan.AddressingType == 'Static') {
                                ipv4HTML += '<td>' + htmlencode(singleWan.ExternalIPAddress) + '</td>';
                                if (singleWan.AddressingType.toUpperCase() == 'PPPOE') {
                                    ipv4HTML += '<td>' + htmlencode(singleWan.SubnetMask) + '</td>';
                                    ipv4HTML += '<td>' + htmlencode(singleWan.RemoteIPAddress) + '</td>';
                                }
                                else {
                                    ipv4HTML += '<td>' + htmlencode(singleWan.SubnetMask) + '</td>';
                                    ipv4HTML += '<td>' + htmlencode(singleWan.DefaultGateway) + '</td>';
                                }
                                if (singleWan.DNSSevers == '') {
                                    ipv4HTML += '<td></td>';
                                    ipv4HTML += '<td></td>';
                                }
                                else {
                                    var dns = singleWan.DNSServers + ',';
                                    ipv4HTML += '<td>' + htmlencode(dns.split(',')[0]) + '</td>';
                                    ipv4HTML += '<td>' + htmlencode(dns.split(',')[1]) + '</td>';
                                }
                            }
                            else {
                                ipv4HTML += '<td></td>';
                                ipv4HTML += '<td></td>';
                                ipv4HTML += '<td></td>';
                                ipv4HTML += '<td></td>';
                                ipv4HTML += '<td></td>';
                            }
                        }
                        ipv4HTML += '<td>' + htmlencode(singleWan.MACAddress) + '</td>';
                        ipv4HTML += '</tr>';
                    }

                    if (singleWan.IPMode == 2 || singleWan.IPMode == 3) //ipv6
                    {
                        ipv6HTML += '<tr>';
                        // 连接名称
                        ipv6HTML += '<td>' + htmlencode(singleWan.Name) + '</td>';
                        // 使能状态
                        if (singleWan.Enable == 1) {
                            ipv6HTML += '<td>启用</td>';
                        }
                        else {
                            ipv6HTML += '<td>未启用</td>';
                        }
                        // 连接状态
                        if (singleWan.IPv6ConnStatus == 'Unconfigured') {
                            ipv6HTML += '<td>未连接</td>';
                        }
                        else if (singleWan.IPv6ConnStatus == 'Connecting' || singleWan.IPv6ConnStatus == 'Authenticating') {
                            ipv6HTML += '<td>连接中</td>';
                        }
                        else if (singleWan.IPv6ConnStatus == 'Connected') {
                            ipv6HTML += '<td>已连接</td>';
                        }
                        else if (singleWan.IPv6ConnStatus == 'Disconnected') {
                            ipv6HTML += '<td>连接失败</td>';
                        }
                        else {
                            ipv6HTML += '<td>未连接</td>';
                        }
                        
                        if(singleWan.Name.toUpperCase().indexOf('_B') >0)
                        {
                            ipv6HTML += '<td>正常</td>';
                        }
                        else if (singleWan.Name.toUpperCase().indexOf('_R') >0 && singleWan.AddressingType.toUpperCase() == "PPPOE")
                        {
                            var LastConnectionErrorv6 = getError(singleWan.LastConnectionError);
                            ipv6HTML += '<td>' + LastConnectionErrorv6 + '</td>';
                        }
                        else
                        {
                            ipv6HTML += '<td></td>';
                        }
                        
                        if ((singleWan.ConnectionType == 'PPPoE_Bridged' && !parent.g_ty4_flag) || (singleWan.ConnectionType == 'PPPoE_Bridged' && parent.gateway_type == "fttr_sub") || (singleWan.ConnectionType == 'PPPoE_Bridged' && parent.g_ty4_flag && (parent.gateway_type == "nofttr_ty" || parent.gateway_type == "fttr_main") && singleWan.CloudCPEEnable != '1'))
                        {
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                            ipv6HTML += '<td></td>';
                        }
                        else {
                            // 前缀获取方式
                            if (getdata.areacode == "Sichuan") {
                                ipv6HTML += '<td>' + htmlencode((singleWan.IPv6PrefixOrigin == "PrefixDelegation" ? "DHCPV6-PD" : singleWan.IPv6PrefixOrigin)) + '</td>';
                            }
                            else {
                                ipv6HTML += '<td>' + htmlencode(singleWan.IPv6PrefixOrigin) + '</td>';
                            }
                            
                            // IP获取方式
                            if (getdata.areacode == "Sichuan") {
                                var IPv6IPAddressOrigin;
                                if (singleWan.IPv6IPAddressOrigin == "AutoConfigured") {
                                    IPv6IPAddressOrigin = "自动配置";
                                }
                                else if (singleWan.IPv6IPAddressOrigin == "Static") {
                                    IPv6IPAddressOrigin = "静态配置";
                                }
                                else if (singleWan.IPv6IPAddressOrigin == "None") {
                                    IPv6IPAddressOrigin = "无";
                                }
                                else {
                                    IPv6IPAddressOrigin = singleWan.IPv6IPAddressOrigin
                                }
                                ipv6HTML += '<td>' + htmlencode(IPv6IPAddressOrigin) + '</td>';
                            }
                            else {
                                // ipv6HTML += '<td>' + singleWan.AddressingType + '</td>';
                                ipv6HTML += '<td>' + htmlencode(singleWan.IPv6IPAddressOrigin) + '</td>';
                            }

                            // IP地址状态
                            if (singleWan.MFlag == 1) {
                                ipv6HTML += '<td>有状态</td>';
                            }
                            else {
                                ipv6HTML += '<td>无状态</td>';
                            }
                            if (singleWan.IPv6ConnStatus == 'Connected' || singleWan.IPv6IPAddressOrigin == 'Static') {
                                ipv6HTML += '<td>' + htmlencode(singleWan.IPv6Prefix) + '</td>';
                                ipv6HTML += '<td>' + htmlencode(singleWan.IPv6IPAddress) + '</td>';
                                if (singleWan.IPv6DNSServers == '') {
                                    ipv6HTML += '<td></td>';
                                    ipv6HTML += '<td></td>';
                                }
                                else {
                                    var v6dns = singleWan.IPv6DNSServers + ',';
                                    ipv6HTML += '<td>' + htmlencode(v6dns.split(',')[0]) + '</td>';
                                    ipv6HTML += '<td>' + htmlencode(v6dns.split(',')[1]) + '</td>';
                                }
                            }
                            else {
                                ipv6HTML += '<td></td>';
                                ipv6HTML += '<td></td>';
                                ipv6HTML += '<td></td>';
                                ipv6HTML += '<td></td>';
                            }
                        }

                        ipv6HTML += '<td>' + htmlencode(singleWan.MACAddress) + '</td>';

                        if (singleWan.Dslite_Enable == '1') {
                            ipv6HTML += '<td>' + htmlencode(singleWan.Aftr) + '</td></tr>';
                        }
                        else {
                            ipv6HTML += '<td></td></tr>';
                        }
                    }
                }
            }
        }
    }
    $("#wancfgv4").html(ipv4HTML);
    $("#wancfgv6").html(ipv6HTML);
}

function getError(Error)
{
    var Errorstr = "";
    if (Error == "ERROR_NONE")
    {
        Errorstr = "正常";
    }
    else if (Error == "ERROR_ISP_TIME_OUT")
    {
        Errorstr = "678(响应超时,服务器无应答)";
    }
    else if (Error == "ERROR_ISP_DISCONNECT")
    {
        Errorstr = "676(线路忙)";
    }
    else if (Error == "ERROR_RESTRICTED_LOGON_HOURS")
    {
        Errorstr = "646(此时间不允许该帐户登录)";
    }
    else if (Error == "ERROR_ACCT_DISABLED")
    {
        Errorstr = "647(此帐户被禁用)";
    }
    else if (Error == "ERROR_PASSWD_EXPIRED")
    {
        Errorstr = "648(该帐户的密码已过期)";
    }
    else if (Error == "ERROR_NO_DIALIN_PERMISSION")
    {
        Errorstr = "649(帐户没有拨入的权限)";
    }
    else if (Error == "ERROR_AUTHENTICATION_FAILURE")
    {
        Errorstr = "691(帐号密码错,认证失败)";
    }
    else if (Error == "ERROR_CHANGING_PASSWORD")
    {
        Errorstr = "709(更改域上的密码时发生错误)";
    }
    else if (Error == "ERROR_IDLE_DISCONNECT")
    {
        Errorstr = "617(连接断开)";
    }
    
    return Errorstr;
}
