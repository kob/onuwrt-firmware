var sessionidstr = "";
var error_hint_start_invalid = "起始地址无效";
var error_hint_end_invalid = "结束地址无效";
var error_hint_start_end = "开始地址应小于结束地址";
var error_hint_range = "不在起始IP和结束IP范围内";
var splitchar = ".";
var old_ip = "";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    $("input:checkbox").bind("click", function () {
        checkDisableElement();
    });

    showOrHideLoadingWindowFromIframe("show");

    $('#LanIP_Address_text').bind('input', function () {
        changeIpHead();
    });
    $('#LanIP_Address_text').bind('propertychange', function () {
        changeIpHead();
    });

    //清除错误提示
    $(".main_item_error_hint").each(function (i) {
        $(this).html('');
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/ipv4_lan_info", initPage);
    }
    else {
        XHR.get("get_ipv4_lan_info", null, initPage);
    }
});

function initValidate() {
    $("#lan_ipv4_form").validate({
        debug: true,
        rules: {
            "LanIP_Address_text": { required: true, ipv4: true },
            "LanSubmask_text": { required: true, subnetMask: true },
            "LanStartAddress_text": { required: true, range: [1, 255] },
            "LanEndAddress_text": { required: true, range: [1, 255] },
            "LanDHCP_PriDNS_text": {required: true, ipv4: true},
            "LanDHCP_SecDNS_text": {ipv4: true},
            "LanDHCP_Submask_text": { required: true, subnetMask: true }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate lan ipv4 ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate lan ipv4 failed.....");
            return false;
        }
    });
}
function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");
    if (getdata != null && getdata.lan_ipv4) {
        var landata = getdata.lan_ipv4;
        $("#LanIP_Address_text").val(landata.IPInterfaceIPAddress);
        old_ip = landata.IPInterfaceIPAddress;
        $("#LanSubmask_text").val(landata.IPInterfaceSubnetMask);
        $("#LanStartAddress_text").val(landata.MinAddress.split(splitchar)[3]);
        $("#LanEndAddress_text").val(landata.MaxAddress.split(splitchar)[3]);
        
        var dns = landata.DNSServers;
        if ( dns.indexOf(',') >= 0 )
        {
            $("#LanDHCP_PriDNS_text").val(dns.split(',')[0]);
            $("#LanDHCP_SecDNS_text").val(dns.split(',')[1]);
        }
        else
        {
            $("#LanDHCP_PriDNS_text").val(dns);
            $("#LanDHCP_SecDNS_text").val('');
        }
        
        $("#LanDHCP_Submask_text").val(landata.SubnetMask);
        $("#LanLeaseTime_select").val(landata.DHCPLeaseTime);
        if (landata.DHCPServerEnable == '1') {
            $("#Lan_DHCP_checkbox").prop("checked", true);
        }
        else {
            $("#Lan_DHCP_checkbox").prop("checked", false);
        }

        if (landata.Computer_MinAddress.split(splitchar)[3] != null && landata.Computer_MinAddress.split(splitchar)[3]) {
            $("#lan_iparea_checkbox").prop("checked", true);
            $("#LanPC_StartAddress_text").val(landata.Computer_MinAddress.split(splitchar)[3]);
            $("#LanPC_EndAddress_text").val(landata.Computer_MaxAddress.split(splitchar)[3]);
            $("#LanSTB_StartAddress_text").val(landata.STB_MinAddress.split(splitchar)[3]);
            $("#LanSTB_EndAddress_text").val(landata.STB_MaxAddress.split(splitchar)[3]);
            $("#LanPhone_StartAddress_text").val(landata.Phone_MinAddress.split(splitchar)[3]);
            $("#LanPhone_EndAddress_text").val(landata.Phone_MaxAddress.split(splitchar)[3]);
            $("#LanCamera_StartAddress_text").val(landata.Camera_MinAddress.split(splitchar)[3]);
            $("#LanCamera_EndAddress_text").val(landata.Camera_MaxAddress.split(splitchar)[3]);
        }
        else {
            $("#lan_iparea_checkbox").prop("checked", false);
            $("#LanPC_StartAddress_text").val("2");
            $("#LanPC_EndAddress_text").val("135");
            $("#LanSTB_StartAddress_text").val("136");
            $("#LanSTB_EndAddress_text").val("145");
            $("#LanPhone_StartAddress_text").val("156");
            $("#LanPhone_EndAddress_text").val("254");
            $("#LanCamera_StartAddress_text").val("146");
            $("#LanCamera_EndAddress_text").val("155");
        }
    }
    checkDisableElement();
    changeIpHead();
}

