var sessionidstr = "";
var gData;
var wifi_5g_enable;
var lan_ge_num;
var lan_port_num;
var lanportbindarr = new Array('dev.eth.1', 'dev.eth.2', 'dev.eth.3', 'dev.eth.4');
var wlanportbindarr = new Array('dev.wla.1', 'dev.wla.2', 'dev.wla.3', 'dev.wla.4', 'dev.wla.5', 'dev.wla.6', 'dev.wla.7', 'dev.wla.8', 'dev.wla.9', 'dev.wla.10', 'dev.wla.11', 'dev.wla.12', 'dev.wla.13', 'dev.wla.14', 'dev.wla.15', 'dev.wla.16');

var gLanPortDescribeArarry = [];
gLanPortDescribeArarry = parent.g_port_rate_array;
gLanPortDescribeArarry[1] = "iTV";

if((parent.area_code == "Anhui" && !(parent.g_cpu_type.toUpperCase().indexOf('HI') >= 0 || parent.g_linux_606 == 1)) || parent.area_code == "Shandong")
{
    gLanPortDescribeArarry[2] = "iTV";
}
else
{
    gLanPortDescribeArarry[2] = gLanPortDescribeArarry[2];
}

if (parent.gateway_type == "fttr_main") {
    if (parent.g_pol_flag == 1) {
        lanportbindarr.push('dev.eth.5');
        if (parent.g_ModelName == "AN4473-G") {
            gLanPortDescribeArarry.push("2.5GE口");
            lanportbindarr.push('dev.eth.6');
        } else if (parent.g_ModelName == "AN4473-U") {
            gLanPortDescribeArarry.push("XGE口");
            lanportbindarr.push('dev.eth.6');
        }
        gLanPortDescribeArarry.push("下联PON口");
    } else {
        lanportbindarr.push('dev.eth.5');
        gLanPortDescribeArarry.push("PON");
    }
}


$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");
    //validate and submit
    initPage();
    initValidate();

    $("input[name='vlanbind']").bind("click", function () {
        $("input[name='vlanbind']").attr("checked", false);
        $(this).attr("checked", true);
    });

});


function initPage() {
    // gDebug = false;
    if (gDebug) {
        getDataByAjax("../fake/vlanbind", fillData);
    } else {
        XHR.get("vlanbind", null, fillData);
    }

    $(".delete-vlanbind").bind("click", function () {
        var deletePort = $(this).attr("data");
        var deleteVlanPart = $(this).parents("tr").find(".vlanPartTd").text();
        deleteApply(deletePort, deleteVlanPart);
    });
}


function deleteApply(port, vlanPart) {
    var data = new Object;
    data.action = "delete";
    var portJsonObj;
    if (port.indexOf("eth") != -1) {
        var arrayIndex = parseInt(port.charAt(3));
        portJsonObj = gData.lanVlanBindList[arrayIndex];
    } else if (port.indexOf("wl0") != -1) {
        var str = port.split('.');
        var arrayIndex = parseInt(str[1]);
        portJsonObj = gData.wlanVlanBindList[arrayIndex];
    } else {
        alert("端口选择错误！");
    }

    //dataStr += "&act_oid=" + portJsonObj.oid;
    //data.inst0=" + portJsonObj.inst0;
    data.IfName = port;
    data.vlanPart = vlanPart;
    //data += "&inst1=" + portJsonObj.inst1;
    data.sessionid = sessionidstr;
    XHR.post("setVlanBind", data, reloadData);
}

