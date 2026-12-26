'use strict';
// 박태준학술정보관 — 제공된 층별 안내도와 실내·외 사진을 바탕으로 한 플레이용 근사 모델.
// 바깥 건물은 실제 캠퍼스 좌표, 안쪽은 하나의 연결된 6층 모델(별도 렌더링 공간).
const LIB_IN_X=1200,LIB_R=35.8,LIB_HOLE=15.1,LIB_FH=4.2;
const LIB_SOLIDS=[],LIB_FLOOR_NAMES=['1층 · 편의시설','2층 · 삼각서가 / POSTECH1986','3층 · 일반 열람실','4층 · 학술지 / 그룹스터디','5층 · 강의실 / 협업공간','6층 · 옥상정원'];
const LIB_BRIDGE_START=[246.8,236.13],LIB_BRIDGE_END=[286.33,227.85];
let LIB_INTERIOR=null,LIB_EXT=null,LIB_ROOM=null;
/* ----- 아트리움 원형계단: 2F → 5F 한 줄로 이어지는 나선 (3·4F 층계참에서 내릴 수 있음) -----
   각도 s는 2F 출발점(240°)에서 잰 값(도). 78° 오르막 + 18° 층계참을 반복하고 5F에서 끝난다. */
const LIB_SPIRAL={start:240,flight:78,landing:18,end:286,ri:11.3,ro:14.75,edge:15.15,steps:26};
const LIB_STRAIGHT={x:27,z0:-9,z1:1.2,w:4.2,steps:25}; // 1F → 2F 직선계단
const libSpiralS=(x,z)=>{const s=((Math.atan2(z,x)*180/Math.PI-LIB_SPIRAL.start)%360+360)%360;return s>350?s-360:s};
const libSpiralY=s=>{const{flight,landing,steps}=LIB_SPIRAL,pitch=flight+landing,half=flight/steps/2,k=Math.min(2,Math.max(0,Math.floor((s+half)/pitch)));return LIB_FH*(1+k+Math.max(0,Math.min(1,(s-k*pitch+half)/flight)))};
const libSpiralLanding=s=>{const{flight,landing}=LIB_SPIRAL;return s>=3*flight+2*landing||(s%(flight+landing))>flight};
// 계단 위의 걷는 높이(경사면). 계단이 아니면 null.
function libStairHeight(wx,z){
 const x=wx-LIB_IN_X,T=LIB_STRAIGHT;
 if(Math.abs(x-T.x)<=T.w/2&&z>=T.z0&&z<=T.z1)return LIB_FH*Math.max(0,Math.min(1,((z-T.z0)/(T.z1-T.z0)*T.steps+.5)/T.steps));
 const r=Math.hypot(x,z),s=libSpiralS(x,z),S=LIB_SPIRAL;
 if(s<-1.5||s>S.end||r<S.ri||r>(libSpiralLanding(s)?S.edge:S.ro))return null;
 return libSpiralY(s);
}
// 원형계단 위에서 입력 방향을 곡선 방향으로 맞춰 준다.
function libSpiralGuide(p,dx,dz){
 const x=p.x-LIB_IN_X,z=p.z,r=Math.hypot(x,z),s=libSpiralS(x,z),S=LIB_SPIRAL,top=s>3*S.flight+2*S.landing-2;
 if(s<-1||s>S.end||r<S.ri||r>(top?16.6:S.ro)||Math.abs(p.y-libSpiralY(s))>.6)return null;
 const l=Math.hypot(dx,dz)||1,a=Math.atan2(z,x),tx=-Math.sin(a),tz=Math.cos(a),ox=Math.cos(a),oz=Math.sin(a);
 const along=(dx*tx+dz*tz)/l,out=(dx*ox+dz*oz)/l;
 let dir=Math.abs(along)>.5?Math.sign(along):0;
 if(top&&out<-.5&&r<14.4)dir=-1;           // 5F에서 안쪽으로 들어오면 내려가는 방향
 if(!dir||(libSpiralLanding(s)&&out>.3&&!(top&&dir>0)))return null; // 층계참에서는 바깥으로 내릴 수 있다
 const radial=Math.max(-1,Math.min(1.3,((top&&dir>0?17.2:13)-r)*.6));
 let gx=tx*dir+ox*radial,gz=tz*dir+oz*radial;const n=Math.hypot(gx,gz);
 return{dx:gx/n,dz:gz/n,angle:a};
}
const libFloorY=f=>(f-1)*LIB_FH;
const libWhichFloor=y=>clamp(Math.round(y/LIB_FH)+1,1,6);
const libPolar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const libXY=(x,z)=>[LIB_IN_X+x,z];
const libCircle=(r,n=80)=>Array.from({length:n},(_,i)=>libPolar(r,i*2*Math.PI/n));
const libRect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const libRotate=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];
const libOriented=(x,z,w,d,yaw=0)=>libRect(0,0,w,d).map(([a,b])=>{const [u,v]=libRotate(a,b,yaw);return [x+u,z+v]});
function libSolid(p,y0,y1){
 p=p.map(([x,z])=>libXY(x,z));
 LIB_SOLIDS.push({x0:Math.min(...p.map(v=>v[0])),x1:Math.max(...p.map(v=>v[0])),z0:Math.min(...p.map(v=>v[1])),z1:Math.max(...p.map(v=>v[1])),y0,y1,pts:p});
}
function libCollisionBox(x,z,w,d,y0,y1,yaw=0){libSolid(libOriented(x,z,w,d,yaw),y0,y1)}
function libShape(points,holes=[]){
 const path=(obj,p)=>{p.forEach(([x,z],i)=>i?obj.lineTo(x,-z):obj.moveTo(x,-z));obj.closePath();return obj};
 const s=path(new T3.Shape(),points);for(const p of holes)s.holes.push(path(new T3.Path(),p));return s;
}
// Exterior: retain OSM outline, but give it clear floor bands, curved windows,
// front portico, rooftop garden and the west-side bridge shown on the map.
function nearLibraryBridge(x,z){const [a,b]=[LIB_BRIDGE_START,LIB_BRIDGE_END],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),t=((x-a[0])*dx+(z-a[1])*dz)/l;return t>-4&&t<l+1&&Math.abs(((x-a[0])*dz-(z-a[1])*dx)/l)<3.0}
function createLibraryExterior(b){
 const pts=b.pts,base=land(377,198),y5=base+4*LIB_FH,roof=base+5*LIB_FH;
 const main=0x8c9b9a,white=0xd2d7d6,glassMat=new T3.MeshPhongMaterial({color:0x397c8a,shininess:75,specular:0x9ac1c3,side:T3.DoubleSide});
 const opaque=new T3.MeshLambertMaterial({color:0xd3d4cf,side:T3.DoubleSide});
 // Thin glass curtain-wall panels; the horizontal bands accentuate the faceted circular arc.
 for(let i=0;i<pts.length;i++){
  const p=pts[i],q=pts[(i+1)%pts.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.ceil(l/3.2));
  const side=(i>=5&&i<=17)||(i>=28&&i<=30),m=side?opaque:glassMat;
  for(let k=0;k<5;k++){
   const y=base+k*LIB_FH;
   quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],y+LIB_FH,q[1]],[p[0],y+LIB_FH,p[1]],m);
   if(!side){for(let h of [.20,2.04,3.94])beam([p[0],y+h,p[1]],[q[0],y+h,q[1]],h===.20?.115:.045,h===.20?white:main);
    for(let j=0;j<n;j++){const t=j/n,xx=lerp(p[0],q[0],t),zz=lerp(p[1],q[1],t);box(xx,y+LIB_FH/2,zz,.09,LIB_FH,.09,0x718a89)}
   }else beam([p[0],y+.18,p[1]],[q[0],y+.18,q[1]],.055,0xb2b8b5);
  }
 }
 const min=Math.min(...pts.map(p=>land(...p)));
 if(min<base-.1)for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];quad([p[0],min-.25,p[1]],[q[0],min-.25,q[1]],[q[0],base,q[1]],[p[0],base,p[1]],opaque)}
 polySolid(pts,min-1,roof+.25);flatPoly(pts,roof,0xbdc2b9);
 // Oversailing circular roof rim and a raised central glazed skylight; the broad garden is visible outside.
 const cx=324,cz=220;
 const ring=new T3.RingGeometry(32.7,38.4,100);ring.rotateX(-Math.PI/2);mesh(ring,new T3.MeshLambertMaterial({color:0xa3aaa8,side:T3.DoubleSide}),cx,roof+.35,cz);
 const skylight=mesh(new T3.CylinderGeometry(15.5,15.5,.22,72),new T3.MeshPhongMaterial({color:0xa8d9df,transparent:true,opacity:.74,shininess:80,specular:0xdfeef0}),cx,roof+3.5,cz);
 const wall=new T3.CylinderGeometry(15.6,15.6,3.4,64,1,true);
 mesh(wall,new T3.MeshPhongMaterial({color:0x5598a0,transparent:true,opacity:.56,side:T3.DoubleSide}),cx,roof+1.74,cz);
 for(let a=0;a<Math.PI*2;a+=Math.PI/12){const x=cx+15.55*Math.cos(a),z=cz+15.55*Math.sin(a);box(x,roof+1.75,z,.13,3.5,.13,white);beam([cx,roof+3.65,cz],[x,roof+3.65,z],.06,white)}
 // Sixth-floor garden and modest office block on the northwest side.
 const office=[[284,205],[315,190],[331,195],[309,211],[298,226],[288,222]];
 facadeMesh(office,roof,LIB_FH-.15,0x72aeb8,true);flatPoly(office,roof+LIB_FH,0x9fa8a4);
 for(let i=0;i<22;i++){const a=-.25+i*2.7/21,r=26.7,x=cx+r*Math.cos(a),z=cz+r*Math.sin(a);if(!pointIn(x,z,pts))continue;
  mesh(new T3.CylinderGeometry(1.12,1.25,.34,12),0xaaa99a,x,roof+.2,z);mesh(new T3.IcosahedronGeometry(1.04,1),0x568153,x,roof+1.0,z)}
 // Roof-edge parapets track the actual perimeter.
 for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];beam([p[0],roof+1.05,p[1]],[q[0],roof+1.05,q[1]],.07,0x9aa8a5)}
 // Road-facing east gate: portico in front of facade segment, outward normal.
 const door=[373.81,199.755],normal=[.879,-.477],yaw=Math.atan2(normal[0],normal[1]),east=[door[0]+normal[0]*4.2,door[1]+normal[1]*4.2];
 const pos=(u,v)=>[door[0]+normal[0]*v+normal[1]*u,door[1]+normal[1]*v-normal[0]*u];
 function extbox(u,v,y,w,h,d,c){const p=pos(u,v);const o=box(p[0],y,p[1],w,h,d,c);o.rotation.y=yaw;return o}
 extbox(0,.19,base+1.55,6.8,3.1,.25,0xcee3e2);extbox(0,.34,base+1.42,6,2.65,.15,0x375e65);
 for(let u of [-2.7,-.9,.9,2.7])extbox(u,.45,base+1.42,.11,2.65,.15,white);
 extbox(0,4.2,base+LIB_FH*3.6,15,.40,10,0xa9b1b2);
 for(let i of [-6,-2,2,6]){extbox(i,7.3,base+LIB_FH*1.8,.36,LIB_FH*3.6,.36,white);const p=pos(i,7.3);solid(p[0],p[1],.5,.5,base,base+LIB_FH*3.6)}
 sign('박태준학술정보관 · 1층 정문',east[0],base+5,east[1],.8);
 // West 5F bridge: actual OSM footway endpoints. Deck is level with the upper approach.
 const [ax,az]=LIB_BRIDGE_START,[bx,bz]=LIB_BRIDGE_END,dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),u=[dx/L,dz/L],v=[-u[1],u[0]];
 const wp=(s,t=0)=>[ax+u[0]*s+v[0]*t,az+u[1]*s+v[1]*t];
 const bw=5.1,outline=[wp(-1,-bw/2),wp(L,-bw/2),wp(L,bw/2),wp(-1,bw/2)],midx=(ax+bx)/2,midz=(az+bz)/2;
 const deck=box(midx-u[0]*.5,y5-.23,midz-u[1]*.5,bw,.46,L+1,0xa4a7a3);deck.rotation.y=Math.atan2(u[0],u[1]);polySolid(outline,y5-.46,y5);
 // Railings and suspension pylons.
 for(const side of [-1,1]){
  const t=side*(bw/2-.05);
  beam([...wp(-1,t).slice(0,1),y5+1.05,wp(-1,t)[1]],[...wp(L,t).slice(0,1),y5+1.05,wp(L,t)[1]],.06,0xb4c2c3);
  const rail=[wp(-1,t-.07),wp(L,t-.07),wp(L,t+.07),wp(-1,t+.07)];polySolid(rail,y5,y5+2.2);
  for(let s=0;s<L;s+=3.2){const p=wp(s,t);box(p[0],y5+.53,p[1],.085,1.06,.085,white)}
  for(let j=0;j<2;j++){const s=10+j*19,p=wp(s,side*3.1);const p2=wp(s,side*.55);beam([p[0],y5,p[1]],[p2[0],y5+13.4,p2[1]],.24,white);
   for(const k of [-9,-5,5,9]){const q=wp(clamp(s+k,0,L),side*2.5);beam([p2[0],y5+12.8,p2[1]],[q[0],y5+.3,q[1]],.035,0xb4bdbc)}}
 }
 // West gate facade and signs.
 const gate=wp(L-.25),back=wp(L-3.35),gyaw=Math.atan2(u[0],u[1]);
 const frame=box(gate[0],y5+1.7,gate[1],5.5,3.4,.3,0xe1e5df);frame.rotation.y=gyaw;
 const pane=box(gate[0]-u[0]*.18,y5+1.52,gate[1]-u[1]*.18,4.6,3,.12,0x43676c);pane.rotation.y=gyaw;
 for(let j=-1;j<=1;j++){const p=wp(L-.47,j*1.43);box(p[0],y5+1.5,p[1],.10,3,.10,white)}
 sign('박태준학술정보관 · 5층 연결 출입구',back[0],y5+4,back[1],.75);
 // The deck starts at the hillside. A small straight landing extends to the path.
 const approach=wp(-3),apY=land(...approach);
 if(Math.abs(apY-y5)>.12){const n=10;for(let i=0;i<n;i++){const s=-3+i*2/n,p=wp(s+.1),y=lerp(apY,y5,(i+1)/n);const o=box(p[0],y-.12,p[1],bw,.24,.21,0xa8aaa5);o.rotation.y=gyaw;polySolid([wp(s,-bw/2),wp(s+.2,-bw/2),wp(s+.2,bw/2),wp(s,bw/2)],y-.24,y)}}
 const eastY=land(...east);
 DOORS.library=[east[0],eastY,east[1],yaw];DOORS.library5=[back[0],y5,back[1],gyaw+Math.PI];
 LIB_EXT={east:DOORS.library,west:DOORS.library5,bridge:[...LIB_BRIDGE_START],base,y5,roof};
 spot(east[0],eastY,east[1],4.1,'1층 정문 · 도서관 들어가기',()=>libraryEnter(1));
 spot(back[0],y5,back[1],4.1,'5층 게이트 · 도서관 들어가기',()=>libraryEnter(5));
}
function buildLibraryInterior(){
 const group=new T3.Group();group.name='Library atrium · all six floors';group.visible=false;scene.add(group);LIB_INTERIOR=group;
 const batches=new Map(),tmp=new T3.Object3D();
 const C={wall:0xeae7df,fascia:0xf2eee5,steel:0x98a6a8,glass:0xa6d4d8,carpet:0x888e8a,wood:0xd8b794,dark:0x3c545b,chair:0x344348,teal:0x205c6a,desk:0xe7ebe8,green:0x55815a};
 const glass=new T3.MeshPhongMaterial({color:0xa7d7de,opacity:.29,transparent:true,side:T3.DoubleSide,depthWrite:false,shininess:72,specular:0xe1f6f8});
 const windowMat=new T3.MeshPhongMaterial({color:0x9bc4ce,opacity:.68,transparent:true,side:T3.DoubleSide,depthWrite:false,shininess:45,specular:0xc6dfe1});
 const carpetTex=canvasTex(128,128,g=>{g.fillStyle='#878e8b';g.fillRect(0,0,128,128);for(let i=0;i<3500;i++){const x=(i*71+i*i*19)%128,z=(i*39+i*i*23)%128;g.fillStyle=i%3?'#8b9290':'#79827e';g.fillRect(x,z,1,2)}g.strokeStyle='#737b77';g.globalAlpha=.28;g.strokeRect(.5,.5,127,127);g.globalAlpha=1});carpetTex.wrapS=carpetTex.wrapT=T3.RepeatWrapping;carpetTex.repeat.set(.66,.66);
 const floorMat=new T3.MeshLambertMaterial({color:0xd7d9d6,map:carpetTex,side:T3.DoubleSide});
 const ceilingMat=new T3.MeshBasicMaterial({color:0xe9e7e0,side:T3.DoubleSide});
 const lightMat=new T3.MeshBasicMaterial({color:0xfffaf1});
 const wallMat=new T3.MeshLambertMaterial({color:C.wall,side:T3.DoubleSide});
 const whiteMat=new T3.MeshLambertMaterial({color:C.fascia,side:T3.DoubleSide});
 function bx(x,y,z,w,h,d,col,angle=0,hard=false){
  const key=typeof col==='number'?col:col.uuid;if(!batches.has(key))batches.set(key,{m:typeof col==='number'?mat(col):col,items:[]});
  batches.get(key).items.push([x+LIB_IN_X,y,z,w,h,d,angle]);
  if(hard)libCollisionBox(x,z,w,d,y-h/2,y+h/2,angle);
 }
 function sg(n,x,y,z,k=.48){return sign(n,x+LIB_IN_X,y,z,k,group)}
 function cyl(x,y,z,r,h,col,rt=r,n=24){return mesh(new T3.CylinderGeometry(rt,r,h,n),col,x+LIB_IN_X,y,z,group)}
 function ln(p,q,r,c){const a=new T3.Vector3(p[0]+LIB_IN_X,p[1],p[2]),b=new T3.Vector3(q[0]+LIB_IN_X,q[1],q[2]);const o=mesh(new T3.CylinderGeometry(r,r,a.distanceTo(b),6),c,0,0,0,group);o.position.copy(a.clone().add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),b.clone().sub(a).normalize());return o}
 function qd(p,q,r,s,m){const ar=[p,q,r,p,r,s].flatMap(v=>[v[0]+LIB_IN_X,v[1],v[2]]);const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(ar,3));g.computeVertexNormals();return mesh(g,typeof m==='number'?mat(m):m,0,0,0,group)}
 function slab(p,y,holes=[],material=floorMat,th=.23,collide=true){
  // ShapeGeometry triangulates the actual hole, so the floor and player physics agree.
  const geo=new T3.ShapeGeometry(libShape(p,holes));geo.rotateX(-Math.PI/2);
  const m=mesh(geo,material,LIB_IN_X,y,0,group);
  if(collide){const a=geo.attributes.position,ix=geo.index;for(let i=0;i<ix.count;i+=3){const t=[];for(let j=0;j<3;j++){const k=ix.getX(i+j);t.push([a.getX(k),a.getZ(k)])}libSolid(t,y-th,y)}}
  return m;
 }
 function wall(a,b,y,h=LIB_FH-.2,c=C.wall,th=.16,hard=true){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)return;
  bx((a[0]+b[0])/2,y+h/2,(a[1]+b[1])/2,th,h,l,c,Math.atan2(dx,dz),hard);
 }
 function rail(a,b,y,hard=true){
  const l=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(l/1.7);
  qd([a[0],y+.13,a[1]],[b[0],y+.13,b[1]],[b[0],y+1.04,b[1]],[a[0],y+1.04,a[1]],glass);
  ln([a[0],y+1.14,a[1]],[b[0],y+1.14,b[1]],.038,C.steel);
  for(let j=0;j<=n;j++){const t=j/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);bx(x,y+.59,z,.06,1.18,.06,C.steel)}
  if(hard){const dx=b[0]-a[0],dz=b[1]-a[1];libCollisionBox((a[0]+b[0])/2,(a[1]+b[1])/2,.105,l,y,y+2.55,Math.atan2(dx,dz));LIB_SOLIDS.at(-1).see=true}
 }
 const nearAngle=(a,b,d)=>Math.abs(((a-b+540)%360)-180)<d;
 // 아트리움 원형 유리를 따라가는 구간. gaps(도, 반시계)를 뺀 호들을 돌려준다.
 function arcsWithout(gaps){
  const g=[...gaps].sort((a,b)=>a[0]-b[0]);return g.map(([,end],i)=>[end,i+1<g.length?g[i+1][0]:g[0][0]+360]);
 }
 const liftGap=[208,228],landingGap={3:[318,336],4:[54,72],5:[150,166]};
 function chair(x,y,z,angle){
  const at=(a,b)=>{const [u,v]=libRotate(a,b,angle);return [x+u,z+v]};
  bx(x,y+.46,z,.48,.095,.48,C.chair,angle);
  const [xx,zz]=at(0,-.21);bx(xx,y+.78,zz,.47,.58,.10,0x4f6268,angle);
  for(const a of [-.18,.18])for(const b of [-.18,.18]){const [u,v]=at(a,b);bx(u,y+.22,v,.045,.44,.045,C.steel,angle)}
 }
 function desk(x,y,z,w,d,angle,col=C.desk){
  bx(x,y+.76,z,w,.105,d,col,angle,true);
  for(const a of [-w/2+.15,w/2-.15])for(const b of [-d/2+.13,d/2-.13]){const [u,v]=libRotate(a,b,angle);bx(x+u,y+.38,z+v,.085,.76,.085,0x899895,angle)}
 }
 function shelf(x,y,z,angle,w=3.5,h=2.05){
  const pos=(a,b)=>{const [u,v]=libRotate(a,b,angle);return [x+u,z+v]};
  bx(x,y+h/2,z,w,h,.85,0x9c7957,angle,true);
  // Visible book spines on both sides with clear color blocks.
  const colors=[0xa5504e,0x406d8d,0xd3ae65,0x56806b,0x647095,0xe1ddd1,0x7e6653];
  for(let s of [-1,1])for(let row=0;row<4;row++)for(let j=0;j<Math.floor(w/.25);j++){
   const [a,b]=pos(-w/2+.20+j*.25,s*.46);bx(a,y+.28+row*.45,b,.19,.35,.105,colors[(row*5+j*3+(s+1))%colors.length],angle)
  }
 }
 function tables4(x,y,z,a){
  desk(x,y,z,2.0,1.25,a);
  for(const t of [-.48,.48])for(const s of [-1,1]){const [u,v]=libRotate(t,s*1.02,a);chair(x+u,y,z+v,a+(s<0?Math.PI:0))}
 }
 function plant(x,y,z,r=.7){cyl(x,y+.25,z,r,.5,C.teal,r*.86,12);mesh(new T3.IcosahedronGeometry(r*.95,1),C.green,x+LIB_IN_X,y+.85,z,group)}
 // Main floor slabs: two solid discs and four true annuli. Outer wings attach
 // at the north and southwest; floor 1 and 5 have dedicated entry vestibules.
 const outer=libCircle(LIB_R),hole=libCircle(LIB_HOLE,80);
 for(let f=1;f<=6;f++){
  const y=libFloorY(f),garden=f===6;
  const cutouts=f===2?[libRect(27,-4,5.0,10.4)]:f>=3?[hole]:[];
  slab(outer,y,cutouts,garden?new T3.MeshLambertMaterial({color:0xb1b0a4,side:T3.DoubleSide}):floorMat);
  if(f>=2){
   slab(outer,y-.235,cutouts,ceilingMat,.01,false);
   for(let k=0;k<24;k++){const a=k*Math.PI/12;
    for(const r of [21,30]){const [u,v]=libPolar(r,a);bx(u,y-.30,v,2.0,.10,.21,lightMat,Math.PI/2-a);}
   }
  }
  if(f>=2&&f<=5){const band=new T3.RingGeometry(31.6,LIB_R-.12,80);band.rotateX(-Math.PI/2);mesh(band,new T3.MeshLambertMaterial({color:0x687778,side:T3.DoubleSide}),LIB_IN_X,y+.004,0,group)}
  if(f>=3){const fascia=new T3.CylinderGeometry(LIB_HOLE,LIB_HOLE,.55,80,1,true);mesh(fascia,whiteMat,LIB_IN_X,y-.18,0,group)}
  // White horizontal balcony fascia with glass balustrades around the atrium.
  if(f>=3)for(const [from,to] of arcsWithout(landingGap[f]?[liftGap,landingGap[f]]:[liftGap])){
   const n=Math.ceil((to-from)/4.5);
   for(let i=0;i<n;i++)rail(libPolar(LIB_HOLE,(from+(to-from)*i/n)*Math.PI/180),libPolar(LIB_HOLE,(from+(to-from)*(i+1)/n)*Math.PI/180),y);
  }
  // North corridor and southwest study-room wing; overlap the circular floor.
  const wings=f<=5;
  if(wings){
   slab(libRect(0,-39,68,17),y);slab(libRect(-29,33,31,23),y);
   wall([-34,-47.5],[34,-47.5],y);wall([-34,-47.5],[-34,-30.5],y);wall([34,-47.5],[34,-30.5],y);
   wall([-34,-30.5],[-18.6,-30.5],y);wall([18.6,-30.5],[34,-30.5],y);
   wall([-44.5,21.5],[-44.5,44.5],y);wall([-44.5,44.5],[-13.5,44.5],y);wall([-13.5,35],[-13.5,44.5],y);wall([-44.5,21.5],[-28.7,21.5],y);
  }
  if(f===1){slab(libRect(39,-5,16,14),y);wall([31,-12],[47,-12],y);wall([31,2],[47,2],y);wall([47,-12],[47,2],y,3.8,windowMat,.16,true);
   sg('1F · 도로 정문',43,y+3.1,-5,.56);spot(LIB_IN_X+43,y,-5,3.2,'1층 정문으로 나가기',()=>libraryExit(1))}
  if(f===5){slab(libRect(-40,0,13,11),y);wall([-46.5,-5.5],[-33.5,-5.5],y);wall([-46.5,5.5],[-33.5,5.5],y);wall([-46.5,-5.5],[-46.5,5.5],y,3.8,windowMat,.16,true);
   sg('5F · 서쪽 연결 보행교',-42,y+3.0,0,.55);spot(LIB_IN_X-42,y,0,3.2,'5층 게이트로 나가기',()=>libraryExit(5))}
  // Curved window wall and mullions. North/west openings connect objectively to the wings.
  for(let i=0;i<80;i++){
   const aa=i*360/80,bb=(i+1)*360/80,a=(aa+bb)/2,p=libPolar(LIB_R,aa*Math.PI/180),q=libPolar(LIB_R,bb*Math.PI/180);
   if(wings&&(nearAngle(a,270,31)||nearAngle(a,139,18)))continue;
   if((f===1&&nearAngle(a,352,12))||(f===5&&nearAngle(a,180,9)))continue;
   if(garden){rail(p,q,y);continue}
   wall(p,q,y,LIB_FH-.12,windowMat,.09,true);
   for(let h of [.1,1.12,2.75,LIB_FH-.18])ln([p[0],y+h,p[1]],[q[0],y+h,q[1]],.045,C.steel);
   bx(p[0],y+LIB_FH/2,p[1],.13,LIB_FH,.13,C.steel);
  }
  // Between-storey floor edge fascia visible from the outside.
  const fascia=new T3.CylinderGeometry(LIB_R+.03,LIB_R+.03,.30,80,1,true);mesh(fascia,whiteMat,LIB_IN_X,y+.03,0,group);
  // Slender interior columns.
  if(f<6)for(let i=0;i<10;i++){const [x,z]=libPolar(30.2,i*Math.PI/5+.14);cyl(x,y+(LIB_FH-.2)/2,z,.30,LIB_FH-.2,C.steel);libCollisionBox(x,z,.63,.63,y,y+LIB_FH-.2)}
  sg(f+'F',-28,y+2.9,-16,.62);
 }
 // Elevator shaft: transparent full-height glass, white structural posts.
 const lift=[-11.7,-9.0],lx=lift[0],lz=lift[1],liftW=3.7,liftD=4.0,liftTop=libFloorY(6)+3.7;
 for(const a of [-1,1])for(const b of [-1,1])bx(lx+a*liftW/2,liftTop/2,lz+b*liftD/2,.16,liftTop,.16,0xc0d0ce);
 for(let f=1;f<=6;f++){const y=libFloorY(f);
  for(let side of [-1,1]){wall([lx-liftW/2,lz+side*liftD/2],[lx+liftW/2,lz+side*liftD/2],y,LIB_FH-.1,glass,.07,true)}
  wall([lx+liftW/2,lz-liftD/2],[lx+liftW/2,lz+liftD/2],y,LIB_FH-.1,glass,.07,true);
  wall([lx-liftW/2,lz-liftD/2],[lx-liftW/2,lz+liftD/2],y,LIB_FH-.1,glass,.07,true);
  // Extend the landing just enough into the inner hole to connect to the glass lift.
  slab(libRect(-15.3,-9,5.2,4.2),y);
  bx(lx-liftW/2-.07,y+1.45,lz, .10,2.9,2.7,0x9bc8ca);
  bx(lx-liftW/2-.14,y+1.45,lz,.08,2.9,.065,0x61797e);
  sg(f+'F · 승강기',-16.7,y+3.0,-9,.45);
  spot(LIB_IN_X-17.6,y,-9,2.8,'도서관 엘리베이터 · 층 이동',()=>libraryLift());
 }
 // Physical 1F -> 2F stair. The opening in the 2F floor is a real cutout.
 const stairX=27,stairZ0=-9.0,stairZ1=1.2,stairW=4.2,ns=25;
 for(let i=0;i<ns;i++){
  const z=lerp(stairZ0,stairZ1,(i+.5)/ns),y=LIB_FH*(i+1)/ns,d=(stairZ1-stairZ0)/ns;
  bx(stairX,y-.13,z,stairW,.26,d+.008,0xd3d1c7,0,true);LIB_SOLIDS.at(-1).step=true;
  bx(stairX,y+.014,z-d*.44,stairW,.025,.045,0xa9b3b1);
 }
 for(const s of [-1,1]){
  const x=stairX+s*(stairW/2+.09);
  ln([x,1.05,stairZ0],[x,LIB_FH+1.05,stairZ1],.052,C.steel);
  for(let i=0;i<=ns;i+=4){const t=i/ns;bx(x,LIB_FH*t+.53,lerp(stairZ0,stairZ1,t),.065,1.06,.065,C.steel)}
  libCollisionBox(x,-4.4,.12,11,0,LIB_FH+2.6);LIB_SOLIDS.at(-1).see=true;
  rail([x,-9],[x,1],LIB_FH);
 }
 rail([24.5,-9.2],[29.5,-9.2],LIB_FH);
 // 2F → 5F 원형계단 하나. 6F로 가는 계단은 없고 승강기를 이용한다.
 {
  const S=LIB_SPIRAL,D=Math.PI/180,pitch=S.flight+S.landing,w=S.flight/S.steps,T=.32;
  const pt=(r,s,y)=>{const [x,z]=libPolar(r,(S.start+s)*D);return [x,y,z]};
  const side=new T3.MeshLambertMaterial({color:0xdedbd2,side:T3.DoubleSide});
  const post=(r,s,y)=>{const p=pt(r,s,y);bx(p[0],y+.57,p[2],.05,1.14,.05,C.steel)};
  // 경사 난간: 유리 + 손잡이 + 충돌벽
  function slopeRail(r,s0,s1,y0,y1,posts=true){
   const a=pt(r,s0,y0),b=pt(r,s1,y1);
   qd([a[0],y0+.1,a[2]],[b[0],y1+.1,b[2]],[b[0],y1+1.02,b[2]],[a[0],y0+1.02,a[2]],glass);
   ln([a[0],y0+1.12,a[2]],[b[0],y1+1.12,b[2]],.043,C.steel);if(posts)post(r,s0,y0);
   const dx=b[0]-a[0],dz=b[2]-a[2];libCollisionBox((a[0]+b[0])/2,(a[2]+b[2])/2,.08,Math.hypot(dx,dz),y0-.08,y1+2.4,Math.atan2(dx,dz));LIB_SOLIDS.at(-1).see=true;
  }
  for(let k=0;k<3;k++){
   const base=libFloorY(k+2),from=k*pitch;
   for(let i=0;i<S.steps;i++){
    const a=from+i*w,b=a+w,y=base+LIB_FH*(i+1)/S.steps,h0=base+LIB_FH*i/S.steps,h1=y;
    qd(pt(S.ri,a,y),pt(S.ro,a,y),pt(S.ro,b,y),pt(S.ri,b,y),whiteMat);                                   // 디딤판
    qd(pt(S.ri,a,h0-.02),pt(S.ro,a,h0-.02),pt(S.ro,a,y),pt(S.ri,a,y),side);                              // 챌판
    qd(pt(S.ri,a,h0-T),pt(S.ro,a,h0-T),pt(S.ro,b,h1-T),pt(S.ri,b,h1-T),side);                            // 아랫면
    for(const r of [S.ri,S.ro]){
     qd(pt(r,a,h0-T),pt(r,b,h1-T),pt(r,b,y),pt(r,a,y),whiteMat);                                         // 옆판
     slopeRail(r,a,b,h0,h1,i%4===0);
    }
   }
   // 층계참(3F·4F)과 5F 도착참: 바깥쪽이 해당 층 바닥과 이어진다.
   const l0=from+S.flight,l1=k<2?from+pitch:S.end,y=libFloorY(k+3),n=4;
   for(let i=0;i<n;i++){
    const a=lerp(l0,l1,i/n),b=lerp(l0,l1,(i+1)/n);
    qd(pt(S.ri,a,y),pt(S.edge,a,y),pt(S.edge,b,y),pt(S.ri,b,y),whiteMat);
    qd(pt(S.ri,a,y-T),pt(S.edge,a,y-T),pt(S.edge,b,y-T),pt(S.ri,b,y-T),side);
    qd(pt(S.ri,a,y-T),pt(S.ri,b,y-T),pt(S.ri,b,y),pt(S.ri,a,y),whiteMat);
    slopeRail(S.ri,a,b,y,y,i===0);
   }
  }
  // 5F 도착참 끝막이
  const y5top=libFloorY(5);rail(libPolar(S.ri,(S.start+S.end)*D),libPolar(S.edge,(S.start+S.end)*D),y5top);
  const at=(s,r=13)=>pt(r,s,0);
  let p=at(-4);sg('원형계단  2F → 5F',p[0],libFloorY(2)+2.9,p[2],.5);
  p=at(pitch-9);sg('3F · 계속 올라가면 4F · 5F',p[0],libFloorY(3)+2.8,p[2],.42);
  p=at(2*pitch-9);sg('4F · 계속 올라가면 5F',p[0],libFloorY(4)+2.8,p[2],.42);
  p=at(S.end-8);sg('5F → 2F 원형계단',p[0],y5top+2.8,p[2],.46);
 }
 // 1F public concourse only; the rest is represented as closed service spaces.
 const y1=0;
 wall([-29,-14],[-29,17],y1);wall([-29,17],[-6,17],y1);wall([-29,-14],[-16,-14],y1);wall([-6,17],[-6,25],y1);
 sg('대학아카이브 · 업무공간',-23,2.9,12,.5);
 // Café and convenience store on road side.
 for(const [z,name,col] of [[16,'카페',0xb98d65],[-18,'편의점',0x70978b]]){
  sg(name,24,3.1,z,.62);bx(29,.58,z,2.0,1.16,5.5,col,0,true);
  for(let i=0;i<3;i++)if(z>0)tables4(20,0,z-3+i*3.4,Math.PI/2);else shelf(20,0,z-3+i*3.4,Math.PI/2,2.8,1.65);
  wall([18,z-5.4],[31,z-5.4],0,3.8);wall([18,z+5.4],[31,z+5.4],0,3.8);
 }
 sg('2층 열람실 · 계단',23,3.1,-11.4,.48);sg('학술정보관 로비',15,3.0,4,.65);
 // 2F bottom of atrium. Three distinct triangular book islands and a loan desk.
 const y2=libFloorY(2);
 const tileTex=canvasTex(128,128,g=>{g.fillStyle='#d9d1bf';g.fillRect(0,0,128,128);g.strokeStyle='#bbb4a6';g.lineWidth=1.5;g.strokeRect(.5,.5,127,127);g.fillStyle='#e0d8c7';g.fillRect(4,4,120,120)});tileTex.wrapS=tileTex.wrapT=T3.RepeatWrapping;tileTex.repeat.set(.64,.64);
 slab(libCircle(14.8),y2+.012,[],new T3.MeshLambertMaterial({map:tileTex,side:T3.DoubleSide}),.01,false);
 for(const [i,x,z] of [[0,-7,5],[1,1,-5],[2,8,5]]){
  for(let j=0;j<3;j++){const a=j*Math.PI*2/3+.4;shelf(x+2.0*Math.cos(a),y2,z+2*Math.sin(a),-a+Math.PI/2,2.5,1.4)}
  sg(['A','B','C'][i]+' · 삼각서가',x,y2+2.7,z,.37);
 }
 bx(1,y2+.55,11.9,6.0,1.1,1.15,0xb49b78,0,true);
 bx(1,y2+1.13,11.9,6.15,.12,1.25,C.desk);
 sg('대출 데스크',1,y2+2.7,11.9,.53);
 spot(LIB_IN_X+1,y2,10,2.2,'사서 선생님 · 책 찾기',()=>talk('사서 선생님','어서 오세요! 중앙 삼각서가에서 신착도서를 둘러보고, 엘리베이터로 다른 층에도 가 보세요.'));
 sg('POSTECH1986',14,y2+3.0,25,.66);sg('원형 서가',-22,y2+2.7,-11,.5);
 for(let j=0;j<8;j++){const a=j*Math.PI/4;const [x,z]=libPolar(3,a);shelf(-24+x,y2,-10+z,-a,2.3,1.75)}
 sg('영어 교양서가',-3,y2+3,-27,.48);
 // Main floor furniture: window seats face OUT; atrium seats face IN.
 for(let f=2;f<=5;f++){
  const y=libFloorY(f);
  if(f===3||f===4)sg('POCUS',0,y+2.9,-36,.65);
  for(let deg=0;deg<360;deg+=8){
   if(nearAngle(deg,270,36)||nearAngle(deg,139,25)||f===2&&nearAngle(deg,350,18)||f===5&&nearAngle(deg,180,24))continue;
   if(f===5&&!nearAngle(deg,60,65))continue;
   const a=deg*Math.PI/180,ang=Math.PI/2-a,[x,z]=libPolar(33.9,a),[u,v]=libPolar(32.0,a);
   desk(x,y,z,2.34,.90,ang);chair(u,y,v,ang);
   if(deg%24===0){const p=libPolar(33.9,a);bx(p[0],y+.83,p[1],.28,.09,.18,0x303a3d,ang)}
  }
  if(f>=3){ // 원형 유리를 따라 쭉 이어진 흰색 책상 (승강기·계단 출입구만 비움)
   const gap=landingGap[f],gaps=[[204,232],f===5?[gap[0]-2,gap[1]+6]:[gap[0]-3,gap[1]+3]];
   const white=new T3.MeshLambertMaterial({color:0xffffff,emissive:0x2a2a28,side:T3.DoubleSide});
   const r0=15.24,r1=16.02,D=Math.PI/180;
   for(const [from,to] of arcsWithout(gaps)){
    const n=Math.ceil((to-from)/3);
    for(let i=0;i<n;i++){
     const a=(from+(to-from)*i/n)*D,b=(from+(to-from)*(i+1)/n)*D,P4=[libPolar(r0,a),libPolar(r1,a),libPolar(r1,b),libPolar(r0,b)];
     const v=(k,h)=>[P4[k][0],y+h,P4[k][1]];
     qd(v(0,.80),v(1,.80),v(2,.80),v(3,.80),white);qd(v(0,.73),v(1,.73),v(2,.73),v(3,.73),white); // 상판
     qd(v(1,.73),v(2,.73),v(2,.80),v(1,.80),white);qd(v(0,.73),v(3,.73),v(3,.80),v(0,.80),white);
     qd(v(0,.10),v(3,.10),v(3,.73),v(0,.73),white);                                               // 유리쪽 가림판
     if(i===0)qd(v(0,.10),v(1,.73),v(1,.80),v(0,.80),white);
     if(i===n-1)qd(v(3,.10),v(2,.73),v(2,.80),v(3,.80),white);
     libSolid(P4,y,y+.80);
    }
    const seats=Math.max(1,Math.floor((to-from)/5.6));
    for(let i=0;i<seats;i++){const a=(from+(to-from)*(i+.5)/seats)*D,[u,v]=libPolar(16.55,a);chair(u,y,v,Math.PI/2-a+Math.PI)}
   }
  }
  // Bookshelves and study clusters in the broad annular zone; preserve a clear centre aisle.
  if(f<=4)for(let deg=12;deg<360;deg+=27){
   if(nearAngle(deg,270,38)||nearAngle(deg,139,28)||f===2&&(nearAngle(deg,350,27)||nearAngle(deg,90,25)))continue;
   const a=deg*Math.PI/180,ang=Math.PI/2-a,[x,z]=libPolar(25.4,a);
   if(deg%2===0)shelf(x,y,z,ang,3.7,2.05);else tables4(x,y,z,ang)
  }
  if(f===3||f===4){
   for(let deg of [30,72,103,190,230,320]){
    if(f===3&&deg===30||f===4&&deg===72)continue;
    const a=deg*Math.PI/180,ang=Math.PI/2-a;
    for(const r of [24.0,28.7]){const [x,z]=libPolar(r,a);shelf(x,y,z,ang+Math.PI/2,3.15,2.15)}
   }
   sg(f===3?'단행본 서가' :'학술지 서가',23,y+3,1,.55);sg('아트리움 열람석',2,y+2.85,18.8,.47)}
  // Plora: deep teal curved desks with planted centre, open front and seats.
  if(f===3||f===4){
   const xc=f===3?25:1,zc=f===3?4:26;
   for(let a=0;a<Math.PI*1.55;a+=Math.PI/12){const x=xc+3.0*Math.cos(a),z=zc+3.0*Math.sin(a);
    desk(x,y,z,1.50,.74,Math.PI/2-a,C.teal);chair(x+Math.cos(a)*1.08,y,z+Math.sin(a)*1.08,Math.PI/2-a)}
   for(let j=0;j<6;j++){const a=j*Math.PI/3;plant(xc+1.5*Math.cos(a),y,zc+1.5*Math.sin(a),.68)}
   sg('Plora',xc,y+2.9,zc,.58);
  }
 }
 // Group study wing, A/B/C representative rooms, accessible with gaps in glass partitions.
 for(let f of [3,4]){const y=libFloorY(f);
  for(let i=0;i<3;i++){const x=-39.4+i*8.0,z=38.3;
   wall([x-3.8,32],[x-3.8,44],y,3.9);wall([x+3.8,32],[x+3.8,44],y,3.9);
   wall([x-3.8,32],[x-.85,32],y,3.8,glass);wall([x+.85,32],[x+3.8,32],y,3.8,glass);
   desk(x,y,z,3.9,1.5,0);for(let j=-1;j<=1;j++)for(let s of [-1,1])chair(x+j*1.15,y,z+s*1.15,s<0?Math.PI:0);
   bx(x,y+1.72,43.7,5.3,1.35,.09,0xfcfcf5);sg('스터디룸 '+['A','B','C'][i],x,y+2.9,31.6,.45);
  }
  sg('Group Study Room',-25,y+3.1,28,.56);
 }
 // 5F lecture rooms and collaboration area, arranged by the supplied plan.
 const y5=libFloorY(5);
 for(let i=0;i<3;i++){const x=-17+i*17,z=-38;
  wall([x-8.2,-47],[x-8.2,-30],y5,3.9);wall([x+8.2,-47],[x+8.2,-30],y5,3.9);
  wall([x-8.2,-30],[x-1.15,-30],y5,3.9);wall([x+1.15,-30],[x+8.2,-30],y5,3.9);
  for(let j=-1;j<=1;j++)for(let k=0;k<3;k++){desk(x+j*4.0,y5,-42.1+k*3.9,2.55,1,0);chair(x+j*4,y5,-41+k*3.9,Math.PI)}
  bx(x,y5+2,-46.8,9,1.8,.12,0xe5e7e1);sg('강의실 #50'+(i+1),x,y5+2.9,-29.5,.55)
 }
 sg('A* 강의실 #506',25,y5+2.9,-12,.57);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){desk(22+i*3.4,y5,-16+j*4,2.5,1,0);chair(22+i*3.4,y5,-14.9+j*4,Math.PI)}
 sg('무은재학부 · 행정팀',-27,y5+3,39,.5);sg('Collaboration · Media Room',18,y5+2.9,23,.6);
 for(let i=0;i<4;i++){const a=(45+i*27)*Math.PI/180,[x,z]=libPolar(25.7,a);tables4(x,y5,z,Math.PI/2-a)}
 sg('5층 출입구 데스크',-33,y5+2.8,-3,.5);bx(-32,y5+.52,-4,2.0,1.04,1.1,0xb49d83,0,true);
 // 6F: roof garden terrace. The centre remains enclosed by the skylight;
 // the outer semicircle is open-air, with planting beds and benches.
 const y6=libFloorY(6);
 for(let deg=0;deg<360;deg+=15){
  if(nearAngle(deg,235,36)||nearAngle(deg,285,26))continue;
  const a=deg*Math.PI/180,[x,z]=libPolar(30,a);plant(x,y6,z,1.5);
  if(deg%30===0){const [u,v]=libPolar(26.5,a);bx(u,y6+.43,v,2.7,.12,.62,0x8e7355,Math.PI/2-a,true)}
 }
 sg('6F 옥상정원',23,y6+2.6,12,.72);
 slab(libRect(-17,-30,26,10),y6);wall([-30,-35],[-4,-35],y6,3.6);wall([-30,-35],[-30,-25],y6,3.6);wall([-4,-35],[-4,-25],y6,3.6);wall([-30,-25],[-21,-25],y6,3.6);wall([-18,-25],[-4,-25],y6,3.6);
 slab(libRect(-17,-30,26,10),y6+3.65,[],whiteMat,.2);sg('알리미 · 연구실',-18,y6+2.85,-23,.51);
 // Bright circular skylight lattice. Roof above atrium allows daylight and a clear view of every level.
 const roof=y6+4.05;
 const skylight=mesh(new T3.CircleGeometry(LIB_HOLE+.9,96),new T3.MeshBasicMaterial({color:0xe4f4f5,transparent:true,opacity:.64,side:T3.DoubleSide,depthWrite:false}),LIB_IN_X,roof,0,group);skylight.rotation.x=-Math.PI/2;
 for(let x=-15;x<=15;x+=3){const z=Math.sqrt(Math.max(0,16*16-x*x));ln([x,roof+.03,-z],[x,roof+.03,z],.055,C.steel);ln([-z,roof+.03,x],[z,roof+.03,x],.055,C.steel)}
 const lip=new T3.RingGeometry(LIB_HOLE+.8,LIB_HOLE+1.9,80);lip.rotateX(-Math.PI/2);mesh(lip,whiteMat,LIB_IN_X,roof,0,group);
 // 1F -> 2F and higher floors retain an obvious vertical shaft. An original abstract
 // suspended light sculpture provides a scale cue without recreating the real artwork.
 for(let i=0;i<4;i++){const x=2.2+2.1*Math.sin(i*1.3),z=-2.3+1.6*Math.cos(i*1.4),yy=roof-4-i*1.3;
  const o=mesh(new T3.IcosahedronGeometry(1.1,1),new T3.MeshLambertMaterial({color:0xf8f8ee,side:T3.DoubleSide}),LIB_IN_X+x,yy,z,group);o.scale.set(2.7,.22,1.0);o.rotation.set(.25,i*.55,.45-i*.2);ln([x,yy+.08,z],[x,roof,z],.012,0x91a0a2)}
 // Preserve old science-quiz gameplay on two reading floors.
 for(const f of [3,4]){const y=libFloorY(f);spot(LIB_IN_X+20,y,-5,2.5,'책 펴서 퀴즈 풀기',quiz);sg('과학 퀴즈 서가',20,y+2.85,-5,.46)}
 // A simplified landscape seen through the library windows. The west side is uphill.
 const horizon=new T3.PlaneGeometry(180,180,30,30);horizon.rotateX(-Math.PI/2);
 const hp=horizon.attributes.position;for(let i=0;i<hp.count;i++){const x=hp.getX(i),z=hp.getZ(i),r=Math.hypot(x,z),west=Math.max(0,-x/80),rise=Math.max(0,Math.min(1,(r-46)/28));hp.setY(i,-.5+rise*(west*14+2*Math.sin(z*.16)*Math.cos(x*.09)))}horizon.computeVertexNormals();
 mesh(horizon,0x8da87a,LIB_IN_X,0,0,group);
 for(let i=0;i<38;i++){const a=i*Math.PI*2/38,r=49+((i*17)%12),[x,z]=libPolar(r,a),base=Math.max(0,-x/80)*9,h=4+((i*11)%6)*.4;
  cyl(x,base+h*.42,z,.17,h*.85,0x837760,.16,8);
  const crown=mesh(new T3.IcosahedronGeometry(h*.44,1),[0x668e65,0x719968,0x507e54][i%3],LIB_IN_X+x,base+h*.87,z,group);crown.scale.y=1.2;
 }
 // Finish instanced static furniture and wall elements.
 for(const {m,items} of batches.values()){
  const o=new T3.InstancedMesh(boxGeo,m,items.length);items.forEach(([x,y,z,w,h,d,a],i)=>{
   tmp.position.set(x,y,z);tmp.rotation.set(0,a,0);tmp.scale.set(w,h,d);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix)
  });o.computeBoundingSphere();group.add(o);
 }
 LIB_ROOM={id:'library',name:'박태준학술정보관',library:true,cx:LIB_IN_X,cz:0,w:105,d:105,ceiling:roof+3};
 rooms.library=LIB_ROOM;
}
function libraryEnter(f=1){
 const y=libFloorY(f),x=f===5?-41:42,z=f===5?0:-5,a=f===5?Math.PI/2:-Math.PI/2;
 backTo=f===5?DOORS.library5:DOORS.library;
 warp(LIB_IN_X+x,y,z,a,()=>{inRoom=LIB_ROOM;pitch=.12;zoom=3.4;collect('library');toast('박태준학술정보관 '+f+'층',2200)});
}
function libraryExit(f){
 const p=f===5?DOORS.library5:DOORS.library;
 warp(p[0],p[1],p[2],p[3],()=>{inRoom=null});
}
function libraryLift(){
 const f=libWhichFloor(P.y);
 talk('박태준학술정보관 승강기','현재 '+f+'층 · 이동할 층을 선택하세요.',[...LIB_FLOOR_NAMES.map((name,i)=>[(i+1===f?'현재 · ':'')+name,()=>{warp(LIB_IN_X-17.6,libFloorY(i+1),-9,-Math.PI/2,()=>{inRoom=LIB_ROOM;pitch=.12;zoom=3.2;toast(name,1800)})}]),['취소']])
}
function libraryMini(g){
 const f=libWhichFloor(P.y),scale=3.05,cx=160,cz=164;
 g.fillStyle='#e9eef0';g.fillRect(0,0,320,320);
 const p=(x,z)=>[cx+x*scale,cz+z*scale];
 function rect(x,z,w,d,col){const a=p(x-w/2,z-d/2);g.fillStyle=col;g.fillRect(a[0],a[1],w*scale,d*scale)}
 if(f<6){rect(0,-39,68,17,'#c5d1cf');rect(-29,33,31,23,'#c5d1cf')}
 if(f===1)rect(39,-5,16,14,'#c5d1cf');if(f===5)rect(-40,0,13,11,'#bbc9c7');
 g.beginPath();g.arc(cx,cz,LIB_R*scale,0,Math.PI*2);g.fillStyle=f===6?'#a8bc98':'#c5d1cf';g.fill();g.lineWidth=2;g.strokeStyle='#758987';g.stroke();
 if(f>=3){g.beginPath();g.arc(cx,cz,LIB_HOLE*scale,0,Math.PI*2);g.fillStyle='#f7f8f6';g.fill();g.stroke()}
 const l=p(-11.7,-9);g.fillStyle='#4c8795';g.fillRect(l[0]-6,l[1]-6,12,12);g.font='bold 12px sans-serif';g.fillText('ELEV',l[0]-10,l[1]-10);
 if(f===1||f===5){const a=p(f===1?43:-42,f===1?-5:0);g.fillStyle='#9c123b';g.beginPath();g.arc(a[0],a[1],5,0,Math.PI*2);g.fill()}
 const u=p(P.x-LIB_IN_X,P.z);g.save();g.translate(...u);g.rotate(Math.PI-heading);g.fillStyle='#a40033';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(0,-11);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();
 g.fillStyle='#25374b';g.font='800 23px sans-serif';g.fillText(f+'F',10,30);g.font='600 15px sans-serif';g.fillText('N ↑',265,30);
}
