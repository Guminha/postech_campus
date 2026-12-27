'use strict';
// 캐릭터, 실내, 게임 진행, 입력, 충돌, 카메라, 저장과 렌더링 루프

/* ===== 5. 사람 ===== */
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
const floors=[
 ['아래층 (기숙사 쪽)',LIFT_EXIT[0],LIFT_LOW_Y,LIFT_EXIT[1],LIFT_HEADING],
 ['위층 (교사 쪽)',LIFT_EXIT[0],TOWER_Y,LIFT_EXIT[1],LIFT_HEADING]
];
function lift(from){
 const to=1-from,[n,x,y,z,a]=floors[to];
 talk('해동78타워',from===0?'위층으로 올라갈까요?':'기숙사 쪽 아래층으로 내려갈까요?',[[to===1?'위층으로 올라가기':'아래층으로 내려가기',()=>warp(x,y,z,a,()=>{
  inRoom=null;toast(to===1?'왼쪽: 교사 지역 연결 통로 · 오른쪽: 전망대':'정면 왼쪽: 78계단',3900);
 })],['취소']])
}
floors.forEach(([n,x,y,z],i)=>spot(x,y,z,2.4,'승강기 타기',()=>lift(i)));

spot(PED.x,PED.y,PED.z,3.8,'좌대 살펴보기',()=>{
  const n=Object.keys(S_.got).length;
  if(n<STAMPS.length)return talk('빈 좌대',`'미래의 한국 과학자'라고 새겨져 있고, 위는 비어 있다. 스탬프를 ${STAMPS.length-n}개 더 모으면 올라설 수 있을 것 같다.`);
  talk('빈 좌대','스탬프를 모두 모았다. 올라서 볼까?',[['올라선다',finish],['아직은…']]);
});

