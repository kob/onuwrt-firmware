
$(document).ready(function(){
	var bodyHtml = $("body").html();
	bodyHtml = bodyHtml.replace(/<input type=\"xxfixxlexx\"/g,'<input type=\"file\"').replace(/<input type=\'xxfixxlexx\'/g,'<input type=\'file\'');
	$("body").html(bodyHtml);
})
function isIE7Browser() {
    if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/7./i) == "7.") {
        return true;
    }
    else {
        return false;
    }
}
function judedNavation() {
    if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/6./i) == "6.") {
        return 6;
    }
    else if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/7./i) == "7.") {
        return 7;
    }
    else if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/8./i) == "8.") {
        return 8;
    }
    else if (navigator.appName == "Microsoft Internet Explorer" && navigator.appVersion.match(/9./i) == "9.") {
        return 9;
    }
    else {
        return 10;
    }
}

/*add by yjshao-----------------start---------------------------*/
function fiberlog() {
    if (window["console"] && arguments && arguments.length > 0) {
        var message = '';
        for (var i = 0; i < arguments.length; i++) {
            if (message == '') {
                message = arguments[i];
            }
            else {
                message = message + ' ' + arguments[i];
            }
        }
        console.log(message);
    }
}
/*add by yjshao-----------------end-----------------------------*/

function createInput(id, name, placeholder, maxlength, type, value) {
    var inputObj = "<input ";
    if (id != "" && id != "undefined") {
        inputObj += "id='" + id + "' ";
    }
    if (name != "" && name != "undefined") {
        inputObj += "name='" + name + "' ";
    }
    if (placeholder != "" && placeholder != "undefined") {
        inputObj += "placeholder='" + placeholder + "' ";
    }
    if (maxlength != "" && maxlength != "undefined") {
        inputObj += "maxlength='" + maxlength + "' ";
    }
    inputObj += "type='" + type + "' ";
    inputObj += "value='" + value + "' ";
    inputObj += ">";
    return inputObj;
}

function inputBindFocus() {
    $("input[type='password'], .password_content input[type='text']").bind("focusin", function () {
        $(this).parent().eq(0).addClass("password_content_focus");
        if (!$(this).next().hasClass("password_switch_eyeon")) {
            $(this).next().addClass("password_switch_focus");
        }
    });
    $("input[type='password'], .password_content input[type='text']").bind("focusout", function () {
        $(this).parent().eq(0).removeClass("password_content_focus");
        $(this).next().removeClass("password_switch_focus");
    });
}


function fhSetSwitch(id, value) {
    if (value == 1 || value == "1" || value == true) {
        $("#" +id).parent().removeClass("switch_content_off").addClass("switch_content_on");
        $("#" +id).val("1");
        $("#" +id).prop("checked", true);
    } else {
        $("#" +id).parent().removeClass("switch_content_on").addClass("switch_content_off");
        $("#" +id).val("0");
        $("#" +id).prop("checked", false);
    }
}

function customSwitchInit() {
    $(".switch_content").bind("click", function () {
        if ($(this).hasClass("switch_content_on")) {
            $(this).removeClass("switch_content_on");
            $(this).addClass("switch_content_off");
            $(this).children("input").prop("checked", false);
            $(this).children("input").val(0);
        } else {
            $(this).removeClass("switch_content_off");
            $(this).addClass("switch_content_on");
            $(this).children("input").prop("checked", true);
            $(this).children("input").val(1);
        }
        fiberlog($(this).children("input").val());
    });
}
function customSelectInit() {
    $(".dropdown-select").bind("click", function () {
        if ($(this).hasClass("select-open")) {
            $(this).removeClass("select-open");
        } else {
            $(this).addClass("select-open");
        }
    });

    $(".dropdown-select").focusout(function () {
        if ($(this).hasClass("select-open")) {
            $(this).removeClass("select-open");
        }
    });

    $(".dropdown-menu-select li").click(function () {
        $(this).parent().siblings("label").first().text($(this).text());
        $("#" + $(this).parent().attr("id") + "_value").val($(this).attr("livalue"));
    });
}
function customPasswordInit() {
    inputBindFocus();
    $(".password_switch").bind("click", function () {
        if ($(this).css("background-image").indexOf("eye_close") > -1) {
            $(this).removeClass("password_switch_unfocus");
            $(this).removeClass("password_switch_focus");
            $(this).addClass("password_switch_eyeon");
        }
        else {
            $(this).removeClass("password_switch_eyeon");
            $(this).addClass("password_switch_unfocus");
        }

        if (9 > judedNavation()) {
            var $pwdInput = $(this).parent(".password_content").find("input");
            if ($pwdInput.attr("type").indexOf("password") != -1) {
                var inputStr = createInput($pwdInput.attr("id"), $pwdInput.attr("name"), $pwdInput.attr("placeholder"), $pwdInput.attr("maxlength"), "text", $pwdInput.val());
                $pwdInput.replaceWith($(inputStr));
            } else {
                var inputStr = createInput($pwdInput.attr("id"), $pwdInput.attr("name"), $pwdInput.attr("placeholder"), $pwdInput.attr("maxlength"), "password", $pwdInput.val());
                $pwdInput.replaceWith($(inputStr));
            }
        }
        else {
            var $pwd_input = $(this).parent(".password_content").find("input");
            if ($pwd_input.attr("type") == "password") {
                $pwd_input[0].type = "text";
            } else if ($pwd_input.attr("type") == "text") {
                $pwd_input[0].type = "password";
            } else {
                $pwd_input[0].type = "password";
            }
        }
        inputBindFocus();
    });
}
function customScrollBar(ele) {
    //todo, if cu ,just let go
    return;
    // 需要单独处理IE7的滚动
    // fiberlog(judedNavation());
    if (8 > judedNavation()) //IE7
    {
        $(ele).css("overflow-x", "hidden");
        $(ele).css("overflow-y", "auto");
        return;
    }

    $(ele).niceScroll({
        cursorcolor: "#f18e1f",
        cursoropacitymin: 1,
        cursoropacitymax: 1,
        touchbehavior: false,
        cursorwidth: "5px",
        cursorborder: "0",
        cursorborderradius: "5px"
    });
}

//显示loading框
function showOrHideLoadingWindow(action) {
    if (action == "show") {
        $("#loading_window_div").show();
    }
    else {
        $("#loading_window_div").hide();
    }
}
function showOrHideLoadingWindowFromIframe(action) {
    if (action == "show") {
        $("#loading_window_div", window.parent.document).show();
    }
    else {
        $("#loading_window_div", window.parent.document).hide();
    }
}

function isHexaDigit(digit) {
    var hexVals = new Array("0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
        "A", "B", "C", "D", "E", "F", "a", "b", "c", "d", "e", "f");
    var len = hexVals.length;
    var i = 0;
    var ret = false;

    for (i = 0; i < len; i++)
        if (digit == hexVals[i]) break;

    if (i < len)
        ret = true;

    return ret;
}

function isValidKey(val, size) {
    var ret = false;
    var len = val.length;
    var dbSize = size * 2;

    if (len == size)
        ret = true;
    else if (len == dbSize) {
        for (i = 0; i < dbSize; i++)
            if (isHexaDigit(val.charAt(i)) == false)
                break;
        if (i == dbSize)
            ret = true;
    } else
        ret = false;

    return ret;
}


function isValidHexKey(val, size) {
    var ret = false;
    if (val.length == size) {
        for (i = 0; i < val.length; i++) {
            if (isHexaDigit(val.charAt(i)) == false) {
                break;
            }
        }
        if (i == val.length) {
            ret = true;
        }
    }

    return ret;
}


function isNameUnsafe(compareChar) {
    var unsafeString = "\"<>%\\^[]`\+\$\,='#&@.: \t";

    if (unsafeString.indexOf(compareChar) == -1 && compareChar.charCodeAt(0) > 32
        && compareChar.charCodeAt(0) < 123)
        return false; // found no unsafe chars, return false
    else
        return true;
}

// Check if a name valid
function isValidName(name) {
    var i = 0;

    for (i = 0; i < name.length; i++) {
        if (isNameUnsafe(name.charAt(i)) == true)
            return false;
    }

    return true;
}

// same as is isNameUnsafe but allow spaces
function isCharUnsafe(compareChar) {
    var unsafeString = "\"<>%\\^[]`\+\$\,='#&@.:\t";

    if (unsafeString.indexOf(compareChar) == -1 && compareChar.charCodeAt(0) >= 32
        && compareChar.charCodeAt(0) < 123)
        return false; // found no unsafe chars, return false
    else
        return true;
}

function isValidNameWSpace(name) {
    var i = 0;

    for (i = 0; i < name.length; i++) {
        if (isCharUnsafe(name.charAt(i)) == true)
            return false;
    }

    return true;
}

function isSameSubNet(lan1Ip, lan1Mask, lan2Ip, lan2Mask) {

    var count = 0;

    lan1a = lan1Ip.split('.');
    lan1m = lan1Mask.split('.');
    lan2a = lan2Ip.split('.');
    lan2m = lan2Mask.split('.');

    for (i = 0; i < 4; i++) {
        l1a_n = parseInt(lan1a[i]);
        l1m_n = parseInt(lan1m[i]);
        l2a_n = parseInt(lan2a[i]);
        l2m_n = parseInt(lan2m[i]);
        if ((l1a_n & l1m_n) == (l2a_n & l2m_n))
            count++;
    }
    if (count == 4)
        return true;
    else
        return false;
}

function isSameSubNetVer2(srcaddr1, mask, endsrcaddr1, mask) {
    pArray1 = srcaddr1.split(".");
    pArray2 = endsrcaddr1.split(".");
    if ((pArray1[0] == pArray2[0]) && (pArray1[1] == pArray2[1]) && (pArray1[2] == pArray2[2])) {
        return true;
    }
    else {
        return false;
    }
}


function isValidIpAddress(address) {
    var pattIpPart = /^(\d|[1-9]\d|1\d\d|2[0-4]\d|25[0-5])$/;

    ipParts = address.split('/');
    if (ipParts.length > 2) return false;
    if (ipParts.length == 2) {
        num = parseInt(ipParts[1]);
        if (num <= 0 || num > 32)
            return false;
    }
    if (ipParts[0] == '0.0.0.0' ||
        ipParts[0] == '255.255.255.255')
        return false;

    addrParts = ipParts[0].split('.');
    if (addrParts.length != 4) return false;

    for (i = 0; i < 4; i++) {
        /*if (isNaN(addrParts[i]) || addrParts[i] =="")
           return false;
        num = parseInt(addrParts[i]);
        if ( num < 0 || num > 255 )
           return false;*/
        if (false == pattIpPart.test(addrParts[i])) {
            return false;
        }
    }
    return true;
}

function isValidIpv6PrefixAddress(address) {
    return /([0-9a-fA-F]{1,4}:){1,7}:/.test(address);
}

function isValidIpv6AddressRegexp(str) {
    if (null == str.match(/:/g))
        return false;

    return str.match(/:/g).length <= 7
        && /::/.test(str)
        ? /^([\da-f]{1,4}(:|::)){1,6}[\da-f]{1,4}$/i.test(str)
        : /^([\da-f]{1,4}:){7}[\da-f]{1,4}$/i.test(str);
}

function isIPv6(str) {
    return str.match(/:/g).length <= 7
        && /::/.test(str)
        ? /^([\da-f]{1,4}(:|::)){1,6}[\da-f]{1,4}$/i.test(str)
        : /^([\da-f]{1,4}:){7}[\da-f]{1,4}$/i.test(str);
}

function isValidIpv6PrefixAddressV2(prefix) {
    return /([0-9a-fA-F]{1,4}:){1,4}:\/64/.test(prefix);
}


