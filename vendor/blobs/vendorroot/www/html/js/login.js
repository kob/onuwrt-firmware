//javascript for login.html
// var isEmpty = true;

var loid_result;
var loid_status;
var area_code;
var loid_user;
var loid_pass;
var loid_UserName;
var loid_UserId;
var remoterestoreflag = 0;
var factorymode = 0;
var g_register_btn_disabled = 0;
var gd_test = "false";
var g_pol_flag = 0;
var g_ac_flag = 0;
var g_gateway_type;
document.onkeydown = function mykeyDown(e) {
    e = e || event;
    if (e.keyCode == 13) {
        if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
            document.getElementById('login_btn_pol').click();
        } else {
            document.getElementById('login_btn').click();
        }
    }
    return;
}

$(document).ready(function () {
    XHR.get("get_factory_mode", null, showFactoryTip);
});

function showFactoryTip(getdata) {
    if (getdata) {
        loid_result = getdata.loid_result;
        loid_status = getdata.loid_status;
        area_code = getdata.area_code;
        factorymode = getdata.factory_mode;
        gd_test = getdata.gd_test;
        g_pol_flag = getdata.pol_flag;
        g_ac_flag = getdata.ac_flag;
        g_gateway_type = getdata.gateway_type;

        if (g_pol_flag == 1) {
            if(g_gateway_type == "fttr_main")
            {
                $("#login_title").html("欢迎使用FTTR主设备");
            }
            else if(g_gateway_type == "fttr_sub")
            {
                $("#login_title").html("欢迎使用FTTR从设备");
            }
            document.title = "中国电信政企网关";
            var action = sessionStorage.getItem("action");
            var ipaddr = sessionStorage.getItem("ipaddr");
            sessionStorage.removeItem("action");
            sessionStorage.removeItem("ipaddr");
            if (action == "redirect" && ipaddr != null) {
                var url = "http://" + ipaddr + "/html/login.html";
                window.location.href = url;
            }
        }
        if(getdata.gateway_type == "nofttr_ty" || (getdata.gateway_type == "fttr_main" && area_code == "Guangdong"))
        {
            $("#login_title").html("欢迎使用天翼宽带家庭网关");
        }
        else if(getdata.gateway_type == "fttr_main")
        {
            $("#login_title").html("欢迎使用FTTR主设备");
        }
        else if(getdata.gateway_type == "fttr_sub")
        {
            $("#login_title").html("欢迎使用FTTR从设备");
            if ( area_code == "Sichuan" )
            {
                document.getElementById("Gansu_register").style.display = "none";
            }
        }
        if (area_code == "Anhui" && window.location.href.indexOf("login_anhui") == -1) {
            if (g_pol_flag == 1) {
                var protocol = window.location.protocol;
                var hostname = window.location.hostname;
                window.location.href = protocol + "//" + hostname + ":8080/html/login_anhui.html";
            } else {
                window.location.href = "/html/login_anhui.html";
            }
        }
        
        if (area_code == "Anhui") {
            if (g_pol_flag == 1) {
                $("#anhui_pol").show();
            } else {
                $("#anhui_common").show();
            }
        } else {
            if (g_pol_flag == 1 && (g_ac_flag == 1 || area_code != "Sichuan")) {
                $("#login_pol").show();
            } else {
                $("#login_common").show();
            }
        }

        if (area_code == "Gansu") {
            loid_UserName = getdata.loid_UserName;
            loid_UserId = fhdecrypt(getdata.loid_UserId);
            remoterestoreflag = getdata.remoterestoreflag;
        }

        if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)
            && (area_code == "Jiangsu" || area_code == "Zhejiang" || area_code == "Jiangxi" || area_code == "Hainan" || area_code == "Anhui" || area_code == "Trunk" || area_code == "trunk" || area_code == "Shandong")) {
            if (area_code == "Anhui" || area_code == "Trunk" || area_code == "trunk" || area_code == "Shandong") {
                if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                    $("#register_btn_pol").hide();
                } else {
                    $("#register_btn").hide();
                }
            }
            else {
                $("#register_btn").attr("disabled", true);
            }
            g_register_btn_disabled = 1;
        }
        else {
            if (area_code == "Anhui" || area_code == "Trunk" || area_code == "trunk") {
                if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                    $("#register_btn_pol").show();
                } else {
                    $("#register_btn").show();
                }   
            }
            else {
                $("#register_btn").attr("disabled", false);
            }
            g_register_btn_disabled = 0;
        }

        if (area_code == "Hainan") {
            document.getElementById("hainan_route").style.display = "";

            if (getdata.loid_RouteStatus == '1') {
                $("#hainan_route_button").attr("disabled", true);
            }
            else {
                $("#hainan_route_button").attr("disabled", false);
            }
        }
        else {
            if ($("#hainan_route").is(":visible")) {
                document.getElementById("hainan_route").style.display = "none";
            }
        }

        if (area_code == "Jiangsu") {
            if (getdata.loidreg_status == "1" || loid_result == 1) {
                $("#register_btn").attr("disabled", true);
                g_register_btn_disabled = 1;
            }
            else {
                $("#register_btn").attr("disabled", false);
                g_register_btn_disabled = 0;
            }
        }

        if (area_code == "Gansu") {
            $("#Gansu_restore").show();
        }
    }
    setTimeout(function () { $("body").show(); }, 200)
}