function saveApply() {
    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (!$("#lan_ipv4_form").valid() || !extraValidCheck()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var ipArray = $("#LanIP_Address_text").val().split(splitchar);
    var ip_header = ipArray[0] + '.' + ipArray[1] + '.' + ipArray[2] + '.';

    var postdata = new Object();
    postdata.IPInterfaceIPAddress = $("#LanIP_Address_text").val();
    postdata.IPInterfaceSubnetMask = $("#LanSubmask_text").val();
    postdata.MinAddress = ip_header + $("#LanStartAddress_text").val();
    postdata.MaxAddress = ip_header + $("#LanEndAddress_text").val();
    postdata.SubnetMask = $("#LanDHCP_Submask_text").val();
    postdata.DHCPLeaseTime = $("#LanLeaseTime_select").val();
    
    if ( $("#LanDHCP_SecDNS_text").val() == '' )
    {
        postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val());
    }
    else
    {
        postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val()) + ',' + trims($("#LanDHCP_SecDNS_text").val());
    }
    
    postdata.DHCPServerEnable = $("#Lan_DHCP_checkbox").attr("checked") ? "1" : "0";
    if ($("#lan_iparea_checkbox").attr("checked")) {
        postdata.LanPCEnable = "1";
        postdata.LanSTBEnable = "1";
        postdata.LanPhoneEnable = "1";
        postdata.LanCameraEnable = "1";
    }
    else {
        postdata.LanPCEnable = "0";
        postdata.LanSTBEnable = "0";
        postdata.LanPhoneEnable = "0";
        postdata.LanCameraEnable = "0";
    }
    postdata.Computer_MinAddress = ip_header + $("#LanPC_StartAddress_text").val();
    postdata.Computer_MaxAddress = ip_header + $("#LanPC_EndAddress_text").val();
    postdata.STB_MinAddress = ip_header + $("#LanSTB_StartAddress_text").val();
    postdata.STB_MaxAddress = ip_header + $("#LanSTB_EndAddress_text").val();
    postdata.Phone_MinAddress = ip_header + $("#LanPhone_StartAddress_text").val();
    postdata.Phone_MaxAddress = ip_header + $("#LanPhone_EndAddress_text").val();
    postdata.Camera_MinAddress = ip_header + $("#LanCamera_StartAddress_text").val();
    postdata.Camera_MaxAddress = ip_header + $("#LanCamera_EndAddress_text").val();

    var LanIP = "";
    var PriDNS = "";
    var SecDNS = "";
    LanIP = $("#LanIP_Address_text").val().split('.').slice(0,3).join('.')+'.';
    PriDNS = $("#LanDHCP_PriDNS_text").val().split('.').slice(0,3).join('.')+'.';

    if ( $("#LanDHCP_SecDNS_text").val() != '' && $("#LanDHCP_SecDNS_text").val().indexOf('.') >= 0 )
    {
        SecDNS = $("#LanDHCP_SecDNS_text").val().split('.').slice(0,3).join('.')+'.';
    }
    
    if ($("#LanIP_Address_text").val() != old_ip) {
        postdata.ipchange = 1;

        cleanPopWindowContentFromIframe();
        var parentObj = window.parent.document;
        //填充内容
        window.parent.document.getElementById("pop_window_title").innerHTML = "配置修改确认";
        window.parent.document.getElementById("pop_window_message").innerHTML = "您正在修改IP地址，是否确认修改？";
        
        //更改确认操作函数
        var eid = parentObj.getElementById("confirm");
        eid.onclick = function () {
            if (LanIP != PriDNS || (SecDNS && SecDNS != '' && LanIP != SecDNS)) 
            {
                $("#pop_window_title", parentObj).html("配置修改确认");
                $("#pop_window_message", parentObj).html("您当前的DNS地址与管理地址不一致，<br>请确认是否强制修改一致后保存。建议与管理地址一致！");

                var eid2 = parentObj.getElementById("confirm");
                eid2.onclick = function () {
                    $("#LanDHCP_PriDNS_text").val(LanIP + $("#LanDHCP_PriDNS_text").val().split('.')[3]);

                    if ( $("#LanDHCP_SecDNS_text").val() != '' )
                    {
                        $("#LanDHCP_SecDNS_text").val(LanIP + $("#LanDHCP_SecDNS_text").val().split('.')[3]);
                    }
                    
                    if ( $("#LanDHCP_SecDNS_text").val() == '' )
                    {
                        postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val());
                    }
                    else
                    {
                        postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val()) + ',' + trims($("#LanDHCP_SecDNS_text").val());
                    }
                    
                    window.parent.document.getElementById("pop_window_title").innerHTML = "配置修改提醒";
                    window.parent.document.getElementById("pop_window_message").innerHTML = "修改成功，请访问修改后的IP地址！";
                    $("#pop_window_option", parentObj).hide();
                    postdata.sessionid = sessionidstr;
                    XHR.post("set_ipv4_lan", postdata, null);

                    jumpToLoginPage(true, $("#LanIP_Address_text").val());
                };
                
                eid = parentObj.getElementById("cancel");
                eid.onclick = function () {
                    window.parent.document.getElementById("pop_window_title").innerHTML = "配置修改提醒";
                    window.parent.document.getElementById("pop_window_message").innerHTML = "修改成功，请访问修改后的IP地址！";
                    $("#pop_window_option", parentObj).hide();
                    postdata.sessionid = sessionidstr;
                    XHR.post("set_ipv4_lan", postdata, null);

                    jumpToLoginPage(true, $("#LanIP_Address_text").val());
                };
            }
            else
            {
                window.parent.document.getElementById("pop_window_title").innerHTML = "配置修改提醒";
                window.parent.document.getElementById("pop_window_message").innerHTML = "修改成功，请访问修改后的IP地址！";
                $("#pop_window_option", parentObj).hide();
                postdata.sessionid = sessionidstr;
                XHR.post("set_ipv4_lan", postdata, null);

                jumpToLoginPage(true, $("#LanIP_Address_text").val());
            }
        };

        showOrHidePopWindowFromIframe("show");
    }
    else 
    {
        if (LanIP != PriDNS || (SecDNS && SecDNS != '' && LanIP != SecDNS)) 
        {
            showOrHidePopWindowFromIframe("show");
            cleanPopWindowContentFromIframe();
            var parentObj = window.parent.document;
            
            $("#pop_window_title", parentObj).html("配置修改确认");
            $("#pop_window_message", parentObj).html("您当前的DNS地址与管理地址不一致，<br>请确认是否强制修改一致后保存。建议与管理地址一致！");
            
            var eid = parentObj.getElementById("confirm");
            eid.onclick = function () {
                $("#LanDHCP_PriDNS_text").val(LanIP + $("#LanDHCP_PriDNS_text").val().split('.')[3]);
                
                if ( $("#LanDHCP_SecDNS_text").val() != '' )
                {
                    $("#LanDHCP_SecDNS_text").val(LanIP + $("#LanDHCP_SecDNS_text").val().split('.')[3]);
                }
                
                if ( $("#LanDHCP_SecDNS_text").val() == '' )
                {
                    postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val());
                }
                else
                {
                    postdata.DNSServers = trims($("#LanDHCP_PriDNS_text").val()) + ',' + trims($("#LanDHCP_SecDNS_text").val());
                }
                postdata.ipchange = 0;
                postdata.sessionid = sessionidstr;
                showOrHidePopWindowFromIframe("hide");
                XHR.post("set_ipv4_lan", postdata, initPage);
                showOrHideLoadingWindowFromIframe("show");
            };
            
            eid = parentObj.getElementById("cancel");
            eid.onclick = function () {
                postdata.ipchange = 0;
                postdata.sessionid = sessionidstr;
                showOrHidePopWindowFromIframe("hide");
                XHR.post("set_ipv4_lan", postdata, initPage);
                showOrHideLoadingWindowFromIframe("show");
            };
        
        }
        else
        {
            postdata.ipchange = 0;
            postdata.sessionid = sessionidstr;
            XHR.post("set_ipv4_lan", postdata, initPage);
            showOrHideLoadingWindowFromIframe("show");
        }
    }
}

