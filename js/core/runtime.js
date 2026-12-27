'use strict';
const day=new T3.Color(0x9fc7ea),dusk=new T3.Color(0xf0a37a),night=new T3.Color(0x0d1530),sky=new T3.Color();
function world(dt,t){

  for(const [s,w,h] of worldSigns){const d=camera.position.distanceTo(s.position);const k=Math.min(1,d/45);s.scale.set(w*k,h*k,1);s.visible=d<210;}
  CampusZones.run("frame",t);
 const h=S_.T,nightK=h<5||h>=20?1:h<7?(7-h)/2:h>18?(h-18)/2:0,duskK=Math.max(0,1-Math.abs(h-18.3)/1.8,1-Math.abs(h-6)/1.3);
  sky.copy(day).lerp(night,nightK).lerp(dusk,duskK*.75);scene.background.copy(sky);scene.fog.color.copy(sky);
  const indoor=!!inRoom;winterSnow.update(dt,t,camera.position,!indoor);hemi.groundColor.set(indoor?0xc6c6c5:0x6b7a55);hemi.intensity=indoor?2.2:lerp(2,.55,nightK);sun.intensity=indoor?.8:lerp(1.9,.15,nightK);
  stars.visible=nightK>.5&&!indoor;stars.position.copy(camera.position);bulb.color.set(nightK>.4||duskK>.6?0xfff0b0:0x999999);for(const m of lit)m.emissiveIntensity=nightK*.55;
  for(const d of drops){const u=d.userData,p=(u.p+t*.6)%1,r=p*4.2;d.position.set(FOUNTAIN[0]+Math.cos(u.a)*r,u.y+3.3+p*3-p*p*5.4,FOUNTAIN[1]+Math.sin(u.a)*r)}
  confettiT-=dt;for(const c of confetti){const u=c.userData;if(confettiT<=0){c.position.y=-99;continue}const p=(u.p+t*.35)%1;c.position.set(PED.x+u.dx,PED.y+9-p*9,PED.z+u.dz);c.rotation.set(t*3+u.dx,t*2,u.dz)}
}
function findNear(){near=null;let best=1e9;for(const s of spots){const d=Math.hypot(P.x-s.x,P.z-s.z);if(d<s.r&&Math.abs(P.y-s.y)<2.2&&d/s.r<best){best=d/s.r;near=s}}
  const b=$('prompt');b.hidden=!near||mode!=='play';if(near){const t=matchMedia('(pointer:coarse)').matches?near.label:'E · '+near.label;if(b.textContent!==t)b.textContent=t}}
function stampCheck(){if(inRoom)return;for(const[id,n,x,z,r,msg,y]of STAMPS){if(typeof x!=='number'||S_.got[id])continue;
  if(id==='tower'){if(Math.abs(P.y-TOWER_Y)<1.2&&Math.hypot(P.x-TOWER_DECK[0],P.z-TOWER_DECK[1])<r)collect(id)}else if(Math.hypot(P.x-x,P.z-z)<r&&Math.abs(P.y-height(x,z))<3)collect(id)}}
function outsideArea(p){
 if(inStair(p.x,p.z))return `78계단  ${stepNumber(p.x,p.z)} / 78`;
 const custom=CampusZones.area(p);
 const fallback=[
  [30,'폭풍의 언덕',()=>Math.hypot(p.x-STORM[0],p.z-STORM[1])<20],
  [50,'기숙사·생활 지역',()=>p.z<-45||Math.hypot(p.x-ST_BOTTOM[0],p.z-ST_BOTTOM[1])<13],
  [60,'노벨동산',()=>Math.hypot(p.x-PED.x,p.z-PED.z)<35],
  [70,'박태준학술정보관 일대',()=>Math.hypot(p.x-LIB[0],p.z-LIB[1])<85],
  [80,'RIST 지역',()=>p.z>490],[90,'교사 지역',()=>true]
 ].find(a=>a[2]());
 return custom&&custom.priority<fallback[0]?custom.label:fallback[1];
}
let slowT=0,last=performance.now();
function step(dt,t){
  if(mode==='play'){S_.T=(S_.T+dt/SECONDS_PER_GAME_HOUR)%24;move(dt);if(onBike&&inStair(P.x,P.z))onBike=false;stampCheck()}
  if(mode==='title'){const a=t*.045;camera.position.set(Math.sin(a)*65,48,Math.cos(a)*65);camera.lookAt(0,7,0)}else cam(dt);
  world(dt,t);if(mode!=='title'){findNear();slowT-=dt;if(slowT<=0){slowT=.1;drawMini();updateGuide();
    $('place').textContent=roomAdapter()?.place?.()??(inRoom?inRoom.name:outsideArea(P));
    updateClock()}}
  renderer.render(scene,camera)}
function tick(ms){const dt=Math.min(.05,(ms-last)/1000);last=ms;step(dt,ms/1000);requestAnimationFrame(tick)}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?70:58;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function begin(resume){
  S_.started=true;try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{}
  if(resume){const[x,y,z]=resume.p;place(x,y,z,resume.heading||0);inRoom=rooms[resume.room]||null;backTo=resume.backTo||DORM_OUT}else home();
  if(S_.done){statue??=person(0xc8102e);statue.position.set(PED.x,PED.y+1.6,PED.z)}
  mode='play';$('title').hidden=true;$('hud').hidden=false;hud();updateClock();cv.focus({preventScroll:true});
  if(!resume)toast(matchMedia('(pointer:coarse)').matches?'좋은 아침! RC 2인실입니다. 현관문에서 복도로 나가 보세요.':'좋은 아침! RC 2인실입니다. S로 현관문 앞까지 가서 E로 복도에 나가세요.',4500)}
$('start').onclick=()=>begin();
function boot(hot){
  try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
  load(hot.state);if(hot.p){if(Number.isFinite(hot.state?.T))S_.T=((hot.state.T%24)+24)%24;begin(hot)}}
boot({});
requestAnimationFrame(tick);
window.__game={P,S_,solids,height,ground,keys,step,warp,enter,leave,openMap,spots,rooms,STAMPS,get state(){return{mode,inRoom:inRoom?.id,onBike,near:near?.label}},set yaw(v){yaw=v;snapCam=true},set pitch(v){pitch=v},set zoom(v){zoom=v;snapCam=true}};