/* ===== 6. 실내 ===== */
const rooms={};
function room(id,name,i,w,d,floorC,wallC,opts={}){
  const cx=1000+i*100,H=opts.ceiling||3.8,R={id,name,cx,cz:0,w,d,ceiling:H,rc:!!opts.rc};rooms[id]=R;
  box(cx,-.25,0,w,.5,d,floorC);
  for(const[x,z,ww,dd]of[[cx,-d/2-.2,w,.4],[cx,d/2+.2,w,.4],[cx-w/2-.2,0,.4,d],[cx+w/2+.2,0,.4,d]]){box(x,H/2,z,ww,H,dd,wallC);solid(x,z,ww,dd,-1,6)}
  if(opts.rc){box(cx,H+.08,0,w+.15,.16,d+.15,0xe4e4df);for(const a of [-1,1]){box(cx+a*(w/2-.025),.065,0,.055,.13,d,0x696f70);box(cx,.065,a*(d/2-.025),w,.13,.055,0x696f70)}}
  if(opts.exit!==false){box(cx,1.3,d/2-.02,2.2,2.6,.1,0x5a3d2a);mesh(new T3.PlaneGeometry(1.6,.5),new T3.MeshBasicMaterial({map:canvasTex(256,80,g=>{g.fillStyle='#1f8a5b';g.fillRect(0,0,256,80);g.fillStyle='#fff';g.font='700 46px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('나가기',128,42)})}),cx,3,d/2-.1).rotation.y=Math.PI;
  spot(cx,0,d/2-1.2,1.8,'밖으로 나가기',()=>leave());}
  R.put=(x,y,z,ww,h,dd,c,hard=true)=>{box(cx+x,y+h/2,z,ww,h,dd,c);if(hard)solid(cx+x,z,ww,dd,y,y+h)};
  R.npc=(x,z,shirt,who,line,ry=0)=>{const o=person(shirt);o.position.set(cx+x,0,z);o.rotation.y=ry;npcs.push(o);spot(cx+x,0,z,2.4,who+'와 대화',()=>talk(who,line))};
  return R}
buildRCInteriors();
buildJigokInteriors();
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
let quizI=0,score=0;
buildLibraryInterior();
buildChangeUpInterior();
{ const R=room('tongjip','통집',3,12,10,0x6e4a2c,0x8a5a32);
  for(const x of[-3,3])for(const z of[-2,1.5]){R.put(x,.7,z,1.8,.12,1.8,0xc99a63);R.put(x,0,z,.4,.7,.4,0x4a2f1c)}
  R.put(0,0,-4.4,6,1.1,.9,0x4a2f1c);
  R.npc(0,-3.2,0xd98c2b,'통집 사장님','어서 와! 오늘도 동문회랑 신입생 환영회로 북적북적하겠네. 음료수 한 잔 하고 가.');
}
{ const R=room('union','학생회관 매점',4,16,12,0xcfc9bd,0xf3efe6);
  for(const x of[-4,0,4]){R.put(x,0,-1.5,1,1.6,4,0x9aa4ab);for(let j=0;j<5;j++)R.put(x,1.6,-3+j*.75,.6,.35,.5,[0xf28c28,0x3b6ea5,0x2e7d5b,0xc8102e,0xf0d24a][j],false)}
  R.put(5,0,3,3,1.1,1,0x8d8478);
  R.npc(5,1.8,0x2e7d5b,'매점 직원','야식 사러 왔어요? 삼각김밥은 인기라 금방 빠져요.',0);
}

/* ===== 7. 게임 상태와 UI ===== */
const S_={got:{},T:10,done:false,started:false};
const KEY='postech-openworld-osm-v2';
function save(){try{localStorage.setItem(KEY,JSON.stringify({got:S_.got,T:S_.T,done:S_.done}))}catch{}}
function load(d){if(!d||typeof d!=='object')return;if(d.got)for(const s of STAMPS)if(d.got[s[0]])S_.got[s[0]]=1;if(typeof d.T==='number')S_.T=d.T;S_.done=!!d.done}
const P=new T3.Vector3();let vy=0,heading=0,yaw=0,pitch=.3,zoom=7,mode='title',near=null,boost=0,onBike=false,inRoom=null,backTo=null,muted=false,ac=null,grounded=true;
function beep(f,t=0){if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.09,s);g.gain.exponentialRampToValueAtTime(.001,s+.25);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.3)}
let toastT;function toast(t,ms=3200){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),ms)}
function talk(who,line,opts=[['알겠어']]){mode='talk';for(const k in keys)keys[k]=0;$('who').textContent=who;$('line').textContent=line;$('opts').replaceChildren(...opts.map(([n,fn])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('talk').hidden=true;mode='play';cv.focus({preventScroll:true});fn?.()};return b}));$('talk').hidden=false;$('prompt').hidden=true;$('opts').firstChild.focus({preventScroll:true})}
function quiz(){const[q,a,ans]=QUIZ[quizI++%QUIZ.length];talk('퀴즈',q,a.map((t,i)=>[t,()=>{if(i===ans){score++;beep(660);beep(990,.12);toast(`정답! 지금까지 ${score}문제 맞혔어요.`)}else{beep(180);toast(`아쉬워요. 정답은 ${a[ans]}`)}}]))}
function collect(id){if(S_.got[id])return;S_.got[id]=1;const s=STAMPS.find(s=>s[0]===id),n=Object.keys(S_.got).length;beep(523);beep(659,.1);beep(784,.2);
  toast(`🏅 ${s[1]} 스탬프! (${n}/${STAMPS.length})\n${s[5]}${n===STAMPS.length?'\n전부 모았어요! 노벨동산의 빈 좌대로 가 보세요.':''}`,5200);hud();save()}
