'use strict';
// Three.js 기본 설정, 지형, 건물, 78계단, 해동78타워, 나무와 가로등

/* ===== 2. 기본 ===== */
const $=id=>document.getElementById(id),T3=THREE,cv=$('view');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
const renderer=new T3.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
const scene=new T3.Scene(),camera=new T3.PerspectiveCamera(58,1,.2,1200);
scene.fog=new T3.Fog(0x9fc7ea,220,850);scene.background=new T3.Color(0x9fc7ea);
const hemi=new T3.HemisphereLight(0xdceeff,0x6b7a55,2.0),sun=new T3.DirectionalLight(0xfff2d8,1.9);
sun.position.set(-60,120,80);scene.add(hemi,sun);
const mats=new Map(),mat=c=>{if(!mats.has(c))mats.set(c,new T3.MeshLambertMaterial({color:c}));return mats.get(c)};
const boxGeo=new T3.BoxGeometry(1,1,1);
function mesh(geo,m,x,y,z,parent=scene){const o=new T3.Mesh(geo,typeof m==='number'?mat(m):m);o.position.set(x,y,z);parent.add(o);return o}
function box(x,y,z,w,h,d,c,parent){const o=mesh(boxGeo,c,x,y,z,parent);o.scale.set(w,h,d);return o}
const solids=[],crowns=[];
function solid(x,z,w,d,y0,y1){solids.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,y1})}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t}
const worldSigns=[];
function sign(text,x,y,z,scale=1,parent=scene){
  const f='700 44px system-ui,sans-serif',m=document.createElement('canvas').getContext('2d');m.font=f;const w=Math.ceil(m.measureText(text).width)+36;
  const t=canvasTex(w,70,g=>{g.fillStyle='#1d2433e8';g.beginPath();g.rect(0,0,w,70);g.fill();g.fillStyle='#fff';g.font=f;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,37)});
  const s=new T3.Sprite(new T3.SpriteMaterial({map:t}));s.scale.set(w/28*scale,2.5*scale,1);s.position.set(x,y,z);parent.add(s);worldSigns.push([s,s.scale.x,s.scale.y]);return s}

