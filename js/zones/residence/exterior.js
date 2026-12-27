'use strict';
// RC 및 생활관 전용 모델. 지도 외곽선은 제공 항공사진의 근사치이고,
// 실내는 사진에 보이는 특징을 활용한 플레이용 대표 공간(실제 층 평면도 아님).
let RC_TERRACE=null;
const rcColors={brick:0x945c48,wood:0xc4ab89,white:0xecebe5,wall:0xe5e5e0,gray:0x8f9290,dark:0x303538,glass:0x80aebc,teal:0x326b69};
const residenceTextures=new Map();
function residenceFacadeTexture(kind){
 if(residenceTextures.has(kind))return residenceTextures.get(kind);
 const tex=canvasTex(192,192,(g,w,h)=>{
  const high=kind==='rc',grad=kind==='grad',base=high?'#a57765':grad?'#c2c4bd':'#ad785d';
  g.fillStyle=base;g.fillRect(0,0,w,h);
  // Brick courses offset every other row; the ground-floor glass uses a separate material.
  if(!grad)for(let j=0;j<22;j++)for(let i=-1;i<5;i++){
   g.fillStyle=[high?'#ac7b67':'#ad755c',high?'#966451':'#97684f',high?'#b08471':'#b78060'][((i+7)*3+j*7)%3];
   g.fillRect(i*48+(j%2)*24,j*9,46,7.8);
  }
  const frame=high?'#d6d5cf':'#d9c6ad';g.fillStyle=frame;g.fillRect(high?0:6,0,high?9:4,h);
  g.fillStyle=frame;g.fillRect(34,29,124,116);
  g.fillStyle='#334b57';g.fillRect(39,34,114,105);
  const k=g.createLinearGradient(0,34,0,139);k.addColorStop(0,'#b6cdd1');k.addColorStop(.27,'#7899a4');k.addColorStop(.55,'#54747f');k.addColorStop(1,'#334951');
  g.fillStyle=k;g.fillRect(42,37,108,100);
  g.fillStyle='#bac2bf';g.fillRect(92,35,5,103);g.fillRect(41,95,111,4);
  g.fillStyle='#e8e6df';g.fillRect(36,139,120,5);g.fillRect(0,181,w,8);
  if(high){g.fillStyle='#74665f';g.fillRect(170,7,13,171);}
 });tex.wrapS=tex.wrapT=T3.RepeatWrapping;residenceTextures.set(kind,tex);return tex;
}
function residenceWalls(pts,base,h,kind,floors){
 const tex=residenceFacadeTexture(kind);
 const m=new T3.MeshLambertMaterial({map:tex,side:T3.DoubleSide,emissive:0xffd7bc,emissiveMap:tex,emissiveIntensity:0});lit.push(m);
 const v=[],uv=[];
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=Math.max(1,Math.round(l/(kind==='rc'?2.75:3.25)));
  v.push(a[0],base,a[1],b[0],base,b[1],b[0],base+h,b[1],a[0],base,a[1],b[0],base+h,b[1],a[0],base+h,a[1]);
  uv.push(0,0,u,0,u,floors,0,0,u,floors,0,floors);
 }
 const geo=new T3.BufferGeometry();geo.setAttribute('position',new T3.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh(geo,m,0,0,0);
}
function rcQuad(a,b,c,d,m){const geom=new T3.BufferGeometry();geom.setAttribute('position',new T3.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));geom.computeVertexNormals();return mesh(geom,typeof m==='number'?new T3.MeshLambertMaterial({color:m,side:T3.DoubleSide}):m,0,0,0)}
function pitchedDormRoof(pts,y,color){
 if(pts.length!==4){flatPoly(pts,y+.09,color);return}
 const lengths=pts.map((p,i)=>Math.hypot(p[0]-pts[(i+1)%4][0],p[1]-pts[(i+1)%4][1]));
 const k=lengths[0]>=lengths[1]?0:1,A=pts[k],B=pts[(k+1)%4],C=pts[(k+2)%4],D=pts[(k+3)%4];
 const mid=(p,q,t=.5)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
 const e=mid(A,D),f=mid(B,C),r0=mid(e,f,.13),r1=mid(e,f,.87),h=Math.min(2.1,lengths[(k+1)%4]*.16);
 const v=(p,z)=>[p[0],z,p[1]];
 const m=new T3.MeshLambertMaterial({color,side:T3.DoubleSide});
 rcQuad(v(A,y),v(B,y),v(r1,y+h),v(r0,y+h),m);
 rcQuad(v(D,y),v(r0,y+h),v(r1,y+h),v(C,y),m);
 rcQuad(v(A,y),v(r0,y+h),v(D,y),v(D,y),m);
 rcQuad(v(B,y),v(C,y),v(r1,y+h),v(r1,y+h),m);
 beam(v(r0,y+h+.025),v(r1,y+h+.025),.12,0x965b42)
}
function decorateOtherDorm(b,base,top){
 const grad=b.kind==='apartments',idx=parseInt(b.name.match(/\d+/)?.[0]||'1',10),grayRoof=[11,12].includes(idx);
 residenceWalls(b.pts,base,top-base,grad?'grad':'dorm',Math.max(3,Math.round((top-base)/3.1)));
 const roof=grad?0x666d68:grayRoof?0x8c8882:idx>=13?0xc76e4c:0x9d6755;
 if(grad)flatPoly(b.pts,top+.07,roof);else pitchedDormRoof(b.pts,top,roof);
 // Eaves and low stone plinth.
 for(let i=0;i<b.pts.length;i++){
 const p=b.pts[i],q=b.pts[(i+1)%b.pts.length];
 beam([p[0],top+.025,p[1]],[q[0],top+.025,q[1]],.1,grad?0x8f9993:0xe3c6aa);
 }
 polySolid(b.pts,base-2,top);const [x,z]=avg(b.pts);sign(b.name,x,top+2.3,z,.64);
}
function rcEdgeBarrier(p,q,y,visible=true){
 const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),nx=-dz/l*.095,nz=dx/l*.095;
 polySolid([[p[0]+nx,p[1]+nz],[q[0]+nx,q[1]+nz],[q[0]-nx,q[1]-nz],[p[0]-nx,p[1]-nz]],y,y+2.65);
 if(visible){const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];const o=box(mid[0],y+.5,mid[1],.22,1,l,0xc6c8c5);o.rotation.y=Math.atan2(dx,dz);beam([p[0],y+1.13,p[1]],[q[0],y+1.13,q[1]],.055,0x747f81);}
}
function createRCExterior(b,base){
 const fh=DATA.rc.floorHeight,highTop=base+fh*13,lowTop=base+fh*10,upper=DATA.rc.upper,lower=DATA.rc.lower;
 for(const [pts,n,top] of [[upper,13,highTop],[lower,10,lowTop]]){
  // ground-floor glazed common area, upper repeated residential windows
  facadeMesh(pts,base,fh,0x77929b,true);residenceWalls(pts,base+fh,fh*(n-1),'rc',n-1);
  flatPoly(pts,top+.018,0xc5c6c2);polySolid(pts,base-3,top);
  for(let i=0;i<pts.length;i++){
   const p=pts[i],q=pts[(i+1)%pts.length];
   beam([p[0],base+fh+.02,p[1]],[q[0],base+fh+.02,q[1]],.11,0xd1d2cb);
   beam([p[0],top+.05,p[1]],[q[0],top+.05,q[1]],.13,0xb4bab7);
  }
 }
 const [hx,hz]=avg(upper);
 box(hx,highTop+.65,hz,5.8,1.3,3.8,0xb6b9b5);
 for(const [x,z] of [[hx-2,hz],[hx+2,hz]])mesh(new T3.CylinderGeometry(.52,.6,.36,12),0x737e80,x,highTop+1.5,z);
 // 11F terrace: a walkable roof on the lower wing. Exact wing and furniture positions are approximate.
 const [cx,cz]=avg(lower),u=[.18,.9837],v=[-.9837,.18],point=(a,t=0)=>[cx+u[0]*a+v[0]*t,cz+u[1]*a+v[1]*t];
 const prism=(a,t,y,w,h,d,c,hard=false)=>{
  const [x,z]=point(a,t),o=box(x,y+h/2,z,w,h,d,c);o.rotation.y=Math.atan2(u[0],u[1]);
  if(hard)polySolid([point(a-d/2,t-w/2),point(a+d/2,t-w/2),point(a+d/2,t+w/2),point(a-d/2,t+w/2)],y,y+h);return o;
 };
 const y=lowTop;
 for(let i=0;i<lower.length-1;i++)rcEdgeBarrier(lower[i],lower[(i+1)%lower.length],y);
 // roof pavers and timber seating strip
 for(let a=-10;a<12;a+=2.1)for(let t=-4;t<=4;t+=2.1){
  const p=point(a,t);if(pointIn(...p,lower)&&edgeDist(...p,lower)>1.55)prism(a,t,y+.022,2.03,.03,2.03,((a+t)%4>1)?0xb5b8b7:0xaab0af);
 }
 // Tile material for small brick exhaust columns.
 const brickM=new T3.MeshLambertMaterial({map:canvasTex(128,128,g=>{g.fillStyle='#d1b5a1';g.fillRect(0,0,128,128);for(let j=0;j<12;j++)for(let i=-1;i<5;i++){g.fillStyle=['#98583f','#aa654b','#8d4a37'][(i+j+9)%3];g.fillRect(i*32+(j%2)*16,j*11,30,9)}})});
 for(const a of [-7,0,7]){
  const t=-3.0,p=point(a,t);if(!pointIn(...p,lower)||edgeDist(...p,lower)<1.9)continue;
  prism(a,t,y,1.4,2.1,1.4,brickM,true);prism(a,t,y+2.1,1.55,.12,1.55,0x8e9797);
  for(let j=0;j<3;j++)mesh(new T3.CylinderGeometry(.38,.38,.12,14),0xabb5b5,p[0],y+2.30+j*.14,p[1]);
  prism(a,t+1.08,y,.57,.42,1.85,0x8a6d54,true);
 }
 // dark outdoor tables and perforated-looking bench slats
 for(let a=-3;a<=9;a+=6){
  const t=1.1,p=point(a,t);if(edgeDist(...p,lower)<2.2)continue;
  prism(a,t,y+.73,1.05,.10,1.95,0x494546,true);
  for(const q of [-.7,.7])prism(a+q,t,y,.075,.73,.075,0x31363a,false);
  for(const q of [-1.15,1.15]){
   prism(a,t+q,y, .48,.40,1.8,0x555b5f,true);
   for(let j=0;j<7;j++)prism(a-.81+j*.27,t+q,y+.40,.48,.035,.075,0x9b9c9b);
  }
 }
 const lightMat=new T3.MeshBasicMaterial({color:0xffe2aa});
 const stringPts=[];
 for(const a of [-10,8])for(const t of [-4,4]){const p=point(a,t);if(edgeDist(...p,lower)>1.0&&pointIn(...p,lower)){
  prism(a,t,y,.07,3.03,.07,0x313b3d);stringPts.push([a,t]);}}
 for(const t of [-4,4]){
  const start=point(-10,t),end=point(8,t);if(!pointIn(...start,lower)||!pointIn(...end,lower))continue;
  let prev=null;for(let i=0;i<=12;i++){const a=-10+18*i/12,p=point(a,t),v=[p[0],y+3.0-.52*Math.sin(i*Math.PI/12),p[1]];if(prev)beam(prev,v,.018,0x3d4548);if(i%2===0)mesh(new T3.SphereGeometry(.075,8,6),lightMat,v[0],v[1]-.09,v[2]);prev=v}
 }
 // Add a visible return door on the common wall between 10F roof and the taller wing.
 const wallA=lower[0],wallB=lower.at(-1),mx=(wallA[0]+wallB[0])/2,mz=(wallA[1]+wallB[1])/2;
 const el=Math.hypot(wallB[0]-wallA[0],wallB[1]-wallA[1]);let nx=-(wallB[1]-wallA[1])/el,nz=(wallB[0]-wallA[0])/el;
 if(!pointIn(mx+nx*.5,mz+nz*.5,lower)){nx=-nx;nz=-nz}
 const doorYaw=Math.atan2(nx,nz);
 const door=box(mx+nx*.07,y+1.24,mz+nz*.07,1.74,2.48,.13,0x3d474a);door.rotation.y=doorYaw;
 const panel=box(mx+nx*.15,y+1.17,mz+nz*.15,1.55,2.32,.04,0x8d999b);panel.rotation.y=doorYaw;
 const label=canvasTex(256,64,g=>{g.fillStyle='#344247';g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='700 34px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('11F · 층 이동',128,32)});
 const signMesh=mesh(new T3.PlaneGeometry(1.95,.39),new T3.MeshBasicMaterial({map:label}),mx+nx*.16,y+2.75,mz+nz*.16);signMesh.rotation.y=doorYaw;
 let p=[mx+nx*2.2,mz+nz*2.2];if(!pointIn(...p,lower)||edgeDist(...p,lower)<1.0)p=point(-8,0);
 RC_TERRACE={x:p[0],z:p[1],y,heading:doorYaw,pts:lower};
 spot(p[0],y,p[1],2.1,'RC 층 이동',()=>rcFloorMenu());
 sign('11F 테라스',cx,y+3.6,cz,.67);
 // Main entrance facing the approximate west service / pedestrian route.
 const d=doorGeom.dorm,doorY=height(d.x,d.z),yaw=Math.atan2(d.dx,d.dz);
 const front=(depth,yy,w,h,th,c)=>{const o=box(d.mx+d.dx*depth,yy,d.mz+d.dz*depth,w,h,th,c);o.rotation.y=yaw;return o};
 front(.11,doorY+1.45,3.6,2.9,.15,0x2c414a);front(.21,doorY+1.45,3.3,2.62,.08,0x8baeb9);
 for(const q of [-1.6,0,1.6]){const o=box(d.mx+d.dx*.29+d.dz*q,doorY+1.45,d.mz+d.dz*.29-d.dx*q,.065,2.65,.065,0x536269);o.rotation.y=yaw;}
 front(1.1,doorY+3.1,4.7,.25,2.5,0xa8aaa6);
 const name=canvasTex(768,128,g=>{g.fillStyle='#514941';g.fillRect(0,0,768,128);g.fillStyle='#fff';g.font='700 65px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('21   RESIDENTIAL COLLEGE',384,66)});
 const o=mesh(new T3.PlaneGeometry(4.8,.8),new T3.MeshBasicMaterial({map:name,side:T3.DoubleSide}),d.mx+d.dx*.21,doorY+3.73,d.mz+d.dz*.21);o.rotation.y=yaw;
 DOORS.dorm=[d.x,doorY,d.z,Math.atan2(d.dx,d.dz)];
 spot(d.x,doorY,d.z,4,'21동 RC 들어가기',()=>rcGo('rcLobby'));
 sign('21동 RC',hx,highTop+2.9,hz,.82);
}

/* ===== Indoor RC model: shared furniture and representative spaces ===== */