function saveApply() {
    if (!$("#vlan_bind_form").valid()) {
        fiberlog("validate vlanbind error.");
        return false;
    }
    else {
        var data = buildData();
        var repeatFlag = false;
        if (data.IfName.indexOf("eth") != -1) {
            for (var i = 0; i < gData.lanVlanBindList.length; i++) {
                if (repeatFlag) {
                    break;
                }
                if (gData.lanVlanBindList[i].IfName == data.IfName) {
                    var X_CT_COM_VLAN = gData.lanVlanBindList[i].X_CT_COM_VLAN;
                    var total = X_CT_COM_VLAN == ""? data.vlanPart : (X_CT_COM_VLAN + "," + data.vlanPart);
                    if (total.length > 256) {
                        alert("同一端口绑定的VLAN数已达到上限，请重新配置！");
                        errorFlag = true;
                    }
                    var vlanList = [];
                    vlanList = X_CT_COM_VLAN.split(",");
                    vlanList.forEach(function (e) {
                        if (e == data.vlanPart) {
                            alert("同一端口不可绑定相同VLAN，请重新配置！");
                            repeatFlag = true;
                        }
                    })
                }
            }
        } else if (gData.wifi_enable == 1 && data.IfName.indexOf("wl0") != -1) {
            for (var i = 0; i < gData.wlanVlanBindList.length; i++) {
                if (repeatFlag) {
                    break;
                }
                if (gData.wlanVlanBindList[i].IfName == data.IfName) {
                    var X_CT_COM_VLAN = gData.wlanVlanBindList[i].X_CT_COM_VLAN;
                    var total = X_CT_COM_VLAN == ""? data.vlanPart : (X_CT_COM_VLAN + "," + data.vlanPart);
                    if (total.length > 256) {
                        alert("同一端口绑定的VLAN数已达到上限，请重新配置！");
                        errorFlag = true;
                    }
                    var vlanList = [];
                    vlanList = X_CT_COM_VLAN.split(",");
                    vlanList.forEach(function (e) {
                        if (e == data.vlanPart) {
                            alert("同一端口不可绑定相同VLAN，请重新配置！");
                            repeatFlag = true;
                        }
                    })
                }
            }
        }

        if (!repeatFlag) {
            showOrHideLoadingWindowFromIframe("show");
            if (gDebug) {
                postDataByAjax("../fake/post", JSON.stringify(data));
            } else {
                XHR.post("setVlanBind", data, reloadData);
            }
        } else {
            return false;
        }
    }
}

function reloadData(responseData) {
    if (responseData.success == "true") {
        fiberlog("post data success!");
        initPage();
    }
    else {
        alert("提交VLAN绑定设置参数失败！");
    }
}

function initValidate() {
    $("#vlan_bind_form").validate({
        debug: false,
        rules: {
            "data.userVlan": { required: true, range_int: [1, 4094] },
            "vlanbind": { required: true }
        },
        messages: {
            "vlanbind": "请选择一个端口"
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate vlanbind settings ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate vlanbind settings failed.....");
            return false;
        }
    });
}

function constructPortHtml() {
    var i;
    var dynamicHTML;

    //lan port
    dynamicHTML = '';
    lan_port_num = gData.lan_port_num;

    for (i = 0; i < lan_port_num; i++) {
        dynamicHTML += '<input type="radio" name="vlanbind" value="eth' + i + '">' + gLanPortDescribeArarry[i] + " ";
    }

    if (parent.gateway_type == "fttr_main") {
        if (parent.g_pol_flag == 1) {
            dynamicHTML += '<input type="radio" name="vlanbind" value="eth' + i + '">' + gLanPortDescribeArarry[i] + " ";
        } else {
            dynamicHTML += '<input type="radio" name="vlanbind" value="eth' + 4 + '">' + gLanPortDescribeArarry[4] + " ";
        }
    }
    
    $("#lan_div").html(dynamicHTML);

    //wifi port
    if (gData.wifi_enable == 0) {
        $("#wifi_div").parent().hide();
        //$("#5g_wifi_div").parent().hide();
    }
    else {
        //var index2g = 1;
        //var index5g = 1;
        //var dynamicHTML2g = '';
        //var dynamicHTML5g = '';
        var wifinum = 0;
        var dynamicWifiHTML = '';
        for (i = 0; i < 16; i++) {
            var singlewlanvlanbind = gData.wlanVlanBindList[i];
            if (eval("singlewlanvlanbind.ssid" + eval(i + 1)) == 1)//wifi 实例存在
            {
                wifinum++;
                var disablestr = '';
                //if ( (gData.wifi_obj_enable && eval("gData.wifi_obj_enable.ConfigActive" + eval(i+1)) == 0) || (eval("singlewlanvlanbind.SSIDAlias" + eval(i+1)) != "2.4G-1" && eval("singlewlanvlanbind.SSIDAlias" + eval(i+1)) != "5G-1") )
                if (gData.wifi_obj_enable && eval("gData.wifi_obj_enable.ConfigActive" + eval(i + 1)) == 0) {
                    disablestr = 'disabled';
                }
                if ((wifi_5g_enable != 0) || (wifi_5g_enable == 0 && eval("singlewlanvlanbind.SSIDAlias" + eval(i + 1)).indexOf("5G") < 0)) {
                    dynamicWifiHTML += '<input type="radio" ' + disablestr + ' name="vlanbind" value="wl0.' + i + '">SSID-' + eval(i + 1) + '(' + eval("singlewlanvlanbind.SSIDAlias" + eval(i + 1)) + ')' + " ";
                }
            }
            continue;
        }
        //$("#2g_wifi_div").html(dynamicHTML2g);

        $("#wifi_div").html(dynamicWifiHTML);
        if (wifinum <= 4) {
            document.getElementById('wifi_div2').style.height = 0 + 'px';
        }
        else if (wifinum <= 8) {
            document.getElementById('wifi_div2').style.height = 50 + 'px';
        }
        else if (wifinum <= 12) {
            document.getElementById('wifi_div2').style.height = 100 + 'px';
        }
        else {
            document.getElementById('wifi_div2').style.height = 150 + 'px';
        }
        /*
        if (gData.wifi_5g_enable == 1)
        {
            $("#5g_wifi_div").html(dynamicHTML5g);
        }
        else
        {
            $("#5g_wifi_div").parent().hide();
        }*/
    }
}


