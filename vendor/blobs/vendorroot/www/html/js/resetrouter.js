var sessionidstr = "";
var garea_code = "Trunk";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    $(".main_config_body").show();

    showOrHideLoadingWindowFromIframe("show");

    if(parent.gateway_type == "fttr_sub" || !parent.g_usb_enable)
    {
        $("#usb_backup").hide();
    }
    
    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
        if (garea_code == 'Gansu' || garea_code == 'Yunnan') {
            $("#factoryRestore_button").attr('value', "完全恢复出厂设置");
        }
        else {
            $("#factoryRestore_button").attr('value', "恢复开箱状态");
        }
        
        if (garea_code == 'Jiangsu') 
        {
            $("#restore_lab1").html("恢复配置");
            $("#restore_lab2").html("点击如下按钮恢复路由器配置");
            $("#localRestore_button").attr('value', "本地恢复");
            $("#remoteRestore_button").attr('value', "远程恢复");
        }
        else 
        {
            $("#restore_lab1").html("恢复出厂配置");
            $("#restore_lab2").html("点击如下按钮恢复路由器到出厂默认设置");
            $("#localRestore_button").attr('value', "本地恢复出厂配置");
            $("#remoteRestore_button").attr('value', "远程恢复出厂设置");
        }
        
        if (garea_code == "Hunan") {
            $("#restore_buttons").parent().prev().children().eq(1).hide();
            $("#restore_buttons").hide();
            $("#remoteRestore_button").hide();
            $("#factoryRestore_button").hide();
            $("#restore_buttons_hunan").show();
        }
        else if (garea_code == "Fujian" && parent.login_user == 1) {
            $("#restore_buttons").parent().prev().children().eq(1).show();
            $("#restore_buttons").show();
            $("#remoteRestore_button").hide();
            $("#factoryRestore_button").hide();
            $("#restore_buttons_hunan").hide();
        }
        else {
            $("#restore_buttons").parent().prev().children().eq(1).show();
            $("#restore_buttons").show();
            $("#remoteRestore_button").show();
            $("#factoryRestore_button").show();
            $("#restore_buttons_hunan").hide();
        }
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/usb_device", initPage);
    }
    else {
        XHR.get("get_usb_device", null, initPage);
    }
    $("#restore_checkbox").bind("change", function () {
        if (getCheckbox("restore_checkbox") == 1) {
            if (confirm("开启快速恢复风险较大，请谨慎操作") == false) {
                setCheckbox("restore_checkbox", 0);
                return;
            }
        }
        var postdata = new Object();
        postdata.restore = getCheckbox("restore_checkbox");
        showOrHideLoadingWindowFromIframe("show");
        XHR.post("usb_backup", postdata, function (returndata) {
            showOrHideLoadingWindowFromIframe("hide");
            if (parent.g_pol_flag == 1 && returndata.ret == 0 && getCheckbox("restore_checkbox") == 1) {
                alert("重启设备时才能恢复配置!");
            }
        });

    });
});


function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    setCheckbox("restore_checkbox", getdata.restore);

    var usb_device = getdata.usb.split("\n");

    var dynamicHTML = '';
    for (var i = 0; i < usb_device.length; i++) {
        if (undefined != usb_device[i] && '' != usb_device[i]) {
            dynamicHTML += '<option value="' + usb_device[i] + '">' + getdata.path + usb_device[i] + '</option>';
        }
    }

    $("#usb_device").html(dynamicHTML);
}


function saveApply() {
    var select_usb = $("#usb_device").val();
    if (undefined == select_usb || '' == select_usb) {
        alert("请连接USB设备");
        return;
    }
    var postdata = new Object();

    postdata.usb = select_usb;
    XHR.post("usb_backup", postdata, function (returndata) {
        showOrHideLoadingWindowFromIframe("hide");
        if (returndata.ret == 0) {
            alert("备份成功");
        }
        else {
            alert("备份失败");
        }
    });
    showOrHideLoadingWindowFromIframe("show");
}

// 本地恢复出厂
function restore_factory() {
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;
    //填充内容
    if (garea_code == 'Jiangsu') 
    {
        window.parent.document.getElementById("pop_window_title").innerHTML = "恢复确认";
    }
    else 
    {
        window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂设置确认";
    }
    
    $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_help"></div>');
    
    if (garea_code == 'Jiangsu') 
    {
        window.parent.document.getElementById("pop_window_message").innerHTML = "该操作会导致您的设备恢复配置，确定要恢复吗？";
    }
    else 
    {
        window.parent.document.getElementById("pop_window_message").innerHTML = "该操作会导致您的设备恢复到出厂配置，确定要恢复出厂配置吗？";
    }
    
    //更改确认操作函数
    var eid = parentObj.getElementById("confirm");
    eid.onclick = function () {
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复提醒";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂配置提醒";
        }
        
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复出厂，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        
        $("#pop_window_option", parentObj).hide();
        var postdata = new Object();
        postdata.sessionid = sessionidstr;
        XHR.post("restore_short", postdata, reloadData_restore_factory);
    };

    showOrHidePopWindowFromIframe("show");
}

