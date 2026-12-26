#ip addr add 172.16.23.249/16 brd 172.16.255.255 dev br0
export PATH='/fhrom/fhshell:/userfs/bin/:/usr/bin:/usr/sbin:/bin:/sbin:/fhrom/bin'
if [  -e /fhconf/curl_disable ];then
	exit
fi
mpe_bypass(){
curl -H "Content-Type: application/json" -X POST http://172.16.23.1/api/MPE -d "{\"bypass1\" : \"1\",\"bypass2\" : \"1\",\"bypass3\" : \"1\",\"bypass4\" : \"1\"}" &
curl -H "Content-Type: application/json" -X POST http://172.16.23.2/api/MPE -d "{\"bypass1\" : \"1\",\"bypass2\" : \"1\",\"bypass3\" : \"1\",\"bypass4\" : \"1\"}" &

#curl -H "Content-Type: application/json" -X POST http://172.16.23.10/api/MPE -d "{\"bypass1\" : \"1\",\"bypass2\" : \"1\",\"bypass3\" : \"1\",\"bypass4\" : \"1\"}" &

}
ip addr add 172.16.23.249/16 brd 172.16.255.255 dev br0
sleepcnt=3
while true;do 
	txspeed=0
	
	iwpriv ra8 stat >/var/rastat1
	txbyte1=`cat /var/rastat1|grep "Bytes Sent"|awk '{print $4}'`

	sleep $sleepcnt
	iwpriv ra8 stat >/var/rastat2
	txbyte2=`cat /var/rastat2|grep "Bytes Sent"|awk '{print $4}'`
	
	#echo txbyte2:$txbyte2 txbyte1:$txbyte1
	#echo rxbyte2:$rxbyte2 rxbyte1:$rxbyte1
	if [ $txbyte2 -gt $txbyte1 ];then
		let "txspeed=($txbyte2-$txbyte1)*8/$sleepcnt/1024/1124"
	fi

	
	echo txspeed:$txspeed  >>/var/wifitestlog

	if [ $txspeed -gt 300 ] ;then
		mpe_bypass
		echo set mpe bypass >>/var/wifitestlog
	fi
done
	