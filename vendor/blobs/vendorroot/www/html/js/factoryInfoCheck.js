
new Vue({
    el: '#app',
    data: function(){
        return {
            isFactoryMode: false,
            showPage: false,
            factoryData:{
                isSwitchCheckMode: false,
                isSwitchFactoryMode: false,
                devicetype: "",
                onu_mac: "",
                br0mac: "",
                internetmac: "",
                tr069mac: "",
                voipmac: "",
                priprotocolmac: "",
                ssid1: "",
                ssid1_pwd: "",
                ssid1_authmode: "",
                ssid5: "",
                ssid5_pwd: "",
                ssid5_authmode: "",
                user_pwd: "",
                deviceoui: "",
                device_sn: "",
                gpon_sn: "",
                software_version: "",
                hardware_version: "",
                custom: "",
                area: "",
                build: "",
                build_number: "",
                configcheck: "Match",
                vendor_id: "",
                odminfo: "",
                transceiver_serial: "",
                transceiver_type: "",
                macnumber: "",
                current_ponmode: "",
                default_ponmode: "",
                pcba_sn: "",
                certificate_num: "",
                Framework1: "",
                Framework2: "",
                Framework_active: "",
                Framework_version: "",
                appnumber: 9,
                app1: "",
                app2: "",
                app3: "",
                app4: "",
                app5: "",
                app6: "",
                app7: "",
                app8: "",
                MPmode: "",
                factorymode: "",
                tr069mode: "",
                gateway_type: "",
                fttrsn: "",
                lan_optic_serial: "",
                lan_optic_type: "",
                telnet_enable: "",
                ftp_enable: "",
                total_terminal_number: "",
                itms_url: "",
                voice_protocol: "",
                tr069_wan_mtu: "",
                wan_list_html: ""
            }
        }
    },
    created: function() {
        var that = this;
        initAesEncryptEnable().then(function() {
            $get('get_factory_mode', "nocheck").then(function(getdata){
                that.isFactoryMode = getdata.factory_mode == 1 ? true : false;
                that.getFactoryInfo();
                that.showPage = true;
            })
        })
    },
    methods:{
        getFactoryInfo: function() {
            var that = this;
            $post('get_factorycheck_info', null, "nocheck").then(function(getdata) {
                if (getdata.ERRORSTATUS == 403 && that.isFactoryMode == false) {
                    alert("登录超时，请重新登录！");
                    window.location.href="/";
                }
                that.initHtml(getdata)
            })
        },
        initHtml: function(data) {
            var xmlData = data;
            var facData = data;

            this.factoryData.telnet_enable = xmlData.TelnetEnable == "1" ? "open" : "close";
            this.factoryData.ftp_enable = xmlData.FtpEnable == "1" ? "open" : "close";
            this.factoryData.total_terminal_number = this.changeData(xmlData.TotalTerminalNumber);
            this.factoryData.itms_url = this.changeData(xmlData.URL);
            this.factoryData.voice_protocol = this.changeData(xmlData.ServerType);
            if (this.factoryData.voice_protocol != "--") {
                if (this.factoryData.voice_protocol == "0") {
                    this.factoryData.voice_protocol = "IMS SIP"
                } else if (this.factoryData.voice_protocol == "1") {
                    this.factoryData.voice_protocol = "SIP"
                } else {
                    this.factoryData.voice_protocol = "H.248"
                }
            }
            this.factoryData.total_terminal_number = this.changeData(xmlData.TotalTerminalNumber);

            this.factoryData.ssid1_authmode = this.getAuthMode(facData.ModeEnabled1);
            this.factoryData.ssid5_authmode = this.getAuthMode(facData.ModeEnabled5);
            this.factoryData.devicetype = this.changeData(facData.devicetype);
            this.factoryData.onu_mac = this.changeData(facData.onu_mac);
            this.factoryData.br0mac = this.changeData(facData.br0mac);
            this.factoryData.internetmac = this.changeData(facData.internetmac);
            this.factoryData.tr069mac = this.changeData(facData.tr069mac);
            this.factoryData.voipmac = this.changeData(facData.voipmac);
            this.factoryData.priprotocolmac = this.changeData(facData.priprotocolmac);
            this.factoryData.ssid1 = this.changeData(facData.ssid1);
            this.factoryData.ssid1_pwd = this.changeData(facData.ssid1_pwd);
            this.factoryData.ssid5 = this.changeData(facData.ssid5);
            this.factoryData.ssid5_pwd = this.changeData(facData.ssid5_pwd);
            this.factoryData.user_pwd = this.changeData(facData.user_pwd);
            this.factoryData.deviceoui = this.changeData(facData.deviceoui);
            if (facData.gpon_sn.substring(0,8) == "46485454") {
                var devicestring = "FHTT" + facData.gpon_sn.slice(8);
                this.factoryData.gpon_sn = devicestring;
            } else {
                this.factoryData.gpon_sn = this.changeData(facData.gpon_sn);
            }
            this.factoryData.ctei = this.changeData(facData.ctei);
            if (facData.device_sn.substring(0,8) == "46485454") {
                var devicestring = "FHTT" + facData.device_sn.slice(8);
                this.factoryData.device_sn = devicestring;
            } else {
                this.factoryData.device_sn = this.changeData(facData.device_sn);
            }
            this.factoryData.software_version = this.changeData(facData.software_version);
            this.factoryData.hardware_version = this.changeData(facData.hardware_version);
            this.factoryData.custom = this.changeData(facData.custom);
            this.factoryData.area = this.changeData(facData.area_code);
            this.factoryData.build = this.changeData(facData.build);
            this.factoryData.build_number = this.changeData(facData.build_number);
            this.factoryData.vendor_id = this.changeData(facData.vendor_id);
            this.factoryData.odminfo = this.changeData(facData.odminfo);
            this.factoryData.transceiver_serial = this.changeData(facData.transceiver_serial);
            this.factoryData.transceiver_type = this.changeData(facData.transceiver_type);
            this.factoryData.macnumber = this.changeData(facData.macnumber);
            this.factoryData.current_ponmode = this.get_ponmode(facData.current_ponmode,facData.devicetype,facData.gateway_type);
            this.factoryData.default_ponmode = this.get_ponmode(facData.default_ponmode,facData.devicetype,facData.gateway_type);
            this.factoryData.pcba_sn = this.changeData(facData.pcba_sn);
            this.factoryData.certificate_num = this.changeData(facData.certificate_num);
            this.factoryData.devicetype = this.changeData(facData.devicetype);
            this.factoryData.Framework1 = this.changeData(facData.Framework1);
            this.factoryData.Framework2 = this.changeData(facData.Framework2);
            this.factoryData.Framework_active = this.changeData(facData.Framework_active);
            this.factoryData.Framework_version = this.changeData(facData.Framework_version);
            this.factoryData.appnumber = Math.floor(Number(this.changeData(facData.appnumber))) || 9;

            for (var i = 1; i <= this.factoryData.appnumber; i++) {
                var key = 'app' + i;
                if (facData.hasOwnProperty(key)) {
                     this.factoryData[key] = this.changeData(facData[key]);
                }
            }
                        
            this.factoryData.factorymode = facData.factorymode == "open" ? "open" : "close";
            this.factoryData.MPmode = facData.MPmode == "open" ? "open" : "close";
            this.factoryData.bosa_mode = facData.bosa_mode;
            this.factoryData.gateway_type = facData.gateway_type;
            this.factoryData.tr069mode = facData.tr069mode;
            this.factoryData.fttrsn = facData.fttrsn;
            this.factoryData.lan_optic_type = facData.lan_optic_type;
            this.factoryData.lan_optic_serial = facData.lan_optic_serial;
            this.getWanListInfo(facData.wan);
        },
        getWanListInfo: function(data) {
            var dynamicHTML = '<table border="1px" cellpadding="2px" cellspacing="2px" width="100%">\
                    <tr>\
                        <th width="30%">wan_name</th>\
                        <th width="20%">connection_mode</th>\
                        <th width="20%">ip_mode</th>\
                        <th width="20%">addressing_type</th>\
                        <th width="10%">802.1p</th>\
                    </tr>';
            for (var i=0; i<data.length; i++) {
                var singleWan = data[i];
                if (singleWan.Name.toUpperCase().indexOf('TR069') != -1) {
                    this.factoryData.tr069_wan_mtu = singleWan.MTU
                }
                dynamicHTML += '<tr>';
                dynamicHTML += '<td align="center">' + singleWan.Name + '</td>';
                
                if (singleWan.ConnectionType == "IP_Routed" || singleWan.ConnectionType == "PPPoE_Routed")
                {
                    dynamicHTML += '<td align="center">router</td>';
                }
                else if (singleWan.ConnectionType == "IP_Mix")
                {
                    dynamicHTML += '<td align="center">route_mix</td>';
                }
                else
                {
                    dynamicHTML += '<td align="center">bridge</td>';
                }

                if ( singleWan.IPMode == 1 ) {
                    dynamicHTML += '<td align="center">IPv4</td>';
                } else if ( singleWan.IPMode == 2 ) {
                    dynamicHTML += '<td align="center">IPv6</td>';
                } else if ( singleWan.IPMode == 3 ) {
                    dynamicHTML += '<td align="center">IPv4&IPv6</td>';
                }
                dynamicHTML += '<td align="center">' + singleWan.AddressingType + '</td>';
                dynamicHTML += '<td align="center">' + singleWan.p8021Mark + '</td>';
                dynamicHTML += '</tr>';
            }
            dynamicHTML += '</table>';
            this.factoryData.wan_list_html = dynamicHTML;
        },
        get_ponmode: function(ponmode,devicetype,gateway_type) {
            var ponmodestr = "EPON";
            if (ponmode == "" || ponmode == undefined) {
                ponmodestr = "--";
            } else if ("0" == ponmode) {
                ponmodestr = "EPON";
            } else if ("1" == ponmode) {
                ponmodestr = "GPON";
            } else if ("2" == ponmode) {
                ponmodestr = "EPON_10G";
            } else if ("3" == ponmode) {
                ponmodestr = "EPON_10G_S";
            } else if("4" == ponmode) {
                ponmodestr = "XGPON";
            } else if("5" == ponmode) {
                if(devicetype.toUpperCase() == "HG7148HV" && gateway_type == "nofttr_ty")
                {
                    ponmodestr = "50G-PON";
                }
                else
                {
                    ponmodestr = "XGSPON";
                }
            } else if("9" == ponmode) {
                ponmodestr = "50G-PON";
            } else if("Cleared" == ponmode) {
                ponmodestr = "Cleared";
            } else if("FAIL" == ponmode) {
                ponmodestr = "FAIL";
            }
            return ponmodestr;
        },
        changeData: function(data) {
            return (data == "" || data == undefined) ? "--" : data
        },
        getAuthMode: function(ModeEnabled) {
            var AuthenticationMode = ""
            if ( ModeEnabled.toUpperCase() == "NONE" || ModeEnabled == "WEP-NONE" || ModeEnabled == "BOTH-NONE")
            {
                AuthenticationMode = "OpenSystem";
            }
            else if (ModeEnabled == "WEP-64" || ModeEnabled == "WEP-128")
            {
                AuthenticationMode = "SharedKey";
            }
            else if (ModeEnabled == "BOTH-64" || ModeEnabled == "BOTH-128")
            {
                AuthenticationMode = "Both";
            }
            else if ( ModeEnabled == "WPA-Personal" )
            {
                AuthenticationMode = "WPA Pre-Share Key";
            }
            else if ( ModeEnabled == "WPA2-Personal")
            {
                AuthenticationMode = "WPA2 Pre-Share Key";
            }
            else if ( ModeEnabled == "WPA-WPA2-Personal" )
            {
                AuthenticationMode = "WPA/WPA2 Pre-Share Keys";
            }
            else if ( ModeEnabled == "WPA3-Personal" )
            {
                AuthenticationMode = "WPA3-SAE";
            }
            else if ( ModeEnabled == "WPA3-Personal-Transition" )
            {
                AuthenticationMode = "WPA2-PSK/WPA3-SAE";
            }
            else{
                AuthenticationMode = "";
            }
            return AuthenticationMode;
        }
    }
})