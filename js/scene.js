'use strict';
// Three.js 기본 설정, 지형, 건물, 78계단, 해동78타워, 나무와 가로등

/* ===== 2. 기본 ===== */
const $=id=>document.getElementById(id),T3=THREE,cv=$('view');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
const renderer=new T3.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
const scene=new T3.Scene(),camera=new T3.PerspectiveCamera(58,1,.2,1200);
scene.fog=new T3.Fog(0x9fc7ea,150,520);scene.background=new T3.Color(0x9fc7ea);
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
const HILL=ST_RISE;
function land(x,z){
 // 표고 자료는 제공되지 않아 계단을 기준으로 시각적 고도만 근사한다.
 const [a,b]=stCoord(x,z),t=(a+Math.min(12,Math.abs(b)*.13))/(ST_LEN+Math.min(24,Math.abs(b)*.23));
 return HILL*sm(t)+1.4*sm((z-330)/280);
}
const inStair=(x,z)=>{const[a,b]=stCoord(x,z);return a>=0&&a<=ST_LEN&&Math.abs(b)<=ST_W/2};
const stairSegments=[];let cursor=0;
for(let f=0;f<6;f++){for(let i=1;i<=13;i++){const n=f*13+i;stairSegments.push({start:cursor,end:cursor+TREAD,step:n,h:ST_RISE*n/78});cursor+=TREAD}
 if(f<5){stairSegments.push({start:cursor,end:cursor+LANDING,step:(f+1)*13,h:ST_RISE*(f+1)/6,landing:true});cursor+=LANDING}}
