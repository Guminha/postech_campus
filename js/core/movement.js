'use strict';
const roomAdapter=()=>CampusZones.room(inRoom?.id);
const activeSolids=()=>roomAdapter()?.solids?.()??solids;
const multiLevel=()=>!!roomAdapter()?.multiLevel;
function ground(x,z,y){const adapter=roomAdapter();if(adapter?.ground)return adapter.ground(x,z,y);let g=inRoom?0:height(x,z);for(const b of activeSolids())if(!b.step&&b.y1<=y+.55&&b.y1>g&&insideSolid(b,x,z))g=b.y1;
 if(adapter?.stairHeight){const h=adapter.stairHeight(x,z);if(h!==null&&h<=y+.55&&h>g)g=h}return g}
const hit=(b,x,z,y)=>insideSolid(b,x,z,.33)&&b.y1>y+.55&&b.y0<y+1.7;
// 계단 난간에 비스듬히 닿으면 덜덜거리지 않고 스쳐 지나가게 한 위치를 돌려준다. 계단 밖이면 null.
function railSlide(dx,dz){
  const adapter=roomAdapter();if(adapter?.railSlide)return adapter.railSlide(dx,dz);
  if(inRoom||!inStair(P.x,P.z))return null;
  const m=ST_W/2-.25,[a,b]=stCoord(P.x+dx,P.z+dz);
  if(Math.abs(stCoord(P.x,P.z)[1])>m+.02||a<0||a>ST_LEN)return null;
  return stPoint(a,clamp(b,-m,m));
}
function push(dx,dz){
  const slide=railSlide(dx,dz);
  if(slide&&!activeSolids().some(b=>hit(b,...slide,P.y)&&!hit(b,P.x,P.z,P.y))){
    if(grounded){const next=ground(...slide,P.y);if(next>P.y&&next-P.y<=.55)P.y=next}
    [P.x,P.z]=slide;return}
  // 비스듬한 체인지업 그라운드 주변은 건물 축 방향으로 나눠 벽에 닿아도 부드럽게 미끄러진다.
  let axes=[[dx,0],[0,dz]];
  if(!inRoom){const basis=CampusZones.first("movementAxes",P.x,P.z);if(basis)axes=basis.map(([a,b])=>{const k=dx*a+dz*b;return[a*k,b*k]})}
  for(const[ax,az]of axes){
    const x=P.x+ax,z=P.z+az;
    if(activeSolids().some(b=>hit(b,x,z,P.y)&&!hit(b,P.x,P.z,P.y)))continue;
    if(!inRoom){const g=ground(x,z,P.y),current=ground(P.x,P.z,P.y),rise=g-Math.max(P.y,current);if(rise>Math.hypot(ax,az)*.85+(CampusZones.any("staircase",x,z)||CampusZones.any("stepAllowance",x,z)?.4:.06))continue}
    if((multiLevel())&&grounded&&P.y-ground(x,z,P.y)>1.0)continue;
    if((!inRoom||multiLevel())&&grounded){const next=ground(x,z,P.y);if(next>P.y&&next-P.y<=.55)P.y=next;}
    P.x=x;P.z=z}
  if(!inRoom){P.x=clamp(P.x,X0+2,X1-2);P.z=clamp(P.z,Z0+2,Z1-2)}}
