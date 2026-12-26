var sessionidstr = "";
var tr69_modify_enable = 1; //default
var garea_code = parent.area_code;
var pwdinput1 = "";
var pwdinput2 = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/tr69_info", initPage);
    }
    else {
        XHR.get("get_tr69_info", null, initPage);
    }

});

function initValidate() {
    $("#tr69_form").validate({
        debug: true,
        rules: {
            "Informinter_text": { required: true, range_int: [0, 2147481] },
            "Acsurl_text": { required: true, maxlength: 256 },
            "AcsUserName_text": { required: true, maxlength: 256 },
            "AcsPassWord_password": { required: true, maxpasslength: 256 },
            "ConnReqName_text": { required: true, maxlength: 256 },
            "ConnReqPassWord_password": { required: true, maxpasslength: 256 },
            "MldAddr_text": { required: true, maxlength: 256 },
            "MldPort_text": { required: true, maxlength: 256 }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate tr69 ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate tr69 failed.....");
            return false;
        }
    });
}
function initPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    if (getdata != null && getdata.tr69) {
        if (getdata.itms_modify != undefined) {
            tr69_modify_enable = getdata.itms_modify;
        }

        if (getdata.tr69.PeriodicInformEnable == "1") {
            $("#Tr69Inform_checkbox").prop("checked", true);
        }
        else {
            $("#Tr69Inform_checkbox").prop("checked", false);
        }
        $("#Informinter_text").val(getdata.tr69.PeriodicInformInterval);
        $("#Acsurl_text").val(getdata.tr69.URL);
        $("#AcsUserName_text").val(getdata.tr69.Username);
        
        pwdinput1 = new fhHidePassword('AcsPassWord_password', getdata.tr69.Password);
        
        $("#ConnReqName_text").val(getdata.tr69.ConnectionRequestUsername);

        pwdinput2 = new fhHidePassword('ConnReqPassWord_password', getdata.tr69.ConnectionRequestPassword);
    }
    checkDisableElement();
}

function saveApply() {
    if (!$("#tr69_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    if (tr69_modify_enable == 0 && garea_code != "Fujian") {
        return;
    }
    
    var postdata = new Object();
    if (tr69_modify_enable == 0 && garea_code == "Fujian") {
        postdata.PeriodicInformInterval = $("#Informinter_text").val();
    }
    else
    {
        postdata.PeriodicInformEnable = $("#Tr69Inform_checkbox").attr("checked") ? "1" : "0";
        postdata.PeriodicInformInterval = $("#Informinter_text").val();
        postdata.URL = $("#Acsurl_text").val();
        if (garea_code != "Jilin" && garea_code != "Guizhou"  && garea_code != "Heilongjiang") {
            postdata.Username = $("#AcsUserName_text").val();
            postdata.Password = pwdinput1.getSubmitVal();
            postdata.ConnectionRequestUsername = $("#ConnReqName_text").val();
            postdata.ConnectionRequestPassword = pwdinput2.getSubmitVal();
           
        }
    }
    XHR.post("set_tr69_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function checkDisableElement() {
    if (tr69_modify_enable == 0 || garea_code == "Guangdong" || garea_code == "Hunan" 
    || garea_code == "Jiangsu" || garea_code == "Chongqing" || garea_code == "Sichuan" 
    || garea_code == "Shanghai" || garea_code == "Anhui" || garea_code == "Fujian" 
    || garea_code == "Gansu" || garea_code == "Tianjin" || garea_code == "Zhejiang"
    || garea_code == "Jiangxi") {
        $(":text,:password,:checkbox, select, :button").attr("disabled", true);
    } else {
        $(":text,:password,:checkbox, select, :button").removeAttr("disabled");
    }
    if (garea_code == "Fujian") {
        $("#Informinter_text,:button").attr("disabled", false);
    }
    if (garea_code == "Jilin" || garea_code == "Guizhou" || garea_code == "Heilongjiang"
    || garea_code == "Shandong" || garea_code == "Neimeng" || garea_code == "Qinghai") {
        $("#AcsUserName_text").attr("disabled", true);
        $("#AcsPassWord_password").attr("disabled", true);
        $("#ConnReqName_text").attr("disabled", true);
        $("#ConnReqPassWord_password").attr("disabled", true);
    }
    
    if (garea_code == "Shandong")
    {
        $("#Acsurl_text").attr("disabled",true);
    }    
    
}
