#!/bin/sh 
PROFILE_CFG=/userfs/profile.cfg
if [ -f $PROFILE_CFG ] ; then
    . $PROFILE_CFG
fi

if [ "$TCSUPPORT_CPU_EN7581" != "" ]; then
	wifi_reset=8
	else
	if [ "$TCSUPPORT_CPU_AN7583" != "" ]; then
		wifi_reset=30
	fi
fi


do_griffin_reset() {
	echo "before do griffin EINT_RESETB gpio toggle" > /dev/console
	#mount proc back to make /proc/bus/pci/devices available
	mount -t proc none /proc
	if [ -f "/proc/bus/pci/devices" ]; then
		if grep -q -e "7993" "/proc/bus/pci/devices";then
			echo "begin do griffin EINT_RESETB gpio toggle" > /dev/console
			#mount sysfs back to make /sys/class/gpio available
			#mount -t sysfs none /sys
			echo ${wifi_reset} > /sys/class/gpio/export
			if [ $? != 0 ]
			then
				echo "reset wifi fail(gpio${wifi_reset} resource busy)" > /dev/console
			else
				echo " reset wifi (gpio${wifi_reset}) " > /dev/console
				echo out > /sys/class/gpio/gpio${wifi_reset}/direction
				sleep 1
				echo in > /sys/class/gpio/gpio${wifi_reset}/direction
				echo ${wifi_reset} > /sys/class/gpio/unexport  
				sleep 1
				echo "reset wifi done(gpio${wifi_reset})" > /dev/console
			fi
		else
			echo "no griffin" > /dev/console
		fi
	else
		echo "no /proc/bus/pci/devices " > /dev/console
	fi
}

if [ "$TCSUPPORT_CPU_AN7583" != "" ] || [ "$TCSUPPORT_CPU_EN7581" != "" ]; then
	echo " do_griffin_reset "
	
	do_griffin_reset

fi
