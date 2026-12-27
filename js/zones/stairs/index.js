'use strict';
const inStair=(x,z)=>{const[a,b]=stCoord(x,z);return a>=0&&a<=ST_LEN&&Math.abs(b)<=ST_W/2};
const stairSegments=[];let cursor=0;
for(let f=0;f<6;f++){for(let i=1;i<=13;i++){const n=f*13+i;stairSegments.push({start:cursor,end:cursor+TREAD,step:n,h:ST_RISE*n/78});cursor+=TREAD}
 if(f<5){stairSegments.push({start:cursor,end:cursor+LANDING,step:(f+1)*13,h:ST_RISE*(f+1)/6,landing:true});cursor+=LANDING}}
const stairAt=a=>stairSegments.find(s=>a<s.end)||stairSegments.at(-1);
const stepH=(x,z)=>stairAt(stCoord(x,z)[0]).h;
// 걷는 높이는 디딤판 중심을 잇는 경사면(층계참은 평지). 계단 모양은 그대로 두고
// 캐릭터와 카메라만 한 칸(15cm)씩 튀지 않고 매끄럽게 오르내린다.
const stairFlights=Array.from({length:6},(_,f)=>{const t=stairSegments.filter(s=>!s.landing&&Math.floor((s.step-1)/13)===f);return[t[0].start,t.at(-1).end,ST_RISE*f/6]});
const stairH=(x,z)=>{const a=stCoord(x,z)[0];let h=0;for(const[s0,s1,h0]of stairFlights){if(a<s0-TREAD/2)break;h=h0+clamp((a-s0+TREAD/2)/(s1-s0),0,1)*ST_RISE/6}return a<.8?lerp(land(x,z),h,clamp(a/.8,0,1)):h}; // 맨 아랫단은 지면과 이어 준다
const stepNumber=(x,z)=>stairAt(stCoord(x,z)[0]).step;
const stRect=(a,b,w,d)=>[stPoint(a-d/2,b-w/2),stPoint(a+d/2,b-w/2),stPoint(a+d/2,b+w/2),stPoint(a-d/2,b+w/2)];
function stBox(a,b,y,w,h,d,c){const[x,z]=stPoint(a,b),o=box(x,y,z,w,h,d,c);o.rotation.y=Math.atan2(U[0],U[1]);return o}
function stHard(a,b,y,w,h,d,c){stBox(a,b,y,w,h,d,c);polySolid(stRect(a,b,w,d),y-h/2,y+h/2)}
let LIFT_LOW_Y;
function buildStairs(){
const granite=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#dad9d3';g.fillRect(0,0,w,h);let s=5;for(let i=0;i<1900;i++){s=s*16807%2147483647;const x=s%w;s=s*16807%2147483647;const y=s%h;g.fillStyle=i%2?'#a9aba23b':'#fff6';g.fillRect(x,y,1+i%2,1)}});
const granMat=new T3.MeshLambertMaterial({map:granite,color:0xe6e4e0});
for(const seg of stairSegments){
 const a=(seg.start+seg.end)/2,d=seg.end-seg.start;
 stBox(a,0,seg.h-.39,ST_W,.78,d+.015,granMat);
 if(!seg.landing)stBox(seg.start+.035,0,seg.h+.006,ST_W,.018,.055,0xb8b9b5);
}
for(const side of [-1,1]){
 for(let i=0;i<16;i++){const a=(i+.5)*ST_LEN/16,h=stairAt(a).h;
  stHard(a,side*(ST_W/2+.35),h-.18,.5,1.05,ST_LEN/16+.02,0xc4c7c5);
  stBox(a,side*(ST_W/2+.35),h+.42,.58,.11,ST_LEN/16+.03,0xe0e0db);
  if(i%3===1){stBox(a,side*(ST_W/2-.15),h+.19,.1,.08,.48,0xffecbe)}
 }
}
for(const b of [-2.1,2.1]){
 for(let f=0;f<6;f++){const seg=stairSegments.filter(s=>!s.landing&&Math.floor((s.step-1)/13)===f);const a0=seg[0].start+.13,a1=seg.at(-1).end-.12,h0=stairAt(a0).h,h1=stairAt(a1).h;
  const p=stPoint(a0,b),q=stPoint(a1,b);beam([p[0],h0+1.05,p[1]],[q[0],h1+1.05,q[1]],.045,0x879194);
  for(let i=0;i<=3;i++){const a=a0+(a1-a0)*i/3;stBox(a,b,stairAt(a).h+.51,.075,1.02,.075,0x879194)}
 }}
// Wood benches on widened side zones (visual model; not a surveyed construction plan).
for(const seg of stairSegments.filter(s=>s.landing)){
 const a=(seg.start+seg.end)/2,y=seg.h,b=4.65;
 stHard(a,b,y+.25,2.05,.5,.62,0x8f6746);
 for(let j=0;j<4;j++)stBox(a-.27+j*.18,b,y+.53,2.15,.07,.17,0xb68757);
}
for(const b of [-4.7,4.7])stHard(-3,b,land(...stPoint(-3,b))+.25,2.6,.5,.65,0xa6aaa8);
const stairSign=canvasTex(1024,192,g=>{g.fillStyle='#c8102e';g.font='900 130px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('POSTECH',512,102)});
{const p=stPoint(-4.5,0),o=mesh(new T3.PlaneGeometry(6,1.15),new T3.MeshBasicMaterial({map:stairSign,transparent:true,side:T3.DoubleSide}),p[0],land(...p)+.78,p[1]);o.rotation.y=Math.atan2(U[0],U[1])+Math.PI}
sign('78계단',...(()=>{const p=stPoint(0);return [p[0],land(...p)+4.2,p[1]]})(),.85);
/* ===== 해동78타워 V2: 기숙사 시점의 건축 외형과 동선 ===== */
const shaftW=SHAFT_WIDTH,shaftD=SHAFT_DEPTH,shaftA=TOWER_A,shaftB=TOWER_B,shaftH=TOWER_Y+6.0;
const metal=0x707b81,shaftColor=0x222b30;
const bronze=[0x332f2e,0x564c42,0x847363,0xa69780,0x4a4947,0x20292e,0x65696b,0xb3a18a];
const mirrorTex=canvasTex(128,256,(g,w,h)=>{
 const grad=g.createLinearGradient(0,0,w,h);
 grad.addColorStop(0,'#18252a');grad.addColorStop(.35,'#34484e');grad.addColorStop(.57,'#536773');grad.addColorStop(.7,'#253035');grad.addColorStop(1,'#151d21');
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.fillStyle='#c7ac7c29';g.beginPath();g.moveTo(0,0);g.lineTo(w,40);g.lineTo(w,112);g.lineTo(0,65);g.fill();
 g.fillStyle='#11191d50';g.fillRect(0,h*.7,w,h*.3);
});
const mirrorMat=new T3.MeshPhongMaterial({map:mirrorTex,shininess:88,specular:0x9dabae,color:0xd1dbe2});
// 독립 승강기 기둥: 보행교 몸체에 묻히지 않고 계단 반대편(왼쪽)에서 지면부터 올라온다.
stHard(shaftA,shaftB,shaftH/2,shaftW,shaftH,shaftD,shaftColor);
// 양 옆 및 뒤는 어두운 금속 바탕에 세로로 엇갈린 브론즈 패널.
for(const side of [-1,1]){
 for(let n=0;n<4;n++){
 const bw=shaftW/4,bb=shaftB-shaftW/2+(n+.5)*bw;
 let y=0,j=0;
 while(y<shaftH-.14){const h=Math.min(1.25+((n*3+j*5+(side+1))%4)*.32,shaftH-y-.08);if(h<=0)break;
 stBox(shaftA+side*(shaftD/2+.028),bb,y+h/2,bw-.035,h-.035,.065,bronze[(n*7+j*3+(side+1))%bronze.length]);y+=h;j++}
 }
}
for(let n=0;n<5;n++){
 const d=shaftD/5,a=shaftA-shaftD/2+(n+.5)*d;let y=0,j=0;
 while(y<shaftH-.13){const h=Math.min(1.2+((n*5+j*3)%4)*.38,shaftH-y-.08);if(h<=0)break;
 stBox(a,shaftB-shaftW/2-.028,y+h/2,.065,h-.035,d-.035,bronze[(n*5+j*7)%bronze.length]);y+=h;j++}
}
// 78계단 쪽 정면: 길게 이어지는 어두운 반사 유리와 금속 수직 프레임.
stBox(shaftA,LIFT_FACE_B+.045,shaftH/2,.09,shaftH-.18,shaftD-.13,mirrorMat);
for(let i=0;i<4;i++)stBox(shaftA-shaftD/2+.12+i*(shaftD-.24)/3,LIFT_FACE_B+.125,shaftH/2,.22,shaftH-.08,.26,bronze[i%2?2:5]);
for(let y=3.6;y<shaftH;y+=3.15)stBox(shaftA,LIFT_FACE_B+.10,y,.13,.075,shaftD-.12,0x63696c);
stBox(shaftA,shaftB,shaftH+.10,shaftW+.20,.22,shaftD+.18,0x464d50);
// 전망 보행교: 아래쪽으로 깊어지는 강철 거더와 넓은 캔틸레버 끝. 상부는 평평한 보행면.
function deckSection(a,b,y){const p=stPoint(a,b);return [p[0],y,p[1]]}
const bridgeSide=new T3.MeshPhongMaterial({color:0x68737a,shininess:38,specular:0x929ca1,side:T3.DoubleSide});
const bridgeBottom=new T3.MeshLambertMaterial({color:0x606a73,emissive:0x22292e,emissiveIntensity:.35,side:T3.DoubleSide});
const bridgeFloor=new T3.MeshLambertMaterial({color:0xd4d4ce,side:T3.DoubleSide});
for(let i=0;i<DECK_PROFILE.length-1;i++){
 const [a,bi,h]=DECK_PROFILE[i],[c,bj,k]=DECK_PROFILE[i+1],y=TOWER_Y;
 const p=deckSection(a,bi,y),q=deckSection(c,bj,y),r=deckSection(c,DECK_NEAR_B,y),s=deckSection(a,DECK_NEAR_B,y);
 const pp=deckSection(a,bi,y-h),qq=deckSection(c,bj,y-k),rr=deckSection(c,DECK_NEAR_B,y-k),ss=deckSection(a,DECK_NEAR_B,y-h);
 quad(p,q,r,s,bridgeFloor);quad(pp,ss,rr,qq,bridgeBottom);
 quad(p,pp,qq,q,bridgeSide);quad(s,r,rr,ss,bridgeSide);
 if(i===0)quad(p,s,ss,pp,bridgeSide);
 if(i===DECK_PROFILE.length-2)quad(q,qq,rr,r,bridgeSide);
 polySolid([stPoint(a,bi),stPoint(c,bj),stPoint(c,DECK_NEAR_B),stPoint(a,DECK_NEAR_B)],y-Math.max(h,k),y);
 // 금속 거더의 이음부 및 상부 보행면 가장자리.
 for(let t=.08;t<1;t+=2.0/(c-a)){
  const u=a+(c-a)*t,bb=lerp(bi,bj,t),hh=lerp(h,k,t);
  for(const edge of [bb,DECK_NEAR_B])beam(deckSection(u,edge,y-.03),deckSection(u,edge,y-hh+.03),.012,0x919ba0);
 }
}
function glassRail(a0,b0,a1,b1){
 const d=Math.hypot(a1-a0,b1-b0);if(d<.03)return;
 const y=TOWER_Y,dx=a1-a0,db=b1-b0,na=-db/d*.055,nb=dx/d*.055;
 polySolid([stPoint(a0+na,b0+nb),stPoint(a1+na,b1+nb),stPoint(a1-na,b1-nb),stPoint(a0-na,b0-nb)],y,y+1.20);
 const count=Math.max(1,Math.ceil(d/1.85));
 for(let i=0;i<count;i++){
  const t=i/count,u=(i+1)/count,at=lerp(a0,a1,t),bt=lerp(b0,b1,t),au=lerp(a0,a1,u),bu=lerp(b0,b1,u);
  quad(deckSection(at,bt,y+.13),deckSection(au,bu,y+.13),deckSection(au,bu,y+1.15),deckSection(at,bt,y+1.15),deckGlass);
  const p=stPoint(at,bt);box(p[0],y+.61,p[1],.068,1.22,.068,0x899498);
 }
 beam(deckSection(a0,b0,y+1.18),deckSection(a1,b1,y+1.18),.036,0x9eafb4);
 beam(deckSection(a0,b0,y+.09),deckSection(a1,b1,y+.09),.028,0x89969b);
}
glassRail(DECK_START,DECK_NEAR_B,DECK_END,DECK_NEAR_B);
glassRail(DECK_START,DECK_PROFILE[0][1],DECK_START,DECK_NEAR_B);
for(let i=0;i<DECK_PROFILE.length-1;i++){
 const [a,b]=DECK_PROFILE[i],[c,d]=DECK_PROFILE[i+1];
 // 상부 출입문 앞만 열고 나머지 타워 쪽 난간은 모두 유지한다.
 for(const [u,v] of [[a,Math.min(c,shaftA-1.48)],[Math.max(a,shaftA+1.48),c]])if(v>u+.02)glassRail(u,lerp(b,d,(u-a)/(c-a)),v,lerp(b,d,(v-a)/(c-a)));
}
// 언덕의 기초에서 보행교 쪽으로 기울어진 은회색 지지대(사진의 사선 기둥).
for(const b of [DECK_B-.9,DECK_B+.9]){
 const a=TOWER_A+6.2,c=TOWER_A+15.8,p=stPoint(a,b),q=stPoint(c,b),base=land(...p);
 stBox(a,b,base+.11,.86,.32,.86,0x9b9f9b);
 beam([p[0],base+.22,p[1]],[q[0],TOWER_Y-1.02,q[1]],.25,0xaeb8bc);
}
// 지상 포장 면을 타워에서 계단 하단까지 넓혀 돌출 보행교 아래를 통행할 수 있게 한다.
LIFT_LOW_Y=height(...LIFT_EXIT);
function makeLiftDoor(y,floorLabel){
 const a=shaftA,b=LIFT_FACE_B+.14;
 stBox(a,b,y+1.46,.14,2.92,2.88,0x1c2428);
 stBox(a,b+.08,y+1.35,.088,2.58,2.42,0x48575d);
 for(const side of [-1,1]){
  stBox(a+side*.60,b+.14,y+1.35,.1,2.56,1.17,0xadb5b6);
  stBox(a+side*1.34,b+.18,y+1.46,.18,2.92,.19,0x69767b);
 }
 stBox(a,b+.17,y+2.78,.2,.24,2.88,0x778388);
 stBox(a+1.62,b+.20,y+1.28,.18,.44,.22,0x202a2e);
 stBox(a+1.62,b+.30,y+1.30,.045,.11,.10,0xe3c48b);
 const tex=canvasTex(256,64,g=>{g.fillStyle='#202a2d';g.fillRect(0,0,256,64);g.fillStyle='#cce8ed';g.font='700 39px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(floorLabel,128,32)});
 const [x,z]=stPoint(a,b+.28),label=mesh(new T3.PlaneGeometry(1.28,.32),new T3.MeshBasicMaterial({map:tex}),x,y+3.07,z);label.rotation.y=LIFT_HEADING;
}
makeLiftDoor(LIFT_LOW_Y,'1F');makeLiftDoor(TOWER_Y,'2F');
// 정면 위쪽의 시설명은 외벽에 고정, 방향 안내는 상부 통로 안쪽에 표시.
const towerNameTex=canvasTex(512,96,g=>{g.fillStyle='#293337';g.fillRect(0,0,512,96);g.fillStyle='#e8e5db';g.font='700 48px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('해동78타워',256,48)});
{const [x,z]=stPoint(shaftA,LIFT_FACE_B+.15),label=mesh(new T3.PlaneGeometry(3.7,.69),new T3.MeshBasicMaterial({map:towerNameTex}),x,shaftH-.62,z);label.rotation.y=LIFT_HEADING;}
{const l=stPoint(TOWER_A+6,DECK_B),r=stPoint(DECK_START+2,DECK_B);
 sign('교사 지역 · 연결 통로',l[0],TOWER_Y+2.2,l[1],.55);
 sign('전망대',r[0],TOWER_Y+2.1,r[1],.55);
}
const topWay=stPoint(ST_LEN+7,5);
sign('교사 지역',topWay[0],land(...topWay)+3,topWay[1],.66);
const bottomWay=stPoint(-6,5);
sign('기숙사 방면',bottomWay[0],land(...bottomWay)+3,bottomWay[1],.66);

}
function registerLiftSpots(){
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

}
function paintStairsMap(g){
 for(const seg of stairSegments){const p=stRect((seg.start+seg.end)/2,0,ST_W,seg.end-seg.start);fillPoly(g,p,seg.landing?'#f1eee5':'#ccc9bd')}
 fillPoly(g,stRect(TOWER_A,TOWER_B,SHAFT_WIDTH,SHAFT_DEPTH),'#475569');
 fillPoly(g,DECK_OUTLINE,'#8194a6');
}
function paintStairsGround(g){
 strokePath(g,[stPoint(-9),stPoint(ST_LEN+10)],ST_W+1.5,'#d9d7ce');
 // 기숙사 쪽 엘리베이터 문 앞으로 이어지는 포장 보행로.
 fillPoly(g,[stPoint(TOWER_A-5.7,LIFT_FACE_B),stPoint(TOWER_A+3.7,LIFT_FACE_B),stPoint(TOWER_A+3.7,-1.1),stPoint(TOWER_A-5.7,-1.1)],'#d9d7ce');
 strokePath(g,[LIFT_EXIT,stPoint(TOWER_A,-3),stPoint(-1,0)],3.4,'#d9d7ce');
 strokePath(g,[stPoint(ST_LEN+4,0),stPoint(ST_LEN+8,-10),STORM],3.5,'#d4cbb7');
}
CampusZones.register('stairs',{
 order:0,
 walkHeight:(x,z)=>inStair(x,z)?stairH(x,z):null,
 staircase:inStair, slowWalk:inStair,
 terrainCut:(x,z,y)=>inStair(x,z)?Math.min(y,stepH(x,z))-.32:null,
 groundBeforeBuildings:paintStairsGround,
 beforeBuildings:buildStairs, actors:registerLiftSpots,
 mapAfterZoneDetails:paintStairsMap
});
