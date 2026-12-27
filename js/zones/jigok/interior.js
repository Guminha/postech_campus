'use strict';
function buildJigokInteriors(){
 const F=room('jigok1','지곡회관 · 1층',12,30,21,0xd7d1c6,0xe6ddcf,{exit:false,rc:true,ceiling:4.2});
 const C=F.cx,D=F.d/2;
 function Idoor(R,x,z,y,label,action){
  R.put(x,y,z,2.5,2.65,.1,0x5e4941,false);
  sign(label,R.cx+x,y+3,z-.12,.42);spot(R.cx+x,y,z-.9,1.7,label,action)
 }
 // Glass vestibule at +0.90m; five indoor steps descend to the main 1F corridor.
 F.put(-8,0,D-1.05,4.6,.90,2.10,0xbcbcb4);
 for(let j=0;j<5;j++)F.put(-8,0,D-2.1-(j+.5)*.45,4.6,.72-j*.18+.01,.45,0xc8c7bc);
 Idoor(F,-8,D-.13,.9,'78계단 쪽 유리 입구',()=>{backTo=jiOutside.arch;leave()});
 Idoor(F,8,D-.13,0,'연못 쪽 1층 출구',()=>{backTo=jiOutside.side;leave()});
 // Open corridor along the stores, functional approximations.
 for(const [x,name,c] of [[-10,'GS25',0x168e9d],[0,'BURGER KING',0xae5836],[10,'콜로세움',0x48577c]]){
  F.put(x,0,-9,8,3.3,.25,0xece4d4);
  F.put(x,0,-6.7,7.2,1,.9,c);sign(name,C+x,3.0,-8.5,.6);
  if(x===-10){for(const u of [-2,0,2]){F.put(x+u,0,-3.3,1.15,1.6,3.3,0xaaa59d);for(let i=0;i<4;i++)F.put(x+u,1.6,-4.5+i*.72,.9,.23,.6,[0x5691ba,0xa8443c,0xe2bd48,0x66a66a][i],false)}}
  else for(const u of [-2,2]){F.put(x+u,.7,-2.9,1.8,.13,1.15,0x9c754e);F.put(x+u,0,-2.9,.26,.7,.26,0x545451,false);for(const v of [-.9,.9])F.put(x+u,0,-2.9+v,1.5,.5,.36,0x7d5544,false)}
 }
 // Central stair access, schematic floor transition.
 F.put(0,0,6.8,3.4,.17,2.1,0xafaaa1);sign('2층 학생식당 ↑',C,2.8,7.3,.52);spot(C,0,6.25,2.2,'2층 식당으로 이동',()=>jigokInsideFloor('jigok'));
 const R=room('jigok','지곡회관 · 2층 학생식당',1,34,23,0xd9d2c5,0xf1e3cc,{exit:false,rc:true,ceiling:4.3});
 R.put(0,0,-10.3,22,1.1,1.3,0x8d8478);sign('해동 · 아우름홀',R.cx,3.25,-10.8,.74);
 for(const x of[-12,-7,-2.5,2.5,7,12])for(const z of[-3,2,6]){
  R.put(x,.7,z,2.2,.12,1.3,0xb07a4f);R.put(x,0,z,.3,.7,.3,0x555555,false);
  for(const s of[-1,1])R.put(x,0,z+s*1.05,1.6,.45,.4,0x6b4a32,false)
 }
 for(const x of [-14,14]){R.put(x,0,-7.5,3.4,.95,1.15,0x86705c);sign(x<0?'그여든':'위즈덤',R.cx+x,2.75,-8.3,.48)}
 const eat=(n,msg)=>[n,()=>{boost=40;beep(660);toast(msg+' (40초 동안 발이 빨라져요)')}];
 spot(R.cx,0,-8.7,2.4,'주문하기',()=>talk('배식대','오늘은 뭘 먹을까?',[eat('돈까스','3초 만에 나온 돈까스!'),eat('철솥비빔밥','뜨끈한 철솥비빔밥!'),eat('짜장면','따뜻한 짜장면!'),['다음에']]));
 R.npc(-4.5,.5,0x2e7d5b,'밥 먹는 선배','시험 기간엔 밥 먹는 시간이 유일한 휴식이야.');
 Idoor(R,0,R.d/2-.13,0,'기숙사 쪽 2층 출구',()=>{backTo=jiOutside.rear;leave()});
 R.put(14.9,0,R.d/2-2.1,2.5,.17,2.0,0xaca799);sign('1층 ↓',R.cx+14.9,2.8,R.d/2-1.7,.45);
 spot(R.cx+14.9,0,R.d/2-2.8,2.1,'1층으로 이동',()=>jigokInsideFloor('jigok1'));
}

function enterJigok(key){
 const d=JI_DOOR.find(d=>d.key===key),R=rooms[d?.room||'jigok'],arch=key==='arch';
 backTo=jiOutside[key]||jiOutside.rear;
 const x=R.cx+(arch?-8:key==='side'?8:0),y=arch?.9:0,z=R.d/2-(arch?1.5:3.0);
 warp(x,y,z,Math.PI,()=>{inRoom=R;grounded=true;pitch=.17;zoom=4.0;if(R.id==='jigok')collect('jigok');toast(R.name)});
}
function jigokInsideFloor(id){
 const R=rooms[id];if(id==='jigok')backTo=jiOutside.rear;else backTo=jiOutside.side;
 warp(R.cx,0,-R.d/2+4,0,()=>{inRoom=R;grounded=true;pitch=.17;zoom=4;if(id==='jigok')collect('jigok');toast(R.name)});
}
