'use strict';
// 체인지업 그라운드 외부 — OSM 외곽선(85.5×59.3m)과 제공된 사진 3장(남동쪽, 도서관 쪽, 상공)을
// 바탕으로 한 근사 모델. 높이와 세부 치수는 사진 비율로 추정했고, 내부는 아직 만들지 않았다.
const CUG_ID='942763731';
// 건물 좌표계: u = 긴 축(남동쪽 +), v = 짧은 축(북동·도서관 쪽 +)
const CUG_C=[176.5,295.3],CUG_A=[.6198,.7848],CUG_B=[.7848,-.6198];
const CUG_HU=42.75,CUG_HV=29.65;        // 지붕선 절반 길이
const CUG_D=9.4;                        // 광장(2층) 높이
const CUG_DECK={u0:-43.5,u1:43.6,v0:-30.5,v1:33};
const CUG_STAIRS=[
 {face:'se',from:CUG_DECK.u1,run:8,a:-15,b:22},   // 남동쪽 넓은 계단 (세로 방향 v의 범위)
 {face:'ne',from:CUG_DECK.v1,run:8,a:-9,b:1},     // 도서관 쪽 좁은 계단 (가로 방향 u의 범위)
];
const cugW=(u,v)=>[CUG_C[0]+CUG_A[0]*u+CUG_B[0]*v,CUG_C[1]+CUG_A[1]*u+CUG_B[1]*v];
const cugLocal=(x,z)=>{const dx=x-CUG_C[0],dz=z-CUG_C[1];return[dx*CUG_A[0]+dz*CUG_A[1],dx*CUG_B[0]+dz*CUG_B[1]]};
const cugZone=(x,z)=>{const[u,v]=cugLocal(x,z);return u>-50&&u<57&&v>-37&&v<47};
// 광장·계단의 걷는 높이. 해당 없으면 null. 계단은 매끄러운 경사면이다.
function cugDeck(x,z){
 if(!cugZone(x,z))return null;
 const[u,v]=cugLocal(x,z),d=CUG_DECK;
 if(u>=d.u0&&u<=d.u1&&v>=d.v0&&v<=d.v1)return CUG_D;
 for(const s of CUG_STAIRS){
  const along=s.face==='se'?u:v,across=s.face==='se'?v:u;
  if(across>=s.a&&across<=s.b&&along>s.from&&along<=s.from+s.run){
   const t=(s.from+s.run-along)/s.run,g=terrainElevation(x,z);return g+(CUG_D-g)*t;
  }
 }
 return null;
}