function fillData(data) {
    $("#Vlan_text").val("");
    if (data.sessionid != undefined) {
        sessionidstr = data.sessionid;
    }

    if (data.wifi_5g_enable != undefined) {
        wifi_5g_enable = data.wifi_5g_enable;
    }

    if (data.lan_ge_num != undefined) {
        lan_ge_num = data.lan_ge_num;
    }

    showOrHideLoadingWindowFromIframe("hide");
    if (data.success != 'true') {
        console.log("get vlanbind failed!");
        return false;
    }
    gData = data;
    constructPortHtml();
    if ((data.lanVlanBindList == "") || (data.lanVlanBindList == "")) {
        fiberlog("没有配置VLAN绑定设置");
    } else {
        var lanVlanBindNum = data.lanVlanBindList.length;
        $("table tbody tr").eq(0).nextAll().remove();
        var i = 0;
        for (; i < lanVlanBindNum; i++) {
            if (data.lanVlanBindList[i].X_CT_COM_Mode == '1') {
                var port = gLanPortDescribeArarry[parseInt(data.lanVlanBindList[i].IfName.substring(3))];
                fillTableByIndex(i, data.lanVlanBindList[i], port);
            }
            continue;
        }
        var wlanVlanBindNum = data.wlanVlanBindList.length;
        //var index2g = 1;
        //var index5g = 1;
        for (i = 0; i < wlanVlanBindNum; i++) {
            var portstr;
            var singlewlanvlanbind = data.wlanVlanBindList[i];
            if (eval("singlewlanvlanbind.ssid" + eval(i + 1)) == 1)//wifi 实例存在
            {
                portstr = "SSID-" + eval(i + 1);
                if (singlewlanvlanbind.X_CT_COM_Mode == '1') {
                    fillTableByIndex(i, singlewlanvlanbind, portstr);
                }
            }
            continue;
        }
        var wanConnum = data.wanConnList.length;
        var showNum = 0;
        $("#Vlan_WanConnect_select").html("");
        for (i = 0; i < wanConnum; i++) {
            var single_wan_name = data.wanConnList[i].Name;
            
            if (single_wan_name.toUpperCase().indexOf("INTERNET") >= 0
                || single_wan_name.toUpperCase().indexOf("OTHER") >= 0
                || (single_wan_name.toUpperCase().indexOf("TR069") >= 0 && parent.gateway_type == "fttr_main" && (parent.area_code == "Jiangxi" || parent.area_code == "Yunnan"))) {
                var optionStr = "<option value='" + single_wan_name + "'>";
                optionStr += single_wan_name + "</option>";
                $("#Vlan_WanConnect_select").append(optionStr);
                showNum++;
            }
        }
        if (showNum <= 0) {
            $("#vlan_bind_form").css("display", "none");
        }
    }

}


function fillTableByIndex(index, data, portstr) {
    var vlanRulesArray = data.X_CT_COM_VLAN.split(',')
    var vlanRulesNum = vlanRulesArray.length;
    var htmlStr = "";
    for (var i = 0; i < vlanRulesNum; i++) {
        htmlStr += "<tr>";
        htmlStr += "<td>" + htmlencode(portstr) + "</td>";
        htmlStr += "<td class='vlanPartTd'>" + htmlencode(vlanRulesArray[i]) + "</td>";
        var WanVlanName = getBindWanConnName(data.X_CT_COM_VLAN, vlanRulesArray[i].split("/")[1]);
        if (WanVlanName == ",") {
            WanVlanName = "";
        }
        htmlStr += "<td>" + htmlencode(WanVlanName) + "</td>";
        htmlStr += "<td><input class='delete-vlanbind input_button input_button_heightwidth_unset' type='button' value='删除' data='" + data.IfName + "'>" + "</td>";
        htmlStr += "</tr>";
    }
    $("tbody").append(htmlStr);
}