function extraValidCheck() {
    var error_num = 0;

    var MinAddress = $("#LanStartAddress_text").val();
    var MaxAddress = $("#LanEndAddress_text").val();
    var pcMin = $("#LanPC_StartAddress_text").val();
    var pcMax = $("#LanPC_EndAddress_text").val();
    var stbMin = $("#LanSTB_StartAddress_text").val();
    var stbMax = $("#LanSTB_EndAddress_text").val();
    var phoneMin = $("#LanPhone_StartAddress_text").val();
    var phoneMax = $("#LanPhone_EndAddress_text").val();
    var cameraMin = $("#LanCamera_StartAddress_text").val();
    var cameraMax = $("#LanCamera_EndAddress_text").val();

    if ($("#lan_iparea_checkbox").attr('checked')) {
        if (!isValidNumberRange(pcMin, 1, 255)) {
            $("#LanPC-error").html(error_hint_start_invalid);
            error_num++;
        }
        if (!isValidNumberRange(pcMax, 1, 255)) {
            $("#LanPC-error").html(error_hint_end_invalid);
            error_num++;
        }

        if (!isValidNumberRange(stbMin, 1, 255)) {
            $("#LanSTB-error").html(error_hint_start_invalid);
            error_num++;
        }
        if (!isValidNumberRange(stbMax, 1, 255)) {
            $("#LanSTB-error").html(error_hint_end_invalid);
            error_num++;
        }

        if (!isValidNumberRange(phoneMin, 1, 255)) {
            $("#LanPhone-error").html(error_hint_start_invalid);
            error_num++;
        }
        if (!isValidNumberRange(phoneMax, 1, 255)) {
            $("#LanPhone-error").html(error_hint_end_invalid);
            error_num++;
        }

        if (!isValidNumberRange(cameraMin, 1, 255)) {
            $("#LanCamera-error").html(error_hint_start_invalid);
            error_num++;
        }
        if (!isValidNumberRange(cameraMax, 1, 255)) {
            $("#LanCamera-error").html(error_hint_end_invalid);
            error_num++;
        }
    }

    //检查是否是有效的地址范围
    if (parseInt(MinAddress) > parseInt(MaxAddress)) {
        $("#LanStartAddress-error").html("初始IP地址应小于等于结束IP地址");
        error_num++;
    }

    if (MinAddress == $("#LanIP_Address_text").val().split(splitchar)[3]) {
        $("#LanStartAddress-error").html("不能和IP地址相同");
        error_num++;
    }
    if (MaxAddress == $("#LanIP_Address_text").val().split(splitchar)[3]) {
        $("#LanEndAddress-error").html("不能和IP地址相同");
        error_num++;
    }

    if ($("#lan_iparea_checkbox").attr('checked')) {
        if (parseInt(pcMin) > parseInt(pcMax)) {
            $("#LanPC-error").html(error_hint_start_end);
            error_num++;
        }

        if (parseInt(stbMin) > parseInt(stbMax)) {
            $("#LanSTB-error").html(error_hint_start_end);
            error_num++;
        }

        if (parseInt(phoneMin) > parseInt(phoneMax)) {
            $("#LanPhone-error").html(error_hint_start_end);
            error_num++;
        }

        if (parseInt(cameraMin) > parseInt(cameraMax)) {
            $("#LanCamera-error").html(error_hint_start_end);
            error_num++;
        }

        if (parseInt(pcMin) < parseInt(MinAddress) || parseInt(pcMax) > parseInt(MaxAddress)) {
            $("#LanPC-error").html(error_hint_range);
            error_num++;
        }

        if (parseInt(stbMin) < parseInt(MinAddress) || parseInt(stbMax) > parseInt(MaxAddress)) {
            $("#LanSTB-error").html(error_hint_range);
            error_num++;
        }

        if (parseInt(phoneMin) < parseInt(MinAddress) || parseInt(phoneMax) > parseInt(MaxAddress)) {
            $("#LanPhone-error").html(error_hint_range);
            error_num++;
        }

        if (parseInt(cameraMin) < parseInt(MinAddress) || parseInt(cameraMax) > parseInt(MaxAddress)) {
            $("#LanCamera-error").html(error_hint_range);
            error_num++;
        }
    }

    if (error_num > 0) {
        return false;
    }

    return true;
}

function checkDisableElement() {
    if ($("#Lan_DHCP_checkbox").attr("checked")) {
        $(".dhcp_set").attr("disabled", false);
        $("#lan_iparea_checkbox").attr("disabled", false);
    }
    else {
        $(".dhcp_set").attr("disabled", true);
        $("#lan_iparea_checkbox").attr("disabled", true);
    }

    if ($("#lan_iparea_checkbox").attr('checked')) {
        $("#lan_iparea_setting").show();
    }
    else {
        $("#lan_iparea_setting").hide();
    }
}

function changeIpHead() {
    var lanip = $("#LanIP_Address_text").val();
    if (isValidIpAddress(lanip)) {
        var ipArray = lanip.split('.');
        $(".network_segment").each(function () {
            $(this).html(ipArray[0] + '.' + ipArray[1] + '.' + ipArray[2] + '.');
        });
    }
}
