var sessionidstr = "";
var typeHTML = "<option value=''>&nbsp;</option>";
typeHTML += "<option value='SMAC'>源MAC地址</option>";
typeHTML += "<option value='8021P'>8021P</option>";
typeHTML += "<option value='SIP'>源IP地址</option>";
typeHTML += "<option value='DIP'>目的IP地址</option>";
typeHTML += "<option value='SPORT'>源端口号</option>";
typeHTML += "<option value='DPORT'>目的端口号</option>";
typeHTML += "<option value='TOS'>TOS</option>";
typeHTML += "<option value='DSCP'>DSCP</option>";
typeHTML += "<option value='WANInterface'>网络连接</option>";
typeHTML += "<option value='LANInterface'>LAN侧接口</option>";
typeHTML += "<option value='TC'>TC</option>";
typeHTML += "<option value='FL'>FL</option>";
if (parent.g_pol_flag == 1) {
    typeHTML += "<option value='VLAN'>VLAN</option>";
}

var protocolListHTML = "<option value='NULL'>&nbsp;</option>";
protocolListHTML += "<option value='TCP'>TCP</option>";
protocolListHTML += "<option value='UDP'>UDP</option>";
protocolListHTML += "<option value='ICMP'>ICMP</option>";
protocolListHTML += "<option value='RTP'>RTP</option>";
protocolListHTML += "<option value='TCP,UDP' >TCP,UDP</option>";
protocolListHTML += "<option value='TCP,ICMP'>TCP,ICMP</option>";
protocolListHTML += "<option value='ICMP,UDP'>ICMP,UDP</option>";
protocolListHTML += "<option value='TCP,UDP,ICMP'>TCP,UDP,ICMP</option>";

//todo, judge lan port num and wifi port num
var laninterfaceListHTML = "<option value='" + gLanPortHead + "1'>LAN1</option>";
laninterfaceListHTML += "<option value='" + gLanPortHead + "2'>LAN2</option>";
laninterfaceListHTML += "<option value='" + gLanPortHead + "3'>LAN3</option>";
laninterfaceListHTML += "<option value='" + gLanPortHead + "4'>LAN4</option>";
if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main") {
    if (parent.g_ModelName == "AN4473-G") {
        laninterfaceListHTML += "<option value='" + gLanPortHead + "5'>2.5GE</option>";
    } else if (parent.g_ModelName == "AN4473-U") {
        laninterfaceListHTML += "<option value='" + gLanPortHead + "5'>XGE</option>";
    }
}
/*laninterfaceListHTML += "<option value='" + gWifiPortHead + "1'>SSID1</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "2'>SSID2</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "3'>SSID3</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "4'>SSID4</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "5'>SSID5</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "6'>SSID6</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "7'>SSID7</option>";
laninterfaceListHTML += "<option value='" + gWifiPortHead + "7'>SSID8</option>";*/

var qosdata = '';
var addindex = '';
var queue_num = 8;
var g_customized_ty4 = 0;

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();
    
    if (parent.g_pol_flag == 1) {
        $("#class_rate_td").show();
        $(".ClassRateItem").show();
    }

    $(".type_select").each(function () {
        // fiberlog(this.id);
        $(this).html(typeHTML);
    });

    if (gDebug) {
        getDataByAjax("../fake/vlanbind", constructlaninterfaceListHtml);
    } else {
        XHR.get("vlanbind", null, constructlaninterfaceListHtml);
    }

    $(".laninterface_select").each(function () {
        $(this).html(laninterfaceListHTML);
    });

    XHR.get("get_allwan_info", null, function (getdata) {
        if (getdata.sessionid != undefined) {
            sessionidstr = getdata.sessionid;
        }
        var all_wan_info = '';
        if (getdata != null) {
            all_wan_info = getdata;

            var wan_num = 0;
            var dynamicHtml = '';
            if (all_wan_info != '' && all_wan_info.wan) {
                wan_num = all_wan_info.wan.length;
            }
            if (wan_num > 0) {
                for (var i = 0; i < wan_num; i++) {
                    var single_wan = all_wan_info.wan[i];

                    var iporppptype;

                    if (single_wan.iporppp == 1) {
                        iporppptype = "WANIPConnection";
                    }
                    else {
                        iporppptype = "WANPPPConnection";
                    }
                    dynamicHtml += '<option value="InternetGatewayDevice.WANDevice.1.WANConnectionDevice.' + single_wan.wan_index + '.' + iporppptype + '.' + single_wan.wan_session_index + '">' + htmlencode(single_wan.Name) + '</option>';
                }
            }
            $(".waninterface_select").each(function () {
                $(this).html(dynamicHtml);
            });
        }
    });

    $(".type_select").bind("change", function () {
        displayControl();
        protocolListControl(this);
    });

    showOrHideLoadingWindowFromIframe("show");

    XHR.get("get_web_customised", null, function (getdata) {
        if (getdata.customized_ty4 != undefined) {
            g_customized_ty4 = getdata.customized_ty4;
            if (g_customized_ty4 == "1") {
                $("#qosqueue_enable_td").show();
                $("#qosqueue_enable_div").show();
                $('#AppName').append('<option value="VR">VR</option>');
            }
        }
    });

    //fttr sub
    if (parent.gateway_type == "fttr_sub")
    {
        $("#AppName option").each(function(){
            if (($(this).val() == "TR069" && parent.tr069mode == "0") || $(this).val() == "VOIP")
            {
                $(this).remove();
            }
        });
    }
    
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/qos_class", initPage);
    }
    else {
        XHR.get("get_qos_queue", null, queueinitPage);
        XHR.get("get_qos_app", null, appinitPage);
        XHR.get("get_qos_class", null, initPage);
    }
});