let walkT=0,windSaid=false;
function syncPlayerPose(walkSwing=0,distance=0){
  me.position.copy(P);me.rotation.y=heading;
  const u=me.userData;
  for(let i=0;i<2;i++){
    const side=i===0?-1:1;
    u.legs[i].position.x=side*(onScooter?.075:.17);
    u.legs[i].position.z=onScooter?side*.20:0;
    u.legs[i].rotation.x=onScooter?side*.035:side*-walkSwing;
    u.arms[i].rotation.x=onScooter?-1.02:side*walkSwing;
  }
  scooter.visible=onScooter;
  if(onScooter){
    scooter.position.copy(P);scooter.rotation.y=heading;
    me.position.y+=scooter.userData.deckTop;
    for(const w of scooter.userData.wheels)w.rotation.x=(w.rotation.x+distance/scooter.userData.radius)%(2*Math.PI);
  }
}
function scooterStaircase(){return !inRoom&&CampusZones.any("staircase",P.x,P.z)}
function move(dt){
  if(onScooter&&(inRoom||scooterStaircase()))setScooterMounted(false);
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy[1],r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy[0];
  const len=Math.hypot(f,r);if(len>1){f/=len;r/=len}
  const run=keys.ShiftLeft||keys.ShiftRight||runToggle;
  let speed=((multiLevel())?(run?6.5:4.2):inRoom?.rc?(run?4.5:2.9):onScooter?(run?18:14):(run?12:6))*(boost>0?1.35:1);boost-=dt;
  if(!inRoom&&(CampusZones.any("slowWalk",P.x,P.z)))speed*=.72;
  speed=Math.min(speed,roomAdapter()?.speedLimit?.(run)??Infinity);
  const moving=len>.08,oldX=P.x,oldZ=P.z;
  if(moving){
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw),dx=fx*f-fz*r,dz=fz*f+fx*r;
    heading=Math.atan2(dx,dz);const n=Math.max(1,Math.ceil(speed*dt/.3));
    for(let i=0;i<n;i++){
      push(dx*speed*dt/n,dz*speed*dt/n);
      if(onScooter&&scooterStaircase()){setScooterMounted(false);toast('계단에서는 스윙에서 내려 걸어가요.');break}
    }
    walkT+=dt*speed*1.6;
  }
  const windy=!inRoom&&Math.hypot(P.x-STORM[0],P.z-STORM[1])<18;
  if(windy){const gust=(1.2+Math.max(0,Math.sin(performance.now()/900))*2.2)*(onScooter?1.5:1);push(-gust*dt,0);if(!windSaid){windSaid=true;toast('휘이이잉— 바람이 거세요!')}}else windSaid=false;
  const g=ground(P.x,P.z,P.y);
  if(jumpQ>0&&grounded&&!onScooter){vy=7;beep(392)}jumpQ-=dt;
  vy-=20*dt;P.y+=vy*dt;if(inRoom?.rc&&P.y>inRoom.ceiling-2.04){P.y=inRoom.ceiling-2.04;vy=Math.min(vy,0)}
  if(P.y<=g||(grounded&&vy<=0&&P.y-g<.45)){P.y=g;vy=0;grounded=true}else grounded=false;
  syncPlayerPose(moving?Math.sin(walkT)*.75:0,Math.hypot(P.x-oldX,P.z-oldZ));
  return windy}
const look=new T3.Vector3(),want=new T3.Vector3();
let camY=0,camDist=0;
function camBlocked(x,y,z){
  if(multiLevel())return activeSolids().some(b=>!b.see&&insideSolid(b,x,z,.055)&&y>b.y0&&y<b.y1);
  if(inRoom?.rc)return Math.abs(x-inRoom.cx)>inRoom.w/2-.15||Math.abs(z)>inRoom.d/2-.15||y>inRoom.ceiling-.15||solids.some(b=>insideSolid(b,x,z,.065)&&y>b.y0&&y<b.y1);
  if(inRoom)return false;
  return y<height(x,z)+.3||solids.some(b=>!b.see&&b.x1-b.x0>2&&insideSolid(b,x,z)&&y>b.y0&&y<b.y1)||crowns.some(c=>Math.hypot(x-c[0],y-c[1],z-c[2])<c[3]);
}
function cam(dt){
  // 눈높이는 부드럽게 따라가고, 시선 방향은 yaw/pitch 그대로 유지해 화면이 끄덕이지 않게 한다.
  const eye=P.y+(inRoom?.rc?1.57:1.7)+(onScooter?scooter.userData.deckTop:0);
  if(snapCam||Math.abs(eye-camY)>2.5)camY=eye;else camY+=(eye-camY)*(1-Math.exp(-dt*12));
  look.set(P.x,camY,P.z);
  const dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
  const max=inRoom?.rc?Math.min(zoom,4.5):(multiLevel())?Math.min(zoom,4.8):zoom;
  const indoor=inRoom?.rc||multiLevel(),step=indoor?.2:.4,blocked=t=>camBlocked(look.x+dx*t,look.y+dy*t,look.z+dz*t);
  let dist=max;
  for(let t=indoor?.22:1,clear=0;;t+=step){
    const u=Math.min(t,max);
    if(blocked(u)){let a=clear,b=u;for(let i=0;i<7;i++){const m=(a+b)/2;if(blocked(m))b=m;else a=m}dist=Math.max(indoor?.12:1.2,a-(indoor?.26:.6));break}
    clear=u;if(u>=max)break}
  // 장애물 앞에서는 빠르게 당기고, 풀릴 때는 천천히 물러난다.
  if(snapCam)camDist=dist;else camDist+=(dist-camDist)*(1-Math.exp(-dt*(dist<camDist?22:4)));
  want.set(look.x+dx*camDist,look.y+dy*camDist,look.z+dz*camDist);
  if(inRoom){want.x=clamp(want.x,inRoom.cx-inRoom.w/2+.3,inRoom.cx+inRoom.w/2-.3);want.z=clamp(want.z,-inRoom.d/2+.3,inRoom.d/2-.3);want.y=clamp(want.y,.6,inRoom.rc||multiLevel()?inRoom.ceiling-.15:6)}
  else want.y=Math.max(want.y,height(want.x,want.z)+.4);
  camera.position.copy(want);snapCam=false;
  camera.lookAt(look);me.visible=!((inRoom?.rc||multiLevel())&&camera.position.distanceTo(look)<1.0)}