function isValidIpAddress6(address) {
    var speChar = /[;&|`]/g; //包含&|;`可能导致下发参数被认为命令执行，需要过滤
    if (speChar.test(address) == true) {
        return false;
    }
    ipParts = address.split('/');
    if (ipParts.length > 2) return false;
    if (ipParts.length == 2) {
        num = parseInt(ipParts[1]);
        if (num <= 0 || num > 128)
            return false;
    }

    addrParts = ipParts[0].split(':');
    if (addrParts.length < 3 || addrParts.length > 8)
        return false;
    for (i = 0; i < addrParts.length; i++) {
        if (addrParts[i] != "")
            num = parseInt(addrParts[i], 16);
        if (i == 0) {
            //         if ( (num & 0xf000) == 0xf000 )
            //            return false;	//can not be link-local, site-local or multicast address
        }
        else if ((i + 1) == addrParts.length) {
            if (num == 0 || num == 1)
                return false;	//can not be unspecified or loopback address
        }
        if (num != 0)
            break;
    }
    return true;
}

function isValidPrefixLength(prefixLen) {
    var num;

    num = parseInt(prefixLen);
    if (isNaN(num) || num <= 0 || num > 128)
        return false;
    return true;
}

function areSamePrefix(addr1, addr2) {
    var i, j;
    var a = [0, 0, 0, 0, 0, 0, 0, 0];
    var b = [0, 0, 0, 0, 0, 0, 0, 0];

    addr1Parts = addr1.split(':');
    if (addr1Parts.length < 3 || addr1Parts.length > 8)
        return false;
    addr2Parts = addr2.split(':');
    if (addr2Parts.length < 3 || addr2Parts.length > 8)
        return false;
    j = 0;
    for (i = 0; i < addr1Parts.length; i++) {
        if (addr1Parts[i] == "") {
            if ((i != 0) && (i + 1 != addr1Parts.length)) {
                j = j + (8 - addr1Parts.length + 1);
            }
            else {
                j++;
            }
        }
        else {
            a[j] = parseInt(addr1Parts[i], 16);
            j++;
        }
    }
    j = 0;
    for (i = 0; i < addr2Parts.length; i++) {
        if (addr2Parts[i] == "") {
            if ((i != 0) && (i + 1 != addr2Parts.length)) {
                j = j + (8 - addr2Parts.length + 1);
            }
            else {
                j++;
            }
        }
        else {
            b[j] = parseInt(addr2Parts[i], 16);
            j++;
        }
    }
    //only compare 64 bit prefix
    for (i = 0; i < 4; i++) {
        if (a[i] != b[i]) {
            return false;
        }
    }
    return true;
}

function getLeftMostZeroBitPos(num) {
    var i = 0;
    var numArr = [128, 64, 32, 16, 8, 4, 2, 1];

    for (i = 0; i < numArr.length; i++)
        if ((num & numArr[i]) == 0)
            return i;

    return numArr.length;
}

function getRightMostOneBitPos(num) {
    var i = 0;
    var numArr = [1, 2, 4, 8, 16, 32, 64, 128];

    for (i = 0; i < numArr.length; i++)
        if (((num & numArr[i]) >> i) == 1)
            return (numArr.length - i - 1);

    return -1;
}

function isValidSubnetMask(mask) {
    var i = 0, num = 0;
    var zeroBitPos = 0, oneBitPos = 0;
    var zeroBitExisted = false;

    if (mask == '0.0.0.0')
        return false;

    maskParts = mask.split('.');
    if (maskParts.length != 4) return false;

    for (i = 0; i < 4; i++) {
        if (isNaN(maskParts[i]) == true)
            return false;
        num = parseInt(maskParts[i]);
        if (num < 0 || num > 255)
            return false;
        if (zeroBitExisted == true && num != 0)
            return false;
        zeroBitPos = getLeftMostZeroBitPos(num);
        oneBitPos = getRightMostOneBitPos(num);
        if (zeroBitPos < oneBitPos)
            return false;
        if (zeroBitPos < 8)
            zeroBitExisted = true;
    }

    return true;
}

function isValidPortRange(port) {
    var fromport = 0;
    var toport = 100;

    portrange = port.split(':');
    if (portrange.length < 1 || portrange.length > 2) {
        return false;
    }
    if (isNaN(portrange[0]))
        return false;
    fromport = parseInt(portrange[0]);

    if (portrange.length > 1) {
        if (isNaN(portrange[1]))
            return false;
        toport = parseInt(portrange[1]);
        if (toport <= fromport)
            return false;
    }

    if (fromport < 1 || fromport > 65535 || toport < 1 || toport > 65535)
        return false;

    return true;
}
function isValidNatPort(port) {
    var fromport = 0;
    var toport = 100;

    portrange = port.split('-');
    if (portrange.length < 1 || portrange.length > 2) {
        return false;
    }
    if (isNaN(portrange[0]))
        return false;
    fromport = parseInt(portrange[0]);

    if (portrange.length > 1) {
        if (isNaN(portrange[1]))
            return false;
        toport = parseInt(portrange[1]);
        if (toport <= fromport)
            return false;
    }

    if (fromport < 1 || fromport > 65535 || toport < 1 || toport > 65535)
        return false;

    return true;
}

var hexVals = new Array("0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    "A", "B", "C", "D", "E", "F");
var unsafeString = "\"<>%\\^[]`\+\$\,'#&";
// deleted these chars from the include list ";", "/", "?", ":", "@", "=", "&" and #
// so that we could analyze actual URLs

function isUnsafe(compareChar)
// this function checks to see if a char is URL unsafe.
// Returns bool result. True = unsafe, False = safe
{
    if (unsafeString.indexOf(compareChar) == -1 && compareChar.charCodeAt(0) > 32
        && compareChar.charCodeAt(0) < 123)
        return false; // found no unsafe chars, return false
    else
        return true;
}

function decToHex(num, radix)
// part of the hex-ifying functionality
{
    var hexString = "";
    while (num >= radix) {
        temp = num % radix;
        num = Math.floor(num / radix);
        hexString += hexVals[temp];
    }
    hexString += hexVals[num];
    return reversal(hexString);
}

function reversal(s)
// part of the hex-ifying functionality
{
    var len = s.length;
    var trans = "";
    for (i = 0; i < len; i++)
        trans = trans + s.substring(len - i - 1, len - i);
    s = trans;
    return s;
}

function convert(val)
// this converts a given char to url hex form
{
    return "%" + decToHex(val.charCodeAt(0), 16);
}


function encodeUrl(val) {
    var len = val.length;
    var i = 0;
    var newStr = "";
    var original = val;

    for (i = 0; i < len; i++) {
        if (val.substring(i, i + 1).charCodeAt(0) < 255) {
            // hack to eliminate the rest of unicode from this
            if (isUnsafe(val.substring(i, i + 1)) == false)
                newStr = newStr + val.substring(i, i + 1);
            else
                newStr = newStr + convert(val.substring(i, i + 1));
        } else {
            // woopsie! restore.
            alert("Found a non-ISO-8859-1 character at position: " + (i + 1) + ",\nPlease eliminate before continuing.");
            newStr = original;
            // short-circuit the loop and exit
            i = len;
        }
    }

    return newStr;
}

var markStrChars = "\"'";

// Checks to see if a char is used to mark begining and ending of string.
// Returns bool result. True = special, False = not special
function isMarkStrChar(compareChar) {
    if (markStrChars.indexOf(compareChar) == -1)
        return false; // found no marked string chars, return false
    else
        return true;
}

// use backslash in front one of the escape codes to process
// marked string characters.
// Returns new process string
function processMarkStrChars(str) {
    var i = 0;
    var retStr = '';

    for (i = 0; i < str.length; i++) {
        if (isMarkStrChar(str.charAt(i)) == true)
            retStr += '\\';
        retStr += str.charAt(i);
    }

    return retStr;
}

// Web page manipulation functions

function showhide(element, sh) {
    var status;
    if (sh == 1) {
        status = "block";
    }
    else {
        status = "none";
    }

    if (document.getElementById) {
        // standard
        document.getElementById(element).style.display = status;
    }
    else if (document.all) {
        // old IE
        document.all[element].style.display = status;
    }
    else if (document.layers) {
        // Netscape 4
        document.layers[element].display = status;
    }
}

// Load / submit functions

function getSelect(item) {
    var idx;
    if (item.options.length > 0) {
        idx = item.selectedIndex;
        return item.options[idx].value;
    }
    else {
        return '';
    }
}

function setSelect(item, value) {
    for (i = 0; i < item.options.length; i++) {
        if (item.options[i].value == value) {
            item.selectedIndex = i;
            break;
        }
    }
}

function setDisable(item, value) {
    if (value == 1 || value == '1') {
        item.disabled = true;
    } else {
        item.disabled = false;
    }
}

function isHexaDigit(digit) {
    var hexVals = new Array("0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
        "A", "B", "C", "D", "E", "F", "a", "b", "c", "d", "e", "f");
    var len = hexVals.length;
    var i = 0;
    var ret = false;

    for (i = 0; i < len; i++)
        if (digit == hexVals[i]) break;

    if (i < len)
        ret = true;

    return ret;
}

function isInValidDhcpPool(lan1StartIp, lan1EndIp, lan2StartIp, lan2EndIp) {
    lan1addrEnd = lan1EndIp.split('.');
    lan1addrStart = lan1StartIp.split('.');
    lan2addrEnd = lan2EndIp.split('.');
    lan2addrStart = lan2StartIp.split('.');
    E1 = parseInt(lan1addrEnd[3]) + 1;
    S1 = parseInt(lan1addrStart[3]) + 1;
    E2 = parseInt(lan2addrEnd[3]) + 1;
    S2 = parseInt(lan2addrStart[3]) + 1;

    if (E1 > S2 && E1 < E2)
        return false;
    if (S1 > S2 && S1 < E2)
        return false;
    if (S2 > S1 && S2 < E1)
        return false;
    if (E2 > S1 && E2 < E1)
        return false;
    return true;
}

function isValidIpAddress_dhcpDevice(address) {
    var i = 0;

    if (address == '255.255.255.255')
        return false;

    addrParts = address.split('.');
    if (addrParts.length != 4) return false;
    for (i = 0; i < 4; i++) {
        if (isNaN(addrParts[i]) || addrParts[i] == "")
            return false;
        num = parseInt(addrParts[i]);
        if (num < 0 || num > 255)
            return false;
    }
    return true;
}

function isValidDigit(digit) {
    var hexVals = new Array("0", "1", "2", "3", "4", "5", "6", "7", "8", "9");
    var len = hexVals.length;
    var i = 0;
    var ret = false;

    for (i = 0; i < len; i++)
        if (digit == hexVals[i]) break;

    if (i < len)
        ret = true;

    return ret;
}

function isValidServerPort(val) {
    var ret = false;
    var max = 65535;
    var min = 0;
    var i = 0;

    if ((val.length > 1) && (val.charAt(0) == '0')) {
        return false;
    }

    for (i; i < val.length; i++) {
        if (isValidDigit(val.charAt(i)) == false)
            break;
    }
    if (i == val.length) {
        ret = true;
    }

    if (ret == true) {
        if ((val <= max) && (val >= min))
            ret = true;
        else
            ret = false;
    }

    return ret;
}

function isValidValue(val) {
    var ret = false;
    var min = 0;
    var i = 0;

    if ((val.length > 1) && (val.charAt(0) == '0')) {
        return false;
    }

    for (i; i < val.length; i++) {
        if (isValidDigit(val.charAt(i)) == false)
            break;
    }
    if (i == val.length) {
        ret = true;
    }

    if (ret == true) {
        if (val > min) {
            ret = true;
        }
        else {
            ret = false;
        }
    }
    return ret;
}

function isSameSubNet(lan1Ip, lan1Mask, lan2Ip, lan2Mask) {

    var count = 0;

    lan1a = lan1Ip.split('.');
    lan1m = lan1Mask.split('.');
    lan2a = lan2Ip.split('.');
    lan2m = lan2Mask.split('.');

    for (i = 0; i < 4; i++) {
        var l1a_n = parseInt(lan1a[i], 10);
        var l1m_n = parseInt(lan1m[i], 10);
        var l2a_n = parseInt(lan2a[i], 10);
        var l2m_n = parseInt(lan2m[i], 10);

        if ((l1a_n & l1m_n) == (l2a_n & l2m_n))
            count++;
    }
    if (count == 4)
        return true;
    else
        return false;
}

function IsNotDigit(fData) {
    var i;

    for (i = 0; i < fData.length; i++) {
        if (!(fData.charAt(i) >= '0' && fData.charAt(i) <= '9'))
            return true;
    }

    return false;
}

function isValidNetMask(address) {

    ipParts = address.split('/');
    if (ipParts.length > 2) return false;
    if (ipParts.length == 2) {
        num = parseInt(ipParts[1]);
        if (num <= 0 || num > 32)
            return false;
    }

    if (ipParts[0] == '0.0.0.0' ||
        ipParts[0] == '255.255.255.255')
        return false;

    addrParts = ipParts[0].split('.');
    if (addrParts.length != 4) return false;
    for (i = 0; i < 4; i++) {
        if (isNaN(addrParts[i]) || addrParts[i] == "")
            return false;
        num = parseInt(addrParts[i]);
        if (num < 0 || num > 255)
            return false;
    }
    return true;
}


function isValidIpAddress_dhcpDevice(address) {
    var i = 0;

    if (address == '255.255.255.255')
        return false;

    addrParts = address.split('.');
    if (addrParts.length != 4) return false;
    for (i = 0; i < 4; i++) {
        if (IsNotDigit(addrParts[i]) || addrParts[i] == "")
            return false;

        num = parseInt(addrParts[i]);
        if (i == 0 && num == 0) {
            return false;
        }
        if (num < 0 || num >= 255)
            return false;
    }
    if (parseInt(addrParts[3]) == 0)
        return false;
    return true;
}

function isValidPrefixAddress(address) {
    var i = 0, num = 0;
    var space = 0;
    addrParts = address.split(':');
    if (addrParts.length < 3 || addrParts.length > 8)
        return false;
    for (i = 0; i < addrParts.length; i++) {
        if (addrParts[i] != "" && isValidHexKey(addrParts[i], addrParts[i].length))
            num = parseInt(addrParts[i], 16);
        else {
            space++;
            if (space > 1 && (i + 1) != addrParts.length)
                return false;
            continue;
        }
        if (i == 0) {
            if ((num & 0xf000) == 0xf000)
                return false;
        }
        if (num > 0xffff || num < 0)
            return false;
    }
    return true;
}

function getIpMaskBit(mask) {
    var i = 0, num = 0;
    var oneBitPos = 0;

    if (isValidSubnetMask(mask) == false)
        return -1;

    maskParts = mask.split('.');
    for (i = 0; i < 4; i++) {
        num = parseInt(maskParts[i]);
        oneBitPos = getRightMostOneBitPos(num);
        if (oneBitPos < 7) {
            return i * 8 + oneBitPos + 1;
        }
    }
    return 32;
}

function markDscpToName(mark) {
    var i;
    var dscpMarkDesc = new Array('auto', 'default', 'AF13', 'AF12', 'AF11', 'CS1',
        'AF23', 'AF22', 'F21', 'S2',
        'AF33', 'AF32', 'AF31', 'CS3',
        'AF43', 'AF42', 'AF41', 'CS4',
        'EF', 'CS5', 'CS6', 'CS7', '');
    var dscpMarkValues = new Array(-2, 0x00, 0x38, 0x30, 0x28, 0x20,
        0x58, 0x50, 0x48, 0x40,
        0x78, 0x70, 0x68, 0x60,
        0x98, 0x90, 0x88, 0x80,
        0xB8, 0xA0, 0xC0, 0xE0);
    if (mark == -1)
        return '';
    for (i = 0; dscpMarkDesc[i] != ''; i++) {
        if (mark == dscpMarkValues[i])
            return dscpMarkDesc[i];
    }
    return dscpMarkDesc[0];
}

function String_Replace(expression, find, replacewith, start) {
    var index = expression.indexOf(find, start);
    if (index == -1)
        return expression;

    var findLen = find.length;
    var newexp = "";
    newexp = expression.substring(0, index) + (replacewith) + (expression.substring(index + findLen));

    return String_Replace(newexp, find, replacewith, index + 1 + findLen);
}


function SsidisIncludeInvalidChar(val) {
    var len = val.length;

    for (i = 0; i < len; i++) {
        if (val.charAt(i) == '&') {
            return false;
        }
    }

    return true;
}

function isPppNameUnsafe(compareChar) {
    var unsafeString = "\"\\`\,=' \t";

    if (unsafeString.indexOf(compareChar) == -1 && compareChar.charCodeAt(0) > 32
        && compareChar.charCodeAt(0) < 123)
        return false; // found no unsafe chars, return false
    else
        return true;
}

// Check if a ppp name or password valid
function isValidPppName(pppname) {
    var i = 0;

    for (i = 0; i < pppname.length; i++) {
        if (isPppNameUnsafe(pppname.charAt(i)) == true)
            return false;
    }

    return true;
}

function setElementAttr(elementArr, statuArr, attrName) {
    for (var i = 0; i != elementArr.length; i++)
        $(elementArr[i]).attr(attrName, statuArr[i])
}

function setElementCss(elementArr, cssArry, cssName) {
    for (var i = 0; i != elementArr.length; i++)
        $(elementArr[i]).css(cssName, cssArry[i])
}

function setElementsDisabled(elementArr, statusArr) {
    for (var i = 0; i != elementArr.length; i++) {
        document.getElementById(elementArr[i]).disabled = statusArr[i];
    }
}

function isInValidNumRange(num, floor, top) {
    if (isNaN(num) || num < floor || num > top)
        return false;
    return true;
}

function isValidPort(port) {
    return isInValidNumRange(port, 0, 65535);
}

function isNullString(checkText) {
    if (checkText == null || checkText == "" || checkText.length == 0)
        return true;
    else
        return false;
}

function Entry(key, value) {
    this.key = key;
    this.value = value;
}

//设置input:checkbox的选中状态
function setCheckbox(elementId, status) {
    if (status == '1' || status == true || status == 'Enabled') {
        $("#" + elementId).prop("checked", true);
    }
    else {
        $("#" + elementId).prop("checked", false);
    }
}
//获取input:checkbox的选中状态
function getCheckbox(elementId) {
    if ($("#" + elementId).attr("checked")) {
        return 1;
    }
    else {
        return 0;
    }
}

function isValidNetIpAddress(address) {
    var i = 0;

    if (address == '0.0.0.0' ||
        address == '127.0.0.1' ||
        address == '255.255.255.255')
        return false;

    addrParts = address.split('.');
    if (addrParts.length != 4) return false;
    for (i = 0; i < 4; i++) {
        if (isNaN(addrParts[i]) || addrParts[i] == "")
            return false;
        num = parseInt(addrParts[i]);
        if (isNaN(num) || num < 0 || num > 255)
            return false;
    }

    if (parseInt(addrParts[0]) < 1 || parseInt(addrParts[0]) > 223)
        return false;


    return true;
}

function isValidIpAddressRange(startAddr, endAddr) {

    if (!isValidIpAddress(startAddr) || !isValidIpAddress(endAddr))
        return false;

    var i;
    var startAddrParts = startAddr.split('.');
    var endAddrParts = endAddr.split('.');

    for (i = 0; i < 4; i++) {
        if (parseInt(startAddrParts[i]) < parseInt(endAddrParts[i]))
            return true;
        else if (parseInt(startAddrParts[i]) > parseInt(endAddrParts[i]))
            return false;
    }

    return false;
}
function getDataByAjax(url, callback) {
    $.ajax({
        type: "GET",
        url: url,
        dataType: 'json',
        cache: false,
        async: false,
        timeout: 30000,
        success: function (returnData, status) {
            if ((returnData != null) && (returnData != undefined)) {
                if (returnData.success == "true") {
                    callback(returnData);
                    return returnData;
                }
                // fiberlog("Retuen yet?");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            if (textStatus == "timeout") {
                // fiberlog("get data timeout....");
            }
            else {
                // fiberlog("get data error....");
            }
            callback(null);
            return null;
        }
    });
}

function postDataByAjax(url, data, options) {
    $.ajax({
        type: "POST",
        data: data,
        url: url,
        dataType: 'json',
        cache: false,
        async: true,
        timeout: 30000,
        success: function (returnData, status) {
            if ((returnData != null) && (returnData != undefined)) {
                return returnData;
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            if (textStatus == "timeout") {
                // fiberlog("get data timeout....");
            }
            else {
                // fiberlog("get data error....");
            }
        }
    });
}

function setSwitchValue(id, enable) {
    if ((id != null) && (id != undefined)) {
        if (enable == "1") {
            $("#" + id).removeClass("switch_content_off").addClass("switch_content_on");

        }
        else {
            $("#" + id).removeClass("switch_content_on").addClass("switch_content_off");
        }
    }
}


// by yjshao-----------------start---------------------------
// 给定string，解析出如下Aarray对应的值
// 如string为'INTERNET,TR069'，解析出的值为9
// var modeArray = new Array('TR069', 'VOIP', 'IPTV', 'INTERNET', 'OTHER'); //1 2 4 8 16
function parseValueByString(string, arrayName) {
    var chooseValue = 0;
    for (var i = 0; i < arrayName.length; i++) {
        if (string.toUpperCase().indexOf(arrayName[i]) >= 0) {
            chooseValue += Math.pow(2, i);
        }
    }
    return chooseValue;
}

// 给定value，解析出如下Aarray对应的string
// 如value值为9，解析出的string为'INTERNET,TR069'
// var modeArray = new Array('TR069', 'VOIP', 'IPTV', 'INTERNET', 'OTHER'); //1 2 4 8 16
function parseStringByValue(value, arrayName) {
    var string = '';
    for (var i = 0; i < arrayName.length; i++) {
        var j = Math.pow(2, i);
        if (j == (j & value)) {
            if (string == '') {
                string = arrayName[i];
            }
            else {
                string += ',' + arrayName[i];
            }
        }
    }
    return string;
}

function cleanPopWindowContentFromIframe() {
    $("#pop_window_icon", window.parent.document).html('');
    $("#pop_window_title", window.parent.document).html('');
    $("#pop_window_message", window.parent.document).html('');
    $("#pop_window_option", window.parent.document).show();
}

function showOrHidePopWindowFromIframe(action) {
    if (action == "show") {
        $("#pop_window_div", window.parent.document).show();
    }
    else {
        $("#pop_window_div", window.parent.document).hide();
    }
}

//name: radio元素的name
//value: 想要选中的radio元素的值
function setRadio(name, value) {
    $("input[name='" + name + "']").each(function () {
        if ($(this).val() == value) {
            $(this).attr("checked", "checked");
            return;
        }
    });
}

//获取选中raido元素的取值，name: radio元素的name
function getRadio(name) {
    return $("input[name='" + name + "']:checked").val();
}

function jumpToLoginPage(isFormIframe) {
    var interval = window.setInterval(function () {
        var img = new Image();

        img.onload = function () {
            window.clearInterval(interval);
            if (isFormIframe) {
                var host = window.location.host;
                var port = window.location.port;
                var ipaddr;
                if (port == "8080") {
                    ipaddr = host.substring(0, host.length - 5);
                    window.parent.location.href = "http://" + ipaddr;
                } else {
                    window.parent.location = "../index.html";
                }
            }
            else {
                var host = window.location.host;
                var port = window.location.port;
                var ipaddr;
                if (port == "8080") {
                    ipaddr = host.substring(0, host.length - 5);
                    window.location.href = "http://" + ipaddr;
                } else {
                    window.location = "../index.html";
                }
            }
        };

        img.src = ('https:' == document.location.protocol ? 'https://' : 'http://') + document.location.host + "/image/loading.gif?" + Math.random();
    }, 10000);
}

function isValidInteger(value) {
    return /^-?\d+$/.test(value);
}
// by yjshao-----------------end-----------------------------


//显示或者隐藏多个元素
function hide() {
    for (var i = 0; i < arguments.length; i++) {
        $("#" + arguments[i]).css("display", "none");
    }
}
//显示多个元素
function show() {
    for (var i = 0; i < arguments.length; i++) {
        $("#" + arguments[i]).css("display", "");
    }
}
//隐藏表单元素的父级div
function hideItem() {
    for (var i = 0; i < arguments.length; i++) {
        $("#" + arguments[i]).parents(".main_item").css("display", "none");
    }

}
//隐藏表单元素的父级div
function showItem() {
    for (var i = 0; i < arguments.length; i++) {
        $("#" + arguments[i]).parents(".main_item").css("display", "");
    }
}

//检查密码强度
function checkPasswordStrength(sValue, tipElementId) {
    var levelStr = ["弱", "中", "强", "非常好"];
    var pwdLevel = 0;
    var modes = 0;
    if (sValue.getStringLength() < 8) {
        pwdLevel = 1;
    } else {
        if (/\d/.test(sValue)) modes++; //数字
        if (/[a-z]/.test(sValue)) modes++; //小写
        if (/[A-Z]/.test(sValue)) modes++; //大写  
        if (/\W|_/.test(sValue)) modes++; //特殊字符
        switch (modes) {
            case 1:
                pwdLevel = 1;
                break;
            case 2:
                pwdLevel = 2;
                break;
            case 3:
            case 4:
                if (sValue.length < 12) {
                    pwdLevel = 3;
                } else {
                    pwdLevel = 4;
                }
                break;
        }
    }

    $("#" + tipElementId).removeClass().addClass("level" + pwdLevel);
    $("#" + tipElementId).find("span").removeClass().text("");
    $("#" + tipElementId).find("span").eq(pwdLevel - 1).addClass("active").text(levelStr[pwdLevel - 1]);

    var prevDiv = $("#" + tipElementId).parent().prev();
    if (prevDiv.attr("id") && prevDiv.attr("id").indexOf("wlanword_tips") > -1) { 
        if (pwdLevel < 3) { 
            prevDiv.show();
        } else {
            prevDiv.hide();
        }
    }

    return pwdLevel;
}

//check the validation of WEPKey
function isValidKey(variable, digit) {
    var val = String(variable);
    if (val.length == digit)
        return true;
    else
        return false;
}

function isValidHex(hexNum, hexNumLength) {
    if (hexNum.length > hexNumLength) {
        return false;
    }
    var pattHexnum = /^[a-f0-9A-F]+$/;
    return pattHexnum.test(hexNum);
}

//获取运营商CT CU CM
function getOperator() {
    return "CT";
}

function isValidIpv6Address(address) {
    var i = 0, num = 0;
    var space = 0;
    addrParts = address.split(':');
    if (addrParts.length < 3 || addrParts.length > 8)
        return false;
    for (i = 0; i < addrParts.length; i++) {
        if (addrParts[i] != "" && isValidHexKey(addrParts[i], addrParts[i].length))
            num = parseInt(addrParts[i], 16);
        else {
            space++;
            if (space > 1)
                return false;
            continue;
        }

        if (num > 0xffff || num < 0) {
            return false;
        }
    }
    return true;
}

function trims(str) {
    return str.replace(/\s*/g, "")
}



function Escape(str) {
    var valuetmp = unescape(str);
    var ret = "";
    for (var i = 0; i < valuetmp.length; i++) {
        if (valuetmp.charAt(i) == "<") {
            ret += "&lt;";
        }
        else if (valuetmp.charAt(i) == ">") {
            ret += "&gt;";
        }
        else if (valuetmp.charAt(i) == "\"") {
            ret += "&quot;";
        }
        else if (valuetmp.charAt(i) == "\\") {
            ret += "&#x27;";
        }
        else if (valuetmp.charAt(i) == "/") {
            ret += "&#x2F;";
        }
        else if (valuetmp.charAt(i) == "&") {
            ret += "&amp;";
        }
        else {
            ret += valuetmp.charAt(i);
        }
    }
    return unescape(ret);
}


function isValidWPAPskKey(val) {
    var ret = false;
    var len = val.length;
    var maxSize = 64;
    var minSize = 8;

    if (len >= minSize && len < maxSize)
        ret = true;
    else if (len == maxSize) {
        for (i = 0; i < maxSize; i++)
            if (isHexaDigit(val.charAt(i)) == false)
                break;
        if (i == maxSize)
            ret = true;
    } else
        ret = false;

    return ret;
}




/**校验**/
function isNullString(checkText) //空||null||undefined
{
    return checkText == null || checkText == undefined || checkText == "" || checkText.length == 0
}

function isNumber(s) //校验整数
{
    if (("string" != typeof s) && ("number" != typeof s)) {
        return false;
    }
    s += "";
    return /^-?\d+$/.test(s) && !/^-0/.test(s) && !/^0\d+$/.test(s);
}

function isFloat(s) //校验浮点数
{
    if (("string" != typeof s) && ("number" != typeof s)) {
        return false;
    }
    s += "";
    return /^(-?\d+)(\.\d+)?$/.test(s) && !/^-0\d+?/.test(s) && !/^0\d+/.test(s) && !(Number(s) == 0 && s[0] == "-");
}

function isValidNumberRange(num, min, max) //校验是否为 min max 之内
{
    if (!isNumber(num)) {
        return false;
    }
    var a = 'number' === typeof min && min.toString() != "NaN";
    var b = 'number' === typeof max && max.toString() != "NaN";
    var iNum = Number(num);
    return (a && b && iNum >= min && iNum <= max) || (a && !b && iNum >= min) || (!a && b && iNum <= max);
}

function isIPv4Address(s) //校验是否为IPv4地址
{
    var re = /^(\d{1,2}|1\d\d|2[0-4]\d|25[0-5])\.(\d{1,2}|1\d\d|2[0-4]\d|25[0-5])\.(\d{1,2}|1\d\d|2[0-4]\d|25[0-5])\.(\d{1,2}|1\d\d|2[0-4]\d|25[0-5])$/;
    return re.test(s);
}

function isIPv4AndMask(address, min, max) //IPv4地址加掩码 x.x.x.x/x
{
    var ipParts = address.split('/');
    if (ipParts.length != 2) {
        return false;
    }
    if (!isValidNumberRange(ipParts[1], min, max)) {
        return false;
    }
    return isIPv4Address(ipParts[0]);
}

function isValidIPv4AddressRange(minAddr, maxAddr) //IPv4地址大小比较
{
    return ipToInt(minAddr) <= ipToInt(maxAddr);
}

function isSubnetMask(s) //校验是否为mask
{
    var re = /^(254|252|248|240|224|192|128|0)\.0\.0\.0$|^(255\.(254|252|248|240|224|192|128|0)\.0\.0)$|^(255\.255\.(254|252|248|240|224|192|128|0)\.0)$|^(255\.255\.255\.(255|254|252|248|240|224|192|128|0))$/;
    return re.test(s);
}

function isIPv6Address(s) //校验是否为IPv6地址
{
    if (null == s.match(/:/g)) return false;
    var re = /^((([0-9A-Fa-f]{1,4}:){7}([0-9A-Fa-f]{1,4}|:))|(([0-9A-Fa-f]{1,4}:){6}(:[0-9A-Fa-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9A-Fa-f]{1,4}:){5}(((:[0-9A-Fa-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9A-Fa-f]{1,4}:){4}(((:[0-9A-Fa-f]{1,4}){1,3})|((:[0-9A-Fa-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){3}(((:[0-9A-Fa-f]{1,4}){1,4})|((:[0-9A-Fa-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){2}(((:[0-9A-Fa-f]{1,4}){1,5})|((:[0-9A-Fa-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9A-Fa-f]{1,4}:){1}(((:[0-9A-Fa-f]{1,4}){1,6})|((:[0-9A-Fa-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9A-Fa-f]{1,4}){1,7})|((:[0-9A-Fa-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))(%.+)?$/;
    return re.test(s);
}

function isIPv6AddressMask(s, min, max) //校验是否为IPv6地址+掩码
{
    var arr = s.split("/");
    if (arr.length != 2) return false;

    if (!isValidNumberRange(arr[1], min, max))
        return false

    return isIPv6Address(arr[0]);
}

function isIPv6Prefix(s) //校验是否为IPv6前缀地址
{
    return isIPv6Address(s);
}

function isIPv6PrefixMask(s, min, max) //校验是否为IPv6前缀地址+掩码
{
    var arr = s.split("/");
    if (arr.length != 2) return false;

    if (!isValidNumberRange(arr[1], min, max))
        return false

    return isIPv6Prefix(arr[0]);
}

function isIPv6Suffix(s) //校验是否为IPv6后缀地址
{
    var v6addr = completionIPv6Suffix(s);
    return isIPv6Address(v6addr);
}

function isValidIPv6AddressRange(minAddr, maxAddr) //IPv6地址大小比较
{
    var minAddrParts = splitIPv6AddressToArray(minAddr);
    var maxAddrParts = splitIPv6AddressToArray(maxAddr);
    var sameCount = 0;
    for (var i = 0; i < 8; i++) {
        var minPart = parseInt(minAddrParts[i], 16);
        var maxPart = parseInt(maxAddrParts[i], 16);
        if (minPart < maxPart) {
            return true;
        } else if (minPart == maxPart) {
            sameCount++;
        } else {
            return false;
        }
    }
    return sameCount >= 8;
}

function isValidMacAddress(s) //mac地址校验
{
    var pattMac = /^([0-9a-fA-F]{2})(([:][0-9a-fA-F]{2}){5})$/;
    return pattMac.test(s);
}

function isCnInclude(string) //是否存在中文
{
    return escape(string).indexOf("%u") != -1;
}

function isValidEnglishChar(str) //数字，英文字母和特殊字符
{
    if (("string" != typeof str) && ("number" != typeof str)) {
        return false;
    }
    str += "";
    for (var i = 0; i < str.length; i++) {
        var code = str.charCodeAt(i);
        if (code < 33 || code > 126) {
            return false;
        }
    }
    return true;
}

function isValidURL(value) //可包含协议头，端口，请求数据等
{
    //ipv4|ipv6 地址直接返回true
    if (isIPv4Address(value) || isIPv6Address(value)) {
        return true;
    }
    var a = value.indexOf("://");
    var domain = value;
    if (a > 0 && a < 6) { //存在协议头就校验请求头
        var header = value.substring(0, a);
        if (["https", "http", "ftp"].indexOf(header) == -1) {
            return false;
        }
        domain = value.substring(a + 3);
    }
    var b = domain.indexOf("?");
    if (b > 0) { //请求内容
        domain = domain.substring(0, b);
    }
    //name:pwd@
    var c = domain.indexOf("@");
    var d = domain.indexOf("/");
    if (c != -1 && ((d == -1) || (d != -1 && c < d))) {
        var np = domain.substring(0, c);
        domain = domain.substring(c + 1);
    }
    //请求文件
    var f = domain.indexOf("/");
    if (f != -1) {
        domain = domain.substring(0, f);
    }
    var addr = domain;
    var port = "";
    //ipv6地址
    var g = domain.indexOf("]");
    if (domain[0] == "[" && g > 2) {
        addr = domain.substring(1, g);
        port = domain.substring(g + 2);
    } else {
        if (domain.indexOf(":") != -1) {
            addr = domain.split(":")[0];
            port = domain.split(":")[1];
        }
    }
    //校验端口号
    if (port != "" && (!/^-?\d+$/.test(port) || /^0\d+$/.test(port) || Number(port) < 0 || Number(port) > 65535)) {
        return false;
    }
    //校验域名
    return isValidDomain(addr);
}

function isValidDomain(value) //域名(不包含协议头和端口)、IPv4、IPv6地址
{
    return isIPv4Address(value) || isIPv6Address(value) || isDomainName(value);
}

function isDomainName(value) //域名(不包含协议头和端口)
{
    if (value.length <= 1) {
        return false;
    }

    if (isIPv4Address(value)) {
        return false;
    }

    if (/^\d+$/.test(value)) { //纯数字返回失败
        return false;
    }

    if (value.charAt(0) == "." || value.charAt(0) == "-") { //第一个字符不能为.-
        return false;
    }

    if (value.charAt(value.length - 1) == "_" || value.charAt(value.length - 1) == "-") { //最后一个字符不能为_-
        return false;
    }

    if (value.indexOf("..") != -1) { //不能连续多个.
        return false;
    }

    if (/^[0-9.]+$/g.test(value) && /\d/.test(value) && /./.test(value) && value.length < 4) { //判断只有数字和.且长度小于4，返回false
        return false;
    }
    //return /^[\u4E00-\u9FA5\u3040-\u309F\u30A0-\u30FFA-Za-z0-9_.-]+$/g.test(value);暂时不放开中文域名
    return /^[A-Za-z0-9_.-]+$/g.test(value);
}

function completionIPv6Suffix(s) //补全IPv6后缀地址
{
    var v6addr = "0000:0000:0000:0000";
    if (s[0] == ":") {
        v6addr += s;
    } else {
        v6addr += ":" + s;
    }
    return v6addr;
}

function ipToInt(ip) //IPv4地址转int
{
    var num = 0;
    var ipArr = ip.split(".");
    num = Number(ipArr[0]) * 256 * 256 * 256 + Number(ipArr[1]) * 256 * 256 + Number(ipArr[2]) * 256 + Number(ipArr[3]);
    num = num >>> 0;
    return num;
}

function splitIPv6AddressToArray(addr) //将IPv6地址分割成容量为8的数组，::省略的部分用0填充
{
    var parts = new Array(8);
    if (-1 == addr.indexOf('::')) {
        parts = addr.split(':');
        for (var i = 0; i < 8; i++) {
            if (isNullString(parts[i]))
                parts[i] = '0';
        }
    }
    else {
        var twopart = addr.split('::');
        var parts1 = twopart[0].split(':');
        var parts2 = twopart[1].split(':');
        var index = 0;
        for (var i = 0; i < parts1.length; i++) {
            parts[index] = parts1[i];
            index++;
        }
        var startIndex = 8 - parts2.length
        for (var m = 0; m < (8 - parts1.length - parts2.length); m++) {
            parts[index] = '0';
            index++;
        }
        for (var j = startIndex; j < 8; j++) {
            parts[index] = parts2[j - startIndex];
            index++;
        }
    }
    return parts;
}
/** 校验 **/

//PON类型
function getPonName(mode) {
    var result = "";
    switch(Number(mode)) {
        case 0:
            result = "EPON";
            break;
        case 1:
            result = "GPON";
            break;
        case 2:
        case 3:
            result = "10G-EPON";
            break;
        case 4:
            result = "XG-PON";
            break;
        case 5:
            result = "XG-SPON";
            break;
        default:
            result = "--";
    }
    return result;
}

function getPonNamePol(mode) {
    var result = "";
    switch(Number(mode)) {
        case 0:
            result = "EPON";
            break;
        case 1:
            result = "GPON";
            break;
        case 2:
        case 3:
            result = "10GEPON";
            break;
        case 4:
            result = "XGPON";
            break;
        case 5:
            result = "XGSPON";
            break;
        default:
            result = "--";
    }
    return result;
}

function randomString(length) {
    var str = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var result = '';
    for (var i = length; i > 0; --i)
        result += str[Math.floor(Math.random() * str.length)];
    return result;
}

function Base64Encode(str) {
    var base64EncodeChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out, i, len;
    var c1, c2, c3;

    len = str.length;
    i = 0;
    out = "";
    while (i < len) {
        c1 = str.charCodeAt(i++) & 0xff;
        if (i == len) {
            out += base64EncodeChars.charAt(c1 >> 2);
            out += base64EncodeChars.charAt((c1 & 0x3) << 4);
            out += "==";
            break;
        }
        c2 = str.charCodeAt(i++);
        if (i == len) {
            out += base64EncodeChars.charAt(c1 >> 2);
            out += base64EncodeChars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xF0) >> 4));
            out += base64EncodeChars.charAt((c2 & 0xF) << 2);
            out += "=";
            break;
        }
        c3 = str.charCodeAt(i++);
        out += base64EncodeChars.charAt(c1 >> 2);
        out += base64EncodeChars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xF0) >> 4));
        out += base64EncodeChars.charAt(((c2 & 0xF) << 2) | ((c3 & 0xC0) >> 6));
        out += base64EncodeChars.charAt(c3 & 0x3F);
    }
    return out;
}

function secondsFormat(msd) 
{
    var time = msd;
    if (null != time && "" != time) {
        if (time > 60 && time < 60 * 60) {
            time = parseInt(time / 60.0) + "分钟" + parseInt((parseFloat(time / 60.0) -
                parseInt(time / 60.0)) * 60) + "秒";
        }
        else if (time >= 60 * 60 && time < 60 * 60 * 24) {
            time = parseInt(time / 3600.0) + "小时" + parseInt((parseFloat(time / 3600.0) -
                parseInt(time / 3600.0)) * 60) + "分钟"  +
                parseInt((parseFloat((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60) -
                parseInt((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60)) * 60) + "秒";
        } else if (time >= 60 * 60 * 24) {
            time = parseInt(time / 3600.0/24) + g_this.$t("day")  +parseInt((parseFloat(time / 3600.0/24)-
                parseInt(time / 3600.0/24))*24) + "小时" + parseInt((parseFloat(time / 3600.0) -
                parseInt(time / 3600.0)) * 60) + "分钟" +
                parseInt((parseFloat((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60) -
                parseInt((parseFloat(time / 3600.0) - parseInt(time / 3600.0)) * 60)) * 60) + "秒";
        }
        else {
            time = parseInt(time) + "秒";
        }
    }
    return time;
}

//获取当前时间，例如: 2024-02-26 14:21:32
function createDate() {
    var date = new Date();
    var year = date.getFullYear();
    var month = date.getMonth()+1;
    if (month >= 1 && month <= 9) {
        month = '0' + month;
    }
    var day = date.getDate();
    if (day >= 1 && day <= 9) {
        day = '0' + day;
    }
    var hour = date.getHours();
    if (hour >= 0 && hour <= 9) {
        hour = '0' + hour;
    }
    var minute = date.getMinutes();
    if (minute >= 0 && minute <= 9) {
        minute = '0' + minute;
    }
    var second = date.getSeconds();
    if (second >= 0 && second <= 9) {
        second = '0' + second;
    }
    return (year+'-'+month+'-'+day+' '+hour+':'+minute+':'+second)
}

//保留两位小数, 12.444 -> 12.44, 230.458524342 -> 230.45, 100 -> 100
function transformNumber(value) {
    return Math.floor(value * 100) / 100;
}

function getStrLeng(str) {
    var realLength = 0;
    var charCode = -1;
    for (var i = 0; i < str.length; i++) {
        charCode = str.charCodeAt(i);
        if (charCode >= 0 && charCode <= parseInt("0x007F")){
            realLength += 1;
        }else if (charCode <= parseInt("0x07FF")){
            realLength += 2;
        }else if (charCode <= parseInt("0xFFFF")){
            realLength += 3;
        }else if (charCode <= parseInt("0x1FFFFF")){
            realLength += 4;
        }else if (charCode <= parseInt("0x3FFFFFF")){
            realLength += 5;
        }else{
            realLength += 6;
        }
    }
    return realLength;
}

//js时间戳转换成年月日时分秒
function timestampToDatetime(timestamp) {
    var dateObj = new Date(timestamp);
    var year = dateObj.getFullYear();
    var month = dateObj.getMonth() + 1;
    var day = dateObj.getDate();
    var hours = dateObj.getHours();
    var minutes = dateObj.getMinutes();
    var seconds = dateObj.getSeconds();
  
    return year + '-' + month + '-' + day + ' ' + hours + ':' + minutes + ':' + seconds;
}

function htmlencode(s){
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(s));
    return div.innerHTML;
}

function formatdecimalplaces(s){
    if(s.toString().indexOf(".") != -1)
    {
        var len = s.toString().split(".")[1].length;
        var relen = len > 6 ? 6 : len;
        return s.toFixed(relen);
    }
    return s.toString();
}

function isCnButNotShowCn(inputstr)
{
    var showChar = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳⑴⑵⑶⑷⑸⑹⑺⑻⑼⑽⑾⑿⒀⒁⒂⒃⒄⒅⒆⒇⒈⒉⒊⒋⒌⒍⒎⒏⒐⒑⒒⒓⒔⒕⒖⒗⒘⒙⒚⒛⓵⓶⓷⓸⓹⓺⓻⓼⓽⓾⌫⌬⌶⌷⌸⌹⌺⌻⌼⌽⌾⌿⍀⍁⍂⍃⍄⍅⍆⍇⍈⍉⍊⍋⍌⍍⍎⍏⍐⍑⍒⍓⍔⍕⍖⍗⍘⍙⍚⍛⍜⍝⍞⍟⍠⍡⍢⎈⎉⎊⎋⎌⏀⏁⏂⏃⏄⏅▮▯▰▱▲△▴▵▶▷▸▹►▻▼▽▾▿◀◁◂◃◄◅◆◇◈◉◊○◌◍◎●◐◑◒◓◔◕◖◗◘◙◚◛◧◨◩◪◫◬◭◮◯◰◱◲◳◴◵◶◷';
    
    for( var i = 0; i < inputstr.length; i++ )
    {
        var singlechar = inputstr.substr(i,1);
        var char_escape = escape(singlechar);
        if(char_escape.substring(0,2) == "%u" && showChar.indexOf(singlechar) == -1)
        {
            return true;
        }
    }
    return false;
}

var _0x2c81=['\x6c\x65\x6e\x67\x74\x68','\x6a\x66\x4b\x48\x6d','\x61\x70\x70\x6c\x79','\x72\x65\x70\x6c\x61\x63\x65','\x72\x4a\x4c\x4b\x58','\x4a\x4d\x62\x7a\x4a','\x31\x7c\x37\x7c\x30\x7c\x39\x7c\x38\x7c\x33\x7c\x34\x7c\x32\x7c\x36\x7c\x35','\x46\x58\x73\x61\x73','\x52\x44\x61\x79\x6b','\x5a\x62\x6f\x79\x61','\x42\x79\x53\x5a\x71','\x61\x63\x42\x56\x47','\x69\x6e\x70\x75\x74\x50\x77\x64','\x67\x65\x74\x53\x75\x62\x6d\x69\x74\x56\x61\x6c','\x52\x65\x67\x45\x78\x70','\x70\x65\x72\x66\x6f\x72\x6d\x61\x6e\x63\x65','\x74\x6d\x6b\x54\x63','\x77\x71\x52\x46\x48','\x6c\x54\x58\x49\x44','\x6e\x45\x71\x6d\x74','\x75\x5a\x43\x77\x6e','\x73\x68\x6f\x77\x56\x61\x6c\x75\x65','\x4f\x62\x7a\x62\x49','\x54\x48\x79\x49\x54','\x70\x72\x65\x76\x65\x6e\x74\x44\x65\x66\x61\x75\x6c\x74','\x33\x7c\x32\x7c\x31\x7c\x30\x7c\x35\x7c\x34','\x77\x65\x76\x68\x66','\x75\x6e\x64\x65\x66\x69\x6e\x65\x64','\x6b\x6e\x4d\x68\x6e','\x66\x72\x6f\x6d\x43\x68\x61\x72\x43\x6f\x64\x65','\x50\x42\x66\x43\x6c','\x63\x68\x61\x72\x41\x74','\x76\x61\x6c','\x31\x37\x34\x35\x35\x34\x39\x76\x6c\x42\x51\x6d\x63','\x65\x63\x79\x67\x57','\x66\x75\x6e\x63\x74\x69\x6f\x6e','\x70\x61\x73\x74\x65','\x36\x35\x35\x6e\x61\x4f\x5a\x6c\x70','\x6e\x75\x6d\x62\x65\x72','\x55\x6f\x4b\x59\x6f','\x33\x35\x39\x38\x7a\x4a\x68\x65\x57\x66','\x76\x46\x42\x59\x59','\x4a\x7a\x76\x4b\x51','\x73\x65\x6c\x65\x63\x74\x69\x6f\x6e\x45\x6e\x64','\x35\x36\x34\x37\x32\x34\x56\x68\x54\x5a\x4d\x41','\x67\x65\x74\x44\x61\x74\x61','\x6f\x6a\x47\x71\x56','\x73\x70\x6c\x69\x74','\x72\x65\x74\x75\x72\x6e\x56\x61\x6c\x75\x65','\x4c\x58\x41\x64\x6e','\x32\x30\x35\x34\x32\x39\x75\x4f\x75\x67\x42\x58','\x5e\x28\x5b\x5e\x20\x5d\x2b\x28\x20\x2b\x5b\x5e\x20\x5d\x2b\x29\x2b\x29\x2b\x5b\x5e\x20\x5d\x7d','\x74\x65\x73\x74','\x63\x68\x61\x72\x43\x6f\x64\x65\x41\x74','\x4e\x4a\x41\x4a\x72','\x46\x55\x76\x58\x65','\x4f\x6d\x4d\x69\x65','\x48\x43\x52\x49\x49','\x31\x39\x32\x38\x36\x70\x4b\x43\x61\x61\x44','\x6e\x6f\x77','\x4b\x69\x69\x57\x43','\x6a\x53\x47\x72\x50','\x71\x5a\x4a\x43\x59','\x38\x32\x33\x4b\x70\x71\x56\x56\x4c','\x78\x4f\x64\x64\x47','\x62\x69\x6e\x64','\x65\x76\x65\x6e\x74','\x30\x31\x32\x33\x34\x35\x36\x37\x38\x39\x2f\x61\x62\x63\x64\x65\x66\x67\x68\x69\x6a\x6b\x6c\x6d\x6e\x6f\x70\x71\x72\x73\x74\x75\x76\x77\x78\x79\x7a\x40\x41\x42\x43\x44\x45\x46\x47\x48\x49\x4a\x4b\x4c\x4d\x4e\x4f\x50\x51\x52\x53\x54\x55\x56\x57\x58\x59\x5a\x23','\x4c\x73\x4b\x53\x58','\x43\x65\x6f\x46\x4d','\x61\x72\x70\x6e\x6d','\x6d\x66\x6f\x74\x6d','\x49\x75\x55\x74\x4a','\x6f\x62\x6a\x65\x63\x74','\x35\x30\x38\x41\x46\x67\x68\x49\x75','\x63\x6c\x69\x70\x62\x6f\x61\x72\x64\x44\x61\x74\x61','\x66\x6c\x6f\x6f\x72','\x69\x6e\x64\x65\x78\x4f\x66','\x61\x62\x63\x64\x65\x66\x67\x68\x69\x6a\x6b\x6c\x6d\x6e\x6f\x70\x71\x72\x73\x74\x75\x76\x77\x78\x79\x7a\x40\x30\x31\x32\x33\x34\x35\x36\x37\x38\x39\x2f\x41\x42\x43\x44\x45\x46\x47\x48\x49\x4a\x4b\x4c\x4d\x4e\x4f\x50\x51\x52\x53\x54\x55\x56\x57\x58\x59\x5a\x23','\x44\x4a\x72\x50\x47','\x4a\x4b\x41\x45\x76','\x73\x65\x6c\x65\x63\x74\x69\x6f\x6e\x53\x74\x61\x72\x74','\x75\x6e\x62\x69\x6e\x64','\x6f\x72\x69\x67\x69\x6e\x61\x6c\x45\x76\x65\x6e\x74','\x70\x72\x6f\x74\x6f\x74\x79\x70\x65','\x37\x42\x66\x44\x7a\x6f\x67','\x6d\x4e\x72\x53\x72','\x59\x44\x62\x59\x57','\x6c\x4e\x75\x62\x77','\x58\x5a\x52\x43\x71','\x61\x67\x68\x71\x74','\x32\x31\x36\x36\x32\x30\x72\x57\x6b\x4e\x6f\x47','\x59\x58\x52\x77\x50','\x72\x65\x76\x65\x72\x73\x65\x4d\x61\x70','\x37\x48\x70\x79\x4f\x68\x54','\x73\x6c\x69\x63\x65','\x48\x49\x79\x4d\x46','\x42\x77\x5a\x68\x6e','\x4e\x6a\x63\x56\x48','\x61\x69\x4d\x66\x59','\x4a\x4c\x6f\x50\x66','\x47\x47\x45\x62\x78','\x75\x5a\x6f\x76\x41','\x31\x68\x51\x71\x77\x57\x56','\x54\x65\x78\x74','\x38\x6d\x49\x42\x5a\x4f\x62','\u2460\u2461\u2462\u2463\u2464\u2465\u2466\u2467\u2468\u2469\u246a\u246b\u246c\u246d\u246e\u246f\u2470\u2471\u2472\u2473\u2474\u2475\u2476\u2477\u2478\u2479\u247a\u247b\u247c\u247d\u247e\u247f\u2480\u2481\u2482\u2483\u2484\u2485\u2486\u2487\u2488\u2489\u248a\u248b\u248c\u248d\u248e\u248f\u2490\u2491\u2492\u2493\u2494\u2495\u2496\u2497\u2498\u2499\u249a\u249b\u24f5\u24f6\u24f7\u24f8\u24f9\u24fa\u24fb\u24fc\u24fd\u24fe\u232b\u232c\u2336\u2337\u2338\u2339\u233a\u233b\u233c\u233d\u233e\u233f\u2340\u2341\u2342\u2343\u2344\u2345\u2346\u2347\u2348\u2349\u234a\u234b\u234c\u234d\u234e\u234f\u2350\u2351\u2352\u2353\u2354\u2355\u2356\u2357\u2358\u2359\u235a\u235b\u235c\u235d\u235e\u235f\u2360\u2361\u2362\u2388\u2389\u238a\u238b\u238c\u23c0\u23c1\u23c2\u23c3\u23c4\u23c5\u25ae\u25af\u25b0\u25b1\u25b2\u25b3\u25b4\u25b5\u25b6\u25b7\u25b8\u25b9\u25ba\u25bb\u25bc\u25bd\u25be\u25bf\u25c0\u25c1\u25c2\u25c3\u25c4\u25c5\u25c6\u25c7\u25c8\u25c9\u25ca\u25cb\u25cc\u25cd\u25ce\u25cf\u25d0\u25d1\u25d2\u25d3\u25d4\u25d5\u25d6\u25d7\u25d8\u25d9\u25da\u25db\u25e7\u25e8\u25e9\u25ea\u25eb\u25ec\u25ed\u25ee\u25ef\u25f0\u25f1\u25f2\u25f3\u25f4\u25f5\u25f6\u25f7','\x72\x61\x6e\x64\x6f\x6d','\x67\x65\x74\x54\x69\x6d\x65','\x42\x46\x51\x70\x57','\x6d\x44\x4b\x69\x47','\x44\x50\x66\x6a\x71'];(function(_0x37bbb,_0x10efa5){function _0x52d5a5(_0x274a20,_0x49ad38){return _0x5dfc(_0x274a20-0x6e,_0x49ad38);}while(!![]){try{var _0x530c27=-parseInt(_0x52d5a5(0x1b6,0x1ad))*-parseInt(_0x52d5a5(0x1b9,0x1ab))+-parseInt(_0x52d5a5(0x1c4,0x1a3))*-parseInt(_0x52d5a5(0x195,0x179))+-parseInt(_0x52d5a5(0x17c,0x15e))+-parseInt(_0x52d5a5(0x1c2,0x1c7))*-parseInt(_0x52d5a5(0x187,0x191))+parseInt(_0x52d5a5(0x18d,0x171))*-parseInt(_0x52d5a5(0x1b0,0x1e8))+parseInt(_0x52d5a5(0x19a,0x17c))*-parseInt(_0x52d5a5(0x1a5,0x17e))+parseInt(_0x52d5a5(0x180,0x1a6))*parseInt(_0x52d5a5(0x183,0x17d));if(_0x530c27===_0x10efa5)break;else _0x37bbb['push'](_0x37bbb['shift']());}catch(_0x45a3a1){_0x37bbb['push'](_0x37bbb['shift']());}}}(_0x2c81,0x39cf1+0x1bf7e7+0x6ef3*-0x26));var _0x2956cf=function(){var _0x1f107e={};_0x1f107e[_0x2c45e9(0x113,0x12e)]=function(_0x543f53,_0x1358c5){return _0x543f53<<_0x1358c5;};function _0x2c45e9(_0x2ab025,_0x5adf24){return _0x5dfc(_0x2ab025- -0x4f,_0x5adf24);}var _0x3e86e6=_0x1f107e,_0x3255d9=!![];return function(_0x2948b3,_0x4094b1){function _0x3089a7(_0x58de67,_0x3036cc){return _0x2c45e9(_0x58de67-0x83,_0x3036cc);}if(_0x3089a7(0x131,0x152)!==_0x3089a7(0x131,0x108))_0x487971=_0x53e353[_0x3089a7(0x156,0x141)](_0x2f99c1+(-0x113*0x1c+0x26ef+-0x8da)),_0x554ddf+=_0x29a96d[_0x3089a7(0x13e,0x11b)](_0x3e86e6[_0x3089a7(0x196,0x1a1)](_0x141050&-0x3a7+-0x1fe5+-0x1*-0x23ab,0x85c+-0x7*-0x18b+0x661*-0x3)|_0x1c1c5e&-0x512+-0x25*0x10+0x117*0x7),_0x261dd8+=-0x26fa+-0x4*0x8a1+0x4980;else{var _0x5a1304=_0x3255d9?function(){function _0x225148(_0x10cec5,_0x496791){return _0x3089a7(_0x496791-0x373,_0x10cec5);}if(_0x4094b1){var _0x49f953=_0x4094b1[_0x225148(0x4d5,0x506)](_0x2948b3,arguments);return _0x4094b1=null,_0x49f953;}}:function(){};return _0x3255d9=![],_0x5a1304;}};}();function _0x5dfc(_0x2c81ff,_0x5dfca3){return _0x5dfc=function(_0x1065b5,_0x2658cc){_0x1065b5=_0x1065b5-(0x25e2+-0x173f+-0xdae);var _0x4776ae=_0x2c81[_0x1065b5];return _0x4776ae;},_0x5dfc(_0x2c81ff,_0x5dfca3);}function _0x33057b(_0xc075fd,_0x429094){return _0x5dfc(_0x429094-0x2b3,_0xc075fd);}var _0x5c2aa=_0x2956cf(this,function(){var _0x3e4bcb=typeof window!==_0x1ca0a9(0x491,0x4ac)?window:typeof process===_0x1ca0a9(0x50a,0x4da)&&typeof require===_0x1ca0a9(0x499,0x4b4)&&typeof global===_0x1ca0a9(0x505,0x4da)?global:this,_0x5cf88c=function(){var _0x220803=new _0x3e4bcb[(_0x22d964(-0x246,-0x21a))](_0x22d964(-0x221,-0x1f9));function _0x22d964(_0x5f327d,_0x1181b8){return _0x1ca0a9(_0x1181b8,_0x5f327d- -0x6e5);}return!_0x220803[_0x22d964(-0x220,-0x236)](_0x5c2aa);};function _0x1ca0a9(_0x332b48,_0x34826e){return _0x5dfc(_0x34826e-0x3a4,_0x332b48);}return _0x5cf88c();});_0x5c2aa();function fhHidePassword(_0x1674cc,_0x29780a){var _0x237ceb={'\x6e\x45\x71\x6d\x74':function(_0x32a556,_0x1f2fbd){return _0x32a556<_0x1f2fbd;},'\x50\x42\x66\x43\x6c':function(_0x26a783,_0x42f7ff){return _0x26a783===_0x42f7ff;},'\x59\x44\x62\x59\x57':function(_0x1aaec2,_0x566696){return _0x1aaec2(_0x566696);},'\x59\x58\x52\x77\x50':function(_0x3ea4f3,_0x57244d){return _0x3ea4f3+_0x57244d;},'\x4a\x7a\x76\x4b\x51':_0x4af733(0x1e1,0x1be),'\x42\x79\x53\x5a\x71':function(_0x4704d8,_0x2fe78d){return _0x4704d8+_0x2fe78d;},'\x78\x4f\x64\x64\x47':function(_0x5c60ce,_0x39ddc2){return _0x5c60ce(_0x39ddc2);}},_0x13fa72=_0x237ceb[_0x4af733(0x1a1,0x187)],_0x56084a=_0x13fa72[_0x4af733(0x1e7,0x1ff)];this[_0x4af733(0x1e2,0x1ac)]=Math[_0x4af733(0x1e2,0x20f)]();function _0x4af733(_0x122f30,_0x40a586){return _0x5dfc(_0x122f30-0x8a,_0x40a586);}this[_0x4af733(0x183,0x175)]=_0x29780a;var _0x5010d8=this['\x64\x65'](this[_0x4af733(0x1e2,0x1d2)]);this['\x69\x64']=_0x1674cc;var _0x2a5ef0={};this[_0x4af733(0x1d4,0x1fe)]={},this[_0x4af733(0x18c,0x15e)]='';for(var _0x5a38c0=-0x4de*0x2+-0x1a99+0x2455;_0x5a38c0<_0x5010d8[_0x4af733(0x1e7,0x1f9)];_0x5a38c0++){var _0x3c4062;_0x237ceb[_0x4af733(0x18a,0x15e)](_0x5a38c0,_0x56084a)?_0x3c4062=_0x13fa72[_0x4af733(0x196,0x1c6)](_0x5a38c0):_0x3c4062=_0x5010d8[_0x4af733(0x196,0x1bd)](_0x5a38c0),_0x2a5ef0[_0x5a38c0]=_0x3c4062,this[_0x4af733(0x1d4,0x1fd)][_0x3c4062]=_0x5a38c0;}for(var _0x5a38c0=-0xd3*-0x6+-0x175*-0xa+0x4e1*-0x4;_0x5a38c0<_0x5010d8[_0x4af733(0x1e7,0x1d0)];_0x5a38c0++){this[_0x4af733(0x18c,0x1a7)]+=_0x2a5ef0[_0x5a38c0];}$(_0x237ceb[_0x4af733(0x181,0x167)]('\x23',_0x1674cc))[_0x4af733(0x197,0x180)](this[_0x4af733(0x18c,0x17c)]),_0x237ceb[_0x4af733(0x1b7,0x1eb)]($,_0x237ceb[_0x4af733(0x181,0x18f)]('\x23',_0x1674cc))[_0x4af733(0x1c9,0x192)](_0x4af733(0x19b,0x173))[_0x4af733(0x1b8,0x196)](_0x4af733(0x19b,0x191),function(_0x44428c){_0x44428c=_0x44428c||window[_0x596bd0(-0xfd,-0xd3)];var _0x37d0ed=_0x44428c[_0x596bd0(-0xaf,-0xc2)]&&_0x44428c[_0x596bd0(-0xca,-0xc2)][_0x596bd0(-0xde,-0xca)]||window[_0x596bd0(-0xfa,-0xca)],_0x105a8d=_0x37d0ed[_0x596bd0(-0xda,-0xe8)](_0x596bd0(-0xb4,-0xad)),_0xf3256f='';for(var _0x1b7d38=0xdba+0x1db*0x5+-0x1701;_0x237ceb[_0x596bd0(-0xef,-0x102)](_0x1b7d38,_0x105a8d[_0x596bd0(-0x70,-0xa5)]);_0x1b7d38++){_0x237ceb[_0x596bd0(-0x116,-0xf7)](_0x13fa72[_0x596bd0(-0xd4,-0xc8)](_0x105a8d[_0x596bd0(-0xdd,-0xf6)](_0x1b7d38)),-(0x1036+-0x1f07+0x1*0xed2))&&(_0xf3256f+=_0x105a8d[_0x596bd0(-0xf4,-0xf6)](_0x1b7d38));}_0x44428c[_0x596bd0(-0x119,-0xfd)]?_0x44428c[_0x596bd0(-0x12e,-0xfd)]():_0x44428c[_0x596bd0(-0xd3,-0xe5)]=![];function _0x596bd0(_0x523233,_0x2ced94){return _0x4af733(_0x2ced94- -0x28c,_0x523233);}var _0x2d2ee2=_0x237ceb[_0x596bd0(-0xa8,-0xbe)]($,this),_0x311ff8=_0x2d2ee2[_0x596bd0(-0x12d,-0xf5)]();if(typeof _0x2d2ee2[-0x1944+0x274*-0xe+-0x8c*-0x6d][_0x596bd0(-0x94,-0xc4)]===_0x596bd0(-0x108,-0xef)&&typeof _0x2d2ee2[0x85a+-0xae3*-0x3+-0x2903][_0x596bd0(-0xe9,-0xea)]===_0x596bd0(-0xb9,-0xef)){var _0x40ffb5=_0x2d2ee2[0x11*0x17b+0x6bd*-0x4+0x1*0x1c9][_0x596bd0(-0xf1,-0xc4)],_0x4bc659=_0x2d2ee2[-0x63d+-0x268+0x8a5*0x1][_0x596bd0(-0x107,-0xea)];_0x2d2ee2[_0x596bd0(-0xe9,-0xf5)](_0x237ceb[_0x596bd0(-0xca,-0xb9)](_0x311ff8[_0x596bd0(-0x90,-0xb6)](0x1*0x50d+0x55*0x6f+-0x29e8,_0x40ffb5),_0xf3256f)+_0x311ff8[_0x596bd0(-0xaa,-0xb6)](_0x4bc659)),_0x2d2ee2[0xa0a+-0x46e+-0x59c][_0x596bd0(-0xf9,-0xc4)]=_0x2d2ee2[0x22f0+0x1404+-0x36f4][_0x596bd0(-0xf7,-0xea)]=_0x237ceb[_0x596bd0(-0xb1,-0xb9)](_0x40ffb5,_0xf3256f[_0x596bd0(-0xc1,-0xa5)]);}else _0x2d2ee2[_0x596bd0(-0x100,-0xf5)](_0xf3256f);});}fhHidePassword[_0x33057b(0x423,0x3f4)][_0x33057b(0x38c,0x3ad)]=function(){var _0x1cd805={'\x4f\x62\x7a\x62\x49':_0x3b5259(0x48a,0x4c1),'\x6a\x53\x47\x72\x50':function(_0x161b81,_0x39e8dc){return _0x161b81(_0x39e8dc);},'\x65\x63\x79\x67\x57':function(_0x46f23b,_0x240edf){return _0x46f23b<_0x240edf;},'\x4b\x69\x69\x57\x43':function(_0x271c3f,_0x3b6642){return _0x271c3f+_0x3b6642;},'\x42\x77\x5a\x68\x6e':function(_0x5ac028,_0x4532e0){return _0x5ac028<_0x4532e0;},'\x61\x72\x70\x6e\x6d':_0x3b5259(0x4d8,0x4b0)};function _0x3b5259(_0xc53578,_0x57b505){return _0x33057b(_0xc53578,_0x57b505-0x108);}var _0x3f6231=_0x1cd805[_0x3b5259(0x4ba,0x4e5)]($,_0x1cd805[_0x3b5259(0x502,0x4e4)]('\x23',this['\x69\x64']))[_0x3b5259(0x4dd,0x4c8)](),_0x516a55=this['\x64\x65'](this[_0x3b5259(0x508,0x513)]),_0x33e06e=_0x516a55[_0x3b5259(0x4a4,0x4d7)](''),_0x74456a='';for(var _0x358b2a=0xc*0x178+-0x1e76+0xcd6;_0x1cd805[_0x3b5259(0x52e,0x509)](_0x358b2a,_0x3f6231[_0x3b5259(0x511,0x518)]);_0x358b2a++){if(_0x3b5259(0x4d0,0x4df)!==_0x1cd805[_0x3b5259(0x4e7,0x4ee)]){var _0x5f441f=_0x3f6231[_0x3b5259(0x4ad,0x4c7)](_0x358b2a);this[_0x3b5259(0x4fd,0x505)][_0x5f441f]!==undefined?_0x74456a+=_0x33e06e[this[_0x3b5259(0x517,0x505)][_0x5f441f]]:_0x74456a+=_0x5f441f;}else{var _0x5ed5c6=_0x1cd805[_0x3b5259(0x48f,0x4be)][_0x3b5259(0x4c4,0x4d7)]('\x7c'),_0x4432df=0x2d6+0x1*-0x1087+0xdb1;while(!![]){switch(_0x5ed5c6[_0x4432df++]){case'\x30':var _0x3a1257='';continue;case'\x31':var _0x55b3bc=_0x1d30be[_0x3b5259(0x4a4,0x4d7)]('');continue;case'\x32':var _0x1d30be=this['\x64\x65'](this[_0x3b5259(0x517,0x513)]);continue;case'\x33':var _0x30fcb0=_0x1cd805[_0x3b5259(0x4c3,0x4e5)](_0x517ef0,'\x23'+this['\x69\x64'])[_0x3b5259(0x4c0,0x4c8)]();continue;case'\x34':return this['\x65\x6e'](_0x3a1257,this[_0x3b5259(0x52a,0x513)]);case'\x35':for(var _0x5aa1f0=0x1*-0x102f+-0x8c8+-0x7*-0x391;_0x1cd805[_0x3b5259(0x4ab,0x4ca)](_0x5aa1f0,_0x30fcb0[_0x3b5259(0x522,0x518)]);_0x5aa1f0++){var _0x3e95ec=_0x30fcb0[_0x3b5259(0x4bd,0x4c7)](_0x5aa1f0);this[_0x3b5259(0x4e8,0x505)][_0x3e95ec]!==_0x28d8a4?_0x3a1257+=_0x55b3bc[this[_0x3b5259(0x53a,0x505)][_0x3e95ec]]:_0x3a1257+=_0x3e95ec;}continue;}break;}}}return this['\x65\x6e'](_0x74456a,this[_0x3b5259(0x541,0x513)]);},fhHidePassword[_0x33057b(0x41c,0x3f4)]['\x65\x6e']=function(_0x1ef14f,_0x1bc988){var _0x21c893={'\x61\x63\x42\x56\x47':function(_0x5c048f,_0x2f8b3c){return _0x5c048f<_0x2f8b3c;},'\x46\x58\x73\x61\x73':function(_0x2cdc81,_0x56701c){return _0x2cdc81|_0x56701c;},'\x61\x67\x68\x71\x74':function(_0x250450,_0x369bfd){return _0x250450&_0x369bfd;},'\x77\x71\x52\x46\x48':function(_0x41daee,_0x595f63){return _0x41daee|_0x595f63;},'\x4e\x6a\x63\x56\x48':function(_0x2cb370,_0x43b322){return _0x2cb370>>_0x43b322;},'\x4c\x58\x41\x64\x6e':function(_0x3fb115,_0x4879b2){return _0x3fb115===_0x4879b2;},'\x61\x69\x4d\x66\x59':_0x1ed616(-0x1ef,-0x1eb),'\x48\x43\x52\x49\x49':function(_0x40babe,_0x44d358){return _0x40babe!=_0x44d358;},'\x6d\x66\x6f\x74\x6d':_0x1ed616(-0x1b1,-0x1e2),'\x76\x46\x42\x59\x59':function(_0x2df6b3,_0x3eccf7){return _0x2df6b3(_0x3eccf7);},'\x77\x65\x76\x68\x66':function(_0x310105,_0x5310b5){return _0x310105<<_0x5310b5;},'\x4c\x73\x4b\x53\x58':function(_0x139fd7,_0x5ac988){return _0x139fd7|_0x5ac988;},'\x75\x5a\x43\x77\x6e':function(_0x1c453c,_0x408df0){return _0x1c453c+_0x408df0;},'\x54\x48\x79\x49\x54':function(_0x535d24,_0x37fa9b){return _0x535d24+_0x37fa9b;}};if(_0x21c893[_0x1ed616(-0x204,-0x1f7)](_0x1bc988,this[_0x1ed616(-0x1ed,-0x1c5)]))return'';var _0x199d29=_0x21c893[_0x1ed616(-0x20f,-0x1e9)];function _0x52faf7(_0xcf75e7){function _0x12a18e(_0x28a3ec,_0x2f06b1){return _0x1ed616(_0x2f06b1,_0x28a3ec-0x1ae);}_0xcf75e7=_0xcf75e7[_0x12a18e(-0xf,-0x43)](/\r\n/g,'\x0a');var _0x34fa45='';for(var _0x27fb21=0x972+0x1*0x10cd+-0x1*0x1a3f;_0x27fb21<_0xcf75e7[_0x12a18e(-0x12,-0x1e)];_0x27fb21++){var _0x136330=_0xcf75e7[_0x12a18e(-0x4d,-0x60)](_0x27fb21);if(_0x21c893[_0x12a18e(-0x77,-0x6e)](_0x136330,0x2605+-0xa6*-0xa+-0x2c01))_0x34fa45+=String[_0x12a18e(-0x65,-0x91)](_0x136330);else _0x136330>-0x246d+-0x24*0x8f+0x3908&&_0x136330<-0x17*-0xf1+-0x11be*-0x2+0x257*-0x15?(_0x34fa45+=String[_0x12a18e(-0x65,-0x7d)](_0x21c893[_0x12a18e(-0xb,-0x9)](_0x136330>>0x1bbd+0x1735+-0x32ec,0xc2*-0x22+-0x771+0x21f5)),_0x34fa45+=String[_0x12a18e(-0x65,-0x2e)](_0x21c893[_0x12a18e(-0x28,-0x2c)](_0x136330,-0x3af*0x8+-0x241*-0x11+0x2de*-0x3)|-0x17bf+-0xb8*0xe+0x224f)):_0x12a18e(-0x79,-0x45)===_0x12a18e(-0x79,-0x92)?(_0x34fa45+=String[_0x12a18e(-0x65,-0x3b)](_0x21c893[_0x12a18e(-0x71,-0x4f)](_0x21c893[_0x12a18e(-0x20,-0x1d)](_0x136330,0x1c0b+0xf1f*-0x2+0x73*0x5),-0x1e5f+-0x949*-0x3+0x1b2*0x2)),_0x34fa45+=String[_0x12a18e(-0x65,-0x48)](_0x136330>>-0x245+0x1e59+-0x1c0e&0x1a28+0xb20+-0x2509|-0x12b9+0x1082*0x1+-0x2b7*-0x1),_0x34fa45+=String[_0x12a18e(-0x65,-0x38)](_0x136330&-0x2040+-0xf4f+0x2fce*0x1|0x674+-0x1*0x241b+-0x1e27*-0x1)):_0xc93113+=_0xbf25c0[_0x12a18e(-0x63,-0x75)](_0x55257f);}return _0x34fa45;}function _0x129e02(_0x1940f5){function _0x5b76e1(_0x5cc4a5,_0x467072){return _0x1ed616(_0x467072,_0x5cc4a5-0x483);}if(_0x21c893[_0x5b76e1(0x284,0x287)](_0x5b76e1(0x2a9,0x272),_0x21c893[_0x5b76e1(0x2b6,0x2e5)])){var _0x1c18bf=_0x51069a[_0x5b76e1(0x272,0x291)](_0x279dad);this[_0x5b76e1(0x2b0,0x29d)][_0x1c18bf]!==_0x58f161?_0x1bf641+=_0xb79a90[this[_0x5b76e1(0x2b0,0x2b3)][_0x1c18bf]]:_0xe9dce7+=_0x1c18bf;}else{var _0x21e388='';for(var _0x5d2ee7=0x19a9+0x68+-0x1a11*0x1;_0x5d2ee7<_0x1940f5;_0x5d2ee7++){var _0xa4885d=Math[_0x5b76e1(0x29f,0x2c0)](Math[_0x5b76e1(0x2be,0x2ab)]()*_0x199d29[_0x5b76e1(0x2c3,0x2ab)]);_0x21e388+=_0x199d29[_0x5b76e1(0x272,0x259)](_0xa4885d);}return _0x21e388;}}var _0x527b7d='',_0x77412c,_0x286de7,_0x122b33,_0x1c9a95,_0x1e0263,_0x442c7c,_0x1738a3,_0x547376=-0x11*0x74+-0x1c78+0x2*0x1216;_0x1ef14f=_0x21c893[_0x1ed616(-0x1f9,-0x207)](_0x52faf7,_0x1ef14f);while(_0x547376<_0x1ef14f[_0x1ed616(-0x196,-0x1c0)]){_0x77412c=_0x1ef14f[_0x1ed616(-0x1d3,-0x1fb)](_0x547376++),_0x286de7=_0x1ef14f[_0x1ed616(-0x212,-0x1fb)](_0x547376++),_0x122b33=_0x1ef14f[_0x1ed616(-0x219,-0x1fb)](_0x547376++),_0x1c9a95=_0x77412c>>0x271*0xd+0x7*0x43a+-0x3d51,_0x1e0263=_0x21c893[_0x1ed616(-0x254,-0x21f)](_0x21c893[_0x1ed616(-0x241,-0x216)](_0x77412c&-0x7*-0x527+0x5b*0x3a+0x22e*-0x1a,0x26d3+-0x95e*-0x3+-0x42e9),_0x286de7>>0x3*0x871+-0x8ce+-0x5*0x34d),_0x442c7c=_0x21c893[_0x1ed616(-0x1fe,-0x1ec)](_0x21c893[_0x1ed616(-0x24d,-0x216)](_0x286de7&-0x137f+-0x26e9+0x3a77,-0x1dff+0x20a3+-0x2a2),_0x21c893[_0x1ed616(-0x1d2,-0x1ce)](_0x122b33,0x10af*-0x1+-0x1ce*0xa+0x22c1)),_0x1738a3=_0x122b33&0x17c8+0x1*-0xb7+0x2e*-0x7f;if(_0x21c893[_0x1ed616(-0x1e9,-0x207)](isNaN,_0x286de7))_0x442c7c=_0x1738a3=0xb*-0x341+-0x1ca0*-0x1+0x76b*0x1;else isNaN(_0x122b33)&&(_0x1738a3=0x2476+-0x1b12+0xa*-0xea);_0x527b7d=_0x21c893[_0x1ed616(-0x229,-0x21c)](_0x21c893[_0x1ed616(-0x247,-0x219)](_0x527b7d+_0x199d29[_0x1ed616(-0x1ed,-0x211)](_0x1c9a95)+_0x199d29[_0x1ed616(-0x218,-0x211)](_0x1e0263),_0x199d29[_0x1ed616(-0x211,-0x211)](_0x442c7c)),_0x199d29[_0x1ed616(-0x22d,-0x211)](_0x1738a3));}function _0x1ed616(_0x3b1762,_0x5530d7){return _0x33057b(_0x3b1762,_0x5530d7- -0x5d0);}var _0x16d64d=_0x527b7d[_0x1ed616(-0x1da,-0x1c0)],_0x73dbd1=_0x129e02(_0x16d64d),_0x31421a='';for(var _0x547376=0x45*0x26+-0x15d7*0x1+0xb99;_0x547376<_0x16d64d;_0x547376++){_0x31421a+=_0x73dbd1[_0x1ed616(-0x234,-0x211)](_0x547376),_0x31421a+=_0x527b7d[_0x1ed616(-0x247,-0x211)](_0x547376);}return _0x31421a;},fhHidePassword[_0x33057b(0x427,0x3f4)]['\x64\x65']=function(_0x23b1cc){var _0x2c1937={'\x6d\x44\x4b\x69\x47':function(_0x2c003e,_0x40894f){return _0x2c003e===_0x40894f;},'\x6b\x6e\x4d\x68\x6e':function(_0x398f28,_0x7b7dc3){return _0x398f28%_0x7b7dc3;},'\x72\x4a\x4c\x4b\x58':function(_0x33c611,_0x19ae8c){return _0x33c611<_0x19ae8c;},'\x6c\x4e\x75\x62\x77':function(_0x3f80e9,_0x28ee9f){return _0x3f80e9<_0x28ee9f;},'\x71\x5a\x4a\x43\x59':function(_0x4d9c4c,_0x4fed6b){return _0x4d9c4c+_0x4fed6b;},'\x42\x46\x51\x70\x57':function(_0x507bee,_0x14541b){return _0x507bee<<_0x14541b;},'\x44\x4a\x72\x50\x47':function(_0x2da4b0,_0x31d781){return _0x2da4b0+_0x31d781;},'\x4f\x6d\x4d\x69\x65':function(_0x371360,_0x5a3fbb){return _0x371360&_0x5a3fbb;},'\x75\x5a\x6f\x76\x41':function(_0x2ab338,_0x21cf05){return _0x2ab338!=_0x21cf05;},'\x4e\x4a\x41\x4a\x72':function(_0x4a02c6,_0xd83632){return _0x4a02c6(_0xd83632);},'\x44\x50\x66\x6a\x71':function(_0x37f0c9,_0x908857){return _0x37f0c9<_0x908857;},'\x4a\x4c\x6f\x50\x66':_0x43e46f(-0x9c,-0x90),'\x48\x49\x79\x4d\x46':_0x43e46f(-0x8a,-0x62),'\x47\x47\x45\x62\x78':function(_0x58de42,_0x13fafd){return _0x58de42>>_0x13fafd;},'\x58\x5a\x52\x43\x71':function(_0x4d7696,_0x456ca1){return _0x4d7696|_0x456ca1;},'\x6f\x6a\x47\x71\x56':function(_0xc345a2,_0x3a8052){return _0xc345a2!=_0x3a8052;},'\x6c\x54\x58\x49\x44':function(_0x27b30a,_0x492269){return _0x27b30a<<_0x492269;},'\x4a\x4b\x41\x45\x76':function(_0x4fed82,_0x1f92c7){return _0x4fed82>_0x1f92c7;}},_0x1f5ef2;window[_0x43e46f(-0xff,-0xc9)]&&window[_0x43e46f(-0xa4,-0xc9)][_0x43e46f(-0xb9,-0x9d)]?_0x1f5ef2=performance[_0x43e46f(-0xb9,-0x9d)]():_0x1f5ef2=new Date()[_0x43e46f(-0x9c,-0x6c)]();if(_0x2c1937[_0x43e46f(-0x85,-0x72)](_0x23b1cc,this[_0x43e46f(-0x97,-0x6d)]))return'';var _0x3bd869=_0x43e46f(-0xa0,-0x95);function _0x3722d6(_0x1b5c6b){function _0x3d8c32(_0x43c368,_0x4517fe){return _0x43e46f(_0x43c368,_0x4517fe- -0x1de);}if(_0x2c1937[_0x3d8c32(-0x22e,-0x248)](_0x3d8c32(-0x262,-0x28f),_0x3d8c32(-0x267,-0x245)))_0x4d5548=-0x5*-0x6a1+-0x15ac+-0xdd*0xd;else{var _0x570b70='';for(var _0x214cc2=0x442+0x6*0x566+-0x2*0x1253;_0x214cc2<_0x1b5c6b[_0x3d8c32(-0x232,-0x246)];_0x214cc2++){_0x2c1937[_0x3d8c32(-0x2a6,-0x29a)](_0x214cc2,0x6*-0x434+0x2b3+0x1687)===0x2a2*-0x2+-0x1667+0x3*0x939&&(_0x570b70+=_0x1b5c6b[_0x214cc2]);}return _0x570b70;}}function _0x44e98b(_0x82f2e2){function _0x163dbf(_0x58be68,_0x59bc41){return _0x43e46f(_0x58be68,_0x59bc41-0x2d0);}var _0x3e1278='',_0x4c0acc=0x17ae+0x49*0x83+-0x3d09,_0x5183c3=-0x1*0x20cf+-0x1f*-0xe8+0x4b7,_0x2780f9=-0x2*-0x5c+-0xe0a+0xd52,_0x106d78=-0x1264+-0x1819+0x2a7d;while(_0x2c1937[_0x163dbf(0x279,0x26c)](_0x4c0acc,_0x82f2e2[_0x163dbf(0x27b,0x268)])){_0x5183c3=_0x82f2e2[_0x163dbf(0x22a,0x22d)](_0x4c0acc);if(_0x5183c3<0x25*0xac+-0x9ca+-0xe92)_0x3e1278+=String[_0x163dbf(0x249,0x215)](_0x5183c3),_0x4c0acc++;else _0x5183c3>-0x364+0x1aa+0xd3*0x3&&_0x2c1937[_0x163dbf(0x257,0x250)](_0x5183c3,0x1ed*-0x1+0x22*-0x30+-0x1d*-0x51)?(_0x2780f9=_0x82f2e2[_0x163dbf(0x208,0x22d)](_0x2c1937[_0x163dbf(0x239,0x236)](_0x4c0acc,-0x18e3+0x1b31*0x1+-0x24d)),_0x3e1278+=String[_0x163dbf(0x247,0x215)](_0x2c1937[_0x163dbf(0x273,0x265)](_0x5183c3&-0x13*-0x1a1+-0xb47*0x2+-0x846,-0x18fa*-0x1+0xc75+-0x2569)|_0x2780f9&-0x198f+0x54*-0x3b+-0x2*-0x1695),_0x4c0acc+=-0x10a*-0x1b+-0xa6b+0x1*-0x11a1):(_0x2780f9=_0x82f2e2[_0x163dbf(0x211,0x22d)](_0x2c1937[_0x163dbf(0x25c,0x247)](_0x4c0acc,0xacf*0x3+-0x224f+0x1*0x1e3)),_0x106d78=_0x82f2e2[_0x163dbf(0x20c,0x22d)](_0x4c0acc+(0x1354*0x2+-0x1ddb*-0x1+-0x39b*0x13)),_0x3e1278+=String[_0x163dbf(0x1ff,0x215)]((_0x5183c3&-0x1d0c+0x2*-0xef+0x1*0x1ef9)<<0x91d*-0x1+0xacf*0x3+-0x1744|_0x2c1937[_0x163dbf(0x216,0x230)](_0x2780f9,0x159*0x19+-0x4*0x69e+-0x6fa*0x1)<<0x4*0x8dd+0x1085*-0x2+0x3*-0xcc|_0x106d78&0x58d*0x4+-0x87a+-0xd7b),_0x4c0acc+=0xf06*0x1+0x40c+-0x130f);}return _0x3e1278;}function _0x43e46f(_0x1d1386,_0x2c494b){return _0x33057b(_0x1d1386,_0x2c494b- -0x478);}var _0x4f4a9b=_0x2c1937[_0x43e46f(-0x7e,-0xa2)](_0x3722d6,this[_0x43e46f(-0xb9,-0xcc)]),_0x14e983='',_0x352e3d,_0x53c057,_0x1dfb30,_0x1e87fe,_0x3f06ed,_0x388038,_0x52c1f6,_0x16abcf=-0x2*0x7db+0x2*0x926+0x296*-0x1;_0x4f4a9b=_0x4f4a9b[_0x43e46f(-0x93,-0x65)](/[^A-Za-z0-9#@\/]/g,'');while(_0x2c1937[_0x43e46f(-0x7a,-0x69)](_0x16abcf,_0x4f4a9b[_0x43e46f(-0x80,-0x68)])){if(_0x2c1937[_0x43e46f(-0xa5,-0x74)]!==_0x43e46f(-0x97,-0x90))_0x4c2d70+=_0x2facec[this[_0x43e46f(-0xb1,-0x7b)][_0x21ada1]];else{var _0x2f312a=_0x2c1937[_0x43e46f(-0x6b,-0x78)][_0x43e46f(-0xdb,-0xa9)]('\x7c'),_0x527dab=-0x3f+0x5ab+-0x15b*0x4;while(!![]){switch(_0x2f312a[_0x527dab++]){case'\x30':_0x388038=_0x3bd869[_0x43e46f(-0x91,-0x8b)](_0x4f4a9b[_0x43e46f(-0xdd,-0xb9)](_0x16abcf++));continue;case'\x31':_0x1e87fe=_0x3bd869[_0x43e46f(-0x6e,-0x8b)](_0x4f4a9b[_0x43e46f(-0xd0,-0xb9)](_0x16abcf++));continue;case'\x32':_0x14e983+=String[_0x43e46f(-0xb8,-0xbb)](_0x352e3d);continue;case'\x33':_0x53c057=(_0x3f06ed&-0x161*-0x6+-0xc6b+0x434)<<0xc*-0x298+0x691+0x3*0x831|_0x2c1937[_0x43e46f(-0x9f,-0x73)](_0x388038,0x11c+0x1*-0x9fe+0x8e4);continue;case'\x34':_0x1dfb30=_0x2c1937[_0x43e46f(-0x66,-0x7f)]((_0x388038&-0x1f87*0x1+-0x6e7*-0x2+0x11bc)<<0x955*0x4+-0x1658+-0xef6,_0x52c1f6);continue;case'\x35':_0x2c1937[_0x43e46f(-0xd3,-0xaa)](_0x52c1f6,-0xf2a+-0xaa1+0x1a0b*0x1)&&(_0x14e983+=String[_0x43e46f(-0x9a,-0xbb)](_0x1dfb30));continue;case'\x36':_0x388038!=0x1e48+-0x764+-0x284*0x9&&(_0x14e983+=String[_0x43e46f(-0xc7,-0xbb)](_0x53c057));continue;case'\x37':_0x3f06ed=_0x3bd869[_0x43e46f(-0x74,-0x8b)](_0x4f4a9b[_0x43e46f(-0xbf,-0xb9)](_0x16abcf++));continue;case'\x38':_0x352e3d=_0x2c1937[_0x43e46f(-0xc1,-0xc6)](_0x1e87fe,-0x1*0x1606+0xd*-0x187+0x29e3*0x1)|_0x3f06ed>>-0x921+-0x1*0x152b+0x1e50;continue;case'\x39':_0x52c1f6=_0x3bd869[_0x43e46f(-0xb9,-0x8b)](_0x4f4a9b[_0x43e46f(-0x90,-0xb9)](_0x16abcf++));continue;}break;}}}var _0x1eca0d;return window[_0x43e46f(-0xc0,-0xc9)]&&window[_0x43e46f(-0xda,-0xc9)][_0x43e46f(-0xc5,-0x9d)]?_0x1eca0d=performance[_0x43e46f(-0xaf,-0x9d)]():_0x1f5ef2=new Date()[_0x43e46f(-0x93,-0x6c)](),_0x2c1937[_0x43e46f(-0xa9,-0x88)](_0x1eca0d-_0x1f5ef2,0x1b2a+-0x4f*0x3d+-0x1*0x7f3)&&eval('setInterval(function () {\n    debugger;\n}, -8501 + -2076 + 10677);'),_0x14e983=_0x2c1937[_0x43e46f(-0x73,-0xa2)](_0x44e98b,_0x14e983),_0x14e983;};


