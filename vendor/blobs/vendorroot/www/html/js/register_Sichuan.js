var sessionidstr = "";
var bartimer;
// var register_timeout_time = 600; //register overtime, seconds, 10min
var register_timeout_time = 600; //register overtime, seconds, 10min
var register_olt_timeout_time = 25; //register to olt overtime, seconds, 25s
var register_starttime;
var isCu = false;
var isCM = false;
var curRange = 1;
var step = 2;
var bar;
var gateway_type = "家庭网关";
var g_pol_flag = 0;
var g_ac_flag = 0;
//var cur_width = 20;
$(document).ready(function () {
    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        g_pol_flag = getdata.pol_flag;
        g_ac_flag = getdata.ac_flag;
        if (getdata.pol_flag == 1) {
            document.title = "中国电信政企网关";
            gateway_type = "政企网关";
            $("#register_notice1").html("政企网关注册");
            $("#register_notice2").html("政企网关注册");
            $("#progress_hint").html("政企网关正在注册OLT");
        }
        if (g_pol_flag == 1 && g_ac_flag == 1) {
            $("#pol_ac").show();
        } else {
            $("#first_div").show();
        }
        if (getdata != null && getdata != undefined && getdata.area_code != null && getdata.area_code != undefined) {
            if (getdata.area_code == "Sichuan") {
                $("#reg_button").val("确定");
                if (getdata.loid_result == "1") {
                    $(".input_button2").css("background-color", "#333333");
                    $("#reg_button").attr("disabled", true);
                }
                document.getElementById('restore_button').style.display = "";
                if(getdata.gateway_type == "fttr_sub")
                {
                    document.getElementById('check_button').style.display = "none";
                }
                else
                {
                    document.getElementById('check_button').style.display = "";
                }
                $("#restore_button").bind("click", function () {
                    window.location.href = "../html/restore_Sichuan.html";
                });
                $("#check_button").bind("click", function () {
                    window.location.href = "../html/checkinfo.html";
                });
                $("#loid").val(getdata.loid_UserName);
                $("#password").val(fhdecrypt(getdata.loid_UserId));
            }
            else {
                document.getElementById('restore_button').style.display = "none";
                document.getElementById('check_button').style.display = "none";
            }
            if (g_pol_flag == 1 && g_ac_flag == 1) {
                if (getdata.area_code == "Sichuan") {
                    $("#reg_button_pol").val("确定");
                    if (getdata.loid_result == "1") {
                        $("#reg_button_pol").attr("disabled", true);
                    }
                    document.getElementById('restore_button_pol').style.display = "";
                    document.getElementById('check_button_pol').style.display = "";
                    $("#restore_button_pol").bind("click", function () {
                        window.location.href = "../html/restore_Sichuan.html";
                    });
                    $("#check_button_pol").bind("click", function () {
                        window.location.href = "../html/checkinfo.html";
                    });
                    $("#loid_pol").val(getdata.loid_UserName);
                    $("#password_pol").val(fhdecrypt(getdata.loid_UserId));
                } else {
                    document.getElementById('restore_button_pol').style.display = "none";
                    document.getElementById('check_button_pol').style.display = "none";
                }
            }
        }
        else {
            document.getElementById('restore_button').style.display = "none";
        }
        switch (getdata.ponmode) {
            case "2":
            case "3":
                $("#register_notice1").html('<b>10GE网关注册</b>');
                $("#register_notice2").html('<b>10GE网关注册</b>');
                break;
            default:
                break;
        }
        
        if(getdata.area_code == "Sichuan")
        {
            if(getdata.gateway_type == "fttr_sub" || getdata.gateway_type == "fttr_main")
            {
                $("#register_notice1").html('<b>FTTR网关注册</b>');
                $("#register_notice2").html('<b>FTTR网关注册</b>');
            }
            else
            {
                $("#register_notice1").html('<b>家庭网关注册</b>');
                $("#register_notice2").html('<b>家庭网关注册</b>');
            }
        }
          
    });

    $(".return_tologin").bind("click", function () {
        window.location.href = "../index.html";
    });

    $("#reg_button").bind("click", function () {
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
    });
    $("#reg_button_pol").bind("click", function () {
        if (validCheck_pol()) {
            //check ok, do register
            var postdata = new Object();
            postdata.loid = $("#loid_pol").val();
            postdata.password = $("#password_pol").val();
            postdata.sessionid = sessionidstr;

            XHR.post("do_loidregister", postdata, null);
            register_starttime = new Date().getTime(); //millisecond    
            showRegisterResult_pol();

        }
    });

    $("#cancel_button").bind("click", function () {
        $("#loid").val('');
        $("#password").val('');
    });
    
    $("#cancel_button_pol").bind("click", function () {
        $("#loid_pol").val('');
        $("#password_pol").val('');
    });
});

