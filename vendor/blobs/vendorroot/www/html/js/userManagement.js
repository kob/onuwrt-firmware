var sessionidstr = "";
var gPwdStrength = 0;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
    customPasswordInit();
    initValidate();
    $("#PdNew_pd").bind("keyup", function () {
        gPwdStrength = checkPasswordStrength($(this).val(), "password_tips");
    });

    parseLoginUser();
});

function parseLoginUser() {
    if (parent.login_user == 1) //common user
    {
        $("#username option[value='admin']").remove();
        $(".main_header_hint").html("当前页面可修改密码。<br/>注意：用户名和密码只能在16个字符以内,且不能包含空格。");
        $(".account").show();
    }
    else {
        $(".account").hide();
    }
}

function saveApply() {
    if (!$("#userManagementForm").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }

    if (($("#PdNew_pd").val()).indexOf(" ") >= 0) {
        alert("密码不能包含空格，请重新填写");
        return;
    }
    if (gPwdStrength < 3) {
        alert("输入密码必须在大写字符、小写字符、数字、特殊符号中四选三组合");
        return;
    }

    if (!isValidEnglishChar($("#PdNew_pd").val())) {
        alert("密码输入不合法");
        return;
    }

    var data = new Object();
    data.username = $("#username").val();
    data.userpd = $("#PdCfm_pd").val();
    data.newPd = $("#PdNew_pd").val();

    showOrHideLoadingWindowFromIframe("show");
    XHR.post("userManagement", data, checkResult);
}

function checkResult(responseData) {
    showOrHideLoadingWindowFromIframe("hide");
    if (responseData.success == "true") {
        alert("修改密码成功!");
    }
    else {
        if (responseData.errorCode == "-4") {
            alert("原密码错误，请重新输入！");
        }
        else {
            alert("修改密码失败！");
        }
    }
    $("input").val("");
}

function initValidate() {
    $("#userManagementForm").validate({
        debug: false,
        rules: {
            "password": { required: true},
            "newPassword": { required: true, minlength: 8, maxlength: 16 },
            "confirmPassword": { required: true, equalTo: "#PdNew_pd" }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "password": { required: "请输入原密码" },
            "newPassword": { required: "请输入新密码" },
            "confirmPassword": { required: "请输入确认密码", equalTo: "确认密码和新密码不相同" }
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate user management settings ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate user management failed.....");
            return false;
        }
    });
}
