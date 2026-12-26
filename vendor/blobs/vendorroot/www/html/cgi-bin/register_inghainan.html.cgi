#!/bin/sh
echo Content-type: text/html
echo

BROADBANDUSERNAME=
CUSTOMERID=

echo "REQUEST_METHOD $REQUEST_METHOD" >> /var/a.log

. ./sqlinj.cgi
if [ "${REQUEST_METHOD}" == "POST" ]; then
	QUERY_STRING=`./getpostdata.cgi $CONTENT_LENGTH`
	[ "x$QUERY_STRING" == "x" ] && READERR=1
	[ "x$QUERY_STRING" != "x" ] && QUERY_STRING=`./urldecode.cgi $QUERY_STRING`
	echo "QUERY_STRING $QUERY_STRING" >> /var/a.log
	#sql_check "$QUERY_STRING"
	paramIndex="1"
	CGIParam=`echo "$QUERY_STRING&" | cut -d '&' -f $paramIndex`
	while [ "$CGIParam" != "" ]
	do
	par=`echo "$CGIParam" | cut -d '=' -f 1`
	val=`echo "$CGIParam" | cut -d '=' -f 2`
	if [ "$val" != "" ]; then
		case $par
			in
			"broadbandusername")
			BROADBANDUSERNAME=$val
			;;
			"customerID")
			CUSTOMERID=$val
			;;
			esac
		fi
	paramIndex=$((paramIndex+1))
	CGIParam=`echo "$QUERY_STRING&" | cut -d '&' -f $paramIndex`
	is_submit="1"
	done
fi

if [ "${REQUEST_METHOD}" == "GET" ]; then
	upstr=$(echo $QUERY_STRING | busybox tr '[a-z]' '[A-Z]') 
	gstr2=$(echo $upstr | grep "<SCRIPT>")
	gstr0=$(echo $upstr | grep "ALERT")
	if [ -n "$gstr2" ] || [ -n "$gstr0" ]; then
		exit 0
	fi
	paramIndex="1"
	CGIParam=`echo "$QUERY_STRING&" | cut -d '&' -f $paramIndex`
	echo "BROADBANDUSERNAME $BROADBANDUSERNAME QUERY_STRING $QUERY_STRING" >> /var/a.log
	while [ "$CGIParam" != "" ]; do
		par=`echo "$CGIParam" | cut -d '=' -f 1`
		val=`echo "$CGIParam" | cut -d '=' -f 2`
		echo "par $par val $val" >> /var/a.log
		if [ "$val" != "" ]; then
			case $par
				in
				"broadbandusername")
				BROADBANDUSERNAME=$val
				;;
				"customerID")
				CUSTOMERID=$val
				;;
			esac
		fi
		paramIndex=$((paramIndex+1))
		CGIParam=`echo "$QUERY_STRING&" | cut -d '&' -f $paramIndex`
	done   
fi


echo "BROADBANDUSERNAME $BROADBANDUSERNAME CUSTOMERID $CUSTOMERID" >> /var/a.log

