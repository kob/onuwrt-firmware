#!/bin/sh


DEVNAME=${1:-ttyUSB0}

echo "usb_serial DEVNAME=$DEVNAME" >> /var/usbdonglemounttest
cat /proc/uart/disable >> /var/usbdonglemounttest
usb_serial_dis="`cat /proc/uart/disable|grep rx|awk '{print $4}'`"
echo "usb_serial_dis=$usb_serial_dis" >> /var/usbdonglemounttest 
if [[ "$usb_serial_dis" == "0" ]]
then
        echo "usb_serial enable start getty" >> /var/usbdonglemounttest
        /sbin/getty -L $DEVNAME 115200 vt100 &
fi
echo "usb_serial done" >> /var/usbdonglemounttest