function onlogin(a) {
    if (a == 1) {
        if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
            if ($("#loginpp_pol").val().length <= 0) {
                alert('密码不能为空，请重新输入！');
                return false;
            }
        } else {
            if ($("#loginpp").val().length <= 0) {
                alert('密码不能为空，请重新输入！');
                return false;
            }
        }
        doLoginRequest();
    }
    else if (a == 2) {
        if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
            loginpp_pol.value = "";
            document.getElementById("login_error_hint_pol").style.display = "none";
        } else {
            loginpp.value = "";
            document.getElementById("login_error_hint").style.display = "none";
        }
    }
    else if (a == 3) {
        if (g_register_btn_disabled == 1) {
            return;
        }
        if (area_code == "Sichuan") {
            window.location.href = "register_Sichuan.html";
        }
        else if (area_code == "Guangdong") {
            if (gd_test == "true"){
                window.location.href = "register_Guangdong.html";
            }
            else {
                if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                    window.location.href = "register_Guangdonged.html";
                }
                else {
                    window.location.href = "register_Guangdong.html";
                }
            }
        }
        else if (area_code == "Fujian") {
            if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                window.location.href = "register_Fujianed.html";
            }
            else {
                window.location.href = "register_Fujian.html";
            }
        }
        else if (area_code == "Chongqing") {
            if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                window.location.href = "register_Chongqinged.html";
            }
            else {
                if (confirm("注册前请拔掉光纤！注册操作如下：1.拔掉光纤 2.填写LOID 3.点击“注册”按钮 4.插上光纤")) {
                    window.location.href = "register_Chongqing.html";
                }
            }
        }
        else if (area_code == "Anhui") {
            window.location.href = "register_anhui.html";
        }
        else if (area_code == "Hainan") {
            window.location.href = "register_Hainan.html";
        }
        else if (area_code == "Gansu") {
            if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                alert("光猫已经注册，无需重新注册，如需注册，需进行恢复出厂设置，该操作可能导致业务异常，需谨慎使用!");
            }
            else if (remoterestoreflag == 1 && loid_UserName != "") {
                XHR.get("get_itms_parameters", null, function (data) {
                    if (data) {
                        loid_user = fhdecrypt(data.loid_user);
                        loid_pass = fhdecrypt(data.loid_pass);
                        window.location = "../itms?username=" + loid_user + "&passwd=" + loid_pass + "&sn=" + loid_UserName + "&snpwd=" + loid_UserId;
                    }
                });
            }
            else {
                window.location.href = "register.html";
            }
        }
        else if (area_code == "Hebei") {
            if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                alert("已注册成功，无需再注册!");
            }
            else {
                window.location.href = "register_Hebei.html";
            }
        }
        else {
            if ((loid_status == 0 || loid_status == 99) && (loid_result == 1)) {
                if (area_code == "Hubei" || area_code == "Hunan") {
                    window.location.href = "registed.html";
                }
                else {
                    if (confirm("设备已在ITMS上成功注册，是否继续注册?")) {
                        if (area_code == "Tianjin") {
                            window.location.href = "register_ty.html";
                        }
                        else {
                            window.location.href = "register.html";
                        }
                    }
                    else {
                        window.location.href = "registed.html";
                    }
                }
            }
            else {
                if (area_code == "Tianjin") {
                    window.location.href = "register_ty.html";
                }
                else {
                    window.location.href = "register.html";
                }
            }
        }
        document.getElementById("login_error_hint").style.display = "none";
    }
    else if (a == 4) {
        if (confirm("该操作可能导致业务异常，需谨慎使用!")) {
            XHR.post("reg_restore_nocheck", null, checkResultGansu);
        }
    }
    else if (a == 5) {
        window.location.href = "route_Hainan.html";
    }
}

function checkResultGansu(responseData) {
    window.location.href = './register_Gansurestore.html';
}

function doLoginRequest() {
    var postdata = new Object();
    if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
        $("#login_btn_pol").attr("disabled", true);
    } else {
        $("#login_btn").attr("disabled", true);
    }

    var yhm = document.getElementById('user_name').value;
    
    var mm = document.getElementById('loginpp').value;
    
    if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
        yhm = document.getElementById('user_name_pol').value;
        mm = document.getElementById('loginpp_pol').value;
    }

    var login_data = {
        yhm: yhm,
        mm: mm
    };
    $post('DO_WEB_LOGIN', login_data).then(function (data) {
        var login_result = data.result;
        if (login_result == 0)//校验成功
        {
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_btn_pol").removeAttribute("disabled");
            } else {
                document.getElementById("login_btn").removeAttribute("disabled");
            }
            window.location.href = "main.html";
            return;
        }
        else if (login_result == 1) {
            alert("当前已有用户在别处登录，请稍后登录");
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_error_hint_pol").style.display = "none";
            } else {
                document.getElementById("login_error_hint").style.display = "none";
            }
        }
        else if (login_result == 2) {
            alert("您的连续错误登录次数已经达到3次，请1分钟后再试");
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_error_hint_pol").style.display = "";
            } else {
                document.getElementById("login_error_hint").style.display = "";
            }
        }
        else if (login_result == 3) {
            alert("电信维护帐号已被禁用，请另选帐号登录");
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_error_hint_pol").style.display = "none";
            } else {
                document.getElementById("login_error_hint").style.display = "none";
            }
        }
        else if (login_result == 4) {
            //alert("用户名或密码错误，请重试");
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_error_hint_pol").style.display = "";
            } else {
                document.getElementById("login_error_hint").style.display = "";
            }
        }
        else {
            alert("未知错误");
            if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
                document.getElementById("login_error_hint_pol").style.display = "none";
            } else {
                document.getElementById("login_error_hint").style.display = "none";
            }
        }
        if ((area_code != "Sichuan" || g_ac_flag == 1) && g_pol_flag == 1) {
            document.getElementById("login_btn_pol").removeAttribute("disabled");
            document.getElementById('loginpp_pol').value = "";
        } else {
            document.getElementById("login_btn").removeAttribute("disabled");
            document.getElementById('loginpp').value = "";
        }
    })
}
