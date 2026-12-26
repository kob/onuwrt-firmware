

initAesEncryptEnable().then(function(){
    var area_code;
    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.area_code != undefined) {
            area_code = getdata.area_code;
        }
    });

    var getObj = {
        PpuMode: "DeviceInfo.X_FH_PpuMode",
        Status: "X_CT-COM_UserInfo.Status",
        Result: "X_CT-COM_UserInfo.Result"
    };
    $post("get_value_by_xmlnode", getObj, "nocheck").then(function(response)
    {
        if (response.PpuMode == "1") { //升级强弹
            window.location.href = "/upgrading.html";
        } else if (response.PpuMode == "2") { //注册强弹
            if((response.Status == 99 || response.Status == 0) && (response.Result == 0 || response.Result == 1))
            {
                window.location.href = "/reging.html";
            }
            else{
                window.location.href = "/html/register.html";
            }
        } else if (response.PpuMode == "3") { //诊断页面强弹  ap
            window.location.href = "/html/login.html";
        } else if (response.PpuMode == "4") { //门户强弹
                handlePpuMode4();
        } else if (response.PpuMode == "5") { //二维码强弹
            window.location.href = "http://" + window.location.host + "/code.cgi";
        } else {
            window.location.href = "/html/login.html";
        }
    })
})


function handlePpuMode4(){
    var portalObj = {
        Enable: "DeviceInfo.X_CT-COM_PortalManagement.Enable",
        Url_Phone: "DeviceInfo.X_CT-COM_PortalManagement.PortalUrl-Phone",
        Url_STB: "DeviceInfo.X_CT-COM_PortalManagement.PortalUrl-STB",
        Url_Computer: "DeviceInfo.X_CT-COM_PortalManagement.PortalUrl-Computer"
    };
    $post("get_value_by_xmlnode", portalObj, "nocheck").then(function(data) {
        if (data.Enable == 0) {
            window.location.href="login.html";
        }
        var url = "";
        if (isMobile()) {
            url = data.Url_Phone;
        } else {
            url = data.Url_Computer;
        }
        $post("web_handle_ppu_accpet", null, "nocheck").then(function(e) {
            window.location.href = url;
        })
    })
}

function isMobile() {
    if ((navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i))) {
        return true;
    }else {
        return false;
    }
}