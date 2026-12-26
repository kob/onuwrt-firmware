XHR.get("get_pol_flag", null, function(res){
    if (res.pol_flag == 1 && (res.area_code != "Sichuan" || res.ac_flag == 1)) {
        document.write('<link href="\/css\/main_style_pol.css?_=' + Math.random() + '" rel="stylesheet" type="text\/css"/>');
    } else {
        document.write('<link href="\/css\/main_style.css?_=' + Math.random() + '" rel="stylesheet" type="text\/css"/>');
    }
});