function initValidate() {
    $("#qos_form").validate({
        debug: true,
        rules: {
            "Bandwidth": { required: true, range: [0, 'q'] }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
            "Bandwidth": "请输入大于等于0的整数"
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate qos ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate qos failed.....");
            return false;
        }
    });
    $("#qos_class_form").validate({
        debug: true,
        rules: {
            "ClassQueue": { required: true },
            "DSCPMarkValue": { required: true, range_int: [0, 63] },
            "P8021Value": { required: true, range_int: [0, 7] },
            "ClassRate": { required: true, range_int: [0, 1000000] },
            "Min1": { required: true },
            "Max1": { required: true },
            "Min2": { required: true },
            "Max2": { required: true },
            "Min3": { required: true },
            "Max3": { required: true }
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate qos ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate qos failed.....");
            return false;
        }
    });
}

//Construct  Wifi Port Html
function constructlaninterfaceListHtml(data) {
    if (data.sessionid != undefined) {
        sessionidstr = data.sessionid;
    }
    if (data.success != 'true') {
        console.log("get wifi port failed!");
        return false;
    }

    var i = 0;
    for (i = 0; i < 16; i++) {
        var singlewlanvlanbind = data.wlanVlanBindList[i];
        if (eval("singlewlanvlanbind.ssid" + eval(i + 1)) == 1)//wifi 实例存在
        {
            laninterfaceListHTML += '<option value="' + gWifiPortHead + eval(i + 1) + '">SSID' + eval(i + 1) + '</option>';
        }
        continue;
    }
}

var appaddindex = '';
var qos_app_num = 4;
var queue_num = 8;

function appinitPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");
    var dynamicHTML = '';

    if (getdata && getdata.qos) {
        appaddindex = '';
        var qosdata = getdata.qos;

        /*for (var i=1; i<=queue_num; i++ )
        {
            if ( eval("qosdata.Q" + i) == 1)
            {
                dynamicHTMLQUEUE += '<option value="'+ eval(i) +'">Q'+ eval(i) +'</option>';
            }
        }
        $("#appClassQueue").html(dynamicHTMLQUEUE);*/

        for (var i = 1; i <= qos_app_num; i++) {
            if (eval("qosdata.AppName" + i) != undefined && eval("qosdata.ClassQueue" + i) != undefined) {
                if( parent.gateway_type == "fttr_sub" && ((eval("qosdata.AppName" + i).indexOf("TR069") >= 0 && parent.tr069mode == "0") || eval("qosdata.AppName" + i).indexOf("VOIP") >= 0))
                {
                    continue;
                }
            
                dynamicHTML += '<tr>';
                dynamicHTML += '<td>' + htmlencode(eval("qosdata.AppName" + i)) + '</td>';
                dynamicHTML += '<td>Q' + htmlencode(eval("qosdata.ClassQueue" + i)) + '</td>';
                dynamicHTML += '<td><input type="button" class="input_button input_button_heightwidth_unset" value="删除" onclick=deleteApp(' + i + ') /></td>';
                dynamicHTML += '</tr>';
            }
            else {
                if (appaddindex == '') {
                    appaddindex = i;
                }
            }
        }
    }
    $("#apps").html(dynamicHTML);

    appdisplayControl();
}