function hud(){$('count').textContent=`🏅 스탬프 ${Object.keys(S_.got).length}/${STAMPS.length}${S_.done?' · 미래의 과학자':''}`}
function sleep(t){fade(()=>{S_.T=t;toast(t<12?'좋은 아침!':t<20?'노을이 지고 있어요.':'밤이 됐어요. 창문마다 불이 켜졌네요.');save()})}
function fade(fn){$('fade').classList.add('on');mode='warp';near=null;$('prompt').hidden=true;setTimeout(()=>{fn();$('fade').classList.remove('on');mode='play';stampCheck();findNear();},260)}
let snapCam=true;
function place(x,y,z,a){P.set(x,y,z);vy=0;heading=a;yaw=a+Math.PI;const rc=x>900&&Object.values(rooms).some(r=>r.rc&&Math.abs(x-r.cx)<r.w/2+1);pitch=rc?.13:x>900?.45:.3;zoom=rc?3.0:x>900?5.5:7;snapCam=true}
function warp(x,y,z,a,after){fade(()=>{onBike=false;$('bikeBtn').classList.remove('on');place(x,y,z,a);after?.()})}
function enter(id,out){if(id==="jigok")return enterJigok("rear");if(id==="changeup")return cgiEnter(2);if(id==="library")return libraryEnter(1);const R=rooms[id];backTo=out;warp(R.cx,0,R.d/2-3.6,Math.PI,()=>{inRoom=R;if(STAMPS.some(s=>s[0]===id))collect(id)})}
const DORM_OUT=DOORS.dorm;
function leave(){if(inRoom?.changeup)return cgiExit(cgiFloor(P.y)===0?0:2);if(inRoom?.library)return libraryExit(libWhichFloor(P.y)>=5?5:1);const o=backTo||DORM_OUT;warp(o[0],o[1],o[2],o[3],()=>inRoom=null)}
function home(){inRoom=rooms.dorm;backTo=DORM_OUT;const [x,z,a]=inRoom.spawn;place(inRoom.cx+x,0,z,a);pitch=.10;zoom=2.6}
let statue=null;
function finish(){S_.done=true;save();hud();statue??=person(0xc8102e);statue.position.set(PED.x,PED.y+1.6,PED.z);statue.visible=true;beep(523);beep(659,.15);beep(784,.3);beep(1046,.45);confettiT=6;
  talk('🎉 미래의 과학자','빈 좌대에 당신이 올라섰다. 스탬프 12개를 모두 모은 캠퍼스 탐험 완료!',[['계속 돌아다니기']])}
const confetti=[];let confettiT=0;
for(let i=0;i<140;i++){const o=box(0,-99,0,.22,.04,.16,[0xc8102e,0xf28c28,0xf0d24a,0x3b6ea5,0x2e7d5b][i%5]);o.userData={dx:Math.random()*10-5,dz:Math.random()*10-5,p:Math.random()};confetti.push(o)}


/* ===== 8. 조작 ===== */
const keys={};let jumpQ=0,runToggle=false,joy=[0,0];
addEventListener('keydown',e=>{
  if(mode==='title')return;
  if(e.code==='Escape'){if(mode==='panel')closePanel();else if(mode==='talk'){$('talk').hidden=true;mode='play'}return}
  if(e.code==='KeyM'){mode==='panel'?closePanel():openMap();return}
  if(mode!=='play')return;
  if(/^(Arrow|Space)/.test(e.code))e.preventDefault();
  if(!e.repeat){if(e.code==='KeyE')interact();if(e.code==='Space')jumpQ=.15;if(e.code==='KeyQ')toggleBike()}
  keys[e.code]=1});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const ptrs=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);cv.focus({preventScroll:true})});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p||mode==='title')return;
  if(ptrs.size===2){const o=[...ptrs].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);zoom=clamp(zoom*a/(b||1),3,30)}
  else{yaw-=(e.clientX-p[0])*.006;pitch=clamp(pitch+(e.clientY-p[1])*.005,-.15,1.35)}
  p[0]=e.clientX;p[1]=e.clientY});
for(const t of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(t,e=>ptrs.delete(e.pointerId));
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(1+e.deltaY*.001),3,30)},{passive:false});
{const st=$('stick'),knob=st.firstElementChild;let id=null;
 const mv=e=>{if(e.pointerId!==id)return;const r=st.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy=[x,y];knob.style.transform=`translate(${x*38}px,${y*38}px)`};
 st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',mv);
 for(const t of['pointerup','pointercancel'])st.addEventListener(t,()=>{id=null;joy=[0,0];knob.style.transform=''})}
