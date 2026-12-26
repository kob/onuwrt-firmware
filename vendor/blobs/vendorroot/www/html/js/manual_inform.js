var sessionidstr = "";
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");
});

function saveApply() {
    var postdata = new Object();
    postdata.action = "inform";
    postdata.sessionid = sessionidstr;
    XHR.post("do_moremgt", postdata, parseInformResult);
    showOrHideLoadingWindowFromIframe("show");
}

function parseInformResult(data) {
    var tr69_wan_exist = 0;

    XHR.get("get_allwan_name", null, function (data) {
        if (data && data.wan) {
            for (var i = 0; i < data.wan.length; i++) {
                var singlename = data.wan[i].Name.toUpperCase();
                if (singlename.indexOf("TR069") >= 0) {
                    tr69_wan_exist = 1;
                    break;
                }
            }
        }
    });
    showOrHideLoadingWindowFromIframe("hide");
    var dynamicHTML;

    if ( data.handlestatus == 0 ) {//-1:表示未手动上报，1：表示手动上报中，0：表示上报结束
        switch(data.informstatus){
            case '9':
                dynamicHTML = '手动Inform上报结果：上报超时';
                break;
            case '8':
                dynamicHTML = '手动Inform上报结果：上报成功';
                break;
            case '7':
                dynamicHTML = '手动Inform上报结果：上报过程中断';
                break;
            case '6':
                dynamicHTML = '手动Inform上报结果：上报无回应';
                break;
            case '5':
                dynamicHTML = '手动Inform上报结果：未上报（ACS域名解析失败）';
                break;
            case '4':
                dynamicHTML = '手动Inform上报结果：未上报（无ACS配置参数）';
                break;
            case '3':
                dynamicHTML = '手动Inform上报结果：未上报（无管理通道DNS信息）';
                break;
            case '2':
            case '1':
                if ( tr69_wan_exist == 1 )
                    dynamicHTML = '手动Inform上报结果：未上报（远程管理WAN连接未生效）';
                else
                    dynamicHTML = '手动Inform上报结果：未上报（无远程管理WAN连接）';
                break;
            case '0':
                dynamicHTML = '手动Inform上报结果：未上报（智能网关正在启动）';
                break;
            default:
                dynamicHTML = '手动Inform上报结果：未上报';
                break;
        }
    } else {
        dynamicHTML = '手动Inform上报结果：未上报';
    }

    $("#result").html("<br/>" + dynamicHTML);
    $("#result").show();
}