function reloadData_restore_factory(responseData) {
    if (responseData.success != "true") {
        alert("恢复出厂配置失败！");
    }
    else {
        cleanPopWindowContentFromIframe();
        var parentObj = window.parent.document;
        //填充内容
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复提醒";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂配置提醒";
        }
        
        
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复出厂，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
       
        $("#pop_window_option", parentObj).hide();
        showOrHidePopWindowFromIframe("show");

        //XHR.post("reboot", null, null);
        jumpToLoginPage(true);
    }
}


function webreboot() {
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;
    //填充内容

    window.parent.document.getElementById("pop_window_title").innerHTML = "重启确认";
    window.parent.document.getElementById("pop_window_message").innerHTML = "确定要重启设备吗？";
    //更改确认操作函数
    var eid = window.parent.document.getElementById("confirm");
    eid.onclick = function () {
        window.parent.document.getElementById("pop_window_title").innerHTML = "重启设备提醒";
        window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在重启，请耐心等待";
        $("#pop_window_option", parentObj).hide();
        var postdata = new Object();
        postdata.sessionid = sessionidstr;
        XHR.post("reboot", postdata, reloadDataReboot);
    };
    showOrHidePopWindowFromIframe("show");
}

function reloadDataReboot(responseData) {
    if (responseData.success != "true") {
        alert("重启设备失败！");
    }
    else {
        cleanPopWindowContentFromIframe();
        var parentObj = window.parent.document;
        //填充内容
        window.parent.document.getElementById("pop_window_title").innerHTML = "重启设备提醒";
        window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在重启，请耐心等待";
        $("#pop_window_option", parentObj).hide();
        showOrHidePopWindowFromIframe("show");

        //XHR.post("reboot", null, null);
        jumpToLoginPage(true);
    }
}


function restore_factory_unpack() {
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;
    //填充内容
    $("#pop_window_title", parentObj).html("恢复开箱确认");
    $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_help"></div>');
    $("#pop_window_message", parentObj).html("该操作会导致您的设备恢复到开箱配置，确定要恢复开箱吗？");

    //更改确认操作函数
    var eid = parentObj.getElementById("confirm");
    eid.onclick = function () {
        $("#pop_window_title", parentObj).html("恢复开箱提醒");
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        $("#pop_window_message", parentObj).html("设备正在恢复开箱，此过程持续2分钟左右<br/>请勿断电，请耐心等待");
        $("#pop_window_option", parentObj).hide();
        var postdata = new Object();
        postdata.sessionid = sessionidstr;
        XHR.post("restore_factory", postdata, reloadData);
    };

    showOrHidePopWindowFromIframe("show");
}

function reloadData(responseData) {
    if (responseData.success != "true") {
        alert("恢复开箱失败！");
    }
    else {
        cleanPopWindowContentFromIframe();
        var parentObj = window.parent.document;
        //填充内容
        $("#pop_window_title", parentObj).html("恢复开箱提醒");
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        $("#pop_window_message", parentObj).html("设备正在恢复开箱，此过程持续2分钟左右<br/>请勿断电，请耐心等待");
        $("#pop_window_option", parentObj).hide();
        showOrHidePopWindowFromIframe("show");

        //XHR.post("reboot", null, null);
        jumpToLoginPage(true);
    }
}

// 远程恢复出厂
function reg_restore() {
    cleanPopWindowContentFromIframe();
    var parentObj = window.parent.document;
    //填充内容
    if (garea_code == 'Jiangsu') 
    {
        window.parent.document.getElementById("pop_window_title").innerHTML = "恢复确认";
    }
    else 
    {
        window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂设置确认";
    }
    
    
    $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_help"></div>');
    
    if (garea_code == 'Jiangsu') 
    {
        window.parent.document.getElementById("pop_window_message").innerHTML = "该操作会导致您的设备恢复配置，确定要恢复吗？";
    }
    else 
    {
        window.parent.document.getElementById("pop_window_message").innerHTML = "该操作会导致您的设备恢复到出厂配置，确定要恢复出厂配置吗？";
    }
    

    //更改确认操作函数
    var eid = parentObj.getElementById("confirm");
    eid.onclick = function () {
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复提醒";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂配置提醒";
        }
        
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复出厂，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        
        $("#pop_window_option", parentObj).hide();
        var postdata = new Object();
        postdata.sessionid = sessionidstr;
        XHR.post("reg_restore", postdata, Remoterecovery);
    };

    showOrHidePopWindowFromIframe("show");
}

function Remoterecovery(responseData) {
    if (responseData.success != "true") {
        alert("恢复出厂配置失败！");
    }
    else {
        cleanPopWindowContentFromIframe();
        var parentObj = window.parent.document;
        //填充内容
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复提醒";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_title").innerHTML = "恢复出厂配置提醒";
        }
        
        $("#pop_window_icon", parentObj).html('<div class="pop_window_icon_alert"></div>');
        
        if (garea_code == 'Jiangsu') 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        else 
        {
            window.parent.document.getElementById("pop_window_message").innerHTML = "设备正在恢复出厂，此过程持续2分钟左右<br/>请勿断电，请耐心等待";
        }
        
        $("#pop_window_option", parentObj).hide();
        showOrHidePopWindowFromIframe("show");

        //XHR.post("reboot", null, null);
        jumpToLoginPage(true);
    }
}