$('jump').onpointerdown=e=>{e.preventDefault();jumpQ=.15};
$('run').onclick=()=>{runToggle=!runToggle;$('run').classList.toggle('on',runToggle)};
$('bikeBtn').onclick=()=>toggleBike();
$('prompt').onclick=()=>interact();
$('mini').onclick=openMap;
$('panel').addEventListener('pointerdown',e=>{if(e.target===$('panel'))closePanel()});
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'소리 켜기':'소리 끄기'};
function toggleBike(){if(mode!=='play')return;if(inRoom)return toast('실내에서는 자전거를 탈 수 없어요.');if(inStair(P.x,P.z)||engFlight(P.x,P.z)||jiStepHeight(P.x,P.z)!==null)return toast('계단은 걸어서!');onBike=!onBike;$('bikeBtn').classList.toggle('on',onBike);beep(onBike?880:440)}
function interact(){if(mode==='play')near?.fn()}

/* ===== 9. 이동 ===== */
const activeSolids=()=>inRoom?.changeup?CGI_SOLIDS:inRoom?.library?LIB_SOLIDS:solids;
function ground(x,z,y){if(inRoom?.changeup)return cgiGround(x,z,y);let g=inRoom?0:height(x,z);for(const b of activeSolids())if(!b.step&&b.y1<=y+.55&&b.y1>g&&insideSolid(b,x,z))g=b.y1;
 if(inRoom?.library){const h=libStairHeight(x,z);if(h!==null&&h<=y+.55&&h>g)g=h}return g}
const hit=(b,x,z,y)=>insideSolid(b,x,z,.33)&&b.y1>y+.55&&b.y0<y+1.7;
// 계단 난간에 비스듬히 닿으면 덜덜거리지 않고 스쳐 지나가게 한 위치를 돌려준다. 계단 밖이면 null.
function railSlide(dx,dz){
  if(inRoom?.library){
    const S=LIB_SPIRAL,x=P.x-LIB_IN_X,r=Math.hypot(x,P.z),h=libStairHeight(P.x,P.z);
    if(h===null||Math.abs(P.y-h)>1.5||r<S.ri||r>S.ro-.3)return null;
    const nx=x+dx,nz=P.z+dz,nr=Math.hypot(nx,nz),s=libSpiralS(nx,nz);if(s<0||s>S.end)return null;
    const open=libSpiralLanding(s-1.8)&&libSpiralLanding(s+1.8); // 난간 끝 모서리에 걸리지 않게 조금 지나서 열어 준다
    const k=clamp(nr,S.ri+.39,open?Infinity:S.ro-.39)/nr;return[LIB_IN_X+nx*k,nz*k];
  }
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
  if(!inRoom&&engZone(P.x,P.z))axes=[ENG_U,ENG_V].map(([a,b])=>{const k=dx*a+dz*b;return[a*k,b*k]});
  if(!inRoom&&cugZone(P.x,P.z))axes=[CUG_A,CUG_B].map(([a,b])=>{const k=dx*a+dz*b;return[a*k,b*k]});
  for(const[ax,az]of axes){
    const x=P.x+ax,z=P.z+az;
    if(activeSolids().some(b=>hit(b,x,z,P.y)&&!hit(b,P.x,P.z,P.y)))continue;
    if(!inRoom){const g=ground(x,z,P.y),current=ground(P.x,P.z,P.y),rise=g-Math.max(P.y,current);if(rise>Math.hypot(ax,az)*.85+(inStair(x,z)||engFlight(x,z)||jiStepHeight(x,z)!==null||nearLibraryBridge(x,z)?.4:.06))continue}
    if((inRoom?.library||inRoom?.changeup)&&grounded&&P.y-ground(x,z,P.y)>1.0)continue;
    if((!inRoom||inRoom?.library||inRoom?.changeup)&&grounded){const next=ground(x,z,P.y);if(next>P.y&&next-P.y<=.55)P.y=next;}
    P.x=x;P.z=z}
  if(!inRoom){P.x=clamp(P.x,X0+2,X1-2);P.z=clamp(P.z,Z0+2,Z1-2)}}
