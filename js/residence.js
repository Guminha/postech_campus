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
let rcWoodMat,rcTileMat,rcWindowMat,rcFloorMat,rcMirrorMat;
function rcMaterials(){
 const tex=(w,h,draw)=>canvasTex(w,h,draw);
 rcWoodMat=new T3.MeshLambertMaterial({map:tex(256,128,(g,w,h)=>{g.fillStyle='#c8ae8e';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.fillStyle=i%2?'#93785b18':'#fff4';g.fillRect(0,(i*23)%h,w,.7)}})});
 rcFloorMat=new T3.MeshLambertMaterial({map:tex(256,256,g=>{g.fillStyle='#d3d1cb';g.fillRect(0,0,256,256);for(let j=0;j<10;j++){g.strokeStyle='#a8a9a42e';g.beginPath();g.moveTo(0,j*25);g.lineTo(256,j*25);g.stroke();for(let i=0;i<5;i++)g.fillRect((i*64+(j%2)*26)%256,j*25,1,25)}})});
 rcTileMat=new T3.MeshLambertMaterial({map:tex(256,256,g=>{g.fillStyle='#858782';g.fillRect(0,0,256,256);for(let j=0;j<4;j++)for(let i=0;i<4;i++){g.fillStyle=['#93928e','#7e817e','#888782','#999993'][(i+2*j)%4];g.fillRect(i*64+1,j*64+1,62,62);g.strokeStyle='#b8bab322';g.beginPath();g.moveTo(i*64,j*64+11);g.lineTo(i*64+60,j*64+46);g.stroke()}})});
 rcWindowMat=new T3.MeshBasicMaterial({map:tex(384,220,(g,w,h)=>{let k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#b8d7eb');k.addColorStop(.7,'#e4e9e6');k.addColorStop(1,'#98aabc');g.fillStyle=k;g.fillRect(0,0,w,h);for(let j=0;j<2;j++){g.fillStyle=j?'#72948c':'#9db7bb';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=12)g.lineTo(x,130+j*24+Math.sin(x*.024+j*1.6)*14+Math.cos(x*.047)*8);g.lineTo(w,h);g.fill()}g.fillStyle='#e8e7df';for(let i=0;i<4;i++){const x=30+i*92,y=161+(i%2)*9;g.fillRect(x,y,48,h-y);g.fillStyle='#879ca3';for(let q=0;q<4;q++)g.fillRect(x+6+q*10,y+6,6,6);g.fillStyle='#e8e7df';}})});
 rcMirrorMat=new T3.MeshPhongMaterial({color:0xc2d0d2,shininess:95,specular:0xffffff});
}
function rcText(R,text,x,y,z,heading,w=2,h=.32,fg='#f1f1ed',bg='#454a4b'){
 const t=canvasTex(512,96,g=>{g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle=fg;g.font='700 45px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,49,490)});
 const o=mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:t,side:T3.DoubleSide}),R.cx+x,y,z);o.rotation.y=heading;return o;
}
function rcWindow(R,x,z,heading,w,h=1.55,y=1.73,blind=false){
 const dx=Math.sin(heading),dz=Math.cos(heading),tx=dz,tz=-dx;
 const b=(ox,oy,dep,ww,hh,dd,c)=>{const o=box(R.cx+x+tx*ox+dx*dep,oy,z+tz*ox+dz*dep,ww,hh,dd,c);o.rotation.y=heading;return o};
 b(0,y,.025,w+.15,h+.16,.09,0x9a9389);b(0,y,.085,w,h,.04,rcWindowMat);
 for(const s of [-1,0,1])b(s*w/2,y,.13,.055,h,.08,0x737b7b);
 for(const s of [-1,1])b(0,y+s*h/2,.13,w+.06,.052,.08,0x737b7b);
 b(0,y-.31,.14,w,.045,.08,0x778080);
 b(0,y-h/2-.055,.17,w+.15,.08,.24,0xc7c6bd);
 if(blind){b(0,y+h*.24,.18,w-.045,h*.46,.035,0xe1e0da);b(0,y+h*.01,.19,w-.04,.045,.045,0xc4c7c2);}
}
function rcDoor(R,x,z,normal,label,fn,opts={}){
 const dx=Math.sin(normal),dz=Math.cos(normal),c=opts.glass?0x99b0b4:0x5f6465,w=opts.w||1.15;
 const put=(dep,y,ww,hh,d,col)=>{const o=box(R.cx+x+dx*dep,y,z+dz*dep,ww,hh,d,col);o.rotation.y=normal;return o};
 put(.035,1.16,w+.17,2.32,.10,0x969b98);put(.10,1.13,w,2.24,.07,c);
 const o=box(R.cx+x+dx*.15+dz*w*.33,1.04,z+dz*.15-dx*w*.33,.13,.055,.075,0xd2d1c9);o.rotation.y=normal;
 rcText(R,label,x+dx*.16,2.51,z+dz*.16,normal,opts.labelW||Math.max(1.4,w+.3),.27);
 const p=[R.cx+x+dx*(opts.dist||.92),z+dz*(opts.dist||.92)];spot(p[0],0,p[1],opts.r||1.0,label,fn);
 return p;
}
function rcPanel(R,x,y,z,w,h,heading,c=0xd9d8d2){const o=box(R.cx+x,y,z,w,h,.08,c);o.rotation.y=heading;return o}
function rcCyl(R,x,y,z,r,h,c,r2=r,s=18){return mesh(new T3.CylinderGeometry(r,r2,h,s),c,R.cx+x,y,z)}
function rcChair(R,x,z,rot=0,color=0x41484b,hard=true){
 const g=new T3.Group();scene.add(g);g.position.set(R.cx+x,0,z);g.rotation.y=rot;
 box(0,.47,0,.44,.09,.46,color,g);box(0,.78,.20,.43,.58,.075,color,g);
 for(const a of [-1,1])for(const b of [-1,1])box(a*.17,.22,b*.17,.035,.45,.035,0x33383b,g);
 if(hard)solid(R.cx+x,z,.45,.45,0,.90);
}
function rcTable(R,x,z,w,d,top=rcWoodMat,chairs=0){
 R.put(x,.75,z,w,.085,d,top);for(const a of [-1,1])for(const b of [-1,1])R.put(x+a*(w/2-.13),0,z+b*(d/2-.13),.06,.75,.06,0x51575a,false);
 if(chairs){const n=Math.max(2,Math.floor(w/.85));for(let i=0;i<n;i++){const a=x-w/2+(i+.5)*w/n;for(const side of [-1,1])rcChair(R,a,z+side*(d/2+.38),side>0?0:Math.PI,chairs===2?0x9f7667:0x535b5e,true)}}
}
function rcPendant(R,x,z,y=2.42){
 const wire=box(R.cx+x,(R.ceiling+y)/2,z,.018,R.ceiling-y,.018,0x737b7b);
 mesh(new T3.SphereGeometry(.23,18,9,0,Math.PI*2,0,Math.PI/2),0xd6d5d1,R.cx+x,y,z);
 rcCyl(R,x,y-.016,z,.21,.022,new T3.MeshBasicMaterial({color:0xfff0cf}));
}
function rcCeilingLights(R,spacing=2.5){
 for(let z=-R.d/2+1.15;z<R.d/2-.75;z+=spacing)for(const x of R.w>7?[-R.w*.25,R.w*.25]:[0]){
  rcCyl(R,x,R.ceiling-.065,z,.12,.035,new T3.MeshBasicMaterial({color:0xfff8e8}));
 }
}
function rcFCU(R,x,z,heading,w=1.55){
 const o=box(R.cx+x,.40,z,w,.72,.28,0xe7e7e0);o.rotation.y=heading;
 for(let i=0;i<10;i++){const q=x+(i-4.5)*w/11;const o=box(R.cx+q,.77,z,.07,.035,.17,0x828b8b);o.rotation.y=heading;}
 solid(R.cx+x,z,w,.30,0,.78);
}
function rcGo(id){
 const R=rooms[id];if(!R)return;
 const [x,z,a]=R.spawn||[0,R.d/2-1.2,Math.PI];
 backTo=DORM_OUT;
 warp(R.cx+x,0,z,a,()=>{inRoom=R;toast(R.name,1700)});
}
function rcFloorMenu(){
 talk('RC 층 이동','이동할 층을 선택해. (대표 공간을 구현한 게임 모형)',[
 ['1층 로비 · 공용시설',()=>rcGo('rcLobby')],
 ['2층 복도 · 2인실',()=>rcGo('rcHall')],
 ['11층 테라스',()=>{const r=RC_TERRACE;warp(r.x,r.y,r.z,r.heading,()=>{inRoom=null;toast('RC 11층 테라스',2200)})}],
 ['1층 외부로 나가기',()=>{backTo=DORM_OUT;leave()}],
 ['취소']]);
}
function rcKitchenUnit(R,z,w=7.8){
 // Teal mosaic back splash, white cabinetry, worktop and two sinks.
 R.put(0,0,z,w,.82,.68,0xe6e6df);R.put(0,.82,z,w+.05,.07,.75,0xc3c8c5,false);
 R.put(0,1.00,z-.38,w, .62,.06,0x2f6464,false);
 for(let i=0;i<Math.floor(w/.65);i++){
  let x=-w/2+.33+i*.65;R.put(x,.065,z+.35,.61,.68,.02,0xe8e8e1,false);R.put(x+.17,.34,z+.39,.045,.16,.045,0x818888,false);
  R.put(x,1.65,z-.18,.61,.58,.45,0xe8e8e1,false);
 }
 for(const x of [-w*.34,w*.34]){
  R.put(x,.9,z,.55,.012,.39,0x789092,false);R.put(x,.92,z,.45,.035,.30,0x536970,false);
  beam([R.cx+x,.90,z-.19],[R.cx+x,1.12,z-.19],.024,0xaebfc4);beam([R.cx+x,1.12,z-.19],[R.cx+x,1.12,z-.04],.023,0xaebfc4);
 }
 for(const x of [-.6,.6]){
  R.put(x,.9,z-.02,.46,.026,.43,0x242729,false);for(const a of [-.13,.13])for(const b of [-.12,.12])rcCyl(R,x+a,.936,z+b,.08,.009,0x4c5353, .08,12);
  R.put(x,1.76,z-.15,.75,.12,.59,0x929b9c,false);R.put(x,1.88,z-.24,.22,.56,.30,0x989fa0,false);
 }
}
function rcInterior(id,name,i,w,d,wall=rcColors.wall,floor=rcFloorMat,ceiling=2.92){
 const R=room(id,name,i,w,d,floor,wall,{rc:true,ceiling,exit:false});
 rcCeilingLights(R);return R;
}
function buildRCInteriors(){
 rcMaterials();
 // 2인실: 기준 사진의 21.96 m²에 가까운 배치를 플레이 편의를 위해 여유 있게 구성.
 const R=rcInterior('dorm','21동 RC · 2인실',0,5.0,5.55,0xd8d9d5);R.spawn=[0,1.89,Math.PI];
 rcDoor(R,0,R.d/2-.025,Math.PI,'복도로 나가기',()=>rcGo('rcHall'),{w:1.02,r:.85});
 rcWindow(R,0,-R.d/2+.04,0,2.4,1.48,1.85);rcFCU(R,0,-R.d/2+.25,0,1.65);
 for(const side of [-1,1]){
  const x=side*1.82,z=-.35;
  // Light beech frames, gray mattresses, matching three white under-bed drawers.
  R.put(x,.08,z,1.12,.44,2.08,rcWoodMat);
  R.put(x,.53,z,1.075,.21,2.00,0xb9bcba,false);
  R.put(x,.74,z-.69,.86,.13,.42,0xe6e6e2,false);
  R.put(x,.40,z+1.04,1.14,.32,.10,rcWoodMat,false);
  for(let k=0;k<3;k++){
   R.put(x-side*.57,.11,z-.69+k*.69,.045,.32,.65,0xe6e7e1,false);
   R.put(x-side*.60,.40,z-.69+k*.69,.025,.040,.16,0x4c5352,false);
  }
  // Shelf divider/bedhead and a warm reading strip.
  R.put(x,.72,z-1.04,1.12,.40,.09,rcWoodMat,false);
  R.put(x+side*.56,.65,z,.065,.37,2.10,rcWoodMat,false);
  R.put(x,1.03,z-1.02,.82,.05,.025,new T3.MeshBasicMaterial({color:0xffbe70}),false);
  // 좌우 벽을 바라보는 대칭형 책상: 창가와 침대 머리 사이에 세로로 놓고,
  // 의자는 중앙 통로에서 각자의 측벽을 향한다. 모든 수납장의 문도 통로 쪽.
  const deskX=side*2.14,deskZ=-2.095;
  R.put(deskX,.73,deskZ,.67,.075,1.24,rcWoodMat);
  // Window-end drawer pedestal, with the fronts directed into the center aisle.
  R.put(deskX+side*.065,.0,-2.48,.53,.73,.43,0xe5e5df,false);
  for(let j=0;j<3;j++){
   R.put(side*1.924,.075+j*.212,-2.48,.035,.194,.405,0xf1f1eb,false);
   R.put(side*1.899,.222+j*.212,-2.48,.037,.038,.153,0x7b8584,false);
  }
  // Slim support on the bed side; preserve the knee space in the center.
  R.put(deskX,0,-1.51,.63,.73,.055,rcWoodMat,false);
  rcChair(R,side*1.47,deskZ,-side*Math.PI/2,0x333a40,false);
  // Wall-mounted cabinets and shelf, facing the chair instead of the bed.
  const cabX=side*2.30,cabZ=-2.25;
  R.put(cabX,1.95,cabZ,.37,.68,.96,0xe7e8e2,false);
  for(const t of [-.24,.24]){
   R.put(side*2.105,1.96,cabZ+t,.045,.65,.455,0xf0f0eb,false);
   R.put(side*2.073,2.02,cabZ+t*.19,.04,.14,.034,0x8a9493,false);
  }
  R.put(cabX,1.73,cabZ,.42,.055,.96,rcWoodMat,false);
  // Warm under-cabinet reading light.
  R.put(side*2.17,1.737,cabZ,.03,.023,.74,new T3.MeshBasicMaterial({color:0xffd898}),false);
  // Narrow dark bookshelf opens inward; individual shelves are visible from the aisle.
  const bookZ=-1.59;
  R.put(side*2.45,1.16,bookZ,.058,1.49,.30,0x303437,false);
  for(const t of [-.14,.14])R.put(side*2.30,1.16,bookZ+t,.37,1.49,.04,0x2e3135,false);
  for(let q=0;q<=4;q++)R.put(side*2.30,1.16+q*.36,bookZ,.37,.035,.30,rcWoodMat,false);
  // Clothes rail above each bed as in the supplied side photo.
  beam([R.cx+x-side*.35,2.21,z-.83],[R.cx+x-side*.35,2.21,z+.64],.024,0xb2b7b5);
  for(const bz of [z-.83,z+.64])beam([R.cx+x-side*.35,2.21,bz],[R.cx+x+side*.47,2.21,bz],.018,0xb2b7b5);
 }
 // Tall wardrobe on left of the entrance.
 R.put(-1.95,0,1.88,1.02,2.42,1.53,rcWoodMat);
 for(const z of [1.53,2.24]){R.put(-1.42,.02,z,.055,2.39,.70,0xe9e9e3,false);R.put(-1.374,1.04,z,.055,.18,.055,0x8e9897,false)}
 // Individual bath on the right immediately inside the entrance; a real passable opening.
 const bathX=1.67,bathZ=1.93;
 R.put(1.64,.012,1.85,1.70,.035,1.82,rcTileMat,false);
 R.put(.79,0,1.06,.10,2.78,.36,rcTileMat);
 R.put(.79,0,2.59,.10,2.78,.35,rcTileMat);
 R.put(.79,2.12,1.88,.11,.66,1.29,rcTileMat,false);
 R.put(1.64,0,.94,1.70,2.78,.10,rcTileMat);
 R.put(2.449,0,1.87,.08,2.77,1.79,rcTileMat,false);
 R.put(1.65,0,2.73,1.66,2.77,.08,rcTileMat,false);
 // Small sink and mirror cabinet; toilet is porcelain, not a placeholder cube.
 R.put(2.14,0,2.40,.23,.63,.30,0xf0eee7,false);
 const sink=mesh(new T3.SphereGeometry(.37,18,9,0,Math.PI*2,0,Math.PI/2),0xeef1eb,R.cx+2.06,.74,2.36);sink.rotation.x=Math.PI;sink.scale.set(.98,.38,.72);
 R.put(2.04,.76,2.37,.67,.065,.48,0xeef1eb,false);R.put(2.25,.82,2.49,.06,.18,.06,0xa7b5b8,false);
 R.put(2.04,1.16,2.665,.65,.85,.09,rcMirrorMat,false);
 R.put(2.23,0,1.36,.37,.68,.38,0xe7e9e4,false);const body=rcCyl(R,1.97,.24,1.34,.24,.47,0xf1f0e9,.18);body.scale.set(1,1,1.40);
 const seat=mesh(new T3.TorusGeometry(.23,.055,8,28),0xf2f0e9,R.cx+1.90,.53,1.36);seat.rotation.x=Math.PI/2;seat.scale.set(1,1.30,1);
 rcCyl(R,1.9,.49,1.36,.19,.028,0x818c8c).scale.z=1.25;solid(R.cx+2.10,1.36,.66,.63,0,.72);
 beam([R.cx+1.22,1.38,.999],[R.cx+1.76,1.38,.999],.025,0xa1adb1);
 rcText(R,'개별 화장실',.715,2.46,1.9,-Math.PI/2,1.0,.19);
 spot(R.cx-.90,0,-.08,.85,'침대에서 쉬기',()=>talk('침대','언제까지 잘까?',[['아침 9시',()=>sleep(9)],['저녁 6시',()=>sleep(18)],['밤 10시',()=>sleep(22)],['취소']]));
 for(const side of [-1,1])spot(R.cx+side*.92,0,-2.10,.86,'책상 보기',()=>talk('책상 위 메모','RC 2인실. 캠퍼스의 스탬프를 모아 보자.'));
 // Corridor: white partitions, gray room doors, ceiling lights and a window at the end.
 const H=rcInterior('rcHall','21동 RC · 2층 복도',5,4.5,17.2);H.spawn=[0,5.9,Math.PI];
 rcWindow(H,0,-H.d/2+.06,0,3.15,1.95,1.55);
 for(let i=0;i<4;i++)for(const s of [-1,1]){
  const z=-5.7+i*3.7,x=s*(H.w/2-.035),a=s>0?-Math.PI/2:Math.PI/2;
  if(i===3&&s===-1){rcDoor(H,x,z,a,'내 2인실 들어가기',()=>rcGo('dorm'),{r:1.1});continue}
  if(i===0&&s===1){rcDoor(H,x,z,a,'간식실 들어가기',()=>rcGo('rcSnack'),{r:1.1});continue}
  // Nearby room doors are visual only, not accessible private rooms.
  rcPanel(H,x,1.14,z,1.08,2.26,a,0x63696c);
  rcText(H,'호실',x-s*.09,2.48,z,a,.86,.23);
  rcPanel(H,x-s*.055,1.06,z+.33,.11,.05,a,0xc7cac8);
 }
 for(const s of [-1,1])for(let z=-7;z<8;z+=3.6)H.put(s*(H.w/2-.05),0,z,.08,2.9,.17,0x323b3d,false);
 for(const s of [-1,1])H.put(s*(H.w/2-.06),0,0,.07,.12,H.d,0x33383b,false);
 rcDoor(H,0,H.d/2-.04,Math.PI,'층 이동 · 승강기',rcFloorMenu,{w:1.6,r:1.4});
 // Lobby: curved beige sofas around small round tables. Doors to 1F public rooms.
 const L=rcInterior('rcLobby','21동 RC · 1층 로비',6,12.4,11.3);L.spawn=[0,3.8,Math.PI];
 rcWindow(L,0,-L.d/2+.05,0,8.5,2.0,1.63,true);
 const sofa=(x,z,start,end,r)=>{
  function band(inner,outer,lo,hi,color){
   const verts=[],v=(rad,a,y)=>[L.cx+x+Math.cos(a)*rad,y,z+Math.sin(a)*rad],q=(a,b,c,d)=>verts.push(...a,...b,...c,...a,...c,...d);
   const n=Math.ceil((end-start)/.095);for(let i=0;i<n;i++){const a=lerp(start,end,i/n),b=lerp(start,end,(i+1)/n);
    q(v(inner,a,hi),v(outer,a,hi),v(outer,b,hi),v(inner,b,hi));
    q(v(inner,b,lo),v(inner,a,lo),v(inner,a,hi),v(inner,b,hi));
    q(v(outer,a,lo),v(outer,b,lo),v(outer,b,hi),v(outer,a,hi));
   }
   for(const a of [start,end])q(v(inner,a,lo),v(outer,a,lo),v(outer,a,hi),v(inner,a,hi));
   const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(verts,3));g.computeVertexNormals();mesh(g,new T3.MeshLambertMaterial({color,side:T3.DoubleSide}),0,0,0);
  }
  band(r-.34,r+.35,.14,.46,0xb3a796);band(r-.35,r+.24,.46,.55,0xcfc2b0);band(r+.19,r+.38,.44,.98,0xc4b8a7);
  for(let a=start;a<end;a+=.27){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;solid(L.cx+px,pz,.50,.50,0,.98);}
  for(let a=start+.13;a<end;a+=.65){rcCyl(L,x+Math.cos(a)*r,.075,z+Math.sin(a)*r,.027,.15,0x929b9a);}
 };
 sofa(-2.35,-1.78,Math.PI*.60,Math.PI*1.52,1.45);sofa(2.5,-1.78,-Math.PI*.5,Math.PI*.43,1.45);sofa(-2.08,.05,Math.PI*.08,Math.PI*.90,1.20);
 for(const [x,z] of [[-2.30,-1.85],[2.50,-1.85],[-2.0,-.05]]){rcCyl(L,x,.63,z,.55,.075,0xf1f1eb);rcCyl(L,x,.30,z,.07,.60,0xe7e9e4);rcCyl(L,x,.06,z,.29,.06,0xe7e9e4);solid(L.cx+x,z,.95,.95,0,.70);}
 for(const [x,z] of [[-.65,-2.4],[.7,-.8]]){rcCyl(L,x,.28,z,.39,.49,0xc7b8a6);solid(L.cx+x,z,.75,.75,0,.55);}
 rcDoor(L,0,L.d/2-.04,Math.PI,'RC 밖으로 나가기',()=>{backTo=DORM_OUT;leave()},{w:1.8,r:1.3});
 rcDoor(L,-3.5,L.d/2-.04,Math.PI,'층 이동 · 승강기',rcFloorMenu,{w:1.6,r:1.2});
 for(const [side,z,title,id] of [[-1,-3.8,'소셜키친','rcKitchen'],[-1,1.6,'커뮤니티룸','rcCommunity'],[1,-3.8,'피트니스룸','rcFitness'],[1,1.6,'시네마룸','rcCinema']]){
  rcDoor(L,side*(L.w/2-.045),z,side>0?-Math.PI/2:Math.PI/2,title,()=>rcGo(id),{w:1.6,r:1.32,glass:true,labelW:1.9});
 }
 rcText(L,'RESIDENTIAL COLLEGE',2.55,2.1,L.d/2-.09,Math.PI,3.95,.42,'#c7c3b9','#4d5557');
 // Shared snack room, long dining table facing the view, kitchenette.
 const N=rcInterior('rcSnack','21동 RC · 간식실',7,8.5,6.9);N.spawn=[0,2.2,Math.PI];
 rcWindow(N,-N.w/2+.045,-.5,Math.PI/2,4.4,1.85,1.65,true);
 rcKitchenUnit(N,-N.d/2+.48,5.6);rcTable(N,-.15,.34,3.55,1.2,0xe8e8e5,2);
 N.put(-3.49,0,-N.d/2+.56,.68,1.85,.72,0x3e4548);N.put(-3.49,1.12,-N.d/2+.96,.6,.12,.07,0xa3adad,false);
 N.put(3.30,.90,-N.d/2+.49,.63,.34,.44,0x383d42,false);
 rcDoor(N,0,N.d/2-.04,Math.PI,'복도로 돌아가기',()=>rcGo('rcHall'),{r:1.1});
 // Social kitchen, with island, white dining table and pendant lights.
 const K=rcInterior('rcKitchen','21동 RC · 소셜키친',8,11.2,9.1);K.spawn=[0,3.21,Math.PI];rcWindow(K,-K.w/2+.04,-.65,Math.PI/2,6.5,2.03,1.64);
 rcKitchenUnit(K,-K.d/2+.48,9.0);K.put(0,0,-1.85,4.8,.86,1.12,0xe7e8e2);K.put(0,.86,-1.85,4.86,.075,1.19,0xbfc9c5,false);
 for(let i=0;i<6;i++)K.put(-2.0+i*.8,.12,-1.27,.73,.65,.025,0xeaeae4,false);
 rcTable(K,-.3,.70,4.4,1.18,0xf4f4ee,1);for(const x of [-1.7,0,1.7])rcPendant(K,x,.7);
 K.put(0,K.ceiling-.085,-K.d/2+.16,9.2,.035,.10,new T3.MeshBasicMaterial({color:0xffdd9d}),false);
 rcText(K,'SOCIAL KITCHEN',0,2.55,-K.d/2+.09,0,3.8,.39,'#eed5a4','#3f494a');rcDoor(K,0,K.d/2-.04,Math.PI,'로비로 돌아가기',()=>rcGo('rcLobby'),{r:1.2});
 // Fitness room: treadmills, free weights, cable machine and bench.
 const F=rcInterior('rcFitness','21동 RC · 피트니스룸',9,11.8,9.3,0xc9cbca,0x818788);F.spawn=[0,3.3,Math.PI];
 rcWindow(F,0,-F.d/2+.05,0,7.6,1.85,1.65,true);
 for(const x of [-3.6,-.9,1.8]){
  F.put(x,0,-2.2,1.15,.18,2.16,0x3d4547,true);F.put(x,.18,-2.25,.86,.054,1.70,0x292c30,false);
  for(const s of [-1,1]){F.put(x+s*.5,.19,-2.9,.09,1.34,.10,0x9ca8ac,false);F.put(x+s*.5,1.10,-2.62,.10,.12,.66,0x909899,false)}
  const screen=box(F.cx+x,1.50,-2.97,.66,.42,.10,0x333839);screen.rotation.x=-.24;F.put(x,1.42,-2.91,.48,.21,.015,0x78a3b0,false);
 }
 for(const x of [-2.7,.5]){
  F.put(x,0,1.1,.12,.45,1.62,0x9da5a7,false);F.put(x,.45,1.1,.53,.15,1.50,0x454c50,true);
  for(const z of [.5,1.7])F.put(x,0,z,.8,.10,.09,0x9da5a7,false);
 }
 F.put(4.6,0,-.6,1.08,2.45,1.15,0x353b40,true);for(const x of [4.1,5.08])F.put(x,.15,-.6,.13,2.4,.13,0x9da5a7,false);
 beam([F.cx+4.1,2.48,-.6],[F.cx+5.08,2.48,-.6],.06,0x969fa0);
 for(let j=0;j<7;j++){F.put(4.6,.15+j*.16,-.6,.70,.10,.72,0x525a5d,false)}
 F.put(3.77,0,2.1,2.26,.76,.60,0x383e42,true);for(let j=0;j<6;j++){
  const x=2.91+j*.34;beam([F.cx+x-.10,.87,2.1],[F.cx+x+.1,.87,2.1],.026,0xc1c9c9);
  for(const s of [-1,1])mesh(new T3.CylinderGeometry(.12,.12,.09,10),0x252a2c,F.cx+x+s*.11,.87,2.1).rotation.z=Math.PI/2;
 }
 for(const z of [-F.d/2+.23,F.d/2-.23])F.put(0,F.ceiling-.10,z,F.w-.65,.035,.07,new T3.MeshBasicMaterial({color:0xffe1a5}),false);
 for(const x of [-F.w/2+.23,F.w/2-.23])F.put(x,F.ceiling-.10,0,.07,.035,F.d-.52,new T3.MeshBasicMaterial({color:0xffe1a5}),false);
 rcText(F,'POSTECHIAN',0,2.62,-F.d/2+.10,0,3.6,.36,'#f0f0ed','#3c4143');rcDoor(F,0,F.d/2-.04,Math.PI,'로비로 돌아가기',()=>rcGo('rcLobby'),{r:1.25});
 // Community meeting room.
 const C=rcInterior('rcCommunity','21동 RC · 커뮤니티룸',10,9.0,7.4);C.spawn=[0,2.48,Math.PI];rcWindow(C,-C.w/2+.05,0,Math.PI/2,5.3,2.14,1.64,true);
 rcTable(C,0,-.10,5.2,1.48,rcWoodMat,1);for(const x of [-1.7,0,1.7])rcPendant(C,x,-.1);
 C.put(0,1.20,-C.d/2+.09,3.8,1.64,.12,0x242e35,false);C.put(0,1.08,-C.d/2+.12,2.4,.15,.10,0x454b4e,false);
 // frosted lower panel and aluminum dividers of the reference glass wall.
 for(let i=0;i<4;i++){let z=-2.65+i*1.7;rcPanel(C,C.w/2-.08,1.55,z,1.58,2.4,-Math.PI/2,new T3.MeshPhongMaterial({color:0xb9c1c1,shininess:75}));rcPanel(C,C.w/2-.135,.85,z,1.56,.78,-Math.PI/2,0xd6d9d6);}
 C.put(0,C.ceiling-.08,-C.d/2+.10,C.w-.20,.04,.12,new T3.MeshBasicMaterial({color:0xffdfab}),false);
 rcDoor(C,0,C.d/2-.04,Math.PI,'로비로 돌아가기',()=>rcGo('rcLobby'),{r:1.2});
 // Cinema room, front screen and seating rows.
 const M=rcInterior('rcCinema','21동 RC · 시네마룸',11,10.7,10.2,0x747b7b,0x909493);M.spawn=[0,3.9,Math.PI];
 M.put(0,.07,-3.98,8.75,.24,1.80,0xaeb0aa,false);
 M.put(0,.99,-M.d/2+.12,6.6,1.78,.10,0x373d40,false);
 for(const x of [-4.3,4.3])M.put(x,1.2,-M.d/2+.27,.27,.72,.19,0x252a2d,false);
 rcTable(M,0,-3.52,4.6,.68,0xe1e1db,0);for(const x of [-1.6,-.56,.56,1.6])rcChair(M,x,-4.12,Math.PI,0x3d4548,false);
 M.put(-3.8,.30,-3.79,.65,.9,.56,0xe6e6df,true);
 for(const z of [-1.72,-.44,.84,2.1])for(const x of [-3.5,-2.3,-1.1,1.1,2.3,3.5])rcChair(M,x,z,Math.PI,0x333a3e,true);
 for(const s of [-1,1])for(let z=-3.6;z<4;z+=1.7)rcPanel(M,s*(M.w/2-.07),1.6,z,1.57,2.28,s>0?-Math.PI/2:Math.PI/2,0x8c9090);
 M.put(0,M.ceiling-.37,-.1,.44,.16,.34,0xc0c4c4,false);
 rcDoor(M,0,M.d/2-.04,Math.PI,'로비로 돌아가기',()=>rcGo('rcLobby'),{r:1.2});
}
