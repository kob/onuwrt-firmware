var sessionidstr = "";
var bartimer;
// var register_timeout_time = 600; //register overtime, seconds, 10min
var register_timeout_time = 600; //register overtime, seconds, 10min
var register_olt_timeout_time = 180; //register overtime, seconds, 3min
var register_starttime;
var isCu = false;
var isCM = false;
var get_factory_data;
var g_pol_flag = 0;
var g_ac_flag = 0;
$(document).ready(function () {
    $("#loid").val('');
    $("#password").val('');

    XHR.get("get_factory_mode", null, function (getdata) {
        $("#first_div").show();
        get_factory_data = getdata;
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        g_pol_flag = getdata.pol_flag;
        g_ac_flag = getdata.ac_flag;
        if (g_pol_flag == 1 && g_ac_flag == 1) {
            $("#first_div").addClass("pol_blue_style");
            $("#register_div").addClass("pol_blue_style");
            $("#progress_div").addClass("pol_blue_style");
        }
        if (getdata != null && getdata != undefined && getdata.area_code != null && getdata.area_code != undefined) {
            if (getdata.area_code != "Yunnan") {
                $("#password_hint").html("如无密码请留空");
            }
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
                $("#loid_text").html("LOID");
                $("#pass_text").html("Password");
            }
            else {
                if ((getdata.area_code == "Jiangsu" || getdata.area_code == "Zhejiang" || getdata.area_code == "Jiangxi" || getdata.area_code == "Hebei" || getdata.area_code == "Heilongjiang" || getdata.area_code == "Gansu" || getdata.area_code == "Shandong") && (getdata.loid_result == "1")) {
                    $("#reg_button").attr("disabled", true);
                }
                document.getElementById('restore_button').style.display = "none";
                document.getElementById('check_button').style.display = "none";
                if (getdata.area_code != "Hebei" && getdata.area_code != "Hunan") {
                    $("#loid_text").html("请输入宽带识别码");
                    $("#pass_text").html("请输入密码");
                }
                else if (getdata.area_code == "Hunan")
                {
                    $("#loid_text").html("逻辑ID");
                    $("#pass_text").html("密码");    
                }                   
            }

            if ( getdata.area_code == "Gansu" )
            {
                document.getElementById('Gansuinfo').style.display = "";
            }
            else
            {
                document.getElementById('Gansuinfo').style.display = "none";
            }

            // 注册强弹跳转
            if (getdata.area_code == "Guangdong") {
                if (getdata.gd_test == "true") {
                    window.location.href = "../html/register_Guangdong.html";
                }
                else {
                    if (getdata.loid_result == 1) {
                        window.location.href = "../html/register_Guangdonged.html";
                    }
                    else {
                        window.location.href = "../html/register_Guangdong.html";
                    }
                }
            }
            else if (getdata.area_code == "Hebei") {
                window.location.href = "../html/register_Hebei.html";
            }
            else if (getdata.area_code == "Chongqing") {
                window.location.href = "../html/register_Chongqing.html";
            }
            else if (getdata.area_code == "Fujian") {
                window.location.href = "../html/register_Fujian.html";
            }
            else if (getdata.area_code == "Sichuan") {
                window.location.href = "../html/register_Sichuan.html";
            }
            else if (getdata.area_code == "Anhui") {
                window.location.href = "../html/register_anhui.html";
            }
            else if (getdata.area_code == "Hainan") {
                window.location.href = "../html/register_Hainan.html";
            }
            else if (getdata.area_code == "Tianjin") {
                window.location.href = "../html/register_ty.html";
            }
            else if((getdata.area_code == "Hubei" || getdata.area_code == "Hunan") && getdata.loid_result == 1)
            {
                window.location.href = "../html/registed.html?v="+Math.random();
            }
        }
        else {
            document.getElementById('restore_button').style.display = "none";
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

            if (get_factory_data.area_code == "Jiangsu") {
                var loid_user = "";
                var loid_pass = "";

                XHR.get("get_itms_parameters", null, function (data) {
                    if (data) {
                        loid_user = fhdecrypt(data.loid_user);
                        loid_pass = fhdecrypt(data.loid_pass);
                        window.location.replace('../itms?username=' + loid_user + '&passwd=' + loid_pass + '&sn=' + postdata.loid);
                    }
                });
            }
            else {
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
    $("#register_div").hide();
    $("#progress_div").show();

    //初始几秒钟使用假数据模拟注册到OLT的状态，以便后台进行处理。
    showFakeResultAtBegin();

    setTimeout(function () {
        //check register result every 2 seconds
        checkRegisterResult();
        bartimer = window.setInterval(function () { checkRegisterResult(); }, 2000);
    }, 5000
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
        $("#loid_hint").html("不能为空");
        return false;
    }
    if (get_factory_data.area_code == "Yunnan") {
        if ($("#password").val() == '') {
            $("#password_hint").html("不能为空");
            return false;
        }
    }
    if (isCnInclude($("#loid").val())) {
        $("#loid_hint").html("不能包含中文");
        return false;
    }
    if ($("#password").val() != '' && isCnInclude($("#password").val())) {
        $("#password_hint").html("不能包含中文");
        return false;
    }

    $("#loid_hint").html("");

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
    var processbar = document.getElementById("progress_bar");
    var current_process_width = parseInt(processbar.style.width);
    var next_process_width = data.progress_value;

    //if register timeout
    var timenow = new Date().getTime();
    if ((parseInt(timenow - register_starttime) / 1000 > register_olt_timeout_time) && current_process_width <= 20) {
        if(get_factory_data.area_code == "Hunan")                
        {
            $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、逻辑ID和密码是否正确，如无法解决请联系客户经理或拨打10000");
        }
        else
        {
            $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
        }
        $("#progress_hint").addClass("progress_hint_red");
        window.clearInterval(bartimer);
        $("#progress_div .return_tologin").show();
        return;

    }
    if (parseInt(timenow - register_starttime) / 1000 > register_timeout_time) {
        if (current_process_width <= 20)//still register to olt
        {
            if (isCM == true) {
                $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                if(get_factory_data.area_code == "Hunan")                
                {
                    $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、逻辑ID和密码是否正确，如无法解决请联系客户经理或拨打10000");
                }
                else
                {
                    $("#progress_hint").html("在OLT上注册失败，请检查光纤是否已正常连接、宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
                }
            }
        }
        else if (current_process_width <= 30)// getting ip
        {
            if (isCM == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("TR069通道获取地址失败，请联系客户经理或拨打10000");
            }
        }
        else if (current_process_width <= 40)// connecting to itms
        {
            if (isCM == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("到ITMS的通道不通，请联系客户经理或拨打10010");
            }
            else {
                $("#progress_hint").html("连接ITMS平台无响应，请联系客户经理或拨打10000");
            }
        }
        else if (current_process_width >= 50 || current_process_width <= 99)// getting data form itms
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
    if (data.is_error == 1) {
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
            $("#progress_hint").html("终端注册光信号丢失，请检查光线路的光功率是否正常，终端光模块是否正常。");
        }
        else if (data.error_type == 2) {
            if (isCM == true) {
                $("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10086");
            }
            else if (isCu == true) {
                $("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10010");
            }
            else {
                if(get_factory_data.area_code == "Hunan")                
                {
                    $("#progress_hint").html("在ITMS上注册失败！请检查逻辑ID和密码是否正确，如无法解决请联系客户经理或拨打10000");
                }
                else
                {
                    $("#progress_hint").html("在ITMS上注册失败！请检查宽带识别码和密码是否正确，如无法解决请联系客户经理或拨打10000");
                }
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
                $("#progress_hint").html("ITMS下发业务异常！请联系客户经理或拨打10000");
            }
        }
        else if (data.error_type == 17)
        {
            $("#progress_hint").html("ITMS平台地址解析失败，请联系客户经理或拨打10000");
        }
        $("#progress_hint").addClass("progress_hint_red");
        $(".progress_container").hide();
    }

    if (next_process_width >= current_process_width) {
        doProcessIncreas(current_process_width, next_process_width, data);
    }


    if (parseInt(processbar.style.width) >= 100 || data.progress_stop == 1 || data.is_error == 1) {
        window.clearInterval(bartimer);
        $("#progress_div .return_tologin").show();
    }
}

function doProcessIncreas(current_process_width, next_process_width, data) {
    var dvalue = parseInt(next_process_width - current_process_width);
    var processbar = document.getElementById("progress_bar");

    if (dvalue > 0) {
        gDoCheckRegisterResult = false;
        current_process_width = current_process_width + 1;
        if (parseInt(document.getElementById("progress_bar").style.width) < current_process_width) {
            processbar.style.width = current_process_width + "%";
            processbar.innerHTML = processbar.style.width;
        }
        setTimeout(function () { doProcessIncreas(current_process_width, next_process_width, data); }, 200);
    }
    else //when progress bar when to next_process_width, refresh progress_hint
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
                $("#progress_hint").html("正在注册OLT");
            }
            else if (data.stage == 1) {
                $("#progress_hint").html("注册OLT成功，正在获取管理IP");
            }
            else if (data.stage == 2) {
                $("#progress_hint").html("已获得管理IP，正在连接ITMS");
            }
            else if (data.stage == 3) {
                $("#progress_hint").html("注册ITMS成功，等待ITMS平台下发业务数据");
            }
            else if (data.stage == 4) {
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
            }
            else if (data.stage == 5 || data.stage == 6) {
                var servicelist = '';
                var servicenum = 0;
                var reboothint = '';
                if (data.stage == 5) {
                    reboothint = "，网关需要重启，请等待";
                }

                //if(get_factory_data.area_code == "Hubei")    
                //{
                //if ( data.services == '' )
                //{
                //data.services = data.outBusinessName;
                //}
                //}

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
                if (servicenum == 0) {
                    $("#progress_hint").html("ITMS平台业务数据下发成功" + reboothint);
                }
                else {
                    $("#progress_hint").html("ITMS平台业务数据下发成功，共下发了" + servicelist + servicenum + "个业务" + reboothint);
                }

            }
        }
    }
}