function appdisplayControl() {

    if (appaddindex == '') {
        $("#appadddiv").hide();
    }
    else {
        $("#appadddiv").show();
    }
}

function deleteApp(index) {
    var postdata = new Object();
    postdata.action = "delete";
    postdata.index = index;
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_app", postdata, appinitPage);
    showOrHideLoadingWindowFromIframe("show");

}
function addApp() {
    var postdata = new Object();
    postdata.action = "add";
    postdata.AppName = $("#AppName").val();
    postdata.ClassQueue = $("#appClassQueue").val();
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_app", postdata, appinitPage);
    showOrHideLoadingWindowFromIframe("show");
}

var queue_num = 8;
var queuearray = new Array();

function queueinitPage(getdata) {
    showOrHideLoadingWindowFromIframe("hide");

    var dynamicHTMLPQ = '';
    var dynamicHTMLWRR = '';
    var dynamicHTMLCAR = '';

    if (getdata && getdata.qos) {
        var qosdata = getdata.qos;
        $("#Plan").val(qosdata.Plan);
        $("#Bandwidth").val(qosdata.Bandwidth);
        $("#Enable8021P").val(qosdata.Enable8021P);
        setCheckbox("EnableDSCPMark", qosdata.EnableDSCPMark);

        queueaddindex = '';
        for (var i = 1; i <= queue_num; i++) {
            if (eval("qosdata.Q" + i) == 1) {
                queuearray[i - 1] = 1;

                //priority_table
                dynamicHTMLPQ += '<tr>';
                dynamicHTMLPQ += '<td>Q' + eval(i) + '</td>';
                dynamicHTMLPQ += '<td><select id="priority' + eval(i) + '" class="select_in_table" disabled><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option><option value="7">7</option><option value="8">8</option></select></td>';
                dynamicHTMLPQ += '<td><input type="checkbox" id="priority_enable' + eval(i) + '" style="margin-top:0;" /></td>';
                dynamicHTMLPQ += '<td><input type="button" class="input_button input_button_heightwidth_unset" value="删除" onclick=deletequeue(' + i + ') /></td>';
                dynamicHTMLPQ += '</tr>';

                //weight_table
                dynamicHTMLWRR += '<tr>';
                dynamicHTMLWRR += '<td>Q' + eval(i) + '</td>';
                dynamicHTMLWRR += '<td><input type="text" id="weight' + eval(i) + '"/></td>';
                dynamicHTMLWRR += '<td><input type="checkbox" id="weight_enable' + eval(i) + '" style="margin-top:0;" /></td>';
                dynamicHTMLWRR += '<td><input type="button" class="input_button input_button_heightwidth_unset" value="删除" onclick=deletequeue(' + i + ') /></td>';
                dynamicHTMLWRR += '</tr>';

                //car_table
                dynamicHTMLCAR += '<tr>';
                dynamicHTMLCAR += '<td>Q' + eval(i) + '</td>';
                dynamicHTMLCAR += '<td><input type="text" id="Car' + eval(i) + '"/></td>';
                dynamicHTMLCAR += '<td><input type="checkbox" id="Car_enable' + eval(i) + '" style="margin-top:0;" /></td>';
                dynamicHTMLCAR += '<td><input type="button" class="input_button input_button_heightwidth_unset" value="删除" onclick=deletequeue(' + i + ') /></td>';
                dynamicHTMLCAR += '</tr>';

            }
            else {
                queuearray[i - 1] = 0;

                if (queueaddindex == '') {
                    queueaddindex = i;
                }
            }
        }

        var dynamicHTMLQUEUE = '';
        for (var i = 1; i <= queue_num; i++) {
            if (eval("qosdata.Q" + i) == 1) {
                dynamicHTMLQUEUE += '<option value="' + eval(i) + '">Q' + eval(i) + '</option>';
            }
        }
        $("#appClassQueue").html(dynamicHTMLQUEUE);

        var dynamicHTMLQUEUE = '';

        for (var i = 1; i <= queue_num; i++) {
            if (eval("qosdata.Q" + i) == 1) {
                dynamicHTMLQUEUE += '<option value="' + eval(i) + '">Q' + eval(i) + '</option>';
            }
        }
        $("#ClassQueue").html(dynamicHTMLQUEUE);

        $("#priority_table2").html(dynamicHTMLPQ);
        $("#weight_table2").html(dynamicHTMLWRR);
        $("#car_table2").html(dynamicHTMLCAR);

        for (var i = 1; i <= queue_num; i++) {
            if (eval("qosdata.Q" + i) == 1) {
                $("#priority" + i).val(eval("qosdata.Priority" + i));
                $("#weight" + i).val(eval("qosdata.Weight" + i));
                $("#Car" + i).val(eval("qosdata.Car" + i));
                setCheckbox("priority_enable" + i, eval("qosdata.Enable" + i));
                setCheckbox("weight_enable" + i, eval("qosdata.Enable" + i));
                setCheckbox("Car_enable" + i, eval("qosdata.Enable" + i));
            }
        }
    }

    queuedisplayControl();
}

