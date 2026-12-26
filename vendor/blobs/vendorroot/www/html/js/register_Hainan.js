var sessionidstr = "";
var bartimer;
// var register_timeout_time = 600; //register overtime, seconds, 10min
var register_timeout_time = 480; //register overtime, seconds, 10min
var register_starttime;
var isCu = false;
var isCM = false;
var g_loid_result;
$(document).ready(function () {
    $("#loid").val('');
    $("#password").val('');

    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        if (getdata != null && getdata != undefined && getdata.area_code != null && getdata.area_code != undefined) {
            g_loid_result = getdata.loid_result;

            /*if ( getdata.loid_result == "1" )
            {
                $("#reg_button").attr("disabled", true);
                //window.location.href = "../html/register_Hainaned.html";
            }
            else
            {
                $("#reg_button").attr("disabled", false);
            }*/
        }

    });

    $(".return_tologin").bind("click", function () {
        window.location.href = "../index.html";
    });

    $("#reg_button").bind("click", function () {
        if (g_loid_result == "1") {
            window.location.href = "../html/register_Hainaned.html";
        }
        else {
            if (validCheck()) {
                //check ok, do register
                var postdata = new Object();
                postdata.loid = $("#loid").val();
                postdata.password = $("#password").val();
                postdata.sessionid = sessionidstr;
                XHR.post("do_loidregister", postdata, null);

                register_starttime = new Date().getTime(); //millisecond

                showRegisterResult();
            }
        }
    });

    $("#cancel_button").bind("click", function () {
        $("#loid").val('');
        $("#password").val('');
    });
});

function showRegisterResult() {
    //show progress bar
    $("#registergd_div").hide();
    $("#progressgd_div").show();

    //初始几秒钟使用假数据模拟注册到OLT的状态，以便后台进行处理。
    showFakeResultAtBegin();

    setTimeout(function () {
        //check register result every 2 seconds
        checkRegisterResult();
        bartimer = window.setInterval(function () { checkRegisterResult(); }, 1000);
    }, 5000
    );
}

function showFakeResultAtBegin() {
    var fakedata = {
        "progress_stop": 0,
        "progress_value": 10,
        "is_error": 0,
        "error_type": -1,
        "stage": 0,
        "services": "",
        "data_type": -1
    }

    parseRegisterData(fakedata);
}

function validCheck() {
    if (isCu != undefined && isCu == true) {
        return validCheckCu();
    }
    if (isCM != undefined && isCM == true) {
        return validCheckCM();
    }
    if ($("#loid").val() == '') {
        $("#loid_hint").html("不能为空");
        return false;
    }
    if (isCnInclude($("#loid").val())) {
        $("#loid_hint").html("不能包含中文");
        return false;
    }
    if ($("#password").val() != '' && isCnInclude($("#password").val())) {
        $("#password_hint").html("不能包含中文");
        return false;
    }
    /*if (RESULT == "1")
    {
	
        alert("设备已注册、无需再注册，需恢复出厂配置才可再注册!");
        return false;
    }*/
    $("#loid_hint").html("");
    $("#password_hint").html("如无密码请留空");
    return true;
}

function validCheckCu() {
    if ($("#loid").val() == '') {
        alert("逻辑ID不能为空");
        return false;
    }
    if (isCnInclude($("#loid").val())) {
        alert("逻辑ID不能包含中文");
        return false;
    }
    if ($("#password").val() != '' && isCnInclude($("#password").val())) {
        alert("密码不能包含中文");
        return false;
    }
    return true;
}

function validCheckCM() {
    if ($("#password").val() != '' && isCnInclude($("#password").val())) {
        alert("密码不能包含中文");
        return false;
    }
    return true;
}

var gDoCheckRegisterResult = true;
function checkRegisterResult() {
    if (!gDoCheckRegisterResult) {
        return;
    }
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/register_result", parseRegisterData);
    }
    else {
        XHR.get("get_register_result", null, parseRegisterData);
    }
}