function createChangeUpGround(b){
 const D=CUG_D,HU=CUG_HU,HV=CUG_HV,at=(u,y,v)=>{const[x,z]=cugW(u,v);return[x,y,z]};
 const rect=(u0,u1,v0,v1)=>[cugW(u0,v0),cugW(u1,v0),cugW(u1,v1),cugW(u0,v1)];
 const block=(u0,u1,v0,v1,y0,y1)=>polySolid(rect(u0,u1,v0,v1),y0,y1);
 const yawOf=n=>Math.atan2(n[0],n[1]),YAW_SE=yawOf(CUG_A),YAW_NE=yawOf(CUG_B);
 // u/v 방향에 맞춘 상자
 const put=(u,y,v,du,h,dv,c)=>{const[x,z]=cugW(u,v),o=box(x,y,z,dv,h,du,c);o.rotation.y=YAW_SE;return o};

 /* ----- 재질 ----- */
 const tex=(w,h,draw)=>{const t=canvasTex(w,h,draw);t.wrapS=t.wrapT=T3.RepeatWrapping;return t};
 const panelTex=tex(128,128,g=>{g.fillStyle='#d9dcdd';g.fillRect(0,0,128,128);g.fillStyle='#e3e5e5';g.fillRect(2,2,60,124);g.fillStyle='#a9aeb1';g.fillRect(0,0,128,2);g.fillRect(0,0,2,128);g.fillRect(63,0,1.5,128)});
 const panel=new T3.MeshLambertMaterial({map:panelTex,side:T3.DoubleSide,emissive:0x2a2d30});
 const glassTex=(top,mid,low)=>tex(256,256,(g,w,h)=>{
  const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,top);k.addColorStop(.5,mid);k.addColorStop(1,low);g.fillStyle=k;g.fillRect(0,0,w,h);
  g.fillStyle='#ffffff1c';g.beginPath();g.moveTo(30,0);g.lineTo(120,0);g.lineTo(40,h);g.lineTo(0,h);g.lineTo(0,90);g.fill();
  g.fillStyle='#0d242a70';for(const [x,y,ww,hh] of [[18,188,34,26],[74,196,26,18],[142,184,40,30],[206,194,30,20]]){g.fillRect(x,y,ww,hh);g.fillRect(x+ww*.3,y-16,ww*.35,16)} // 실내 가구 실루엣
  g.fillStyle='#c5d3d4';for(let x=0;x<w;x+=64)g.fillRect(x,0,3,h);
  g.fillStyle='#8fa6a8';g.fillRect(0,0,w,7);g.fillRect(0,56,w,3);g.fillStyle='#28454c';g.fillRect(0,h-12,w,12);
 });
 const glassMat=t=>{const m=new T3.MeshPhongMaterial({map:t,side:T3.DoubleSide,shininess:90,specular:0x9fc4cc,emissive:0xffd9a0,emissiveMap:t,emissiveIntensity:0});lit.push(m);return m};
 const green=glassMat(glassTex('#a3d0da','#4b8c98','#2f6470')),blue=glassMat(glassTex('#8fbbe0','#3d6f9f','#244668'));

 const soffit=new T3.MeshLambertMaterial({color:0xc9ccce,emissive:0x4a4a4e,side:T3.DoubleSide}); // 아랫면이 풀색으로 물들지 않게
 function face(p,q,y0,y1,m,tw,th){ // p→q 벽면. tw, th: 텍스처 한 장의 실제 크기
  const g=new T3.BufferGeometry(),l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=l/tw,v=(y1-y0)/th;
  g.setAttribute('position',new T3.Float32BufferAttribute([p[0],y0,p[1],q[0],y0,q[1],q[0],y1,q[1],p[0],y0,p[1],q[0],y1,q[1],p[0],y1,p[1]],3));
  g.setAttribute('uv',new T3.Float32BufferAttribute([0,0,u,0,u,v,0,0,u,v,0,v],2));g.computeVertexNormals();return mesh(g,m,0,0,0);
 }
 // 상자 매스. o.se/ne/nw/sw 에 재질을 주면 그 면만 바꾼다.
 function mass(u0,u1,v0,v1,y0,y1,o={}){
  const P=rect(u0,u1,v0,v1),names=['sw','se','ne','nw'];
  for(let i=0;i<4;i++){const m=o[names[i]]||o.all||panel,isGlass=m===green||m===blue;face(P[i],P[(i+1)%4],y0,y1,m,isGlass?6:3.2,isGlass?(o.floor||y1-y0):1.7)}
  quad(at(u0,y1,v0),at(u1,y1,v0),at(u1,y1,v1),at(u0,y1,v1),mat(o.roof??0xb9bcba));
  quad(at(u0,y0,v0),at(u0,y0,v1),at(u1,y0,v1),at(u1,y0,v0),o.under===undefined?soffit:mat(o.under));
 }
 const line=(u0,v0,u1,v1,y,r=.05,c=0x8f9a9e)=>beam(at(u0,y,v0),at(u1,y,v1),r,c);
 // 유리 난간 (solid=true면 막힌다)
 function railing(u0,v0,u1,v1,y,solidRail=true){
  const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(l/2.4));
  quad(at(u0,y+.1,v0),at(u1,y+.1,v1),at(u1,y+1.02,v1),at(u0,y+1.02,v0),deckGlass);
  line(u0,v0,u1,v1,y+1.1,.045,0xaeb8bc);
  for(let i=0;i<=n;i++){const t=i/n;put(lerp(u0,u1,t),y+.55,lerp(v0,v1,t),.07,1.1,.07,0x8c979b)}
  if(solidRail){const du=(u1-u0)/l,dv=(v1-v0)/l,a=-dv*.1,c=du*.1;polySolid([cugW(u0+a,v0+c),cugW(u1+a,v1+c),cugW(u1-a,v1-c),cugW(u0-a,v0-c)],y,y+3.1);solids.at(-1).see=true}
 }

 /* ----- 1. 기단과 광장 ----- */
 const d=CUG_DECK;
 {const P=rect(d.u0,d.u1,d.v0,d.v1);for(let i=0;i<4;i++)face(P[i],P[(i+1)%4],2.5,D,panel,3.2,1.6);
  const pave=tex(128,128,g=>{g.fillStyle='#c6c8c4';g.fillRect(0,0,128,128);g.fillStyle='#d0d2ce';g.fillRect(2,2,60,60);g.fillRect(66,66,60,60);g.fillStyle='#aeb1ae';g.fillRect(0,0,128,1.5);g.fillRect(0,64,128,1.5);g.fillRect(0,0,1.5,128);g.fillRect(64,0,1.5,128)});
  const g=new T3.BufferGeometry(),a=at(d.u0,D,d.v0),c=at(d.u1,D,d.v0),e=at(d.u1,D,d.v1),f=at(d.u0,D,d.v1),U=(d.u1-d.u0)/3,V=(d.v1-d.v0)/3;
  g.setAttribute('position',new T3.Float32BufferAttribute([...a,...c,...e,...a,...e,...f],3));
  g.setAttribute('uv',new T3.Float32BufferAttribute([0,0,U,0,U,V,0,0,U,V,0,V],2));g.computeVertexNormals();
  mesh(g,new T3.MeshLambertMaterial({map:pave,side:T3.DoubleSide}),0,0,0);
 }
 // 광장 가장자리 난간 (계단 입구만 열어 둔다)
 const se=CUG_STAIRS[0],ne=CUG_STAIRS[1],e=.15;
 railing(d.u1-e,d.v0+e,d.u1-e,se.a,D);railing(d.u1-e,se.b,d.u1-e,d.v1-e,D);
 railing(d.u0+e,d.v1-e,ne.a,d.v1-e,D);railing(ne.b,d.v1-e,d.u1-e,d.v1-e,D);
 railing(d.u0+e,d.v0+e,d.u1-e,d.v0+e,D);railing(d.u0+e,d.v0+e,d.u0+e,d.v1-e,D);

 /* ----- 2. 계단 ----- */
 for(const s of CUG_STAIRS){
  const P=(along,across)=>s.face==='se'?[along,across]:[across,along];
  const n=18,step=s.run/n,width=s.b-s.a,mid=(s.a+s.b)/2;
  const foot=terrainElevation(...cugW(...P(s.from+s.run,mid)));
  for(let i=0;i<n;i++){
   const top=D-(D-foot)*(i+.5)/n,along=s.from+step*(i+.5),[u,v]=P(along,mid),[du,dv]=P(step+.01,width);
   put(u,(top+2.5)/2,v,du,top-2.5,dv,0xcfd1cd);
   const [eu,ev]=P(along-step/2+.05,mid),[fu,fv]=P(.07,width);put(eu,top+.012,ev,fu,.02,fv,0x8f9493);
  }
  // 양옆 옹벽과 손잡이
  const sections=s.face==='se'?3:1;
  for(let k=0;k<=sections;k++){
   const across=s.a+width*k/sections,end=k===0||k===sections;
   const [u0,v0]=P(s.from,across),[u1,v1]=P(s.from+s.run,across);
   beam(at(u0,D+1.0,v0),at(u1,foot+1.0,v1),.045,0x6f7b80);
   for(let i=0;i<=4;i++){const t=i/4,[u,v]=P(s.from+s.run*t,across),y=D-(D-foot)*t;put(u,y+.5,v,.07,1.0,.07,0x6f7b80)}
   if(end){
    const off=k===0?-.3:.3,[cu,cv]=P(s.from+s.run/2,across+off),[wu,wv]=P(s.run,.5);
    for(let i=0;i<6;i++){const t=(i+.5)/6,y=D-(D-foot)*t,[u,v]=P(s.from+s.run*t,across+off),[du,dv]=P(s.run/6+.02,.5);put(u,(y+.35+2.5)/2,v,du,y+.35-2.5,dv,0xb9bdbd)}
    block(cu-wu/2,cu+wu/2,cv-wv/2,cv+wv/2,2.5,D+1.3);
   }
  }
 }

 /* ----- 3. 필로티: 굵은 기둥, 안으로 물러난 저층부, 튀어나온 상자들 (광장 ~ +14m) ----- */
 const Y1=D+14,Y2=Y1+2.3,Y3=Y2+9.2,Y4=Y3+2.3;
 const column=(u,v,w=2.4)=>{mass(u-w/2,u+w/2,v-w/2,v+w/2,D,Y1);block(u-w/2,u+w/2,v-w/2,v+w/2,D,Y1)};
 for(const v of [-19.6,-8.6,5.4,24.4])column(38.4,v);
 for(const u of [-37,-19,-1,19])column(u,25.4);
 for(const u of [-37,-13,11,33])column(u,-26,2.2);
 for(const v of [-12,8])column(-39,v,2.2);
 // 중앙 저층부(로비 유리 + 상부 패널)
 mass(-33,29,-22,18,D,D+4.4,{se:green,ne:green,sw:green,floor:4.4});
 mass(-33,29,-22,18,D+4.4,Y1);
 block(-33,29,-22,18,D,Y1);
 // 남동쪽 면 (사진 3)
 mass(29,36,-27,-10,D+11.4,Y1,{se:green,sw:green});                 // 왼쪽 가로 유리 띠
 mass(29,37,-27,-10,D+8.4,D+11.4);
 mass(29,33,-25,-21,D+5.6,D+8.4,{se:green});
 mass(29,36.5,-5.5,3,D+6,Y1,{se:green,floor:4});                     // 가운데 세로 유리 상자
 mass(29,38,-6.5,4,D+4.2,D+6);
 mass(29,37,7,23,D+5.8,D+9.6);mass(29,34,7,20,D+9.6,Y1);             // 오른쪽 흰 상자
 mass(29,39,6,24,D+3.9,D+5.8);
 // 도서관 쪽 면
 mass(-30,-10,18,26.6,D+8.6,D+12.2,{ne:green});mass(-30,-10,18,27.4,D+6.4,D+8.6);
 mass(-4,8,18,25,D+5,Y1,{ne:green,floor:4.5});mass(-5,9,18,26,D+3.6,D+5);
 mass(13,27,18,27,D+7,D+11);
 // 남서·북서쪽 면
 mass(-20,14,-27,-22,D+7,D+11,{sw:green});mass(-39,-33,-16,10,D+6,D+11,{nw:green});

 // 출입문과 광장 쪽 상점 진열창
 function plate(text,u,y,v,yaw,w,h,bg,fg){
  const t=canvasTex(512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.font='700 '+Math.round(H*.6)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2,W-20)});
  const[x,z]=cugW(u,v),o=mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:t}),x,y,z);o.rotation.y=yaw;return o;
 }
 // 문과 진열창 뒤의 돌출부
 for(const[v0,v1]of [[-11.4,-5.4],[7,15]]){mass(29,33,v0,v1,D,D+4.4);block(29,33,v0,v1,D,D+4.4)}
 for(const v of [-9.5,-7.3]){put(33.12,D+1.5,v,.12,3,2,0x1d2d33);put(33.2,D+1.45,v,.04,2.7,1.75,0x6f97a2)}
 plate('CHANGeUP GROUND  2F',33.3,D+3.7,-8.4,YAW_SE,5.6,.7,'#1f2d3a','#ffffff');
 put(33.12,D+1.7,11,.12,3.4,7,0x27373d);put(33.2,D+1.55,11,.04,2.9,6.4,0x8fb4bb);
 plate('카페 · 샌드위치',33.3,D+3.75,11,YAW_SE,6.4,.75,'#a6192e','#ffffff');

 /* ----- 4. 흰 슬래브 + 2개 층 유리 상자 + 흰 슬래브 ----- */
 mass(-HU,HU,-HV,HV,Y1,Y2,{});
 mass(-HU+.7,HU-.7,-HV+.7,HV-.7,Y2,Y3,{all:green,floor:4.6});
 mass(-HU,HU,-HV,HV,Y3,Y4,{roof:0xaeb1ad});
 // 슬래브 가장자리 그림자선
 for(const y of [Y1,Y2,Y3,Y4]){line(-HU,-HV,HU,-HV,y);line(HU,-HV,HU,HV,y);line(HU,HV,-HU,HV,y);line(-HU,HV,-HU,-HV,y)}
 block(-HU,HU,-HV,HV,Y1,Y4);

 // 간판: 도서관 쪽 면의 남동쪽 끝
 {const t=canvasTex(1024,176,(g,w,h)=>{g.fillStyle='#1d5fa8';g.fillRect(0,0,w,h);g.fillStyle='#f4f6f7';g.fillRect(10,10,w-20,h-20);g.fillStyle='#14345c';g.font='900 100px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('CHANGeUP GROUND',w/2,h/2+4,w-60)});
  put(HU-9.5,Y3+1.5,HV+.18,15.4,2.9,.3,0x1d5fa8);
  const[x,z]=cugW(HU-9.5,HV+.36),o=mesh(new T3.PlaneGeometry(15,2.6),new T3.MeshBasicMaterial({map:t}),x,Y3+1.5,z);o.rotation.y=YAW_NE;}

 /* ----- 5. 옥상 테라스와 최상층 매스 ----- */
 const R=Y4;
 railing(-HU+.25,-HV+.25,HU-.25,-HV+.25,R,false);railing(HU-.25,-HV+.25,HU-.25,HV-.25,R,false);
 railing(HU-.25,HV-.25,-HU+.25,HV-.25,R,false);railing(-HU+.25,HV-.25,-HU+.25,-HV+.25,R,false);
 mass(10,31,-20,-2,R,R+3.4,{se:blue,floor:3.4});mass(10,31,-20,-2,R+3.4,R+6.2);
 mass(5,33,1,23,R,R+5.6,{se:blue,ne:blue,floor:5.6});mass(5,33,1,23,R+5.6,R+9);
 mass(11,26,4,19,R+9,R+10.4);mass(-6,5,-4,17,R,R+7.4);
 mass(-30,-9,-18,3,R,R+5,{ne:blue,floor:5});mass(-27,-14,6,19,R,R+4);
 mass(14,22,-15,-8,R+6.2,R+7.6);
 // 설비 루버
 for(let i=0;i<9;i++)put(-34+i*2.2,R+.9,-23,1.5,.18,7,0x3d474d).rotation.x=.12;
 // 옥상 화단과 목재 퍼걸러
 function planter(u,v,du,dv,y,trees=0){
  put(u,y+.3,v,du,.6,dv,0xd5d7d4);put(u,y+.62,v,du-.3,.1,dv-.3,0x8b7a4f);
  const n=Math.max(2,Math.round(du*dv/2.2));
  for(let i=0;i<n;i++){const a=((i*.618)%1-.5)*(du-.8),c=((i*.377+.13)%1-.5)*(dv-.8),[x,z]=cugW(u+a,v+c);mesh(new T3.IcosahedronGeometry(.34,0),[0xc59a3d,0xb0843a,0x7f8f48][i%3],x,y+.85,z)}
  for(let i=0;i<trees;i++){const a=du>dv?((i+.5)/trees-.5)*du*.8:0,c=du>dv?0:((i+.5)/trees-.5)*dv*.8,[x,z]=cugW(u+a,v+c);
   mesh(new T3.CylinderGeometry(.07,.11,3.4,6),0x9a938a,x,y+2.3,z);
   for(const [ox,oy,oz,r] of [[0,4.2,0,.62],[.4,3.4,.2,.42],[-.35,3.7,-.25,.45]])mesh(new T3.IcosahedronGeometry(r,0),i%2?0xb98d45:0x8f9a57,x+ox,y+oy,z+oz)}
 }
 for(const v of [-18,-4,10])planter(HU-3,v,2,9,R);
 planter(-8,HV-3,14,1.8,R);planter(14,HV-3,10,1.8,R,3);
 for(const u of [-27,-18])for(const v of [23,27])put(u,R+1.5,v,.2,3,.2,0x8a5f3c);
 for(let i=0;i<9;i++)put(-27+i*1.12,R+3.05,25,.3,.14,4.8,0x9b6c42);

 /* ----- 6. 광장 조경: 화단, 야외 테이블, 도서관 쪽 단차 화단 ----- */
 for(const [u,v,du,dv,t] of [[41,-24,2,8,2],[40.6,28,3,6,2],[-30,30.6,12,2,3],[14,30.6,14,2,4],[33,30.6,8,2,2]]){planter(u,v,du,dv,D,t);block(u-du/2,u+du/2,v-dv/2,v+dv/2,D,D+1.2)}
 for(const [u,v] of [[36,28.5],[33,26.5],[36.5,24]]){
  const[x,z]=cugW(u,v);mesh(new T3.CylinderGeometry(.7,.7,.08,16),0xf1f1ec,x,D+.76,z);mesh(new T3.CylinderGeometry(.06,.06,.76,8),0x596368,x,D+.38,z);
  for(const s of [-1,1]){put(u+s*1.05,D+.45,v,.45,.08,.45,0x3f484c);put(u+s*1.27,D+.75,v,.08,.55,.45,0x3f484c)}
  block(u-.7,u+.7,v-.7,v+.7,D,D+.8);
 }
 // 기단 아래 계단식 화단 (북동쪽)
 for(const [u0,u1] of [[-42,-11],[3,42]])for(let k=0;k<2;k++){
  const v=d.v1+1.6+k*3.2,u=(u0+u1)/2,y=terrainElevation(...cugW(u,v+1.4))-.2,h=[2.1,1.1][k];
  put(u,y+h/2,v,u1-u0,h,2.8,0xc4c7c4);planter(u,v,u1-u0-1,2.2,y+h-.55,Math.floor((u1-u0)/6));
  block(u0,u1,v-1.4,v+1.4,y-1,y+h+.8);
 }
 const[cx,cz]=cugW(0,0);sign(b.name.replace('그라운드',' 그라운드'),cx,R+14,cz,.95);
}