function queueextraValidCheck() {
    if ($("#Plan").val() == "priority") {
        for (var i = 1; i <= queue_num; i++) {
            if (queuearray[i - 1] == 1) {
                for (var j = 1; j <= queue_num; j++) {
                    if (queuearray[j - 1] == 1) {
                        if (j != i && $("#priority" + i).val() == $("#priority" + j).val()) {
                            alert("队列优先级不能相同，请重新选择");
                            return false;
                        }
                    }
                }
            }
        }
    }
    else if ($("#Plan").val() == "weight") {
        var totalweight = 0;
        for (var i = 1; i <= queue_num; i++) {
            if (queuearray[i - 1] == 1) {
                if (!isValidNumberRange($("#weight" + i).val(), 0, 100)) {
                    alert("单个队列的权重应在0-100之间，请重新填写");
                    return false;
                }
                totalweight += parseInt($("#weight" + i).val());
            }
        }
        if (totalweight != 100) {
            alert("所有队列权重的和应该为100，请重新填写");
            return false;
        }
    } else if ($("#Plan").val() == "car") {
        for (var i = 1; i <= queue_num; i++) {
            if (queuearray[i - 1] == 1) {
                var carVal = $("#Car" + i).val();
                if (!isValidNumberRange(carVal, -1, "")) {
                    alert("带宽应为大于等于-1，请重新填写");
                    return false;
                }
            }
        }
    }

    return true;
}

function queuedisplayControl() {
    if ($("#Plan").val() == "priority") {
        $("#priority_table").show();
        $("#priority_table2").show();
        $("#weight_table").hide();
        $("#weight_table2").hide();
        $("#car_table").hide();
        $("#car_table2").hide();
    }
    else if ($("#Plan").val() == "weight") {
        $("#priority_table").hide();
        $("#priority_table2").hide();
        $("#weight_table").show();
        $("#weight_table2").show();
        $("#car_table").hide();
        $("#car_table2").hide();
    }
    else {
        $("#priority_table").hide();
        $("#priority_table2").hide();
        $("#weight_table").hide();
        $("#weight_table2").hide();
        $("#car_table").show();
        $("#car_table2").show();
    }

    if (queueaddindex == '') {
        $("#queueadddiv").hide();
    }
    else {
        $("#queueadddiv").show();
    }
}

function changeQoSPlan() {
    var plan = $("#Plan").val();

    if ('weight' == plan) {
        //document.getElementById('Queue_Weight_Settings').style.display = '';
        //document.getElementById('Queue_Priority_Settings').style.display = 'none';
        //document.getElementById('Queue_bandwidth_Settings').style.display = 'none';
        $("#priority_table").hide();
        $("#priority_table2").hide();
        $("#weight_table").show();
        $("#weight_table2").show();
        $("#car_table").hide();
        $("#car_table2").hide();
    }
    else if ('priority' == plan) {
        //document.getElementById('Queue_Priority_Settings').style.display = '';
        //document.getElementById('Queue_Weight_Settings').style.display = 'none';
        //document.getElementById('Queue_bandwidth_Settings').style.display = 'none';
        $("#priority_table").show();
        $("#priority_table2").show();
        $("#weight_table").hide();
        $("#weight_table2").hide();
        $("#car_table").hide();
        $("#car_table2").hide();
    }
    else {
        //document.getElementById('Queue_bandwidth_Settings').style.display = '';
        //document.getElementById('Queue_Priority_Settings').style.display = 'none';
        //document.getElementById('Queue_Weight_Settings').style.display = 'none';
        $("#priority_table").hide();
        $("#priority_table2").hide();
        $("#weight_table").hide();
        $("#weight_table2").hide();
        $("#car_table").show();
        $("#car_table2").show();
    }
}

function deletequeue(index) {
    var postdata = new Object();
    postdata.action = "delete";
    postdata.index = index;
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_queue", postdata, queueinitPage);
    showOrHideLoadingWindowFromIframe("show");
}

