'use strict';
function buildTongjipInterior(){
{ const R=room('tongjip','통집',3,12,10,0x6e4a2c,0x8a5a32);
  for(const x of[-3,3])for(const z of[-2,1.5]){R.put(x,.7,z,1.8,.12,1.8,0xc99a63);R.put(x,0,z,.4,.7,.4,0x4a2f1c)}
  R.put(0,0,-4.4,6,1.1,.9,0x4a2f1c);
  R.npc(0,-3.2,0xd98c2b,'통집 사장님','어서 와! 오늘도 동문회랑 신입생 환영회로 북적북적하겠네. 음료수 한 잔 하고 가.');
}
}
CampusZones.register("tongjip",{order:60,interiorOrder:40,interior:buildTongjipInterior});