let walkT=0,windSaid=false;
function move(dt){
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy[1],r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy[0];
  const len=Math.hypot(f,r);if(len>1){f/=len;r/=len}
  const run=keys.ShiftLeft||keys.ShiftRight||runToggle;
  let speed=((inRoom?.library||inRoom?.changeup)?(run?6.5:4.2):inRoom?.rc?(run?4.5:2.9):onBike?(run?28:18):(run?12:6))*(boost>0?1.35:1);boost-=dt;
  if(!inRoom&&(inStair(P.x,P.z)||engFlight(P.x,P.z)))speed*=.72;
  if(inRoom?.changeup&&cgiStairHeight(P.x,P.z,P.y)!==null)speed=Math.min(speed,run?4.6:3.5); // 계단에서는 조금 천천히
  const moving=len>.08;
  if(moving){
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw),dx=fx*f-fz*r,dz=fz*f+fx*r;
    heading=Math.atan2(dx,dz);const n=Math.ceil(speed*dt/.3);for(let i=0;i<n;i++)push(dx*speed*dt/n,dz*speed*dt/n);
    walkT+=dt*speed*1.6;
  }
  const windy=!inRoom&&Math.hypot(P.x-STORM[0],P.z-STORM[1])<18;
  if(windy){const gust=(1.2+Math.max(0,Math.sin(performance.now()/900))*2.2)*(onBike?1.5:1);push(-gust*dt,0);if(!windSaid){windSaid=true;toast('휘이이잉— 바람이 거세요!')}}else windSaid=false;
  const g=ground(P.x,P.z,P.y);
  if(jumpQ>0&&grounded&&!onBike){vy=7;beep(392)}jumpQ-=dt;
  vy-=20*dt;P.y+=vy*dt;if(inRoom?.rc&&P.y>inRoom.ceiling-2.04){P.y=inRoom.ceiling-2.04;vy=Math.min(vy,0)}
  if(P.y<=g||(grounded&&vy<=0&&P.y-g<.45)){P.y=g;vy=0;grounded=true}else grounded=false;
  me.position.copy(P);me.rotation.y=heading;
  const swing=onBike?Math.sin(walkT*.5)*.5*(moving?1:0):moving?Math.sin(walkT)*.75:0,u=me.userData;
  u.legs[0].rotation.x=onBike?-1+swing:swing;u.legs[1].rotation.x=onBike?-1-swing:-swing;
  u.arms[0].rotation.x=onBike?-1.1:-swing;u.arms[1].rotation.x=onBike?-1.1:swing;
  bike.visible=onBike;if(onBike){bike.position.copy(P);bike.rotation.y=heading;me.position.y+=.35}
  return windy}
const look=new T3.Vector3(),want=new T3.Vector3();
let camY=0,camDist=0;
function camBlocked(x,y,z){
  if(inRoom?.changeup)return CGI_SOLIDS.some(b=>!b.see&&insideSolid(b,x,z,.055)&&y>b.y0&&y<b.y1);
  if(inRoom?.library)return LIB_SOLIDS.some(b=>!b.see&&insideSolid(b,x,z,.055)&&y>b.y0&&y<b.y1);
  if(inRoom?.rc)return Math.abs(x-inRoom.cx)>inRoom.w/2-.15||Math.abs(z)>inRoom.d/2-.15||y>inRoom.ceiling-.15||solids.some(b=>insideSolid(b,x,z,.065)&&y>b.y0&&y<b.y1);
  if(inRoom)return false;
  return y<height(x,z)+.3||solids.some(b=>!b.see&&b.x1-b.x0>2&&insideSolid(b,x,z)&&y>b.y0&&y<b.y1)||crowns.some(c=>Math.hypot(x-c[0],y-c[1],z-c[2])<c[3]);
}
function cam(dt){
  // 눈높이는 부드럽게 따라가고, 시선 방향은 yaw/pitch 그대로 유지해 화면이 끄덕이지 않게 한다.
  const eye=P.y+(inRoom?.rc?1.57:1.7);
  if(snapCam||Math.abs(eye-camY)>2.5)camY=eye;else camY+=(eye-camY)*(1-Math.exp(-dt*12));
  look.set(P.x,camY,P.z);
  const dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
  const max=inRoom?.rc?Math.min(zoom,4.5):(inRoom?.library||inRoom?.changeup)?Math.min(zoom,4.8):zoom;
  const indoor=inRoom?.rc||inRoom?.library||inRoom?.changeup,step=indoor?.2:.4,blocked=t=>camBlocked(look.x+dx*t,look.y+dy*t,look.z+dz*t);
  let dist=max;
  for(let t=indoor?.22:1,clear=0;;t+=step){
    const u=Math.min(t,max);
    if(blocked(u)){let a=clear,b=u;for(let i=0;i<7;i++){const m=(a+b)/2;if(blocked(m))b=m;else a=m}dist=Math.max(indoor?.12:1.2,a-(indoor?.26:.6));break}
    clear=u;if(u>=max)break}
  // 장애물 앞에서는 빠르게 당기고, 풀릴 때는 천천히 물러난다.
  if(snapCam)camDist=dist;else camDist+=(dist-camDist)*(1-Math.exp(-dt*(dist<camDist?22:4)));
  want.set(look.x+dx*camDist,look.y+dy*camDist,look.z+dz*camDist);
  if(inRoom){want.x=clamp(want.x,inRoom.cx-inRoom.w/2+.3,inRoom.cx+inRoom.w/2-.3);want.z=clamp(want.z,-inRoom.d/2+.3,inRoom.d/2-.3);want.y=clamp(want.y,.6,inRoom.rc||inRoom.library||inRoom.changeup?inRoom.ceiling-.15:6)}
  else want.y=Math.max(want.y,height(want.x,want.z)+.4);
  camera.position.copy(want);snapCam=false;
  camera.lookAt(look);me.visible=!((inRoom?.rc||inRoom?.library||inRoom?.changeup)&&camera.position.distanceTo(look)<1.0)}