function showRegisterResult() {
    //show progress bar
    $("#register_div").hide();
    $("#progress_div").show();

    //初始几秒钟使用假数据模拟注册到OLT的状态，以便后台进行处理。
    showFakeResultAtBegin();

    setTimeout(function () {
        //check register result every 2 seconds
        checkRegisterResult();
        bartimer = window.setInterval(function () { checkRegisterResult(); }, 1500);
    }, 1000
    );
}

function showRegisterResult_pol() {
    //show progress bar
    $("#register_div_pol").hide();
    $("#progress_div_pol").show();

    //初始几秒钟使用假数据模拟注册到OLT的状态，以便后台进行处理。
    showFakeResultAtBegin();

    setTimeout(function () {
        //check register result every 2 seconds
        checkRegisterResult();
        bartimer = window.setInterval(function () { checkRegisterResult(); }, 1500);
    }, 1000
    );
}

function showFakeResultAtBegin() {
    var fakedata = {
        "progress_stop": 0,
        "progress_value": 20,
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
        //$("#loid_hint").html("不能为空");
        alert("逻辑ID不能为空");
        return false;
    }
    if (isCnInclude($("#loid").val())) {
        //$("#loid_hint").html("不能包含中文");
        alert("逻辑ID不能包含中文");
        return false;
    }
    if ($("#password").val() != '' && isCnInclude($("#password").val())) {
        //$("#password_hint").html("不能包含中文");
        alert("密码不能包含中文");
        return false;
    }

    return true;
}

function validCheck_pol() {
    if ($("#loid_pol").val() == '') {
        alert("逻辑ID不能为空");
        return false;
    }
    if (isCnInclude($("#loid_pol").val())) {
        alert("逻辑ID不能包含中文");
        return false;
    }
    if ($("#password_pol").val() != '' && isCnInclude($("#password_pol").val())) {
        alert("密码不能包含中文");
        return false;
    }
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


function checkRegisterResult() {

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
        if (g_pol_flag == 1 && g_ac_flag == 1) {
            setProcess_pol(data);
        } else {
            setProcess(data);
        }
    }
}

