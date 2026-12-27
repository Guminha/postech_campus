'use strict';
function person(shirt,pants=0x2f3b52,hair=0x2a1d18){
  const g=new T3.Group(),part=(x,y,w,h,d,c)=>{const p=new T3.Group();p.position.set(x,y,0);g.add(p);box(0,-h/2,0,w,h,d,c,p);return p};
  g.userData.legs=[part(-.17,.8,.26,.8,.3,pants),part(.17,.8,.26,.8,.3,pants)];
  box(0,1.15,0,.66,.72,.38,shirt,g);g.userData.arms=[part(-.43,1.47,.18,.7,.22,shirt),part(.43,1.47,.18,.7,.22,shirt)];
  mesh(new T3.SphereGeometry(.27,14,12),0xf0c6a0,0,1.82,0,g);mesh(new T3.SphereGeometry(.29,14,8,0,7,0,Math.PI/2),hair,0,1.86,-.02,g);
  for(const x of[-.09,.09])box(x,1.82,.26,.05,.07,.03,0x222222,g);box(0,1.15,-.3,.46,.56,.22,0x44505f,g);
  scene.add(g);return g}
const me=person(0xc8102e);
const bike=new T3.Group();{const ring=new T3.TorusGeometry(.38,.06,6,18);for(const z of[-.6,.6])mesh(ring,0x222222,0,.44,z,bike).rotation.y=Math.PI/2;box(0,.7,0,.09,.09,1.1,0xf28c28,bike);box(0,.9,-.3,.09,.45,.09,0xf28c28,bike);box(0,1.0,.55,.09,.65,.09,0xf28c28,bike);box(0,1.32,.55,.6,.07,.07,0x333333,bike);box(0,1.12,-.3,.22,.09,.35,0x222222,bike)}
scene.add(bike);bike.visible=false;
const npcs=[];
const NPC_POINTS=[stPoint(-9,-4),stPoint(ST_LEN+7,-9),STORM,[DOORS.dorm[0]+4,DOORS.dorm[2]+4],[C5_OUT.x,C5_OUT.z+4],[PED.x+3,PED.z+4],[CLOCK[0]-3,CLOCK[1]+4],[DOORS.library[0]-4,DOORS.library[2]+3],POND_GOAL,[FOUNTAIN[0]+9,FOUNTAIN[1]+4],[PARK[0]-7,PARK[1]+3],[DOORS.jigok[0]+3,DOORS.jigok[2]+3]];
NPC_POINTS.forEach(([x,z],i)=>{
 const[who,line]=TIPS[i],o=person([0x3b6ea5,0x2e7d5b,0x6b4fa0,0xd98c2b,0x555b66,0xf0f0f0][i%6]),y=height(x,z);
 o.position.set(x,y,z);o.rotation.y=i*2;npcs.push(o);spot(x,y,z,2.5,who+'와 대화',()=>{o.rotation.y=Math.atan2(P.x-x,P.z-z);talk(who,line)});
});
// 승강기에서 내리는 위치는 두 층 모두 동일한 평면 위치, 시선은 78계단 방향.
CampusZones.run("actors");
spot(PED.x,PED.y,PED.z,3.8,'좌대 살펴보기',()=>{
  const n=Object.keys(S_.got).length;
  if(n<STAMPS.length)return talk('빈 좌대',`'미래의 한국 과학자'라고 새겨져 있고, 위는 비어 있다. 스탬프를 ${STAMPS.length-n}개 더 모으면 올라설 수 있을 것 같다.`);
  talk('빈 좌대','스탬프를 모두 모았다. 올라서 볼까?',[['올라선다',finish],['아직은…']]);
});