const day=new T3.Color(0x9fc7ea),dusk=new T3.Color(0xf0a37a),night=new T3.Color(0x0d1530),sky=new T3.Color();
function world(dt,t){
  LIB_INTERIOR.visible=!!inRoom?.library;
  CGI_GROUP.visible=!!inRoom?.changeup;
  for(const [s,w,h] of worldSigns){const d=camera.position.distanceTo(s.position);const k=Math.min(1,d/45);s.scale.set(w*k,h*k,1);s.visible=d<210;}
  jigokAnimate(t);
 const h=S_.T,nightK=h<5||h>=20?1:h<7?(7-h)/2:h>18?(h-18)/2:0,duskK=Math.max(0,1-Math.abs(h-18.3)/1.8,1-Math.abs(h-6)/1.3);
  sky.copy(day).lerp(night,nightK).lerp(dusk,duskK*.75);scene.background.copy(sky);scene.fog.color.copy(sky);
  const indoor=!!inRoom;hemi.groundColor.set(indoor?0xc6c6c5:0x6b7a55);hemi.intensity=indoor?2.2:lerp(2,.55,nightK);sun.intensity=indoor?.8:lerp(1.9,.15,nightK);
  stars.visible=nightK>.5&&!indoor;stars.position.copy(camera.position);bulb.color.set(nightK>.4||duskK>.6?0xfff0b0:0x999999);for(const m of lit)m.emissiveIntensity=nightK*.55;
  for(const d of drops){const u=d.userData,p=(u.p+t*.6)%1,r=p*4.2;d.position.set(FOUNTAIN[0]+Math.cos(u.a)*r,u.y+3.3+p*3-p*p*5.4,FOUNTAIN[1]+Math.sin(u.a)*r)}
  confettiT-=dt;for(const c of confetti){const u=c.userData;if(confettiT<=0){c.position.y=-99;continue}const p=(u.p+t*.35)%1;c.position.set(PED.x+u.dx,PED.y+9-p*9,PED.z+u.dz);c.rotation.set(t*3+u.dx,t*2,u.dz)}
}
function findNear(){near=null;let best=1e9;for(const s of spots){const d=Math.hypot(P.x-s.x,P.z-s.z);if(d<s.r&&Math.abs(P.y-s.y)<2.2&&d/s.r<best){best=d/s.r;near=s}}
  const b=$('prompt');b.hidden=!near||mode!=='play';if(near){const t=matchMedia('(pointer:coarse)').matches?near.label:'E · '+near.label;if(b.textContent!==t)b.textContent=t}}