function setProcess(data) {
    var processbar = document.getElementById("progress_bar");
    var current_process_width = parseInt(processbar.style.width);
    var next_process_width = data.progress_value;
    var timesub = parseInt(data.LIMIT) - parseInt(data.TIMES);

    //if register to olt timeout, 25s
    if (g_pol_flag == 1 && data.is_error == 0 && data.stage == 0 && data.progress_stop == 0 && data.progress_value == 20) {
        var timenow = new Date().getTime();
        if (parseInt(timenow - register_starttime) / 1000 > register_olt_timeout_time) {
            $("#progress_hint").html("在OLT上注册超时，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
            $("#progress_hint").addClass("progress_hint_red");
            window.clearInterval(bartimer);
            $("#progress_div .return_tologin").show();
            return;
        }
    }

    //if register timeout
    var timenow = new Date().getTime();
    if (parseInt(timenow - register_starttime) / 1000 > register_timeout_time) {
        if (next_process_width == 20)//still register to olt
        {
            if (isCM == true) {
                $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (next_process_width == 30)// getting ip
        {
            if (isCM == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10000");
            }
        }
        else if (next_process_width == 40)// connecting to itms
        {
            if (isCM == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("注册ITMS失败，请联系10000号");
            }
        }
        else if (next_process_width >= 50 && next_process_width <= 99)// getting data form itms
        {
            if (isCM == true) {
                $("#progress_hint").html("ITMS下发业务异常，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("ITMS下发业务异常，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("ITMS下发业务异常，请联系客户经理或拨打10000");
            }
        }
        else {
            $("#progress_hint").html("注册超时！");
        }
        $("#progress_hint").addClass("progress_hint_red");
        window.clearInterval(bartimer);
        $("#progress_div .return_tologin").show();
        return;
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
            $("#progress_hint").html("未知错误");
        }
        else if (data.error_type == 8) {
            if (curRange >= 7) {
                $("#progress_hint").html("ITMS业务下发失败,终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常");
            }
            else {
                $("#progress_hint").html("终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常。");
            }

        }
        else if (data.error_type == 2) {
            if (isCM == true) {
                $("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                //$("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
                $("#progress_hint").html("LOID或Password不正确，请确认后重新输入（剩余尝试次数：" + timesub + "）");
            }
        }
        else if (data.error_type == 3) {
            if (isCM == true) {
                $("#progress_hint").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (data.error_type == 4) {
            if (isCM == true) {
                $("#progress_hint").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (data.error_type == 5) {
            $("#progress_hint").html("已经在ITMS注册成功，无需再注册");
        }
        else if (data.error_type == 6) {
            if (isCM == true) {
                $("#progress_hint").html("ITMS下发业务异常！请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("ITMS下发业务异常！请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("注册成功，下发业务失败，请联系10000号");
            }
        }

        $("#progress_hint").addClass("progress_hint_red");
        $(".progress_container").hide();
    }
    if (parseInt(processbar.style.width) == 100) {
        current_process_width = 0;
    }
    doProcessIncreas(current_process_width, next_process_width, data);

    if ((data.progress_stop == 1 && parseInt(curRange) > 9 && parseInt(processbar.style.width) >= 100) || (data.is_error == 1 && data.error_type != 17)) {
        window.clearInterval(bartimer);
        $("#progress_div .return_tologin").show();
    }

}

function doProcessset(current_process_width, next_process_width, data) {
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar");

    if (dvalue > 0) {
        current_process_width = current_process_width + step;

        processbar.style.width = current_process_width + "%";
        processbar.innerHTML = processbar.style.width;

        bar = setTimeout(function () { doProcessset(current_process_width, next_process_width, data); }, 200);
    }
}

function doProcessIncreas(current_process_width, next_process_width, data) {
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar");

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

        //alert(next_process_width + ' ' + data.stage + ' ' + curRange);
        if (data.stage >= 0 && curRange == 1) {
            $("#progress_hint").html(gateway_type + "正在注册OLT");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 1 && curRange == 2) {
            if (parseInt(document.getElementById("progress_bar").style.width) < 90) {
                window.clearTimeout(bar);
            }
            processbar.style.width = "100%";
            processbar.innerHTML = processbar.style.width;
            $("#progress_hint").html(gateway_type + "注册OLT成功");
            curRange = curRange + 1;
        }
        else if (data.stage >= 1 && curRange == 3) {
            $("#progress_hint").html(gateway_type + "正在获取管理地址");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 2 && curRange == 4) {
            if (parseInt(document.getElementById("progress_bar").style.width) < 90) {
                window.clearTimeout(bar);
            }
            $("#progress_hint").html(gateway_type + "已获得管理地址");
            processbar.style.width = "100%";
            curRange = curRange + 1;
            processbar.innerHTML = processbar.style.width;
        }
        else if (data.stage >= 2 && curRange == 5) {
            $("#progress_hint").html(gateway_type + "注册ITMS");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 3 && curRange == 6) {
            if (parseInt(document.getElementById("progress_bar").style.width) < 90) {
                window.clearTimeout(bar);
            }
            $("#progress_hint").html(gateway_type + "注册ITMS成功");
            processbar.style.width = "100%";
            curRange = curRange + 1;
            processbar.innerHTML = processbar.style.width;
        }
        else if (data.stage >= 3 && curRange == 7) {
            $("#progress_hint").html("正在等待ITMS平台下发业务数据，请勿断电或拨光纤");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset(0, 50, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 4 && curRange == 8) {
            if (parseInt(document.getElementById("progress_bar").style.width) < 50) {
                window.clearTimeout(bar);
            }

            if (current_process_width < 60) {
                $("#progress_hint").html("正在等待ITMS平台下发业务数据，请勿断电或拨光纤");
                processbar.style.width = "60%";
                processbar.innerHTML = processbar.style.width;
            }
            else {
                // typedef enum
                // {
                // ITMS_DATA_INTERNET = 0,
                // ITMS_DATA_IPTV,
                // ITMS_DATA_VOICE,
                // ITMS_DATA_OTHER,
                // }ITMS_DATA_TYPE;
                if (data.data_type > -1) {
                    var data_str = '';
                    if (data.data_type == 0) {
                        data_str = '上网';
                    }
                    else if (data.data_type == 1) {
                        data_str = 'iTV';
                    }
                    else if (data.data_type == 2) {
                        data_str = '语音';
                    }
                    else if (data.data_type == 3) {
                        data_str = '其它';
                    }
                    $("#progress_hint").html("ITMS平台正在下发" + data_str + "业务数据，请勿断电或拨光纤");
                }
                else {
                    $("#progress_hint").html("ITMS平台正在下发业务数据，请勿断电或拨光纤");
                }
                processbar.style.width = "60%";
                processbar.innerHTML = processbar.style.width;
            }
            curRange = curRange + 1;
        }
        else if ((data.stage == 5 || data.stage == 6) && (curRange == 9)) {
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
                if (data.services.toUpperCase().indexOf("IPTV") >= 0 || data.services.toUpperCase().indexOf("OTHER") >= 0) {
                    servicenum = servicenum + 1;
                    if (servicelist == "") {
                        servicelist = "iTV";
                    }
                    else {
                        servicelist = servicelist + "、iTV";
                    }
                }
            }
            processbar.style.width = "100%";
            processbar.innerHTML = processbar.style.width;

            $("#progress_hint").html("ITMS平台业务数据下发成功" + reboothint);

            // if ( servicenum == 0 )
            // {
            // $("#progress_hint").html("ITMS平台业务数据下发成功" + reboothint);
            // }
            // else
            // {
            // $("#progress_hint").html("ITMS平台业务数据下发成功，共下发了" + servicelist + servicenum + "个业务" + reboothint);
            // }

            curRange = curRange + 1;
        }
    }
}


function setProcess_pol(data) {
    var processbar = document.getElementById("progress_bar_pol");
    var current_process_width = parseInt(processbar.style.width);
    var next_process_width = data.progress_value;
    var timesub = parseInt(data.LIMIT) - parseInt(data.TIMES);

    //if register to olt timeout, 25s
    if (g_pol_flag == 1 && data.is_error == 0 && data.stage == 0 && data.progress_stop == 0 && data.progress_value == 20) {
        var timenow = new Date().getTime();
        if (parseInt(timenow - register_starttime) / 1000 > register_olt_timeout_time) {
            $("#progress_hint_pol").html("在OLT上注册超时，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
            $("#progress_hint_pol").addClass("progress_hint_red");
            window.clearInterval(bartimer);
            $("#progress_div_pol .return_tologin").show();
            return;
        }
    }

    //if register timeout
    var timenow = new Date().getTime();
    if (parseInt(timenow - register_starttime) / 1000 > register_timeout_time) {
        if (next_process_width == 20)//still register to olt
        {
            if (isCM == true) {
                $("#progress_hint_pol").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (next_process_width == 30)// getting ip
        {
            if (isCM == true) {
                $("#progress_hint_pol").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("到ITMS的通道不通，请联系客户经理或拨打10000");
            }
        }
        else if (next_process_width == 40)// connecting to itms
        {
            if (isCM == true) {
                $("#progress_hint_pol").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("注册ITMS失败，请联系10000号");
            }
        }
        else if (next_process_width >= 50 && next_process_width <= 99)// getting data form itms
        {
            if (isCM == true) {
                $("#progress_hint_pol").html("ITMS下发业务异常，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("ITMS下发业务异常，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("ITMS下发业务异常，请联系客户经理或拨打10000");
            }
        }
        else {
            $("#progress_hint_pol").html("注册超时！");
        }
        $("#progress_hint_pol").addClass("progress_hint_red");
        window.clearInterval(bartimer);
        $("#progress_div_pol .return_tologin").show();
        return;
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
            $("#progress_hint_pol").html("未知错误");
        }
        else if (data.error_type == 8) {
            if (curRange >= 7) {
                $("#progress_hint_pol").html("ITMS业务下发失败,终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常");
            }
            else {
                $("#progress_hint_pol").html("终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常。");
            }

        }
        else if (data.error_type == 2) {
            if (isCM == true) {
                $("#progress_hint_pol").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                //$("#progress_hint_pol").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
                $("#progress_hint_pol").html("LOID或Password不正确，请确认后重新输入（剩余尝试次数：" + timesub + "）");
            }
        }
        else if (data.error_type == 3) {
            if (isCM == true) {
                $("#progress_hint_pol").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("在ITMS上注册失败！请3分钟后重试，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (data.error_type == 4) {
            if (isCM == true) {
                $("#progress_hint_pol").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("在ITMS上注册超时！请检查线路后重试，如无法解决请联系客户经理或拨打10000");
            }
        }
        else if (data.error_type == 5) {
            $("#progress_hint_pol").html("已经在ITMS注册成功，无需再注册");
        }
        else if (data.error_type == 6) {
            if (isCM == true) {
                $("#progress_hint_pol").html("ITMS下发业务异常！请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint_pol").html("ITMS下发业务异常！请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint_pol").html("注册成功，下发业务失败，请联系10000号");
            }
        }

        $("#progress_hint_pol").addClass("progress_hint_red");
        $(".progress_container_pol").hide();
    }
    if (parseInt(processbar.style.width) == 100) {
        current_process_width = 0;
    }
    doProcessIncreas_pol(current_process_width, next_process_width, data);

    if ((data.progress_stop == 1 && parseInt(curRange) > 9 && parseInt(processbar.style.width) >= 100) || (data.is_error == 1 && data.error_type != 17)) {
        window.clearInterval(bartimer);
        $("#progress_div_pol .return_tologin").show();
    }

}

function doProcessset_pol(current_process_width, next_process_width, data) {
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar_pol");

    if (dvalue > 0) {
        current_process_width = current_process_width + step;

        processbar.style.width = current_process_width + "%";
        processbar.innerHTML = processbar.style.width;

        bar = setTimeout(function () { doProcessset_pol(current_process_width, next_process_width, data); }, 200);
    }
}

function doProcessIncreas_pol(current_process_width, next_process_width, data) {
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar_pol");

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

        //alert(next_process_width + ' ' + data.stage + ' ' + curRange);
        if (data.stage >= 0 && curRange == 1) {
            $("#progress_hint_pol").html(gateway_type + "正在注册OLT");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset_pol(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 1 && curRange == 2) {
            if (parseInt(document.getElementById("progress_bar_pol").style.width) < 90) {
                window.clearTimeout(bar);
            }
            processbar.style.width = "100%";
            processbar.innerHTML = processbar.style.width;
            $("#progress_hint_pol").html(gateway_type + "注册OLT成功");
            curRange = curRange + 1;
        }
        else if (data.stage >= 1 && curRange == 3) {
            $("#progress_hint_pol").html(gateway_type + "正在获取管理地址");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset_pol(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 2 && curRange == 4) {
            if (parseInt(document.getElementById("progress_bar_pol").style.width) < 90) {
                window.clearTimeout(bar);
            }
            $("#progress_hint_pol").html(gateway_type + "已获得管理地址");
            processbar.style.width = "100%";
            curRange = curRange + 1;
            processbar.innerHTML = processbar.style.width;
        }
        else if (data.stage >= 2 && curRange == 5) {
            $("#progress_hint_pol").html(gateway_type + "注册ITMS");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset_pol(0, 90, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 3 && curRange == 6) {
            if (parseInt(document.getElementById("progress_bar_pol").style.width) < 90) {
                window.clearTimeout(bar);
            }
            $("#progress_hint_pol").html(gateway_type + "注册ITMS成功");
            processbar.style.width = "100%";
            curRange = curRange + 1;
            processbar.innerHTML = processbar.style.width;
        }
        else if (data.stage >= 3 && curRange == 7) {
            $("#progress_hint_pol").html("正在等待ITMS平台下发业务数据，请勿断电或拨光纤");
            processbar.style.width = "0%";
            processbar.innerHTML = processbar.style.width;
            doProcessset_pol(0, 50, data);
            curRange = curRange + 1;
        }
        else if (data.stage >= 4 && curRange == 8) {
            if (parseInt(document.getElementById("progress_bar_pol").style.width) < 50) {
                window.clearTimeout(bar);
            }

            if (current_process_width < 60) {
                $("#progress_hint_pol").html("正在等待ITMS平台下发业务数据，请勿断电或拨光纤");
                processbar.style.width = "60%";
                processbar.innerHTML = processbar.style.width;
            }
            else {
                // typedef enum
                // {
                // ITMS_DATA_INTERNET = 0,
                // ITMS_DATA_IPTV,
                // ITMS_DATA_VOICE,
                // ITMS_DATA_OTHER,
                // }ITMS_DATA_TYPE;
                if (data.data_type > -1) {
                    var data_str = '';
                    if (data.data_type == 0) {
                        data_str = '上网';
                    }
                    else if (data.data_type == 1) {
                        data_str = 'iTV';
                    }
                    else if (data.data_type == 2) {
                        data_str = '语音';
                    }
                    else if (data.data_type == 3) {
                        data_str = '其它';
                    }
                    $("#progress_hint_pol").html("ITMS平台正在下发" + data_str + "业务数据，请勿断电或拨光纤");
                }
                else {
                    $("#progress_hint_pol").html("ITMS平台正在下发业务数据，请勿断电或拨光纤");
                }
                processbar.style.width = "60%";
                processbar.innerHTML = processbar.style.width;
            }
            curRange = curRange + 1;
        }
        else if ((data.stage == 5 || data.stage == 6) && (curRange == 9)) {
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
                if (data.services.toUpperCase().indexOf("IPTV") >= 0 || data.services.toUpperCase().indexOf("OTHER") >= 0) {
                    servicenum = servicenum + 1;
                    if (servicelist == "") {
                        servicelist = "iTV";
                    }
                    else {
                        servicelist = servicelist + "、iTV";
                    }
                }
            }
            processbar.style.width = "100%";
            processbar.innerHTML = processbar.style.width;

            $("#progress_hint_pol").html("ITMS平台业务数据下发成功" + reboothint);

            // if ( servicenum == 0 )
            // {
            // $("#progress_hint_pol").html("ITMS平台业务数据下发成功" + reboothint);
            // }
            // else
            // {
            // $("#progress_hint_pol").html("ITMS平台业务数据下发成功，共下发了" + servicelist + servicenum + "个业务" + reboothint);
            // }

            curRange = curRange + 1;
        }
    }
}
