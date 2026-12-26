var sessionidstr = "";
var dynamicHTML = '';
var splitchar = '_';
var count = 0;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    $("#LanDHCPv6_checkbox").bind("click", function () {
        displayControl();
    });
    $("select").bind("change", function () {
        displayControl();
    });

    //清除错误提示
    $(".main_item_error_hint").each(function (i) {
        $(this).html('');
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/ipv6_lan_info", initPage);
    }
    else {
        XHR.get("get_ipv6_lan", null, initPage);
    }
});

function initValidate() {
    $("#lan_ipv6_form").validate({
        debug: true,
        rules: {
            "LanPri_DNS_text": { required: true, ipv6: true },
            "LanSec_DNS_text": { ipv6: true },
            "LanStartAddress_text": { required: true, ipv6Suffix: true },
            "LanEndAddress_text": { required: true, ipv6Suffix: true }, //isValidIPv6AddressRange
            "LanPrefix_text": { required: true, ipv6PrefixMask: [0, 64] }, //isValidIPv6AddressRange ipv6prefix
            "LanMaxRA_text": { required: true, range_int: [4, 1800] },
            "LanMinRA_text": { required: true, range_int: [4, 1800] } //max bigger than min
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

    // 非四川前缀来源不显示无
    if (getdata.area_code != "Sichuan") {
        $("#LanPrefix_select option[value='None']").remove()
    };

    showOrHideLoadingWindowFromIframe("hide");

    XHR.get("get_allwan_info", null, function (getdata) {
        if (getdata.wan) {
            var wanAarry = getdata.wan;
            dynamicHTML = '';
            if (wanAarry.length > 0) {
                for (var i = 0; i < wanAarry.length; i++) {
                    var singleWan = wanAarry[i];
                    if ((singleWan.Name.indexOf('INTERNET_R') > -1) && (singleWan.IPMode == 2 || singleWan.IPMode == 3)) {
                        //dynamicHTML += '<option value=' + count + '>' + singleWan.Name + '</option>';
                        //count++;
                        dynamicHTML += '<option value="' + singleWan.wan_index + splitchar + singleWan.wan_session_index + splitchar + singleWan.iporppp + '">' + singleWan.Name + '</option>';
                    }
                }
            }
        }
        $("#LanDNS_Interface_select").html(dynamicHTML);
        $("#LanInterface_select").html(dynamicHTML);
    });

    if (getdata != null) {
        $("#LanDNS_Interface_select").val(getdata.dnsIndex);
        $("#LanInterface_select").val(getdata.faceIndex);
    }

    if (getdata != null && getdata.lan_ipv6) {
        var data = getdata.lan_ipv6;
        $("#LanDNS_select").val(data.IPv6DNSConfigType);

        var dns = data.IPv6DNSServers;
        if (dns.indexOf(',') >= 0) {
            $("#LanPri_DNS_text").val(dns.split(',')[0]);
            $("#LanSec_DNS_text").val(dns.split(',')[1]);
        }
        else {
            $("#LanPri_DNS_text").val(dns);
            $("#LanSec_DNS_text").val('');
        }
        
        if (parent.gateway_type != "fttr_sub") 
        {
            $(".Advertisement").show();
            setCheckbox("LanAdvertisement_checkbox", data.Advertisement);
        }
        else
        {
            $(".Advertisement").hide();
        }
        
        setCheckbox("LanDHCPv6_checkbox", data.DHCPv6ServerEnable);
        $("#LanStartAddress_text").val(data.DHCPv6ServerMinAddress);
        $("#LanEndAddress_text").val(data.DHCPv6ServerMaxAddress);
        $("#LanPrefix_select").val(data.PIMODE);
        $("#LanPrefix_text").val(data.PIPrefix);
        setCheckbox("LanAddressInfo_checkbox", data.RAAdvManagedFlag);
        setCheckbox("LanOtherInfo_checkbox", data.RAAdvOtherConfigFlag);
        $("#LanMaxRA_text").val(data.RAMaxRtrAdvInterval);
        $("#LanMinRA_text").val(data.RAMinRtrAdvInterval);
    }
    displayControl();
}

function saveApply() {
    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (!$("#lan_ipv6_form").valid() || !extraValidCheck()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    var postdata = new Object();

    postdata.IPv6DNSConfigType = $("#LanDNS_select").val();
    if ($("#LanDNS_select").val() == "Static") {
        if ($("#LanSec_DNS_text").val() == '') {
            postdata.IPv6DNSServers = $("#LanPri_DNS_text").val();
        }
        else {
            postdata.IPv6DNSServers = $("#LanPri_DNS_text").val() + ',' + $("#LanSec_DNS_text").val();
        }
    }
    else if ($("#LanDNS_select").val() == "WANConnection") {
        if ($("#LanDNS_Interface_select option").size() > 0) {
            postdata.wan_index_LanDNS = $("#LanDNS_Interface_select").val().split(splitchar)[0];
            postdata.wan_session_index_LanDNS = $("#LanDNS_Interface_select").val().split(splitchar)[1];
            postdata.wan_iporppp_LanDNS = $("#LanDNS_Interface_select").val().split(splitchar)[2];
            if (postdata.wan_iporppp_LanDNS == "1") {
                postdata.wan_url_LanDNS = 'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.' + postdata.wan_index_LanDNS + '.WANIPConnection.' + postdata.wan_session_index_LanDNS + '.';
            }
            else {
                postdata.wan_url_LanDNS = 'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.' + postdata.wan_index_LanDNS + '.WANPPPConnection.' + postdata.wan_session_index_LanDNS + '.';
            }
        }
    }

    if (parent.gateway_type != "fttr_sub") 
    {
        postdata.Advertisement = getCheckbox("LanAdvertisement_checkbox");
    }

    postdata.DHCPv6ServerEnable = getCheckbox("LanDHCPv6_checkbox");
    if (postdata.DHCPv6ServerEnable == 1) {
        postdata.DHCPv6ServerMinAddress = $("#LanStartAddress_text").val();
        postdata.DHCPv6ServerMaxAddress = $("#LanEndAddress_text").val();
    }

    postdata.PIMODE = $("#LanPrefix_select").val();
    if ($("#LanPrefix_select").val() == "Static") {
        postdata.PIPrefix = $("#LanPrefix_text").val();
    }
    else {
        if ($("#LanInterface_select option").size() > 0) {
            postdata.wan_index_Lanface = $("#LanInterface_select").val().split(splitchar)[0];
            postdata.wan_session_index_Lanface = $("#LanInterface_select").val().split(splitchar)[1];
            postdata.wan_iporppp_Lanface = $("#LanInterface_select").val().split(splitchar)[2];

            if (postdata.wan_iporppp_Lanface == "1") {
                postdata.wan_url_Lanface = 'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.' + postdata.wan_index_Lanface + '.WANIPConnection.' + postdata.wan_session_index_Lanface + '.';
            }
            else {
                postdata.wan_url_Lanface = 'InternetGatewayDevice.WANDevice.1.WANConnectionDevice.' + postdata.wan_index_Lanface + '.WANPPPConnection.' + postdata.wan_session_index_Lanface + '.';
            }
        }
    }
    postdata.RAAdvManagedFlag = getCheckbox("LanAddressInfo_checkbox");
    postdata.RAAdvOtherConfigFlag = getCheckbox("LanOtherInfo_checkbox");
    postdata.RAMaxRtrAdvInterval = $("#LanMaxRA_text").val();
    postdata.RAMinRtrAdvInterval = $("#LanMinRA_text").val();
    postdata.sessionid = sessionidstr;
    XHR.post("set_ipv6_lan", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function extraValidCheck() {
    var error_num = 0;

    if ($("#LanStartAddress_text").is(":visible") && !isValidIPv6AddressRange(completionIPv6Suffix($("#LanStartAddress_text").val()), completionIPv6Suffix($("#LanEndAddress_text").val()))) {
        error_num++;
        $("#address-error").html("起始地址和结束地址区间无效");
    }

    if (parseInt($("#LanMaxRA_text").val()) < parseInt($("#LanMinRA_text").val())) {
        error_num++;
        $("#RA-error").html("不能大于最大时间");
    }

    if (error_num > 0) {
        return false;
    }
    return true;
}

function displayControl() {
    if ($("#LanDNS_select").val() == "Static") {
        $(".v6dns").show();
        $(".v6dface").hide();
    }
    else if ($("#LanDNS_select").val() == "WANConnection") {
        $(".v6dns").hide();
        $(".v6dface").show();
    }
    else {
        $(".v6dns").hide();
        $(".v6dface").hide();
    }

    if (getCheckbox("LanDHCPv6_checkbox") == 1) {
        $(".v6address").show();
    }
    else {
        $(".v6address").hide();
    }

    if ($("#LanPrefix_select").val() == "Static") {
        $(".v6prefix").show();
        $(".v6pface").hide();
    }
    else {
        $(".v6prefix").hide();
        $(".v6pface").show();
    }
}
