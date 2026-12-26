#! /bin/sh

export PATH=/fhrom/fhshell:/userfs/bin:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin
export LD_LIBRARY_PATH=/lib:/usr/lib:/fhrom/lib:/usr/lib/glib-2.0:$LD_LIBRARY_PATH

bosa_driver=`i2c_debug getchipid`
#copy bosa driver default table
if [ ! -f /fhdata/table ]; then
	echo "bosa_driver's chipid is $bosa_driver"
	mount -o remount,sync,rw /fhdata
	if [ "x$bosa_driver" == "x0x28" ]; then
		cp /etc/table.gn28l95 /fhdata/table -f
	elif [ "x$bosa_driver" == "x0x98" ]; then
		cp /etc/table.gn28l98 /fhdata/table -f
	elif [ "x$bosa_driver" == "x0x2e" ]; then
		cp /etc/table.ux3361 /fhdata/table -f
	elif [ "x$bosa_driver" == "x0x96" ]; then
		cp /etc/table.gn25l96 /fhdata/table -f
	elif [ "x$bosa_driver" == "x0x20" ]; then
		cp /etc/table.ux3320 /fhdata/table -f
	elif [ "x$bosa_driver" == "x0x2" ]; then
		cp /etc/table.ux3322 /fhdata/table -f
	fi
fi



#bosa driver init
i2c_debug initopt

bosa_driver=`i2c_debug getchipid`
#ux3361
if [ "x$bosa_driver" == "x0x2e" ]; then
	i2c_debug write 0x51 0x7f 0x01 0x80
	i2c_debug read  0x51 0xA4 0x01
	i2c_debug write 0x51 0xA4 0x01 0x12
	i2c_debug write 0x51 0xA4 0x01 0x02
fi