function parseRegisterData(data) {
    if (data.sessionid != undefined) {
        sessionidstr = data.sessionid;
    }
    if (data) {
        setProcess(data);
    }
}

function setProcess(data) {
    //alert(JSON.stringify(data));
    var processbar = document.getElementById("progress_bar");
    var current_process_width = parseInt(processbar.style.width);
    var next_process_width = data.progress_value;
    var timesub = parseInt(data.LIMIT) - parseInt(data.TIMES);
    //if register timeout
    var timenow = new Date().getTime();
    if (parseInt(timenow - register_starttime) / 1000 > register_timeout_time) {
        $("#progressgd_hint").html("<a href=\"../html/register_Hainan.html\">注册超时!请检查线路后重试</a>");
        $(".progressgd_container").hide();
        document.getElementById("notice").innerHTML = " ";
        document.getElementById("regis").innerHTML = " ";

        return;
    }
    else {
        if (current_process_width <= 10 && current_process_width >= 0) {
            document.getElementById("notice").innerHTML = "温馨提示：目前正在注册OLT(MODEM正在与<br>网管设备握手),预计需要3分钟，请耐心等待。";
            document.getElementById("regis").innerHTML = "OLT注册...";
        }
        else if (current_process_width >= 20 && current_process_width < 100) {
            document.getElementById("notice").innerHTML = "温馨提示：目前正在注册ITMS(MODEM正在接收宽带、<br>IPTV、语音系统参数),预计需要4分钟，请耐心等待。";
            document.getElementById("regis").innerHTML = "OLT注册—>ITMS注册...";
        }
        else if (current_process_width == 100 && data.is_error != 1) {
            document.getElementById("notice").innerHTML = "温馨提示：注册成功，下发业务成功。<br>为确保各项业务正常生效，请人工重启光猫！";
            document.getElementById("regis").innerHTML = " ";
        }
        else if (current_process_width == -1 || current_process_width == -2) {
            document.getElementById("notice").innerHTML = " ";
            document.getElementById("regis").innerHTML = " ";
        }
    }
    //if error, show result, hide progress bar
    if (data.is_error == 1 && data.error_type != 17) {
        // typedef enum
        // {
        // ERROR_OLT_REG_FAIL = 0,
        // ERROR_CANNOT_ACCESS_ITMS = 1,
        // ERROR_ITMS_REG_FIAL = 2,
        // ERROR_ITMS_REG_LIMIT = 3,
        // ERROR_ITMS_REG_TIMEOUT = 4,
        // ERROR_ITMS_ALREADY_REGED = 5,
        // ERROR_ITMS_SERVICE_UNUSUAL = 6,
        // ERROR_UNKNOWN = 7,
        // }ERROR_TYPE;
        if (data.error_type == 7) {
            $("#progressgd_hint").html("未知错误");
        }
        else if (data.error_type == 8) {
            $("#progressgd_hint").html("终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常。");
        }
        else if (data.error_type == 2) {
            if (isCM == true) {
                $("#progressgd_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progressgd_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progressgd_hint").html("在ITMS上注册失败，请检查逻辑ID和密码是否正确或拨打10000");//modify
            }
        }
        else if (data.error_type == 3) {
            if (isCM == true) {
                $("#progressgd_hint").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progressgd_hint").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progressgd_hint").html("在ITMS上注册失败，请3分钟后重试或联系客户经理或拨打10000");//modify
            }
        }
        else if (data.error_type == 4) {
            if (isCM == true) {
                $("#progressgd_hint").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progressgd_hint").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progressgd_hint").html("<font color=red><a href=\"../html/register_Hainan.html\">注册超时！请检查线路后重试</a></font>");
            }
        }
        else if (data.error_type == 5) {
            $("#progressgd_hint").html("<a href=\"../index.html\">已经注册成功，无需再注册</a>");
        }
        else if (data.error_type == 6) {
            if (isCM == true) {
                $("#progressgd_hint").html("ITMS下发业务异常！请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progressgd_hint").html("ITMS下发业务异常！请联系客户经理或拨打10010");
            }
            else {
                $("#progressgd_hint").html("<font color=red><a href=\"../html/register_Hainan.html\">注册成功，下发业务失败，请联系10000号</a></font>");
            }
        }
        else if (data.error_type == 11) {
            $("#progressgd_hint").html("<font color=red><a href=\"../html/register_Hainan.html\">身份证不存在！请重试(剩余尝试次数：" + timesub + ")</a></font>");
        }
        else if (data.error_type == 12) {
            $("#progressgd_hint").html("<font color=red>身份证不存在！注册失败，请联系10000号</font>");
        }
        else if (data.error_type == 13) {
            $("#progressgd_hint").html("<font color=red><a href=\"../html/register_Hainan.html\">宽带账号不存在！请重试(剩余尝试次数：" + timesub + ")</a></font>");
        }
        else if (data.error_type == 14) {
            $("#progressgd_hint").html("<font color=red>宽带账号不存在！注册失败，请联系10000号</font>");
        }
        else if (data.error_type == 15) {
            $("#progressgd_hint").html("<font color=red><a href=\"../html/register_Hainan.html\">身份证与宽带账号不匹配！请重试(剩余尝试次数：" + timesub + ")</a></font>");
        }
        else if (data.error_type == 16) {
            $("#progressgd_hint").html("<font color=red>身份证与宽带账号不匹配！注册失败，请联系10000号</font>");
        }
        $("#progressgd_hint").addClass("progressgd_hint_red");
        $(".progressgd_container").hide();
        document.getElementById("notice").innerHTML = " ";
        document.getElementById("regis").innerHTML = " ";
    }

    if (next_process_width >= current_process_width) {
        doProcessIncreas(current_process_width, next_process_width, data);
    }


    if (parseInt(processbar.style.width) >= 100 || data.progress_stop == 1 || (data.is_error == 1 && data.error_type != 17)) {
        window.clearInterval(bartimer);
        $("#progressgd_div .return_tologin").show();
    }
}

