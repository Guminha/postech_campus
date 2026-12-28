'use strict';
function person(shirt,pants=0x2f3b52,hair=0x2a1d18){
  const g=new T3.Group(),part=(x,y,w,h,d,c)=>{const p=new T3.Group();p.position.set(x,y,0);g.add(p);box(0,-h/2,0,w,h,d,c,p);return p};
  g.userData.legs=[part(-.17,.8,.26,.8,.3,pants),part(.17,.8,.26,.8,.3,pants)];
  box(0,1.15,0,.66,.72,.38,shirt,g);g.userData.arms=[part(-.43,1.47,.18,.7,.22,shirt),part(.43,1.47,.18,.7,.22,shirt)];
  mesh(new T3.SphereGeometry(.27,14,12),0xf0c6a0,0,1.82,0,g);mesh(new T3.SphereGeometry(.29,14,8,0,7,0,Math.PI/2),hair,0,1.86,-.02,g);
  for(const x of[-.09,.09])box(x,1.82,.26,.05,.07,.03,0x222222,g);box(0,1.15,-.3,.46,.56,.22,0x44505f,g);
  scene.add(g);return g}
const me=person(0xc8102e);
// SWING-inspired low-poly shared electric scooter. Forward is local +Z.
const scooter=(()=>{
  const g=new T3.Group(),white=0xe6e8e9,black=0x20242a,rubber=0x141619,metal=0x8b9297;
  const wheels=[],R=.25;
  const rod=(a,b,r,c,parent=g)=>{
    const v=new T3.Vector3(...a),w=new T3.Vector3(...b),d=w.clone().sub(v);
    const o=mesh(new T3.CylinderGeometry(r,r,d.length(),10),c,0,0,0,parent);
    o.position.copy(v).add(w).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize());return o;
  };
  const label=(words,w,h,ink,bg)=>{
    const t=canvasTex(256,64,(ctx,W,H)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.fillStyle=ink;ctx.font='900 45px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,W/2,H/2+1)});
    return new T3.MeshBasicMaterial({map:t,side:T3.FrontSide});
  };
  for(const z of[-.79,.79]){
    const wheel=new T3.Group();wheel.position.set(0,R,z);g.add(wheel);wheels.push(wheel);
    mesh(new T3.TorusGeometry(.188,.062,8,24),rubber,0,0,0,wheel).rotation.y=Math.PI/2;
    mesh(new T3.CylinderGeometry(.178,.178,.105,20),black,0,0,0,wheel).rotation.z=Math.PI/2;
    mesh(new T3.CylinderGeometry(.088,.088,.134,12),metal,0,0,0,wheel).rotation.z=Math.PI/2;
    for(const x of[-.057,.057])for(let i=0;i<5;i++){const a=i*Math.PI*2/5;box(x,Math.sin(a)*.135,Math.cos(a)*.135,.012,.045,.045,0x505860,wheel).rotation.x=a}
    // Upper half-shell fenders, fixed while wheels rotate.
    const guard=mesh(new T3.CylinderGeometry(.276,.276,.18,24,1,true,0,Math.PI),new T3.MeshLambertMaterial({color:black,side:T3.DoubleSide}),0,R,z,g);
    guard.rotation.z=Math.PI/2;
  }
  // Low deck, black grip surface and white side panels. No saddle or pedals.
  box(0,.155,-.03,.43,.16,1.17,white,g);
  box(0,.24,-.03,.40,.025,1.12,black,g);
  for(let z=-.52;z<.49;z+=.065)box(0,.254,z,.36,.006,.011,0x3a3e42,g);
  const sideLogo=label('SWING',.67,.10,'#161b21','#e6e8e9');
  for(const x of[-.216,.216]){
    const l=mesh(new T3.PlaneGeometry(.66,.103),sideLogo,x,.157,-.03,g);l.rotation.y=x>0?Math.PI/2:-Math.PI/2;
    box(x*.96,.19,-.70,.03,.065,.19,black,g);
    box(x*.99,.20,-.74,.032,.039,.12,0xc22935,g);
  }
  box(0,.18,-.68,.24,.12,.31,black,g);
  box(0,.18,.58,.24,.15,.35,white,g);
  // Front neck, suspension fork, stem and removable battery housing.
  rod([0,.23,.48],[0,.55,.75],.10,white);
  for(const x of[-.09,.09]){rod([x,.25,.79],[x,.54,.75],.048,black);rod([x,.43,.77],[x,.65,.73],.025,metal)}
  rod([0,.51,.75],[0,1.34,.55],.063,white);
  rod([0,.53,.745],[0,.75,.697],.071,black);
  const pack=new T3.Group();pack.position.set(0,.86,.62);pack.rotation.x=-.23;g.add(pack);
  box(0,0,0,.165,.50,.19,black,pack);
  const mark=label('SWING',.40,.08,'#ffffff','#20242a');
  for(const x of[-.084,.084]){
    const markSide=mesh(new T3.PlaneGeometry(.38,.078),mark,x,0,0,pack);
    markSide.rotation.set(0,x>0?Math.PI/2:-Math.PI/2,Math.PI/2);
    box(x*1.25,.55,.75,.012,.14,.065,0xeaa84e,g).rotation.x=-.12;
  }
  // Straight handlebars, rubber grips, brake lever, console and lamps.
  rod([-.47,1.34,.55],[.47,1.34,.55],.032,black);
  for(const x of[-.385,.385])rod([x-.105,1.34,.55],[x+.105,1.34,.55],.048,rubber);
  rod([-.39,1.31,.61],[-.23,1.31,.60],.016,metal);
  box(0,1.36,.56,.19,.10,.17,black,g);
  box(0,1.416,.55,.115,.012,.09,0x9fb8bc,g);
  box(0,1.35,.655,.12,.067,.022,new T3.MeshBasicMaterial({color:0xe9f7ff}),g);
  box(0,.43,-.96,.12,.055,.028,new T3.MeshBasicMaterial({color:0xd53035}),g);
  g.name='SWING scooter';g.userData.wheels=wheels;g.userData.radius=R;g.userData.deckTop=.258;
  scene.add(g);g.visible=false;return g;
})();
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