/* ===== 3. 지형과 2026년 78계단 모형 ===== */
const X0=-215,X1=565,Z0=-505,Z1=700,S=2;
const GW=(X1-X0)*S,GH=(Z1-Z0)*S;
// Survey-contour interpolation, shifted so the base of the stairs is y=0.
const land=jiLand;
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
const height=(x,z)=>inStair(x,z)?stairH(x,z):cugDeck(x,z)??jiStepHeight(x,z)??land(x,z);
const groundCv=document.createElement('canvas');groundCv.width=GW;groundCv.height=GH;
function trace(g,p){g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo((x-X0)*S,(z-Z0)*S):g.moveTo((x-X0)*S,(z-Z0)*S))}
function fillPoly(g,p,c){trace(g,p);g.closePath();g.fillStyle=c;g.fill()}
function strokePath(g,p,w,c){trace(g,p);g.lineWidth=w*S;g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.stroke()}
(function paint(){
 const g=groundCv.getContext('2d',{willReadFrequently:true});g.fillStyle='#88a773';g.fillRect(0,0,GW,GH);
 let seed=16;const r=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<16000;i++){g.fillStyle=r()<.5?'#85a36f':'#8eac79';g.fillRect(r()*GW,r()*GH,3+r()*10,3+r()*10)}
 for(const a of DATA.areas)fillPoly(g,a.pts,a.id==='136186983'?'#42665b':({green:'#7d9f68',pitch:'#5d9261',parking:'#9caaa8',water:'#76b6cf'})[a.kind]);
 for(const a of DATA.areas.filter(a=>a.kind==='pitch')){
  trace(g,a.pts);g.closePath();g.lineWidth=2;g.strokeStyle='#f4f4db';g.stroke();
  const c=avg(a.pts),p=a.pts;strokePath(g,[[c[0]-8,c[1]],[c[0]+8,c[1]]],.25,'#eef1d9');
 }
 for(const a of DATA.roads.filter(r=>!['footway','path','steps','cycleway'].includes(r.kind))) {strokePath(g,a.pts,a.w+1.4,'#d5d2c3');strokePath(g,a.pts,a.w,'#838b8b');if(a.w>=9){g.setLineDash([9*S,7*S]);strokePath(g,a.pts,.18,'#e4deba');g.setLineDash([])}}
 for(const a of DATA.roads.filter(r=>['footway','path','steps','cycleway'].includes(r.kind)))strokePath(g,a.pts,a.w,'#d4cbb7');
 strokePath(g,[stPoint(-9),stPoint(ST_LEN+10)],ST_W+1.5,'#d9d7ce');
 // 기숙사 쪽 엘리베이터 문 앞으로 이어지는 포장 보행로.
 fillPoly(g,[stPoint(TOWER_A-5.7,LIFT_FACE_B),stPoint(TOWER_A+3.7,LIFT_FACE_B),stPoint(TOWER_A+3.7,-1.1),stPoint(TOWER_A-5.7,-1.1)],'#d9d7ce');
 strokePath(g,[LIFT_EXIT,stPoint(TOWER_A,-3),stPoint(-1,0)],3.4,'#d9d7ce');
 strokePath(g,[stPoint(ST_LEN+4,0),stPoint(ST_LEN+8,-10),STORM],3.5,'#d4cbb7');
 for(const b of DATA.buildings)fillPoly(g,b.pts,'#b8b5ad');
 paintJigok(g);
 {const d=doorGeom.dorm;strokePath(g,[[d.mx,d.mz],[d.x,d.z],[d.x+d.dx*5,d.z+d.dz*5]],3.0,'#d8d4c9');}
 // central plaza and the square below the new stairs
 for(const [c,r] of [[FOUNTAIN,12],[PARK,4]]){g.fillStyle='#d1c9b6';g.beginPath();g.arc((c[0]-X0)*S,(c[1]-Z0)*S,r*S,0,Math.PI*2);g.fill()}
})();
(function terrain(){
 const geo=new T3.PlaneGeometry(X1-X0,Z1-Z0,TERRAIN.nx-1,TERRAIN.nz-1);geo.rotateX(-Math.PI/2);geo.translate((X0+X1)/2,0,(Z0+Z1)/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=jiMeshLand(x,z);if(inStair(x,z))y=Math.min(y,stepH(x,z))-.32;p.setY(i,y)}geo.computeVertexNormals();
 const t=new T3.CanvasTexture(groundCv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;mesh(geo,new T3.MeshLambertMaterial({map:t}),0,0,0);
})();
// A survey-derived 2km × 2km backdrop, smoothly joined to the playable map.
// The original movement boundary stays unchanged; the surrounding hills are scenery.
(function outskirts(){
 const d=OUTER_TERRAIN,loX=d.x0,hiX=d.x0+d.step*(d.nx-1),loZ=d.z0,hiZ=d.z0+d.step*(d.nz-1);
 const patches=[[loX,hiX,loZ,Z0,2.5,10],[loX,hiX,Z1,hiZ,2.5,10],
                [loX,X0,Z0,Z1,10,2.5],[X1,hiX,Z0,Z1,10,2.5]];
 const material=new T3.MeshLambertMaterial({color:0x88a773});
 for(const [ax,bx,az,bz,sx,sz] of patches){
  const geo=new T3.PlaneGeometry(bx-ax,bz-az,Math.ceil((bx-ax)/sx),Math.ceil((bz-az)/sz));
  geo.rotateX(-Math.PI/2);geo.translate((ax+bx)/2,0,(az+bz)/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,outskirtsElevation(p.getX(i),p.getZ(i)));
  geo.computeVertexNormals();mesh(geo,material,0,0,0);
 }
})();
function polySolid(pts,y0,y1){solids.push({x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),z0:Math.min(...pts.map(p=>p[1])),z1:Math.max(...pts.map(p=>p[1])),y0,y1,pts})}
function insideSolid(b,x,z,pad=0){if(x<b.x0-pad||x>b.x1+pad||z<b.z0-pad||z>b.z1+pad)return false;return !b.pts||pointIn(x,z,b.pts)||(pad>0&&edgeDist(x,z,b.pts)<pad)}
const stRect=(a,b,w,d)=>[stPoint(a-d/2,b-w/2),stPoint(a+d/2,b-w/2),stPoint(a+d/2,b+w/2),stPoint(a-d/2,b+w/2)];
function stBox(a,b,y,w,h,d,c){const[x,z]=stPoint(a,b),o=box(x,y,z,w,h,d,c);o.rotation.y=Math.atan2(U[0],U[1]);return o}
function stHard(a,b,y,w,h,d,c){stBox(a,b,y,w,h,d,c);polySolid(stRect(a,b,w,d),y-h/2,y+h/2)}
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
function beam(a,b,r,c){const aa=new T3.Vector3(...a),bb=new T3.Vector3(...b),o=mesh(new T3.CylinderGeometry(r,r,aa.distanceTo(bb),8),c,0,0,0);o.position.copy(aa.clone().add(bb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),bb.clone().sub(aa).normalize());return o}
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
const deckGlass=new T3.MeshPhongMaterial({color:0x9fdaed,transparent:true,opacity:.25,side:T3.DoubleSide,shininess:95,specular:0xdaeff6,depthWrite:false});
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
function quad(p,q,r,s,m){
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([...p,...q,...r,...p,...r,...s],3));g.computeVertexNormals();return mesh(g,m,0,0,0)
}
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
const LIFT_LOW_Y=height(...LIFT_EXIT);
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

