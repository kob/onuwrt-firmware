
$(document).ready(function () {
    //优化滚动条，无需改动
    customScrollBar("html");

    showOrHideLoadingWindowFromIframe("show");

    getData();
});

function getData() {
    if (gDebug) //调试模式读取本地数据
    {
        getDataByAjax("../fake/base_info", parseGetData);
    }
    else {
        XHR.poll(gStatusFreshInterval, "get_base_info", null, parseGetData);
    }

    showOrHideLoadingWindowFromIframe("hide");
}

function parseGetData(data) {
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

    // inform_status
    if ( data.handlestatus == 0 ) {//-1:表示未手动上报，1：表示手动上报中，0：表示上报结束
        switch(data.informstatus){
            case '9':
                $("#inform_status").html('上报超时');
                break;
            case '8':
                $("#inform_status").html('上报成功');
                break;
            case '7':
                $("#inform_status").html('上报过程中断');
                break;
            case '6':
                $("#inform_status").html('上报无回应');
                break;
            case '5':
                $("#inform_status").html('未上报（ACS域名解析失败）');
                break;
            case '4':
                $("#inform_status").html('未上报（无ACS配置参数）');
                break;
            case '3':
                $("#inform_status").html('未上报（无管理通道DNS信息）');
                break;
            case '2':
            case '1':
                if ( tr69_wan_exist == 1 )
                    $("#inform_status").html('未上报（远程管理WAN连接未生效）');
                else
                    $("#inform_status").html('未上报（无远程管理WAN连接）');
                break;
            case '0':
                $("#inform_status").html('未上报（智能网关正在启动）');
                break;
            default:
                $("#inform_status").html('未上报');
                break;
        }
    } else {
        $("#inform_status").html('未上报');
    }

    if (tr69_wan_exist == 1) {
        if (data.tr069ipstatus == 1) {
            if (data.connectionrequeststatus == 0) {
                $("#request_status").html('未收到远程连接请求');
            }
            else if (data.connectionrequeststatus == 1) {
                $("#request_status").html('ITMS发起的远程连接过程中断');
            }
            else if (data.connectionrequeststatus == 2) {
                $("#request_status").html('ITMS发起的远程连接过程成功');
            }
            else {
                $("#request_status").html('未知状态');
            }
        }
    }
    else {
        $("#request_status").html('未收到远程连接请求(没有TR069连接)');
    }
}
