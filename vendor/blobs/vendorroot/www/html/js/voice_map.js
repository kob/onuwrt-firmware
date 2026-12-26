var voicedata = '';
var sessionidstr = "";
var garea_code = "";

$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    initValidate();

    showOrHideLoadingWindowFromIframe("show");

    //清除自定义错误提示
    $(".main_item_error_hint_extra").each(function (i) {
        $(this).html('');
    });

    $("input:checkbox").bind("click", function () {
        displayControl();
    });

    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/voice_map", initPage);
    }
    else {
        XHR.get("get_voice_map_info", null, initPage);
    }
});

function initValidate() {
    $("#voice_map_form").validate({
        debug: true,
        rules: {
        },
        errorPlacement: function (error, element) { //错误信息位置设置方法
            error.insertAfter(element.parent());
        },
        messages: {
        },
        submitHandler: function (form) {//校验成功回调
            fiberlog("validate mac filter ok.....");
        },
        invalidHandler: function (form, validator) {  //校验失败回调
            fiberlog("validate mac filter failed.....");
            return false;
        }
    });
}


function initPage(getdata) {
    XHR.get("get_factory_mode", null, function (getdata) {
        if (getdata.area_code != undefined) {
            garea_code = getdata.area_code;
        }
    });
    showOrHideLoadingWindowFromIframe("hide");

    if (garea_code == "Sichuan") {
        $("#DigitMap_textarea").attr("disabled", true);
    }
    else {
        $("#DigitMap_textarea").attr("disabled", false);
    }

    if (getdata != null && getdata.voice_map) {
        voicedata = getdata.voice_map;
        setCheckbox("SpecialMapEnable_checkbox", voicedata.DigitMapSpecialEnable);
        $("#SpecialMap_textarea").val(voicedata.DigitMapSpecial);
        for(var i=1; i<=voicedata.voice_port_num; i++) {
            setCheckbox("PBXMapEnable_checkbox_" + i, eval("voicedata.PBXPrefixEnable" + i));
            $("#PBXoutMap_textarea_" + i).val(eval("voicedata.PBXPrefix" + i));
            $("#PBXinMap_textarea_" + i).val(eval("voicedata.PBXDigitMap" + i));
        }
        setCheckbox("DigitMapEnable_checkbox", voicedata.DigitMapEnable);
        $("#DigitMap_textarea").val(voicedata.DigitMap);
    }
    displayControl();
}

function displayControl() {
    $(".sip_line2_item").hide();
    $(".sip_line3_item").hide();
    $(".sip_line4_item").hide();
    if (voicedata.voice_port_num > 1) {
        $(".sip_line2_item").show();
    }
    if (voicedata.voice_port_num > 2) {
        $(".sip_line3_item").show();
    }
    if (voicedata.voice_port_num > 3) {
        $(".sip_line4_item").show();
    }
}

function checkMapFields() {
    var data = new Object();
    if ($('#SpecialMapEnable_checkbox').attr('checked')) {
        if ($('#SpecialMap_textarea').val().length > "150") {
            alert('特定号码最大长度为150!');
            return false;
        }
    }
    for(var i=1; i<=voicedata.voice_port_num; i++) {
        if ($('#PBXMapEnable_checkbox_' + i).attr('checked')) {
            if ($('#PBXoutMap_textarea_' + i).val().length > "20") {
                alert('线路' + i + '外线前缀最大长度为20!');
                return false;
            }
            if ($('#PBXinMap_textarea_' + i).val().length > "20") {
                alert('线路' + i + '内线前缀最大长度为20!');
                return false;
            }
        }
    }
    if ($('#DigitMapEnable_checkbox').attr('checked')) {
        if ($('#DigitMap_textarea').val().length > 4096) {
            alert('基本数图最大长度为4096!');
            return false;
        }
    }
    return true;
}


function saveApply() {
    if (!$("#voice_map_form").valid()) {
        alert("某些项的值无效，请重新填写");
        return;
    }
    if (!checkMapFields()) {
        return;
    }
    var postdata = new Object();
    postdata.DigitMapSpecialEnable = getCheckbox("SpecialMapEnable_checkbox");
    if (postdata.DigitMapSpecialEnable == 1) {
        if (!isNullString($('#SpecialMap_textarea').val())) {
            postdata.DigitMapSpecial = $("#SpecialMap_textarea").val();
        }
        else {
            postdata.DigitMapSpecial = '';
        }
    }

    for(var i=1; i<=voicedata.voice_port_num; i++) {
        postdata["PBXPrefixEnable" + i] = getCheckbox("PBXMapEnable_checkbox_" + i);
        if (postdata["PBXPrefixEnable" + i] == 1) {
            if (!isNullString($('#PBXoutMap_textarea_' + i).val())) {
                postdata["PBXPrefix" + i] = $("#PBXoutMap_textarea_" + i).val();
            }
            else {
                postdata["PBXPrefix" + i] = '';
            }
            if (!isNullString($('#PBXinMap_textarea_' + i).val())) {
                postdata["PBXDigitMap" + i] = $("#PBXinMap_textarea_" + i).val();
            }
            else {
                postdata["PBXDigitMap" + i] = '';
            }
        }
    }

    postdata.DigitMapEnable = getCheckbox("DigitMapEnable_checkbox");

    if (postdata.DigitMapEnable == 1) {
        if (!isNullString($('#DigitMap_textarea').val())) {
            postdata.DigitMap = $("#DigitMap_textarea").val();
        }
        else {
            postdata.DigitMap = 'NULL';
        }
    }
    postdata.sessionid = sessionidstr;
    XHR.post("set_voice_map_info", postdata, initPage);
    showOrHideLoadingWindowFromIframe("show");
}