const stairAt=a=>stairSegments.find(s=>a<s.end)||stairSegments.at(-1);
const stairH=(x,z)=>stairAt(stCoord(x,z)[0]).h;
const stepNumber=(x,z)=>stairAt(stCoord(x,z)[0]).step;
const height=(x,z)=>inStair(x,z)?stairH(x,z):land(x,z);
const groundCv=document.createElement('canvas');groundCv.width=GW;groundCv.height=GH;
function trace(g,p){g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo((x-X0)*S,(z-Z0)*S):g.moveTo((x-X0)*S,(z-Z0)*S))}
function fillPoly(g,p,c){trace(g,p);g.closePath();g.fillStyle=c;g.fill()}
function strokePath(g,p,w,c){trace(g,p);g.lineWidth=w*S;g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.stroke()}
(function paint(){
 const g=groundCv.getContext('2d',{willReadFrequently:true});g.fillStyle='#88a773';g.fillRect(0,0,GW,GH);
 let seed=16;const r=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<16000;i++){g.fillStyle=r()<.5?'#85a36f':'#8eac79';g.fillRect(r()*GW,r()*GH,3+r()*10,3+r()*10)}
 for(const a of DATA.areas)fillPoly(g,a.pts,({green:'#7d9f68',pitch:'#5d9261',parking:'#9caaa8',water:'#76b6cf'})[a.kind]);
 for(const a of DATA.areas.filter(a=>a.kind==='pitch')){
  trace(g,a.pts);g.closePath();g.lineWidth=2;g.strokeStyle='#f4f4db';g.stroke();
  const c=avg(a.pts),p=a.pts;strokePath(g,[[c[0]-8,c[1]],[c[0]+8,c[1]]],.25,'#eef1d9');
 }
 for(const a of DATA.roads.filter(r=>!['footway','path','steps','cycleway'].includes(r.kind))) {strokePath(g,a.pts,a.w+1.4,'#d5d2c3');strokePath(g,a.pts,a.w,'#838b8b');if(a.w>=9){g.setLineDash([9*S,7*S]);strokePath(g,a.pts,.18,'#e4deba');g.setLineDash([])}}
 for(const a of DATA.roads.filter(r=>['footway','path','steps','cycleway'].includes(r.kind)))strokePath(g,a.pts,a.w,'#d4cbb7');
 strokePath(g,[stPoint(-9),stPoint(ST_LEN+10)],ST_W+1.5,'#d9d7ce');
 // 기숙사 쪽 엘리베이터 문 앞으로 이어지는 포장 보행로.
 strokePath(g,[LIFT_EXIT,stPoint(TOWER_A,-3),stPoint(-1,0)],3.4,'#d9d7ce');
 strokePath(g,[stPoint(ST_LEN+4,0),stPoint(ST_LEN+8,-10),STORM],3.5,'#d4cbb7');
 for(const b of DATA.buildings)fillPoly(g,b.pts,'#b8b5ad');
 // central plaza and the square below the new stairs
 for(const [c,r] of [[FOUNTAIN,12],[PARK,4]]){g.fillStyle='#d1c9b6';g.beginPath();g.arc((c[0]-X0)*S,(c[1]-Z0)*S,r*S,0,Math.PI*2);g.fill()}
})();
(function terrain(){
 const geo=new T3.PlaneGeometry(X1-X0,Z1-Z0,260,400);geo.rotateX(-Math.PI/2);geo.translate((X0+X1)/2,0,(Z0+Z1)/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=land(x,z);if(inStair(x,z))y=Math.min(y,stairH(x,z))-.32;p.setY(i,y)}geo.computeVertexNormals();
 const t=new T3.CanvasTexture(groundCv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;mesh(geo,new T3.MeshLambertMaterial({map:t}),0,0,0);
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
/* 해동78타워: 승강기 문은 두 층 모두 78계단 쪽(+V)을 향한다. */
const shaftW=SHAFT_WIDTH,shaftD=SHAFT_DEPTH,shaftA=TOWER_A,shaftB=TOWER_B,shaftH=TOWER_Y+5.4;
const shaftColor=0x303a40,metal=0x626d72,glass=new T3.MeshLambertMaterial({color:0x82b9cf,transparent:true,opacity:.38,side:T3.DoubleSide});
stHard(shaftA,shaftB,shaftH/2,shaftW,shaftH,shaftD,shaftColor);
// 어두운 유리 및 불규칙한 금속 외장.
const panelColors=[0x263e43,0x59656a,0x9c9990,0xbeb4a5,0x454e50,0x728083];
for(let y=.45,iy=0;y<shaftH-1;y+=1.75,iy++)for(const side of [-1,1]){
 for(let n=-1;n<=1;n++)stBox(shaftA+n*2.23,shaftB+side*(shaftW/2+.025),y+.8,.045,1.68,2.16,panelColors[(iy*5+(n+1)*3+(side+1))%panelColors.length]);
 for(let n=-1;n<=1;n++)stBox(shaftA+side*(shaftD/2+.025),shaftB+n*1.72,y+.8,1.65,1.68,.045,panelColors[(iy*3+(n+1)*5+(side+1))%panelColors.length]);
}
stBox(shaftA,shaftB,shaftH+.12,shaftW+.12,.24,shaftD+.12,metal);
// 전망대는 승강기 문에서 오른쪽(-U), 교사 지역 보행교는 왼쪽(+U).
const da=(DECK_START+DECK_END)/2,db=DECK_B,deckW=DECK_WIDTH,deckD=DECK_END-DECK_START;
stHard(da,db,TOWER_Y-.35,deckW,.7,deckD,metal);
stBox(da,db,TOWER_Y-.04,deckW-.13,.12,deckD-.12,0xc6c4bd);
function deckRail(a0,a1,b){
 if(a1-a0<.1)return;
 const a=(a0+a1)/2,d=a1-a0;
 stHard(a,b,TOWER_Y+.58,.12,1.17,d,glass);
 stBox(a,b,TOWER_Y+1.22,.09,.1,d,0x687377);
 for(let q=a0+.18;q<a1;q+=2.3)stBox(q,b,TOWER_Y+.57,.075,1.15,.075,metal);
}
// 정면(78계단 쪽)의 유리 난간은 연속. 승강기 문이 있는 뒤쪽 난간만 출입구 폭만큼 끊는다.
deckRail(DECK_START,DECK_END,DECK_NEAR_B-.08);
const innerB=LIFT_FACE_B+.08,doorGap=1.48;
deckRail(DECK_START,TOWER_A-doorGap,innerB);
deckRail(TOWER_A+doorGap,DECK_END,innerB);
stHard(DECK_START+.05,db,TOWER_Y+.58,deckW,1.15,.12,glass);
stBox(DECK_START+.05,db,TOWER_Y+1.22,deckW,.1,.09,metal);
// 교사 지역 방향의 끝은 난간 없이 자연스럽게 지면과 연결된다.
{const p=stPoint(TOWER_A+6,db),q=stPoint(TOWER_A+13,db);
 beam([p[0],land(...p)+.12,p[1]],[q[0],TOWER_Y-.65,q[1]],.32,0xc2c8c9)}
// 아래층과 위층의 실제 문: 동일한 평면 좌표·동일한 바라보는 방향.
const LIFT_LOW_Y=height(...LIFT_EXIT);
function makeLiftDoor(y,floorLabel){
 const a=shaftA,b=LIFT_FACE_B+.08;
 stBox(a,b,y+1.42,.16,2.84,2.75,0x232f33);
 stBox(a,b+.08,y+1.32,.09,2.5,2.39,0x6f797b);
 for(const side of [-1,1]){
  stBox(a+side*.59,b+.14,y+1.32,.115,2.5,1.15,0xb2b9b8);
  stBox(a+side*1.31,b+.18,y+1.41,.16,2.82,.16,0x9ba6a7);
 }
 stBox(a,b+.16,y+2.73,.2,.18,2.76,0xb4bdbc);
 // 콜 버튼과 층 표시.
 stBox(a+1.58,b+.16,y+1.23,.19,.35,.19,0x263338);
 stBox(a+1.58,b+.27,y+1.28,.04,.10,.095,0xffd285);
 const tex=canvasTex(256,64,g=>{g.fillStyle='#263438';g.fillRect(0,0,256,64);g.fillStyle='#cce8ed';g.font='700 39px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(floorLabel,128,32)});
 const [x,z]=stPoint(a,b+.26),label=mesh(new T3.PlaneGeometry(1.4,.35),new T3.MeshBasicMaterial({map:tex}),x,y+2.94,z);
 label.rotation.y=LIFT_HEADING;
}
makeLiftDoor(LIFT_LOW_Y,'1F');
makeLiftDoor(TOWER_Y,'2F');
// 안내 표식은 실제 보행 방향에 가깝게 배치한다.
{const l=stPoint(TOWER_A+6,DECK_B),r=stPoint(DECK_START+2,DECK_B);
 sign('교사 지역 · 연결 통로',l[0],TOWER_Y+3.1,l[1],.65);
 sign('전망대',r[0],TOWER_Y+2.8,r[1],.65);
}
sign('해동78타워',TOWER_CENTER[0],shaftH+2.2,TOWER_CENTER[1],.85);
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
 const pts=b.pts,[x,z]=avg(pts),base=Math.min(...pts.map(([x,z])=>land(x,z)))-.15,top=Math.max(...pts.map(([x,z])=>land(x,z)))+b.h;
 const glass=['library','glass'].includes(b.kind),c=glass?0x72aeb8:b.kind==='dormitory'?0xad7659:b.kind==='pub'?0x845d3d:b.kind==='apartments'?0xd2c1ad:b.kind==='gymnasium'?0xb2bdc3:0xb87962;
 facadeMesh(pts,base,top-base,c,glass);flatPoly(pts,top+.04,glass?0x555e62:0x9a9890);polySolid(pts,base-3,top);
 if(b.name&&!/^\d+$/.test(b.name)&&!/^posville/.test(b.name))sign(b.name.replace('포항산업과학연구원 ','RIST '),x,top+2.8,z,b.kind==='dormitory'?.64:.8);
 // Library: curved glass facade, horizontal white fins, broad overhanging cap.
 if(b.kind==='library'){
  for(let y=base+3.2;y<top;y+=3.5)for(let i=0;i<pts.length;i++){const a=pts[i],q=pts[(i+1)%pts.length];beam([a[0],y,a[1]],[q[0],y,q[1]],.095,0xc9d3d1)}
  const cap=pts.map(p=>[x+(p[0]-x)*1.06,z+(p[1]-z)*1.06]);flatPoly(cap,top+.35,0x959c9b);
  for(let i=0;i<pts.length;i+=2){const p=pts[i];box(p[0],base+(top-base)/2,p[1],.35,top-base,.35,0xc4cbc9)}
 }
 for(const [id,bid] of Object.entries(DOORDEF))if(bid===b.id){
  const d=doorGeom[id],y=height(d.x,d.z),o=box(d.mx+d.dx*.14,y+1.5,d.mz+d.dz*.14,3,3,.2,0x24383f);o.rotation.y=Math.atan2(d.dx,d.dz);
  const canopy=box(d.mx+d.dx*1.3,y+3.2,d.mz+d.dz*1.3,4.1,.24,2.6,0xb51b32);canopy.rotation.y=o.rotation.y;
  DOORS[id]=[d.x,y,d.z,Math.atan2(d.dx,d.dz)];spot(d.x,y,d.z,4,b.name+' 들어가기',()=>enter(id,DOORS[id]));
 }
 if(b.id==='union'){const e=doorGeom.union;const y=top;box(x,y+4,z,5,8,5,0xa75642);mesh(new T3.ConeGeometry(4.3,3,4),0x535e62,x,y+9,z).rotation.y=Math.PI/4;const face=canvasTex(128,128,g=>{g.fillStyle='#eee';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=6;g.beginPath();g.moveTo(64,22);g.lineTo(64,64);g.lineTo(90,80);g.stroke()});mesh(new T3.PlaneGeometry(3.7,3.7),new T3.MeshBasicMaterial({map:face,transparent:true}),x,y+5.5,z+2.51)}
}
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
 const h=land(...avg(a.pts))+.07;flatPoly(a.pts,h,new T3.MeshPhongMaterial({color:0x60a9c2,shininess:85,specular:0xb8e5ed,side:T3.DoubleSide}));
 polySolid(a.pts,h-3,h+1.2);
}
sign('지곡연못',POND[0],height(...POND)+3.3,POND[1],.85);sign('폭풍의 언덕',STORM[0],height(...STORM)+3.5,STORM[1],.85);
sign('노벨동산',PARK[0],height(...PARK)+4.5,PARK[1],.85);
/* Ground vegetation distributed away from OSM paths and physical obstacles */
{let seed=99;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,g=groundCv.getContext('2d',{willReadFrequently:true}),pixels=g.getImageData(0,0,GW,GH).data,pos=[];
 function grass(x,z){const ix=(x-X0)*S|0,iz=(z-Z0)*S|0,i=(iz*GW+ix)*4;return pixels[i+1]>pixels[i]+18&&pixels[i+1]>pixels[i+2]+28}
 // Dense planting on the hillside visible in the construction rendering.
 for(let i=0;i<16;i++){const a=-5+i*2.6,b=-10-(i%3)*3.7,[x,z]=stPoint(a,b);if(!solids.some(o=>insideSolid(o,x,z,2))&&grass(x,z))pos.push([x,z,1.1+rnd()*.45])}
 for(let i=0;i<12000&&pos.length<1000;i++){
 const x=X0+6+rnd()*(X1-X0-12),z=Z0+6+rnd()*(Z1-Z0-12);
 if(!grass(x,z)||!grass(x+2,z)||!grass(x-2,z)||!grass(x,z+2)||!grass(x,z-2))continue;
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
for(const p of [FOUNTAIN,LIB,PARK,POND]){lamp(p[0]-8,p[1]+7);lamp(p[0]+8,p[1]+7)}
const stars=(()=>{const a=[];for(let i=0;i<500;i++){const u=Math.random()*Math.PI*2,v=Math.random()*1.3+.1;a.push(Math.cos(u)*Math.cos(v)*600,Math.sin(v)*600,Math.sin(u)*Math.cos(v)*600)}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(a,3));const p=new T3.Points(g,new T3.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false}));scene.add(p);return p})();
