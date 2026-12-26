#!/bin/sh
echo Content-type: text/html
echo Cache-Control: no-cache,no-store
echo Referrer-Policy: no-referrer-when-downgrade
echo X-Download-Options: noopen
echo X-Frame-Options: SAMEORIGIN
echo X-Permitted-Cross-Domain-Policies: master-only
echo X-XSS-Protection: 1; mode=block
echo 


area=`uci -c /fhdata get sysinfo_conf.area_code.value`
LOIDRESULT=`cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.Result |grep 'value' |cut -d '=' -f 2`

if [ "$area" != "Anhui" -o "$LOIDRESULT" != "1" ]; then
    echo "<html><head>
    <meta http-equiv=\"Content-Type\" content=\"text/html; charset=utf-8\">
    </head>
    <body>
    <script language=\"javascript\" type=\"text/javascript\" src=\"../js/jquery.js\"></script>
    <script type=\"text/javascript\" language=\"javascript\">
        window.location = \"../index.html\";
    </script>
    </body>
    </html>"
    exit
fi

pppaccount=`dbus-send --system --type=method_call --print-reply --dest=com.ctc.igd1 /com/ctc/igd1/Telecom/PPPoE com.ctc.igd1.Properties.Get string:"com.ctc.igd1.PPPoE" string:"PPPoEUserName" | grep "string" | awk '{print $3}' | sed -e "s/\"//g"`

if [ "$pppaccount" == "test" ]; then
	pppaccount=""
fi

LOID=`cfg_cmd get InternetGatewayDevice.X_CT-COM_UserInfo.UserName |grep 'value' |cut -d '=' -f 2`
gatewaytime=`date`


echo "<!DOCTYPE html>
<html>
<head>
<meta name='viewport' content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no'>
<meta HTTP-EQUIV='Pragma' CONTENT='no-cache'>
<meta http-equiv='Content-Type' content='text/html' charset='utf-8'>
<style type=\"text/css\">
body {
	background-image: url();
	margin-left: 0.5cm;
	margin-top: 0.5cm;
	margin-right: 0.5cm;
	background: url(image/code.jpg) no-repeat scroll center;
	overflow: hidden;	
	background-position: center top;
}
.fontstyle {font-size: 13px}
</style>
<link type=\"text/css\" rel=\"stylesheet\" href=\"/css/h5.css\">
<script type=\"text/javascript\" src=\"/plugins/jquery.min.js\" ></script>
<script type=\"text/javascript\" src=\"/plugins/jquery.qrcode.js\"></script>
<script type=\"text/javascript\" src=\"/plugins/qrcode.js\" ></script> 
<script type=\"text/javascript\" src=\"/plugins/utf.js\" ></script>
<script type=\"text/javascript\" src=\"/plugins/md5.js\" ></script>
<script type=\"text/javascript\" src=\"/plugins/3des.js\" ></script>
<script language=\"javascript\">
	function getLocalTime(nS) { 
		var date = new Date(nS);	
		var year = date.getFullYear();
		var month = checkTime(date.getMonth()+1);
		var day = checkTime(date.getDate());
		var Time = year+''+month+''+day;
		return Time;
	}
	
	function checkTime(i)
	{
		if (i<10)
		{
			i = '0' + i;
		}
		return i;
	}
 	
	function Rapiddebug()
	{	
		var account = '$pppaccount';
		var accountenc = DES3.encrypt(account);
		var LOID = '$LOID';
		var LOIDenc = DES3.encrypt(LOID);
		var gatewaytime = '$gatewaytime';
		var Time = getLocalTime(gatewaytime);
		var token = hex_md5(account+LOID+Time); 	
		window.location = 'http://202.102.221.75:8261/AHBbService/netPush.htm?busiType=FTTH&account='+accountenc+'&loid='+LOIDenc+'&appId=998&token='+token;
	} 
 
	function onLoad()
	{	
		var account = '$pppaccount';
		var accountenc = DES3.encrypt(account);
		var LOID = '$LOID';
		var LOIDenc = DES3.encrypt(LOID);
		var gatewaytime = '$gatewaytime';
		var Time = getLocalTime(gatewaytime);
		var token = hex_md5(account+LOID+Time); 
		var shareUrl = 'http://202.102.221.75:8261/AHBbService/netPush.htm?busiType=FTTH&account='+accountenc+'&loid='+LOIDenc+'&appId=998&token='+token;
		
		jQuery('#tdcode').qrcode({
			 render    : 'canvas',                
			 text: shareUrl , 
			 width : \"200\",             
			 height : \"200\",
			 src: '/image/codelogo.png' 
		 });
	}
</script>
</head>
   <body class=\"outframe-div\" onLoad=\"onLoad()\">
   	<blockquote>
   		<br>
		<form id=\"app\" class=\"h5 margin_mid\">
			<div class=\"border_bottom letter_large2\">
				<span style='float:left;margin-left: 10px;margin-top: -1px;' id=\"code1\"></span>
				<span><b><font color=#FFFFFF>中国电信</font></b></div></span> 
			
			<div>
			<div class=\"letter_large\" style='font-size: 11px;margin-top: 20px;'>
				<font color=#E0E0E0>尊敬的电信用户，系统检测到您的宽带网络中断，请按以下提示快速修障：</font>
			</div>
			<div class=\"letter_large\" style=\"margin-top: 20px;\">
				<font color=#FFFFFF>1、如果您现在是使用手机上网，请</font><font color=#ffff33>断开WIFI连接</font><font color=#FFFFFF>，使用移动数据上网，点击下方按钮</font>
			</div>
			<div id=\"tdcode2\" onclick=\"Rapiddebug()\">
			</div>
			<div class=\"letter_large\">
			<font color=#FFFFFF>2、如果您现在是使用电脑或PAD上网，请拿出您的手机，</font><font color=#ffff33>断开WIFI连接</font><font color=#FFFFFF>，使用移动数据上网，扫描下方二维码</font>
			</div>
			<div id=\"tdcode\" name=\"tdcode\"></div>
		</form>
   	 </blockquote>
   </body>
</html>
"