function addqueue() {
    var postdata = new Object();
    postdata.action = "add";
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_queue", postdata, queueinitPage);
    showOrHideLoadingWindowFromIframe("show");
}

function queuesaveApply() {
    if (!$("#qos_form").valid() || !queueextraValidCheck()) {
        return;
    }
    var postdata = new Object();
    postdata.action = "modify";
    postdata.Plan = $("#Plan").val();
    postdata.Bandwidth = $("#Bandwidth").val();
    postdata.Enable8021P = $("#Enable8021P").val();
    postdata.EnableDSCPMark = getCheckbox("EnableDSCPMark");
    for (var i = 1; i <= 8; i++) {
        if (queuearray[i - 1] == 1) {
            if ($("#Plan").val() == "priority") {
                //postdata["Priority" + i] = $("#priority" + i).val();
                postdata["Enable" + i] = getCheckbox("priority_enable" + i);
            }
            else if ($("#Plan").val() == "weight") {
                postdata["Weight" + i] = $("#weight" + i).val();
                postdata["Enable" + i] = getCheckbox("weight_enable" + i);
            }
            else {
                postdata["Car" + i] = $("#Car" + i).val();
                postdata["Enable" + i] = getCheckbox("Car_enable" + i);
            }
        }
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_queue", postdata, queueinitPage);
    showOrHideLoadingWindowFromIframe("show");
}



function initPage(getdata) {
    // 清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    // 重置添加选项
    resetAddOption();

    if (g_customized_ty4 == 1) {
        $("#ClassQueueEnable").prop("checked", true);
    }

    showOrHideLoadingWindowFromIframe("hide");

    if (getdata && getdata.qos) {
        qosdata = getdata.qos;
        $("#class_type_num").html(qosdata.class_type_num);
        $("#class_num").html(qosdata.class_num);

        addindex = ''; //init addindex

        var dynamicHTML = '';
        for (var i = 1; i <= qosdata.class_num; i++) {
            var dynamicTypeHTML = '';
            var typecount = 0;
            for (var j = 1; j <= qosdata.class_type_num; j++) {
                if (eval("qosdata.type" + i + "Type" + j) != undefined) {
                    typecount++;
                }
            }
            if (typecount > 0) {
                var queueEnableText = "关闭";
                dynamicHTML += '<tr>';
                dynamicHTML += '<td rowspan=' + typecount + '>' + i + '</td>';
                dynamicHTML += '<td rowspan=' + typecount + '>Q' + eval("qosdata.ClassQueue" + i) + '</td>';

                if (g_customized_ty4 == 1) {
                    if (eval("qosdata.ClassQueueEnable" + i) == 1) {
                        queueEnableText = "开启";
                    }
                    else {
                        queueEnableText = "关闭";
                    }
                    dynamicHTML += '<td rowspan=' + typecount + '>' + queueEnableText + '</td>';
                }
                dynamicHTML += '<td rowspan=' + typecount + '>' + htmlencode(eval("qosdata.DSCPMarkValue" + i)) + '</td>';
                dynamicHTML += '<td rowspan=' + typecount + '>' + htmlencode(eval("qosdata.P8021Value" + i)) + '</td>';
                if (parent.g_pol_flag == 1) {
                    dynamicHTML += '<td rowspan=' + typecount + '>' + htmlencode(eval("qosdata.ClassRate" + i)) + '</td>';
                }
                var firstrowindex = '';
                for (var j = 1; j <= qosdata.class_type_num; j++) {
                    if (eval("qosdata.type" + i + "Type" + j) != undefined && firstrowindex == '') {
                        dynamicHTML += '<td>' + htmlencode(transferType(eval("qosdata.type" + i + "Type" + j))) + '</td>';
                        dynamicHTML += '<td>' + htmlencode(transferTypeRange(eval("qosdata.type" + i + "Min" + j))) + '</td>';
                        dynamicHTML += '<td>' + htmlencode(transferTypeRange(eval("qosdata.type" + i + "Max" + j))) + '</td>';
                        dynamicHTML += '<td>' + htmlencode(eval("qosdata.type" + i + "ProtocolList" + j)) + '</td>';
                        firstrowindex = j;
                    }
                }
                dynamicHTML += '<td rowspan=' + typecount + '><input type="button" class="input_button input_button_heightwidth_unset" value="删除" onclick="deleteClass(' + i + ')" /></td>';
                dynamicHTML += '</tr>';
                for (var j = 1; j <= qosdata.class_type_num; j++) {
                    if (eval("qosdata.type" + i + "Type" + j) != undefined && j != firstrowindex) {
                        dynamicHTML += '<tr>';
                        if (eval("qosdata.type" + i + "Type" + j) != "" ) {
                            dynamicHTML += '<td>' + htmlencode(transferType(eval("qosdata.type" + i + "Type" + j))) + '</td>';
                            dynamicHTML += '<td>' + htmlencode(transferTypeRange(eval("qosdata.type" + i + "Min" + j))) + '</td>';
                            dynamicHTML += '<td>' + htmlencode(transferTypeRange(eval("qosdata.type" + i + "Max" + j))) + '</td>';
                            dynamicHTML += '<td>' + htmlencode(eval("qosdata.type" + i + "ProtocolList" + j)) + '</td>';
                        }
                        dynamicHTML += '</tr>';
                    }
                }
            }
            else {
                if (addindex == '') {
                    addindex = i;
                }
            }
        }
        var reg = new RegExp((gLanPortHead).replace(/\./g, "\\."), "g");
        dynamicHTML = dynamicHTML.replace(reg, "LAN");
        if (parent.g_pol_flag == 1 && parent.gateway_type == "fttr_main") {
            var reg = new RegExp((gLanPortHead + "5").replace(/\./g, "\\."), "g");
            if (parent.g_ModelName == "AN4473-G") {
                dynamicHTML = dynamicHTML.replace(reg, "2.5GE");
            } else if (parent.g_ModelName == "AN4473-U") {
                dynamicHTML = dynamicHTML.replace(reg, "XGE");
            }
        }
        var reg = new RegExp(gWifiPortHead.replace(/\./g, "\\."), "g");
        dynamicHTML = dynamicHTML.replace(reg, "SSID");
        var reg = new RegExp(gWANIPConnectionHead.replace(/\./g, "\\."), "g");
        dynamicHTML = dynamicHTML.replace(reg, "WANIP");
        var reg = new RegExp(gWANPPPConnectionHead.replace(/\./g, "\\."), "g");
        dynamicHTML = dynamicHTML.replace(reg, "WANPPP");

        $("#Classification").html(dynamicHTML);
    }

    displayControl();
}
// function isValidLanFullPath(path)
// {
// return /InternetGatewayDevice\.LANDevice\.1\.LANEthernetInterfaceConfig\.[1-4]/.test(path);
// InternetGatewayDevice\.LANDevice\.1\.LANEthernetInterfaceConfig\.
// /InternetGatewayDevice\.LANDevice\.1\.LANEthernetInterfaceConfig\.
// }
function transferType(type) {
    var returnstr = type;

    if (type == "SMAC") {
        returnstr = "源MAC地址";
    }
    else if (type == "SIP") {
        returnstr = "源IP地址";
    }
    else if (type == "DIP") {
        returnstr = "目的IP地址";
    }
    else if (type == "SPORT") {
        returnstr = "源端口号";
    }
    else if (type == "DPORT") {
        returnstr = "目的端口号";
    }
    else if (type == "LANInterface") {
        returnstr = "LAN侧接口";
    }
    else if (type == "WANInterface") {
        returnstr = "网络连接";
    }
    else if (type == "TC") {
        returnstr = "TC";
    }
    else if (type == "FL") {
        returnstr = "FL";
    }

    return returnstr;
}

function transferTypeRange(value) {
    var returnstr = value;
    var wantype = "WANIP";
    if (value != undefined && value.indexOf("WANIPConnection") != -1) {
        wantype = "WANIP";
        returnstr = wantype + value.substring(54, 55);
    }


    if (value != undefined && value.indexOf("WANPPPConnection") != -1) {
        wantype = "WANPPP";
        returnstr = wantype + value.substring(54, 55);
    }

    return returnstr;
}

function resetAddOption() {
    $("#ClassQueue").val('');
    $("#DSCPMarkValue").val('');
    $("#P8021Value").val('');
    $("#ClassRate").val('');
    $("#Type_1").val('');
    $("#Type_2").val('');
    $("#Type_3").val('');
    $("#Min1").val('');
    $("#Max1").val('');
    $("#ProtocolList1").val('');
    $("#Min2").val('');
    $("#Max2").val('');
    $("#ProtocolList2").val('');
    $("#Min3").val('');
    $("#Max3").val('');
    $("#ProtocolList3").val('');
}

var macErrorHint = "MAC地址无效，格式为xx:xx:xx:xx:xx:xx";
var p8021ErrorHint = "8021P无效，范围0-7";
var minMaxErrorHint = "最大值应大于等于最小值";
var ipErrorHint = "IP地址无效";
var ipErrorHint2 = "只支持同时为IPv4地址或IPv6地址";
var portErrorHint = "端口号无效，范围0-65535";
var tosErrorHint = "TOS值无效，范围0-30，且为偶数";
var dscpErrorHint = "DSCP值无效，范围0-63";
function extraValidCheck() {
    var error_num = 0;

    if ($("#Type_1").val() == '' && $("#Type_2").val() == '' && $("#Type_3").val() == '') {
        $("#selectType_error").html("请至少配置一个匹配条件");
        error_num++;
    }

    for (var i = 1; i <= qosdata.class_type_num; i++) {
        var typevalue = $("#Type_" + i).val();
        var protocolvalue = $("#ProtocolList" + i).val();
        if (typevalue != '') {
            var minvalue = $("#Min" + i).val();
            var maxvalue = $("#Max" + i).val();
            if (typevalue == "SMAC") {
                if (!isValidMacAddress(minvalue)) {
                    $("#Min" + i + "_error").html(macErrorHint);
                    error_num++;
                }
                if (!isValidMacAddress(maxvalue)) {
                    $("#Max" + i + "_error").html(macErrorHint);
                    error_num++;
                }
                //todo, 最大值大于最小值
            }
            else if (typevalue == "8021P") {
                if (!isValidNumberRange(minvalue, 0, 7)) {
                    $("#Min" + i + "_error").html(p8021ErrorHint);
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 7)) {
                    $("#Max" + i + "_error").html(p8021ErrorHint);
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "SIP" || typevalue == "DIP") {
                if (!isIPv4Address(minvalue) && !isIPv6Address(minvalue)) {
                    $("#Min" + i + "_error").html(ipErrorHint);
                    error_num++;
                }
                if (!isIPv4Address(maxvalue) && !isIPv6Address(maxvalue)) {
                    $("#Max" + i + "_error").html(ipErrorHint);
                    error_num++;
                }
                if ((isIPv4Address(minvalue) && isIPv6Address(maxvalue)) || (isIPv6Address(minvalue) && isIPv4Address(maxvalue))) {
                    $("#Max" + i + "_error").html(ipErrorHint2);
                    error_num++;
                }
                if ((isIPv4Address(minvalue) && isIPv4Address(maxvalue) && !isValidIPv4AddressRange(minvalue, maxvalue))
                    || (isIPv6Address(minvalue) && isIPv6Address(maxvalue) && !isValidIPv6AddressRange(minvalue, maxvalue))) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "SPORT" || typevalue == "DPORT") {
                if (!isValidNumberRange(minvalue, 0, 65535)) {
                    $("#Min" + i + "_error").html(portErrorHint);
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 65535)) {
                    $("#Max" + i + "_error").html(portErrorHint);
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "TOS") {
                if (!isValidNumberRange(minvalue, 0, 30) || 0 != (minvalue % 2)) {
                    $("#Min" + i + "_error").html(tosErrorHint);
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 30) || 0 != (maxvalue % 2)) {
                    $("#Max" + i + "_error").html(tosErrorHint);
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "DSCP") {
                if (!isValidNumberRange(minvalue, 0, 63)) {
                    $("#Min" + i + "_error").html(dscpErrorHint);
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 63)) {
                    $("#Max" + i + "_error").html(dscpErrorHint);
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "TC") {
                if (!isValidNumberRange(minvalue, 0, 255)) {
                    $("#Min" + i + "_error").html("TC值无效，范围0-255");
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 255)) {
                    $("#Max" + i + "_error").html("TC值无效，范围0-255");
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "FL") {
                if (!isValidNumberRange(minvalue, 0, 1048575)) {
                    $("#Min" + i + "_error").html("FL值无效，范围0-1048575");
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 1048575)) {
                    $("#Max" + i + "_error").html("FL值无效，范围0-1048575");
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
            else if (typevalue == "WANInterface") {
                //todo, 最大值大于最小值
            }
            else if (typevalue == "LANInterface") {
                //todo, 最大值大于最小值
            }
            else if (typevalue == "VLAN") {
                if (!isValidNumberRange(minvalue, 0, 4095)) {
                    $("#Min" + i + "_error").html("VLAN值无效，范围0-4095");
                    error_num++;
                }
                if (!isValidNumberRange(maxvalue, 0, 4095)) {
                    $("#Max" + i + "_error").html("VLAN值无效，范围0-4095");
                    error_num++;
                }
                if (Number(maxvalue) < Number(minvalue)) {
                    $("#Max" + i + "_error").html(minMaxErrorHint);
                    error_num++;
                }
            }
        }
    }

    if (error_num > 0) {
        return false;
    }
    return true;
}

function protocolListControl(element) {
    var index = element.id.split("_")[1];
    var typevalue = $(element).val();
    var protocolEle = "#ProtocolList" + index;
    var oldPortocolValue = $(protocolEle).val();

    $(protocolEle).html(protocolListHTML);

    if (typevalue == "SPORT" || typevalue == "DPORT") {
        // 匹配条件为SPORT或DPORT时，协议不能为空，且协议不能包含ICMP
        $(protocolEle + " option[value='NULL']").remove();
        $(protocolEle + " option[value='ICMP']").remove();
        $(protocolEle + " option[value='TCP,ICMP']").remove();
        $(protocolEle + " option[value='TCP,UDP,ICMP']").remove();
    }
    else if (typevalue == "LANInterface") {
        // 匹配条件为LANInterface时，协议必须为"TCP,UDP"
        $(protocolEle + " option[value!='TCP,UDP']").remove();
    }
    $(protocolEle).val(oldPortocolValue);

    if (typevalue == "LANInterface") {
        $(".waninterface" + index).hide();
        $(".laninterface" + index).show();
        $(".minmax" + index).hide();
    }
    else if (typevalue == "WANInterface") {
        $(".waninterface" + index).show();
        $(".laninterface" + index).hide();
        $(".minmax" + index).hide();
    }
    else {
        $(".waninterface" + index).hide();
        $(".laninterface" + index).hide();
        $(".minmax" + index).show();
    }
}

function displayControl() {
    $(".type_select").each(function () {
        var index = this.id.split("_")[1];
        if ($(this).val() == "") {
            $(".type" + index).hide();
        }
        else {
            $(".type" + index).show();
        }
    });

    if (addindex == '') {
        $("#add_div").hide();
    }
    else {
        $("#add_div").show();
    }
}

function deleteClass(index) {
    var postdata = new Object();
    postdata.action = "delete";
    postdata.index = index;
    /*
    postdata.ClassQueue = '0';
    postdata.DSCPMarkValue = '0';
    postdata.P8021Value = '0';
    for ( var i=1; i<=qosdata.class_type_num; i++ )
    {
        postdata["Type" + i] = "NULL";
        postdata["Min" + i] = "NULL";
        postdata["Max" + i] = "NULL";
        postdata["ProtocolList" + i] = "NULL";
    }*/
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_class", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

function addClass() {
    // 清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    if (!$("#qos_class_form").valid() || !extraValidCheck()) {
        alert("某些项的值无效，请重新填写");
        return;
    }
    var typenum = 0;
    var postdata = new Object();
    postdata.action = "add";
    //postdata.index = addindex;
    postdata.ClassQueue = $("#ClassQueue").val();
    postdata.DSCPMarkValue = $("#DSCPMarkValue").val();
    postdata.P8021Value = $("#P8021Value").val();
    if (parent.g_pol_flag == 1) {
        postdata.ClassRate = $("#ClassRate").val();
    }
    if (g_customized_ty4 == 1) {
        postdata.ClassQueueEnable = getCheckbox("ClassQueueEnable");
    }
    for (var i = 1; i <= qosdata.class_type_num; i++) {
        if ($("#Type_" + i).val() == '') {
            postdata["Type" + i] = "NULL";
            postdata["Min" + i] = "NULL";
            postdata["Max" + i] = "NULL";
            postdata["ProtocolList" + i] = "NULL";
        }
        else {
            typenum++;
            postdata["Type" + i] = $("#Type_" + i).val();
            if ($("#Type_" + i).val() == "LANInterface") {
                postdata["Min" + i] = $("#laninterfaceMin" + i).val();
                postdata["Max" + i] = $("#laninterfaceMax" + i).val();
            }
            else if ($("#Type_" + i).val() == "WANInterface") {
                postdata["Min" + i] = $("#waninterfaceMax" + i).val();
                postdata["Max" + i] = $("#waninterfaceMax" + i).val();
            }
            else {
                postdata["Min" + i] = $("#Min" + i).val();
                postdata["Max" + i] = $("#Max" + i).val();
            }
            postdata["ProtocolList" + i] = $("#ProtocolList" + i).val();
        }
    }
    postdata.typenum = typenum;
    postdata.sessionid = sessionidstr;
    XHR.post("set_qos_class", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}

