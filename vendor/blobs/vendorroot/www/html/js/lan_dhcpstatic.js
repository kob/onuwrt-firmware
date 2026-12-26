var sessionidstr = "";
var dhcpstatic_data;
var addindex = '';
var g_lan_ipv4;
$(document).ready(function(){
	//优化滚动条，无需改动
	customScrollBar("html");
	
	initValidate();
	
	showOrHideLoadingWindowFromIframe("show");
	
	//清除自定义错误提示
	$(".main_item_error_hint_extra").each(function (i){
		$(this).html('');
	});
	
	if ( gDebug ) //调试模式读取本地数据
	{
		getDataByAjax("../fake/dhcpstatic", initPage);
	}
	else
	{
		XHR.get("get_dhcpstatic_info", null, initPage);
	}
});

function initValidate()
{
	$("#mac_filter_list_form").validate({
		debug: true,
		rules: {
		},
		errorPlacement: function(error, element) { //错误信息位置设置方法
			error.insertAfter(element.parent());
		},
		messages: {
		},
		submitHandler: function(form){//校验成功回调
			fiberlog("validate mac filter ok.....");
		},
		invalidHandler: function(form, validator) {  //校验失败回调
			fiberlog("validate mac filter failed.....");
			return false;
		}
	}); 
}


function initPage(getdata)
{
	showOrHideLoadingWindowFromIframe("hide");
	
	if ( getdata.sessionid != undefined )
	{
		sessionidstr = getdata.sessionid;
	}
	XHR.get("get_login_user", null, function(getdata){
		if ( getdata.sessionid != undefined )
		{
			sessionidstr = getdata.sessionid;
		}
	});
	
	XHR.get("get_ipv4_lan_info", null, function(getdata){
		g_lan_ipv4 = getdata.lan_ipv4;
	});
	
	if (getdata != null && getdata.dhcpstatic)
	{
		dhcpstatic_data = getdata.dhcpstatic;

		//list
		var dynamicHTML = '';
		addindex = '';

		for (var i=1; i<=dhcpstatic_data.maxnum; i++ )
		{
			var Chaddr = eval("dhcpstatic_data.Chaddr" + i);
			var Yiaddr = eval("dhcpstatic_data.Yiaddr" + i);
			var EnableText;
			if(eval("dhcpstatic_data.Enable" + i) == 1)
			{
				EnableText = "开启";
			}
			else
			{
				EnableText = "关闭";
			}
			if ( Chaddr != '' && Chaddr != undefined && Yiaddr != '' && Yiaddr != undefined )
			{
				dynamicHTML += '<tr>';
				dynamicHTML += '<td><span id="Chaddr' + i + '">' + Chaddr.toUpperCase() + '</span></td>';
				dynamicHTML += '<td><span id="Yiaddr' + i + '">' + Yiaddr + '</span></td>';
				dynamicHTML += '<td><span id="Enable' + i + '">' + EnableText + '</span></td>';
				dynamicHTML += '<td width="40%"><input type="button" class="input_button input_button_heightwidth_unset" id="delete_' + i + '" onclick="doDelete(this.id)" value="删除"></td>';
				dynamicHTML += '</tr>';
			}
			else
			{
				if ( addindex == '' )
				{
					addindex = i;
				}
			}
		}

		$("#dhcpstatic_list").html(dynamicHTML);
	}
	$("#addmac_text").val('');
	$("#addip_text").val('');
	$("#Enable").prop("checked", false);
	displayControl();
}


function doDelete(eid)
{
	var index = eid.split('_')[1];
	
	var postdata = new Object();
	postdata.action = "delete";
	postdata.index = index;
	postdata.sessionid = sessionidstr;
	XHR.post("set_dhcpstatic_info", postdata, initPage);
	showOrHideLoadingWindowFromIframe("show");
}

function doAdd()
{
	//清除自定义错误提示
	$(".main_item_error_hint_extra").each(function (i){
		$(this).html('');
	});
	
	if( ! extraValidCheck() )
	{
		alert("某些项的值无效，请重新填写");
		return;
	}
	var postdata = new Object();
	postdata.action = "add";
	postdata.Chaddr = $("#addmac_text").val().toUpperCase();
	postdata.Yiaddr = $("#addip_text").val();
	postdata.Enable = getCheckbox("Enable");
	postdata.index = addindex;
	postdata.sessionid = sessionidstr;
	XHR.post("set_dhcpstatic_info", postdata, initPage);
	showOrHideLoadingWindowFromIframe("show");
}

function extraValidCheck()
{
	var error_num = 0;
	if ( $("#addmac_text").val() == '' )
	{
		error_num ++;
		$("#addmac_text_error").html("必须填写");
	}
	else
	{
		if ( ! isValidMacAddress($("#addmac_text").val()) )
		{
			error_num ++;
			$("#addmac_text_error").html("MAC地址无效，格式为xx:xx:xx:xx:xx:xx");
		}
		for (var i=1; i<=dhcpstatic_data.maxnum; i++ )
		{
			var Chaddradd = eval("dhcpstatic_data.Chaddr" + i);

			if ( $("#addmac_text").val().toUpperCase() ==  Chaddradd )
			{
				error_num ++;
				$("#addmac_text_error").html("该MAC已存在");
			}
		}
	}
	
	if ( $("#addip_text").val() == '' )
	{
		error_num ++;
		$("#addip_text_error").html("必须填写");
	}
	else
	{
		if ( ! isValidIpAddress($("#addip_text").val()) )
		{
			error_num ++;
			$("#addip_text_error").html("IP地址无效");
		}
		else if(isGatWayIp($("#addip_text").val(),g_lan_ipv4))
		{
			error_num ++;
			$("#addip_text_error").html("IP地址不允许配置为网关地址");
		}
		else if(!isDhcpPoolRang($("#addip_text").val(),g_lan_ipv4))
		{
			error_num ++;
			$("#addip_text_error").html("IP地址不在DHCP地址池范围");
		}

		for (var i=1; i<=dhcpstatic_data.maxnum; i++ )
		{
			var Yiaddradd = eval("dhcpstatic_data.Yiaddr" + i);

			if ( $("#addip_text").val() ==  Yiaddradd )
			{
				error_num ++;
				$("#addip_text_error").html("该IP地址已存在");
			}
		}
	}
	
	if ( error_num > 0 )
	{
		return false;
	}
	return true;
}

function ip2int(ip) 
{
	var num = 0;
	ip = ip.split(".");
	num = Number(ip[0]) * 256 * 256 * 256 + Number(ip[1]) * 256 * 256 + Number(ip[2]) * 256 + Number(ip[3]);
	num = num >>> 0;
	return num;
}

function isGatWayIp(value,dhcpPool) {
	if(typeof dhcpPool !== 'undefined' && typeof dhcpPool.IPInterfaceIPAddress !== 'undefined')
	{
		return (value == dhcpPool.IPInterfaceIPAddress)? true:false;
	}
	return false;
}

function isDhcpPoolRang(value,dhcpPool){
	var start = 0;
	var end = 0;
	var cur = ip2int(value);

	if(typeof dhcpPool !== 'undefined' && typeof dhcpPool.MinAddress !== 'undefined' && typeof dhcpPool.MaxAddress !== 'undefined')
	{
		start = ip2int(dhcpPool.MinAddress);
		end = ip2int(dhcpPool.MaxAddress);
		return (cur >= start && cur <= end) ? true:false;
	}
	return true;
}

function displayControl()
{
	if ( addindex == '' )
	{
		$("#add_div").hide();
	}
	else
	{
		$("#add_div").show();
	}
}



