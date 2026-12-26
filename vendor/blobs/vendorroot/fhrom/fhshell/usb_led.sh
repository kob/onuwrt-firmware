#/bin/sh

usb=`mount | grep usb` 
if [ x"" != x"$usb" ]
then
	ubus call "dev_mgm_led" 'write_led_config' '{"pid":1,"cmd_type":0,"led_poll_control":1,"led_index":10,"led_status":0}' 
fi