function doProcessIncreas(current_process_width, next_process_width, data) {
    //alert(JSON.stringify(data));
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar");
    var timenow = new Date().getTime();
    timetotal = parseInt(timenow - register_starttime) / 1000;
    MINUTE = parseInt(timetotal / 60);
    SECOND = parseInt(timetotal % 60);
    if (next_process_width <= 10 && next_process_width >= 0 && current_process_width <= 10 && current_process_width >= 0) {
        document.getElementById("notice").innerHTML = "温馨提示：目前正在注册OLT(MODEM正在与<br>网管设备握手),预计需要3分钟，请耐心等待。";
        document.getElementById("regis").innerHTML = "OLT注册...";
    }
    else if (next_process_width >= 20 && next_process_width < 100 && current_process_width >= 20 && current_process_width < 100) {
        document.getElementById("notice").innerHTML = "温馨提示：目前正在注册ITMS(MODEM正在接收宽带、<br>IPTV、语音系统参数),预计需要4分钟，请耐心等待。";
        document.getElementById("regis").innerHTML = "OLT注册—>ITMS注册...";
    }
    else if (next_process_width == 100 && data.is_error != 1 && current_process_width == 100) {
        document.getElementById("notice").innerHTML = "温馨提示：注册成功，下发业务成功。<br>为确保各项业务正常生效，请人工重启光猫！";
        document.getElementById("regis").innerHTML = " ";
    }
    else if (data.is_error == 1) {
        document.getElementById("notice").innerHTML = " ";
        document.getElementById("regis").innerHTML = " ";
    }
    if (dvalue > 0) {
        gDoCheckRegisterResult = false;
        current_process_width = current_process_width + 1;
        if (parseInt(document.getElementById("progress_bar").style.width) < current_process_width) {
            processbar.style.width = current_process_width + "%";
            processbar.innerHTML = processbar.style.width;
        }
        setTimeout(function () { doProcessIncreas(current_process_width, next_process_width, data); }, 70);
    }
    else //when progress bar when to next_process_width, refresh progressgd_hint
    {
        gDoCheckRegisterResult = true;
        if (data.is_error == 0) {
            // typedef enum
            // {
            // STAGE_REGGING_OLT = 0,
            // STAGE_GETTING_IP = 1,
            // STAGE_CONNECTING_ITMS = 2,
            // STAGE_WATTING_ITMS_DATA = 3,
            // STAGE_ITMS_SENDING_DATA = 4,
            // STAGE_ITMS_DATA_SUCCESS_NEEDREBOOT = 5,
            // STAGE_ITMS_DATA_SUCCESS_NONEEDREBOOT = 6,
            // }STAGE_TYPE;
            if (data.stage == 0) {
                $("#progressgd_hint").html("正在注册OLT，请稍候...");
            }
            else if (data.stage == 1) {
                $("#progressgd_hint").html("OLT授权成功，正在向ITMS发起注册");
            }
            else if (data.stage == 2) {
                $("#progressgd_hint").html("ITMS连接成功，正在注册");
            }
            else if (data.stage == 3) {
                $("#progressgd_hint").html("注册成功，请稍候...");
            }
            else if (data.stage == 4) {
                $("#progressgd_hint").html("注册成功，正在下发业务，请等待");
            }
            /*else if ( data.stage == 4 )
            {
                // typedef enum
                // {
                    // ITMS_DATA_INTERNET = 0,
                    // ITMS_DATA_IPTV,
                    // ITMS_DATA_VOICE,
                    // ITMS_DATA_OTHER,
                // }ITMS_DATA_TYPE;
                if ( data.data_type > -1 )
                {
                    var data_str = '';
                    if ( data.data_type == 0 )
                    {
                        data_str = '上网';
                    }
                    else if ( data.data_type == 1 )
                    {
                        data_str = 'iTV';
                    }
                    else if ( data.data_type == 2 )
                    {
                        data_str = '语音';
                    }
                    else if ( data.data_type == 3 )
                    {
                        data_str = '其它';
                    }
                    $("#progressgd_hint").html("ITMS平台正在下发" + data_str + "业务数据，请勿断电或拨光纤");
                }
                else
                {
                    $("#progressgd_hint").html("ITMS平台正在下发业务数据，请勿断电或拨光纤");
                }
            }*/
            else if (data.stage == 5 || data.stage == 6) {
                var servicelist = '';
                var servicenum = 0;
                var reboothint = '';
                if (data.stage == 5) {
                    reboothint = "，网关需要重启，请等待";
                }
                if (data.services != '') {
                    if (data.services.toUpperCase().indexOf("INTERNET") >= 0) {
                        servicenum = servicenum + 1;
                        if (servicelist == "") {
                            servicelist = "宽带";
                        }
                        else {
                            servicelist = servicelist + "、宽带";
                        }
                    }
                    if (data.services.toUpperCase().indexOf("VOIP") >= 0) {
                        servicenum = servicenum + 1;
                        if (servicelist == "") {
                            servicelist = "语音";
                        }
                        else {
                            servicelist = servicelist + "、语音";
                        }
                    }
                    if (data.services.toUpperCase().indexOf("IPTV") >= 0) {
                        servicenum = servicenum + 1;
                        if (servicelist == "") {
                            servicelist = "iTV";
                        }
                        else {
                            servicelist = servicelist + "、iTV";
                        }
                    }
                    if (data.services.toUpperCase().indexOf("OTHER") >= 0) {
                        servicenum = servicenum + 1;
                        if (servicelist == "") {
                            servicelist = "其它";
                        }
                        else {
                            servicelist = servicelist + "、其它";
                        }
                    }
                }
                $("#progressgd_hint").html("注册成功，下发业务成功,请重启终端");
                //$("#progressgd_hint").html("ITMS平台数据下发成功" + reboothint +",<font color=red>注册总时长为：" + MINUTE + "分" + SECOND + "秒</font>");
            }
        }
    }
}