function getBindWanConnName(CUVLANStr, VlanPort) {
    var bindWanNameStr = ",";

    if (/^\d+\/(\d+|-1)/.test(CUVLANStr)) {
        var CUVlanParts = CUVLANStr.split(','), UVlan;

        for (var i = 0; i < CUVlanParts.length; i++) {
            UVlan = CUVlanParts[i].split('/')[1];
            for (var j = 0; j < gData.wanConnList.length; j++) {
                if (UVlan == gData.wanConnList[j].vlanid
                    && (/INTERNET/i.test(gData.wanConnList[j].Name) || /Other/i.test(gData.wanConnList[j].Name)
                    || (/TR069/i.test(gData.wanConnList[j].Name.toUpperCase()) && parent.gateway_type == "fttr_main" && (parent.area_code == "Jiangxi" || parent.area_code == "Yunnan")))
                    && -1 == bindWanNameStr.indexOf("," + gData.wanConnList[j].Name + ",") && UVlan == VlanPort) {
                    bindWanNameStr += gData.wanConnList[j].Name + ",";
                }
            }
        }
    }

    return bindWanNameStr.substring(1, bindWanNameStr.length - 1);
}



function buildData() {
    var wanbindport = "";

    var data = new Object();

    var bindPort = "";
    $("input[name='vlanbind']").each(function () {
        if ($(this).attr("checked") == "checked") {
            bindPort = $(this).val();
        }
    });
    var portJsonObj;
    if (bindPort.indexOf("eth") != -1) {
        var arrayIndex = parseInt(bindPort.charAt(3));

        if (arrayIndex > lan_port_num) {
            arrayIndex = lan_port_num;
        }

        portJsonObj = gData.lanVlanBindList[arrayIndex];
        wanbindport = lanportbindarr[arrayIndex];

    } else if (bindPort.indexOf("wl0") != -1) {
        var str = bindPort.split('.');
        var arrayIndex = parseInt(str[1]);
        portJsonObj = gData.wlanVlanBindList[arrayIndex];
        wanbindport = wlanportbindarr[arrayIndex];

    } else {
        alert("端口选择错误！");
    }

    //data.act_oid = portJsonObj.oid;
    /*data.inst0 = portJsonObj.inst0;
    data.inst1 = portJsonObj.inst1;*/
    data.action = "add";
    data.IfName = portJsonObj.IfName;
    if (window.parent.area_code == 'Jiangsu') {
        var wanConnum = gData.wanConnList.length;
        for (var i = 0; i < wanConnum; i++) {
            data.wan_index = "null";
            data.wan_session_index = "null";
            data.wan_iporppp = "null";
            data.laninterface = "";
            var single_wan = gData.wanConnList[i];
            var single_wan_laninterface = gData.wanConnList[i].LanInterface;
            if (single_wan_laninterface.indexOf(wanbindport) >= 0) {
                var oldLanInterface = single_wan.LanInterface;
                var newLanInterface = "";
                var wanbindportstr = wanbindport + ","
                var wanbindportstrpre = "," + wanbindport;
                if (oldLanInterface.indexOf(wanbindportstr) >= 0) {
                    newLanInterface = oldLanInterface.replace(wanbindportstr, "");
                }
                else if (oldLanInterface.indexOf(wanbindportstrpre) >= 0) {
                    newLanInterface = oldLanInterface.replace(wanbindportstrpre, "");
                }
                else if (oldLanInterface.indexOf(wanbindport) >= 0) {
                    newLanInterface = oldLanInterface.replace(wanbindport, "");
                }
                data.wan_index = single_wan.wan_index;
                data.wan_session_index = single_wan.wan_session_index;
                data.wan_iporppp = single_wan.iporppp;
                data.laninterface = newLanInterface;
                break;
            }
        }
    }

    var userVlan = $("#Vlan_text").val();
    var wanSelect = $("#Vlan_WanConnect_select").val();
    var wanConnum = gData.wanConnList.length;
    var i = 0;
    for (; i < wanConnum; i++) {
        if (gData.wanConnList[i].Name == wanSelect) {
            break;
        }
    }

    data.vlanPart = userVlan + "/" + gData.wanConnList[i].vlanid;
    data.sessionid = sessionidstr;
    return data;
}