/* ===== 4. OSM footprint buildings ===== */
const lit=[],spots=[],DOORS={};
function spot(x,y,z,r,label,fn){const s={x,y,z,r,label,fn};spots.push(s);return s}
const facadeTextures=new Map();
function facadeTexture(color,glass){
 const key=color+':'+glass;if(facadeTextures.has(key))return facadeTextures.get(key);
 const t=canvasTex(128,128,g=>{
  g.fillStyle='#'+color.toString(16).padStart(6,'0');g.fillRect(0,0,128,128);
  if(glass){g.fillStyle='#537c8a';g.fillRect(2,2,124,124);g.fillStyle='#80b1bd';g.fillRect(5,5,49,118);g.fillStyle='#b0c9c9';g.fillRect(5,5,49,14);g.fillStyle='#566b70';g.fillRect(60,0,5,128);g.fillRect(0,64,128,4)}
  else{g.fillStyle='#d7cbb8';g.fillRect(16,18,96,77);g.fillStyle='#3d5968';g.fillRect(24,26,80,61);g.fillStyle='#91adba';g.fillRect(26,28,35,57);g.fillStyle='#ddcbb6';g.fillRect(62,24,4,65)}
 });t.wrapS=t.wrapT=T3.RepeatWrapping;facadeTextures.set(key,t);return t
}
function facadeMesh(pts,base,h,color,glass){
 const tex=facadeTexture(color,glass);
 const verts=[],uv=[];
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=Math.max(1,l/(glass?2.1:4.2)),v=Math.max(1,h/(glass?3.3:3.6));
  verts.push(a[0],base,a[1],b[0],base,b[1],b[0],base+h,b[1],a[0],base,a[1],b[0],base+h,b[1],a[0],base+h,a[1]);uv.push(0,0,u,0,u,v,0,0,u,v,0,v)
 }
 const geom=new T3.BufferGeometry();geom.setAttribute('position',new T3.Float32BufferAttribute(verts,3));geom.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
 const m=new T3.MeshLambertMaterial({map:tex,side:T3.DoubleSide,emissive:0xffcd8e,emissiveMap:tex,emissiveIntensity:0});lit.push(m);mesh(geom,m,0,0,0)
}
function flatPoly(pts,y,c){
 const shape=new T3.Shape();pts.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const geo=new T3.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);mesh(geo,typeof c==='number'?mat(c):c,0,y,0);
}
for(const b of DATA.buildings){
 if(b.id===JI_ID){const start=scene.children.length;createJigokBuilding(b);engRemember(start);continue}
 if(createEngineeringBuilding(b))continue;
 if(b.kind==='library'){createLibraryExterior(b);continue}
 if(b.id===CUG_ID){createChangeUpGround(b);continue}
 const pts=b.pts,[x,z]=avg(pts),groundMin=Math.min(...pts.map(([x,z])=>land(x,z))),base=(TERRAIN.buildingBase[b.id]??groundMin)-.15,top=base+b.h;
 // A small plinth fills any residual gap beneath buildings fitted to a sloping pad.
 if(groundMin<base-.10){
  const foundationMat=new T3.MeshLambertMaterial({color:0x9b9990,side:T3.DoubleSide});
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];
   quad([p[0],groundMin-.30,p[1]],[q[0],groundMin-.30,q[1]],[q[0],base,q[1]],[p[0],base,p[1]],foundationMat);}
  polySolid(pts,groundMin-.30,base);
 }
 if(b.id==='d21'){createRCExterior(b,base);continue}
 if(b.kind==='dormitory'||b.name.startsWith('대학원생 아파트')){decorateOtherDorm(b,base,top);continue}
 const glass=['library','glass'].includes(b.kind),c=glass?0x72aeb8:b.kind==='dormitory'?0xad7659:b.kind==='pub'?0x845d3d:b.kind==='apartments'?0xd2c1ad:b.kind==='gymnasium'?0xb2bdc3:0xb87962;
 facadeMesh(pts,base,top-base,c,glass);flatPoly(pts,top+.04,glass?0x555e62:0x9a9890);polySolid(pts,base-3,top);
 if(b.name&&!/^\d+$/.test(b.name)&&!/^posville/.test(b.name))sign(b.name.replace('포항산업과학연구원 ','RIST '),x,top+2.8,z,b.kind==='dormitory'?.64:.8);
 for(const [id,bid] of Object.entries(DOORDEF))if(bid===b.id){
  const d=doorGeom[id],y=height(d.x,d.z),o=box(d.mx+d.dx*.14,y+1.5,d.mz+d.dz*.14,3,3,.2,0x24383f);o.rotation.y=Math.atan2(d.dx,d.dz);
  const canopy=box(d.mx+d.dx*1.3,y+3.2,d.mz+d.dz*1.3,4.1,.24,2.6,0xb51b32);canopy.rotation.y=o.rotation.y;
  DOORS[id]=[d.x,y,d.z,Math.atan2(d.dx,d.dz)];spot(d.x,y,d.z,4,b.name+' 들어가기',()=>enter(id,DOORS[id]));
 }
 if(b.id==='union'){const e=doorGeom.union;const y=top;box(x,y+4,z,5,8,5,0xa75642);mesh(new T3.ConeGeometry(4.3,3,4),0x535e62,x,y+9,z).rotation.y=Math.PI/4;const face=canvasTex(128,128,g=>{g.fillStyle='#eee';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=6;g.beginPath();g.moveTo(64,22);g.lineTo(64,64);g.lineTo(90,80);g.stroke()});mesh(new T3.PlaneGeometry(3.7,3.7),new T3.MeshBasicMaterial({map:face,transparent:true}),x,y+5.5,z+2.51)}
}
createEngineeringCourt();
/* plaza, fountain, Nobel park and water */
const drops=[];
{const [x,z]=FOUNTAIN,y=height(x,z);
 mesh(new T3.CylinderGeometry(6,6.3,.8,48),0xd4cfc4,x,y+.4,z);mesh(new T3.CylinderGeometry(5.3,5.3,.09,48),0x74b5d0,x,y+.84,z);
 mesh(new T3.CylinderGeometry(.6,.9,2.3,16),0xd0cbc1,x,y+1.9,z);solid(x,z,11,11,y-1,y+.8);solid(x,z,1.5,1.5,y,y+3);
 for(let i=0;i<70;i++){const o=mesh(new T3.SphereGeometry(.075,5,4),new T3.MeshBasicMaterial({color:0xbfe6fa}),x,y,z);o.userData={a:i*2.4,p:i/70,y};drops.push(o)}
 sign('중앙분수대',x,y+5,z,.65)
}
const PED={x:PED_POS[0],z:PED_POS[1],y:height(...PED_POS)};
box(PED.x,PED.y+.8,PED.z,1.8,1.6,1.8,0x55595f);solid(PED.x,PED.z,1.8,1.8,PED.y-1,PED.y+1.6);sign('미래의 한국 과학자',PED.x,PED.y+4.3,PED.z,.65);
{const[x,z]=STATUE_POS,y=height(x,z);box(x,y+.7,z,2.4,1.4,2.4,0x77746e);box(x,y+2.3,z,1.1,1.8,.7,0x72614a);mesh(new T3.SphereGeometry(.45,12,10),0x72614a,x,y+3.6,z);solid(x,z,2.4,2.4,y-1,y+4);sign('설립이사장 조각상',x,y+5,z,.55)}
for(const a of DATA.areas.filter(q=>q.kind==='water')){
 if(a.id==='136186983'){const start=scene.children.length;createJigokLandscape();for(const o of scene.children.slice(start))if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent)ENG_STATIC.push(o);engBatch();polySolid(a.pts,JI_WATER-3,JI_WATER+1.2);continue}
 const h=(TERRAIN.waterLevel[a.id]??land(...avg(a.pts)))+.07;flatPoly(a.pts,h,new T3.MeshPhongMaterial({color:0x599eb8,shininess:42,specular:0x486c72,side:T3.DoubleSide}));
 polySolid(a.pts,h-3,h+1.2);
}
sign('지곡연못',POND_GOAL[0],height(...POND_GOAL)+2.2,POND_GOAL[1],.62);sign('폭풍의 언덕',STORM[0],height(...STORM)+3.5,STORM[1],.85);
sign('노벨동산',PARK[0],height(...PARK)+4.5,PARK[1],.85);
/* Ground vegetation distributed away from OSM paths and physical obstacles */
{let seed=99;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,g=groundCv.getContext('2d',{willReadFrequently:true}),pixels=g.getImageData(0,0,GW,GH).data,pos=[];
 function grass(x,z){const ix=(x-X0)*S|0,iz=(z-Z0)*S|0,i=(iz*GW+ix)*4;return pixels[i+1]>pixels[i]+18&&pixels[i+1]>pixels[i+2]+28}
 // Dense planting on the hillside visible in the construction rendering.
 for(let i=0;i<16;i++){const a=-5+i*2.6,b=-10-(i%3)*3.7,[x,z]=stPoint(a,b);if(!solids.some(o=>insideSolid(o,x,z,2))&&grass(x,z))pos.push([x,z,1.1+rnd()*.45])}
 // 생활관 사이 숲 (참고 항공사진). 건물 및 실제 보행로와 겹치지 않는 곳에 한정.
 for(let i=0;i<700&&pos.length<130;i++){const x=-173+rnd()*365,z=-388+rnd()*331;if(jiZone(x,z)||!grass(x,z)||!grass(x+1.4,z)||!grass(x-1.4,z)||!grass(x,z+1.4)||!grass(x,z-1.4))continue;if(solids.some(o=>insideSolid(o,x,z,2.7))||pos.some(p=>Math.hypot(p[0]-x,p[1]-z)<5.6)||Math.hypot(x-DOORS.dorm[0],z-DOORS.dorm[2])<8)continue;pos.push([x,z,.9+rnd()*.8])}
 for(let i=0;i<12000&&pos.length<1000;i++){
 const x=X0+6+rnd()*(X1-X0-12),z=Z0+6+rnd()*(Z1-Z0-12);
 if(!grass(x,z)||!grass(x+2,z)||!grass(x-2,z)||!grass(x,z+2)||!grass(x,z-2))continue;
 if(cugZone(x,z)||engZone(x,z)||jiZone(x,z))continue;
 if(solids.some(b=>insideSolid(b,x,z,2))||Math.hypot(x-FOUNTAIN[0],z-FOUNTAIN[1])<14||Math.hypot(x-PARK[0],z-PARK[1])<12||Math.hypot(x-STORM[0],z-STORM[1])<12)continue;
 const [a,b]=stCoord(x,z);if(a>-12&&a<ST_LEN+13&&Math.abs(b)<18)continue;
 if(Object.values(DOORS).some(p=>Math.hypot(p[0]-x,p[2]-z)<8))continue;
 pos.push([x,z,.75+rnd()*.9])}
 const trunk=new T3.InstancedMesh(new T3.CylinderGeometry(.24,.34,2.5,6),mat(0x796449),pos.length),crown=new T3.InstancedMesh(new T3.IcosahedronGeometry(2.05,1),new T3.MeshLambertMaterial({color:0xffffff,flatShading:true}),pos.length),m=new T3.Object3D(),cols=[0x416e43,0x567c49,0x4c884b,0x769459];
 pos.forEach(([x,z,s],i)=>{const y=land(x,z);m.scale.set(s,s*1.1,s);m.position.set(x,y+1.25*s,z);m.updateMatrix();trunk.setMatrixAt(i,m.matrix);m.position.y=y+3.6*s;m.updateMatrix();crown.setMatrixAt(i,m.matrix);crown.setColorAt(i,new T3.Color(cols[i%4]));solid(x,z,.6,.6,y-1,y+3);crowns.push([x,y+3.6*s,z,2.4*s])});scene.add(trunk,crown)
}
const bulb=new T3.MeshBasicMaterial({color:0x999999});
function lamp(x,z){const y=height(x,z);box(x,y+2.2,z,.14,4.4,.14,0x515c60);box(x,y+4.4,z,.65,.13,.24,bulb);solid(x,z,.24,.24,y-1,y+4)}
for(const b of [-1,1])for(let i=0;i<3;i++){const [x,z]=stPoint((i+.5)*ST_LEN/3,b*(ST_W/2+1.25));lamp(x,z)}
for(const p of [FOUNTAIN,LIB,PARK]){lamp(p[0]-8,p[1]+7);lamp(p[0]+8,p[1]+7)}
for(const p of [[77,-63],[104,-56],[52,-31],[123,-12]])if(!pointIn(...p,JI_POND))lamp(...p);
const stars=(()=>{const a=[];for(let i=0;i<500;i++){const u=Math.random()*Math.PI*2,v=Math.random()*1.3+.1;a.push(Math.cos(u)*Math.cos(v)*600,Math.sin(v)*600,Math.sin(u)*Math.cos(v)*600)}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(a,3));const p=new T3.Points(g,new T3.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false}));scene.add(p);return p})();
