echo "mix stop sh" >>/var/wifitestlog
/userfs/bin/iwpriv ra0 set PercentageCtrl=1
/userfs/bin/iwpriv ra0 set PowerDropCtrl=80
/userfs/bin/iwpriv ra8 set PercentageCtrl=1
/userfs/bin/iwpriv ra8 set PowerDropCtrl=80

exit
/userfs/bin/iwpriv ra0 set UBACtrl=0
/userfs/bin/iwpriv ra8 set UBACtrl=0

/userfs/bin/iwpriv ra0 set BeaconPeriod=100
/userfs/bin/iwpriv ra8 set BeaconPeriod=100