echo "<!DOCTYPE html>
<html>
	<head>
		<title>中国电信智能网关</title>
		<meta http-equiv='Content-Type' content='text/html; charset=utf-8'/>
		<meta HTTP-EQUIV='Pragma' CONTENT='no-cache'>
		<script type=\"text/javascript\" src=\"/plugins/jquery.min.js\"></script>
		<script>
			document.write(\"<script src='..\/js\/util.js?v=\"+Math.random()+\"'><\/script>\");
			document.write(\"<script src='..\/js\/register_HN.js?v=\"+Math.random()+\"'><\/script>\");
		</script>
		<script language=\"javascript\">
			function formload()
			{
				XHR.get(\"get_factory_mode\", null, showPONMODETip);
			}
			
			function returngd()
			{
				window.location=\"../index.html\";
			}
			
			function showPONMODETip(getdata)
			{
				if(getdata.ponflag == 'GPON')
				{
					document.getElementById(\"PON_font\").innerHTML=\"<b style='font-size:15px;color:red;'><FONT size=2 colSpan=2 color=red>温馨提示：本次注册预计需要10分钟，请耐心等待。注册条件：当光信号灯灭，网络G灯闪时，可进行注册。注册成功后，需人工重启光猫。</FONT></b>\";
				}
				else
				{
					document.getElementById(\"PON_font\").innerHTML=\"<b style='font-size:15px;color:red;'><FONT size=2 colSpan=2 color=red>温馨提示：本次注册预计需要10分钟，请耐心等待。注册条件：当光信号灯灭，网络E灯闪时，可进行注册。注册成功后，需人工重启光猫。</FONT></b>\";
				}
				
				var BROADBANDUSERNAME = '$BROADBANDUSERNAME';
				var CUSTOMERID = '$CUSTOMERID';

				loid.value=BROADBANDUSERNAME;
				password.value=CUSTOMERID;

			}
		</script>
	</head>
	<body onload='formload()'>
		<div id=\"first_div\">
		<div id=\"registergd_div\" style=\"display:none\">	
		<TABLE cellSpacing=0 cellPadding=0 width=808 align=center border=0>
			<TR>
				<TD ><IMG height=137 src=\"../image/register_banner.gif\" width=808 height=500/></TD>
			</TR>
			<TR>
				<TD>
					<TABLE cellSpacing=0 cellPadding=0 align=middle width=808 border=0>
					<TR>
						<TD width=77 background=\"../image/bg.gif\" rowSpan=3></TD>
						<TD align=center width=653 height=390 background=\"../image/register_route.png\">
							<TABLE cellSpacing=0 cellPadding=0 width=96% height=15% border=0>
								<TR>
									<TD align=left style=\"float:left;padding-left: 100px;height:50px;width:400px;\" id='PON_font'></TD>
									<TD align=right><A href=\"../index.html\"><FONT size=2 color=#000000>返回登录页面</FONT></A></TD>
								</TR>
							</TABLE>
							<TABLE cellSpacing=0 cellPadding=0 width=430 border=0 height=70%>
								<TR>
									<TD align=middle colSpan=3 width=430 height=22><font size=1 style=\"font-size:13px;\">您的设备还没有设置身份认证信息,请先设置系统的loid以及password值</TD>
								</TR>
								<TR>
									<TD colSpan=2 height=2></TD>
								</TR>
								<TR>
									<TD align=middle colSpan=2 height=25>请输入申请业务时所提供的帐号。</TD>
								</TR>
								<TR>
									<TD valign=bottom align=right width=130 height=25>LOID：</TD>
									<TD valign=bottom align=left width=130><input type=\"text\" onChange=\"nocn()\" onKeyup=\"nocn()\" value='$BROADBANDUSERNAME' id=\"loid\" name=\"loid\" size=24 maxlength=24><FONT color=red>*</TD>
								</TR>
								<TR height=8>
									<TD colspan=2></TD>
								</TR>
								<TR>
									<TD valign=top align=right width=130 height=25>Password：</TD>
									<TD valign=top align=left width=130><input type=\"text\" onChange=\"nocn()\" onKeyup=\"nocn()\" value='$CUSTOMERID' id=\"password\" name=\"password\" size=24 maxlength=12></TD>
								</TR>
								<TR>
									<TD align=middle colSpan=2 height=35>
										<input type=\"button\" class=\"input_button2\" id=\"reg_button\" value=\"注册\" style=\"width:100px\"/>
										<input type=\"button\" class=\"input_button\" id=\"cancel_button\" name=\"cancel\" value=\"取消\" style=\"width:100px\"/>
									</TD>
								</TR>
								<TR>
									<TD align=center colSpan=2 width=100% height=20><font size=2>中国电信上网障碍客服热线：10000转4再转2</TD>
								</TR>
								<TR>
									<TD align=left colSpan=2 height=60></TD>
								</TR>
							</TABLE>
						</TD>
						<TD width=78 background=\"../image/bg.gif\" rowSpan=3></TD>
					</TR>
					</TABLE>
				</TD>
			</TR>
		</TABLE>
		</div>
		<div id=\"progressgd_div\" style=\"display:none\">
			<TABLE cellSpacing=0 cellPadding=0 width=808 align=center border=0>
				<TR>
					<TD width=808 height=137 valign=bottom background=\"../image/register_banner.gif\">
						<font color=#FF0000>
							<div id=\"notice\" align=center width=150></div>
						</font>
					</TD>
				</TR>
				<TR>
					<TD>
						<TABLE cellSpacing=0 cellPadding=0 align=middle width=808 border=0>
						<TR>
							<TD width=77 background=\"../image/bg.gif\" rowSpan=3></TD>
							<TD align=center width=653 height=390 background=\"../image/register_chongqin.png\">
								<TABLE cellSpacing=0 cellPadding=0 width=96% height=15% border=0>
									<TR>
									<TD align=right><A href=\"../index.html\"><FONT size=2 color=#000000>返回登录页面</FONT></A></TD>
									</TR>
								</TABLE>
								<TABLE cellSpacing=0 cellPadding=0 width=96% height=10% border=0>
									<TR>
										<TD colSpan=2 height=20></TD>
									</TR>
								</TABLE>
								<TABLE cellSpacing=0 cellPadding=0 width=380 border=0 height=70%>
									<TR>
										<TD align=center colSpan=2 height=10></TD>
									</TR>
									<TR>
										<TD colSpan=2 height=5 id=\"regis\"></TD>
									</TR>
									<TR>
										<TD align=middle colSpan=2 height=5>
											<div class=\"progressgd_container\"> 
												<div id=\"progress_bar\" style=\"width:0%;\"></div>  
											</div>
										</TD>
									</TR>
									<TR>
										<TD align=middle colSpan=2 height=10 id=\"progressgd_hint\">正在注册，请稍候...</TD>
									</TR>
									<TR>
										<TD align=center colSpan=2 width=100% height=20><font size=2>中国电信上网障碍客服热线：10000转4再转2</TD>
									</TR>
									<TR>
										<TD align=left colSpan=2 height=60></TD>
									</TR>
								</TABLE>
							</TD>
							<TD width=78 background=\"../image/bg.gif\" rowSpan=3></TD>
						</TR>
						</TABLE>
					</TD>
				</TR>
			</TABLE>
		</div>
		</div>
	</body>
</html>"