function stampCheck(){if(inRoom)return;for(const[id,n,x,z,r,msg,y]of STAMPS){if(typeof x!=='number'||S_.got[id])continue;
  if(id==='tower'){if(Math.abs(P.y-TOWER_Y)<1.2&&Math.hypot(P.x-TOWER_DECK[0],P.z-TOWER_DECK[1])<r)collect(id)}else if(Math.hypot(P.x-x,P.z-z)<r&&Math.abs(P.y-height(x,z))<3)collect(id)}}
const AREAS=[['RC · 11층 테라스',p=>RC_TERRACE&&Math.abs(p.y-RC_TERRACE.y)<1.7&&pointIn(p.x,p.z,RC_TERRACE.pts)],['78계단',p=>inStair(p.x,p.z)],['체인지업 그라운드',p=>cugZone(p.x,p.z)],['폭풍의 언덕',p=>Math.hypot(p.x-STORM[0],p.z-STORM[1])<20],['지곡회관 · 지곡연못',p=>jiZone(p.x,p.z)],['기숙사·생활 지역',p=>p.z<-45||Math.hypot(p.x-ST_BOTTOM[0],p.z-ST_BOTTOM[1])<13],['노벨동산',p=>Math.hypot(p.x-PED.x,p.z-PED.z)<35],['박태준학술정보관 일대',p=>Math.hypot(p.x-LIB[0],p.z-LIB[1])<85],['RIST 지역',p=>p.z>490],['교사 지역',()=>true]];
let slowT=0,last=performance.now();
function step(dt,t){
  if(mode==='play'){S_.T=(S_.T+dt/40)%24;move(dt);if(onBike&&inStair(P.x,P.z))onBike=false;stampCheck()}
  if(mode==='title'){const a=t*.045;camera.position.set(Math.sin(a)*65,48,Math.cos(a)*65);camera.lookAt(0,7,0)}else cam(dt);
  world(dt,t);if(mode!=='title'){findNear();slowT-=dt;if(slowT<=0){slowT=.1;drawMini();updateGuide();
    $('place').textContent=inRoom?.changeup?inRoom.name+' · '+CGI_NAMES[cgiFloor(P.y)]:inRoom?.library?inRoom.name+' · '+libWhichFloor(P.y)+'층':inRoom?inRoom.name:inStair(P.x,P.z)?`78계단  ${stepNumber(P.x,P.z)} / 78`:AREAS.find(a=>a[1](P))[0];
    const hh=S_.T|0,mm=(S_.T%1*60)|0;$('clock').textContent=`${String(hh).padStart(2,'0')}:${String(mm-mm%10).padStart(2,'0')}`}}
  renderer.render(scene,camera)}
function tick(ms){const dt=Math.min(.05,(ms-last)/1000);last=ms;step(dt,ms/1000);requestAnimationFrame(tick)}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?70:58;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function begin(resume){
  S_.started=true;try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{}
  if(resume){const[x,y,z]=resume.p;place(x,y,z,resume.heading||0);inRoom=rooms[resume.room]||null;backTo=resume.backTo||DORM_OUT}else home();
  if(S_.done){statue??=person(0xc8102e);statue.position.set(PED.x,PED.y+1.6,PED.z)}
  mode='play';$('title').hidden=true;$('hud').hidden=false;hud();cv.focus({preventScroll:true});
  if(!resume)toast(matchMedia('(pointer:coarse)').matches?'좋은 아침! RC 2인실입니다. 현관문에서 복도로 나가 보세요.':'좋은 아침! RC 2인실입니다. S로 현관문 앞까지 가서 E로 복도에 나가세요.',4500)}
$('start').onclick=()=>begin();
function boot(hot){
  try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
  load(hot.state);if(hot.p)begin(hot)}
boot({});
requestAnimationFrame(tick);
window.__game={P,S_,solids,height,ground,keys,step,warp,enter,leave,openMap,spots,rooms,STAMPS,get state(){return{mode,inRoom:inRoom?.id,onBike,near:near?.label}},set yaw(v){yaw=v;snapCam=true},set pitch(v){pitch=v},set zoom(v){zoom=v;snapCam=true}};
