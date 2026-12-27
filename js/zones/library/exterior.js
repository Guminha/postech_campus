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
