var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/firewall", initPage);
    }
    else {
        XHR.get("get_firewall_info", null, initPage);
    }
});

function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.firewall) {
        setCheckbox("FirewallEnable_checkbox", getdata.firewall.Enable);
        $("#Firewall_Level").val(getdata.firewall.LEVEL);
        setCheckbox("DosEnable_checkbox", getdata.firewall.DOSFEnable);
        setCheckbox("IPv6FirewallEnable_checkbox", getdata.firewall.IPv6FirewallEnable);
        if (parent.area_code == "Jiangxi") {
            $("#PORTSCANEnable_div").show();
            $("#BADPACETSFEnable_div").show();
            setCheckbox("PORTSCANEnable_checkbox", getdata.firewall.PORTSCANEnable);
            setCheckbox("BADPACETSFEnable_checkbox", getdata.firewall.BADPACETSFEnable);
            $("#icmp_enable_div").show();
            setCheckbox("ICMP_Enable_checkbox", getdata.firewall.DOSFEnable);
            if (parent.gateway_type == "fttr_main")
            {
                $("#ttl_enable_div").show();
                setCheckbox("TTL_Enable_checkbox", getdata.firewall.TTLEnable);
            }
        }
    }

}

function saveApply() {
    var postdata = new Object();

    postdata.Enable = getCheckbox("FirewallEnable_checkbox");
    postdata.LEVEL = $("#Firewall_Level").val();
    postdata.DOSFEnable = getCheckbox("DosEnable_checkbox");
    postdata.IPv6FirewallEnable = getCheckbox("IPv6FirewallEnable_checkbox");
    if (parent.area_code == "Jiangxi") 
    {
        postdata.PORTSCANEnable = getCheckbox("PORTSCANEnable_checkbox");
        postdata.BADPACETSFEnable = getCheckbox("BADPACETSFEnable_checkbox");
        if (parent.gateway_type == "fttr_main")
        {
            postdata.TTLEnable = getCheckbox("TTL_Enable_checkbox");
        }
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_firewall_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

