'use strict';
// Jigok Community Center: original OSM outline, photo-based cladding/roof and local terrain.
// Elevations and door edge positions are approximations, not measured plans.
const JI_ID='136173360',JI_POLY=B(JI_ID).pts,JI_POND=DATA.areas.find(a=>a.id==='136186983').pts;
const JI_WATER=TERRAIN.waterLevel['136186983']+.09,JI_LOW=-2.85,JI_ENTRY=-1.95,JI_UP=.95,JI_EAVE=4.30;
const jiSmooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function jiFrame(i,t=.5){
 const a=JI_POLY[i],b=JI_POLY[(i+1)%JI_POLY.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
 const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
 let nx=-tz,nz=tx;if(pointIn(x+nx*.15,z+nz*.15,JI_POLY)){nx=-nx;nz=-nz}
 return {x,z,tx,tz,nx,nz,l,i};
}
function jiPoint(f,u=0,v=0){return[f.x+f.tx*u+f.nx*v,f.z+f.tz*u+f.nz*v]}
function jiUV(f,x,z){return[(x-f.x)*f.tx+(z-f.z)*f.tz,(x-f.x)*f.nx+(z-f.z)*f.nz]}
const JI_DOOR=[
 {key:'arch',name:'78계단 방향 유리 입구',f:jiFrame(1,.48),y:JI_ENTRY,depth:3.6,w:5.8,room:'jigok1'},
 {key:'side',name:'연못 방향 1층 입구',f:jiFrame(3,.58),y:JI_LOW,depth:2.35,w:4.7,room:'jigok1'},
 {key:'rear',name:'기숙사 방향 2층 입구',f:jiFrame(16,.49),y:JI_UP,depth:2.25,w:4.3,room:'jigok'}
];
const JI_BOUNDS=[21,148,-145,-3];
const jiZone=(x,z)=>x>JI_BOUNDS[0]&&x<JI_BOUNDS[1]&&z>JI_BOUNDS[2]&&z<JI_BOUNDS[3];
function jiBank(x,z,base){
 if(!jiZone(x,z))return base;
 const pd=edgeDist(x,z,JI_POND);
 if(pointIn(x,z,JI_POND))return Math.min(base,JI_WATER-.72); // water remains level
 const bd=edgeDist(x,z,JI_POLY),inside=pointIn(x,z,JI_POLY);
 // Higher ground on the dormitory side; lower terrace beside the pond.
 const rear=jiSmooth((-z-91)/23),west=jiSmooth((56-x)/21)*(1-rear);
 const pad=JI_LOW-.40+rear*3.55+west*1.1;
 const bw=inside?1:1-jiSmooth(bd/23),shore=jiSmooth(pd/7);
 let y=Math.max(base,JI_WATER+.16+.92*shore);
 y=base+(y-base)*(1-jiSmooth(pd/16));
 y=y+(pad-y)*bw*shore;
 // Ease into the original survey terrain at the perimeter.
 const edge=Math.min(x-JI_BOUNDS[0],JI_BOUNDS[1]-x,z-JI_BOUNDS[2],JI_BOUNDS[3]-z);
 return base+(y-base)*jiSmooth(edge/8);
}
function jiLandBase(x,z,base){let y=jiBank(x,z,base);
 for(const d of JI_DOOR){
  const [u,v]=jiUV(d.f,x,z);if(v<-.15||v>d.depth+5||Math.abs(u)>d.w/2+2)continue;
  const amount=(1-jiSmooth((Math.abs(u)-d.w/2)/2))*(1-jiSmooth((v-d.depth)/5));
  const target=d.key==='rear'?d.y-.55:d.y-.07;
  y+=(target-y)*amount;
 }
 return y;
}
function jiLand(x,z){return jiLandBase(x,z,engLand(x,z))}
function jiMeshLand(x,z){return jiLandBase(x,z,engMeshLand(x,z))}
function jiStepHeight(x,z){
 const d=JI_DOOR[2],[u,v]=jiUV(d.f,x,z);
 if(Math.abs(u)<d.w/2 && v>=0&&v<=d.depth+1.7)return d.y-.55*jiSmooth((v-d.depth)/1.7);
 return null;
}
const jiOutside={};
let JI_SPRAY=[];
function jiRect(f,u,v,w,d){return[jiPoint(f,u-w/2,v-d/2),jiPoint(f,u+w/2,v-d/2),jiPoint(f,u+w/2,v+d/2),jiPoint(f,u-w/2,v+d/2)]}
function jiBox(f,u,v,y,w,h,d,m,parent=scene){
 const p=jiPoint(f,u,v),o=box(p[0],y,p[1],w,h,d,m,parent);
 o.rotation.y=Math.atan2(-f.tz,f.tx);return o;
}
function jiBeam(a,b,r,c){return beam(a,b,r,c)}
function jiLine(f,u0,v0,y0,u1,v1,y1,r,c){const a=jiPoint(f,u0,v0),b=jiPoint(f,u1,v1);return jiBeam([a[0],y0,a[1]],[b[0],y1,b[1]],r,c)}
function jiLabel(f,u,v,y,w,h,str,bg,fg='#fff'){
 const t=canvasTex(512,128,g=>{g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold 62px sans-serif';g.fillText(str,256,64)});
 const p=jiPoint(f,u,v),o=mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:t,side:T3.DoubleSide}),p[0],y,p[1]);o.rotation.y=Math.atan2(f.nx,f.nz);
}
function jiRoofOffset(pts,d){
 return pts.map((p,i)=>{
  const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];
  function norm(v,w){let x=w[0]-v[0],z=w[1]-v[1],l=Math.hypot(x,z);x/=l;z/=l;let n=[-z,x];const m=[(v[0]+w[0])/2,(v[1]+w[1])/2];if(pointIn(m[0]+n[0]*.2,m[1]+n[1]*.2,pts))n=n.map(k=>-k);return n}
  const n=norm(a,p),m=norm(p,b),den=Math.max(.40,1+n[0]*m[0]+n[1]*m[1]);
  let x=(n[0]+m[0])*d/den,z=(n[1]+m[1])*d/den,l=Math.hypot(x,z);if(l>Math.abs(d)*2.4){x*=Math.abs(d)*2.4/l;z*=Math.abs(d)*2.4/l}return[p[0]+x,p[1]+z];
 });
}
function jiRoofBand(a,b,y0,y1,m){
 const pos=[],uv=[];
 for(let i=0;i<a.length;i++){const j=(i+1)%a.length,A=a[i],B=a[j],C=b[j],D=b[i],l=Math.hypot(B[0]-A[0],B[1]-A[1]);
  pos.push(A[0],y0,A[1],B[0],y0,B[1],C[0],y1,C[1],A[0],y0,A[1],C[0],y1,C[1],D[0],y1,D[1]);uv.push(0,0,l/1.4,0,l/1.4,1,0,0,l/1.4,1,0,1)
 }const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(g,m,0,0,0)
}
function createJigokBuilding(b){
 const stone=canvasTex(256,256,g=>{
  g.fillStyle='#c9b9a3';g.fillRect(0,0,256,256);let seed=55;const r=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){let v=194+Math.floor(r()*16);g.fillStyle='rgb('+v+','+(v-11)+','+(v-24)+')';g.fillRect(i*64,j*64,63,63)}
  for(let i=0;i<4000;i++){g.fillStyle=r()<.5?'#fff2':'#534b3520';g.fillRect(r()*256,r()*256,1.5,1.5)}
 });
 stone.wrapS=stone.wrapT=T3.RepeatWrapping;
 const smat=new T3.MeshLambertMaterial({map:stone,side:T3.DoubleSide});
 const glass=canvasTex(256,128,g=>{
  const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#71848b');gr.addColorStop(.23,'#35464b');gr.addColorStop(.65,'#273231');gr.addColorStop(1,'#514139');g.fillStyle=gr;g.fillRect(0,0,256,128);
  g.fillStyle='#91b6bb19';g.beginPath();g.moveTo(0,0);g.lineTo(180,0);g.lineTo(256,70);g.lineTo(0,22);g.fill();
  g.fillStyle='#8a543a55';for(let i=0;i<9;i++)g.fillRect(0,82+i*4,256,1)
 });glass.wrapS=glass.wrapT=T3.RepeatWrapping;
 const gm=new T3.MeshPhongMaterial({map:glass,shininess:75,specular:0x7e969a,side:T3.DoubleSide,emissive:0x996940,emissiveIntensity:0});lit.push(gm);
 const bronze=0x604038,trim=0x664238,plinth=0xb8b6ac;
 const floorPanel=0x5c302e;
 // Individual facade bays with broad, dark ribbon glazing and pale tiled concrete piers.
 for(let i=0;i<JI_POLY.length;i++){
  const f=jiFrame(i),n=Math.max(1,Math.round(f.l/3.4)),w=f.l/n;
  const isFront=f.nz>.2,door=JI_DOOR.find(d=>d.f.i===i);
  const vtx=jiRect(f,0,0,f.l,.20);polySolid(vtx,JI_WATER-1,JI_EAVE+.15);
  // Textured stone surface, with lower skirt extending to the terrain.
  const lo=JI_WATER-1.2,hi=JI_EAVE;
  const pos=[],uv=[],A=jiPoint(f,-f.l/2),B=jiPoint(f,f.l/2);
  pos.push(A[0],lo,A[1],B[0],lo,B[1],B[0],hi,B[1],A[0],lo,A[1],B[0],hi,B[1],A[0],hi,A[1]);uv.push(0,0,f.l/3.2,0,f.l/3.2,(hi-lo)/3.2,0,0,f.l/3.2,(hi-lo)/3.2,0,(hi-lo)/3.2);
  const geo=new T3.BufferGeometry();geo.setAttribute('position',new T3.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh(geo,smat,0,0,0);
  for(let k=0;k<n;k++){
   const u=-f.l/2+(k+.5)*w;if(w<1.8)continue;
   for(const h of [JI_LOW,JI_UP]){
    const doorU=door?jiUV(f,door.f.x,door.f.z)[0]:0;
    if(door&&Math.abs(u-doorU)<(door.key==='arch'?2.6:2.0)+w/2&&(door.key==='arch'||Math.abs(h-door.y)<2.2))continue;
    const end=(k===0||k===n-1),ww=w-(isFront?(end?1.05:.22):.95),hh=isFront?2.34:1.8,yy=h+(isFront?1.68:1.9);
    jiBox(f,u,.06,yy,ww+.12,hh+.13,.15,bronze);
    jiBox(f,u,.16,yy,ww,hh,.045,gm);
    jiBox(f,u,.21,yy,.065,hh,.08,bronze);
    if(isFront)jiBox(f,u,.11,h+.32,ww+.12,.56,.14,floorPanel);
   }
  }
  if(isFront){jiBox(f,0,.07,JI_UP-.24,f.l,.58,.17,floorPanel);jiBox(f,0,.15,JI_UP+.05,f.l,.08,.17,0x96634e);if(f.l>7){for(const u of [-f.l/2+.40,f.l/2-.40])jiBox(f,u,.19,(JI_LOW+JI_EAVE)/2,.78,JI_EAVE-JI_LOW,.20,0xc7bbab)}}
  jiBox(f,0,.08,JI_EAVE-.12,f.l,.28,.21,0xbba891);
 }
 polySolid(JI_POLY,JI_WATER-1,JI_EAVE+.1);
 // Hipped, continuous rust-red roof following the crescent-like footprint.
 const roofPts=[JI_POLY[0],JI_POLY[2],JI_POLY[3],JI_POLY[4],JI_POLY[5],JI_POLY[7],JI_POLY[8],JI_POLY[9],JI_POLY[10],JI_POLY[11],JI_POLY[13],JI_POLY[14],JI_POLY[16],JI_POLY[18],JI_POLY[19],JI_POLY[22],JI_POLY[23],JI_POLY[24]];
 const outer=jiRoofOffset(roofPts,1.1),inner=jiRoofOffset(roofPts,-3.6);
 const rt=canvasTex(128,128,g=>{g.fillStyle='#864540';g.fillRect(0,0,128,128);for(let i=0;i<128;i+=7){g.fillStyle=i%3?'#50282120':'#c28a7333';g.fillRect(i,0,1,128)}g.fillStyle='#4c27222c';g.fillRect(0,61,128,2)});rt.wrapS=rt.wrapT=T3.RepeatWrapping;
 const rm=new T3.MeshLambertMaterial({map:rt,side:T3.DoubleSide});
 jiRoofBand(outer,outer,JI_EAVE-.03,JI_EAVE+.20,new T3.MeshLambertMaterial({color:0x7a5749,side:T3.DoubleSide}));
 jiRoofBand(outer,inner,JI_EAVE+.20,JI_EAVE+1.6,rm);flatPoly(inner,JI_EAVE+1.6,rm);
 // Raised ridge strip / clerestory visible in both photographs, follows the bend.
 const ridge=[[53.9,-88],[64,-98],[79,-101.5],[91,-99.7],[109,-91.5]];
 for(let i=0;i<ridge.length-1;i++){const a=ridge[i],b=ridge[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,rot=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
  const k=box(x,JI_EAVE+1.7,z,l+.8,.55,4.1,0xc1b4a2);k.rotation.y=rot;
  const r=box(x,JI_EAVE+2.12,z,l+.95,.27,4.7,0x81413a);r.rotation.y=rot;}
 // Three separate entrances. Keep the established E-interaction workflow.
 for(const d of JI_DOOR){
  const f=d.f,y=d.y;
  jiBox(f,0,.17,y+1.27,3.55,2.55,.25,0x3d2927);
  jiBox(f,0,.34,y+1.18,3.24,2.37,.06,gm);
  for(let u=-1.58;u<=1.6;u+=.79)jiBox(f,u,.40,y+1.18,.07,2.39,.08,bronze);
  jiBox(f,0,.40,y+1.08,3.24,.075,.08,bronze);
  for(const u of [-.15,.15])jiBox(f,u,.48,y+1.20,.045,.36,.09,0xb4a39b);
  const dep=d.depth;
  jiBox(f,0,dep/2,y-.14,d.w,.28,dep,plinth);polySolid(jiRect(f,0,dep/2,d.w,dep),y-.34,y);
  if(d.key==='arch'){
   // Curved red metal-and-glass entrance hood: quarter barrel from plaza level to the upper wall.
   const w=5.75,reach=3.1,H=4.6,N=10;
   jiBox(f,0,.20,y+3.48,3.53,1.83,.14,bronze);jiBox(f,0,.30,y+3.48,3.30,1.61,.045,gm);
   for(const u of [-.83,0,.83])jiBox(f,u,.37,y+3.48,.07,1.61,.09,bronze);
   const archMat=new T3.MeshPhongMaterial({color:0x92776b,transparent:true,opacity:.38,side:T3.DoubleSide,shininess:65,depthWrite:false});
   const panel=(u,v,h)=>{const p=jiPoint(f,u,v);return[p[0],y+h,p[1]]};
   for(let i=0;i<N;i++){const a=i*Math.PI/2/N,b=(i+1)*Math.PI/2/N,v=reach*Math.cos(a),v2=reach*Math.cos(b),h=.08+H*Math.sin(a),h2=.08+H*Math.sin(b);
    quad(panel(-w/2,v,h),panel(w/2,v,h),panel(w/2,v2,h2),panel(-w/2,v2,h2),archMat);
    for(const u of [-w/2,0,w/2])jiLine(f,u,v,y+h,u,v2,y+h2,.065,trim);
    if(i%2===0)jiLine(f,-w/2,v,y+h,w/2,v,y+h,.07,trim);
   }
   // Entrance signage and slatted deck railing wrapping the right side.
   jiLabel(f,3.15,.27,y+2.77,2.05,.49,'GS25','#eaf0e3','#007eaf');
   jiLabel(f,3.15,.28,y+3.36,2.05,.49,'BURGER KING','#f2debb','#a33521');
   jiLabel(f,-3.2,.25,y+2.72,1.55,.44,'지곡회관','#723731');
   for(let k=0;k<10;k++)jiBox(f,d.w/2-.22,1.92,y+.16+k*.105,.11,.076,3.65,0x77513b);
  }else{jiLabel(f,0,.43,y+2.86,3.2,.48,d.key==='rear'?'지곡회관 2F':'지곡회관 1F','#76392f');jiBox(f,0,.63,y+2.68,4.1,.15,1.25,trim)}
  if(d.key==='rear'){
   for(let k=0;k<4;k++){const h=y-.55*(k+1)/4;jiBox(f,0,dep+.2125+k*.425,h-.13,d.w,.26,.43,plinth)}
   for(const u of [-d.w/2+.14,d.w/2-.14]){jiLine(f,u,dep-.28,y+.9,u,dep+1.8,y+.34,.055,0x8a9090);for(let k=0;k<3;k++)jiBox(f,u,dep+k*.85,y+.44-k*.24,.07,.9,.07,0x8a9090)}
  }
  const [x,z]=jiPoint(f,0,d.key==='rear'?dep-.55:dep-.45);
  const p=[x, y,z, Math.atan2(f.nx,f.nz)];
  jiOutside[d.key]=p;spot(x,p[1],z,d.key==='rear'?2.25:3.4,d.name+' 들어가기',()=>enterJigok(d.key));
 }
 DOORS.jigok=jiOutside.rear;
 // Pond-side timber deck, railings, and umbrella tables, along actual western pavilion face.
 const f=jiFrame(2,.55),w=Math.min(14,f.l-2),dep=3.1;
 jiBox(f,0,dep/2,JI_LOW-.16,w,.32,dep,0x8f7356);polySolid(jiRect(f,0,dep/2,w,dep),JI_LOW-.33,JI_LOW);
 for(let i=0;i<w/.32;i++)jiBox(f,-w/2+i*.32,dep/2,JI_LOW+.008,.018,.014,dep,0x584636);
 for(const u of [-w/2,w/2]){jiBox(f,u,dep/2,JI_LOW+.48,.07,.96,.08,0x7c8583);jiLine(f,u,0,JI_LOW+1,u,dep,JI_LOW+1,.045,0x919b99)}
 for(let u=-w/2;u<=w/2;u+=1.8)if(Math.abs(u)>1.75)jiBox(f,u,dep,JI_LOW+.53,.07,1.06,.08,0x84908e);
 for(const s of [-1,1])for(const h of [.40,.97])jiLine(f,s*1.7,dep,JI_LOW+h,s*w/2,dep,JI_LOW+h,.04,0x9ba29e);
 for(const u of [-w*.31,w*.31]){
  const [x,z]=jiPoint(f,u,1.65);mesh(new T3.CylinderGeometry(.68,.68,.08,14),0xb0a79a,x,JI_LOW+.75,z);mesh(new T3.CylinderGeometry(.07,.07,.72,8),0x4e504a,x,JI_LOW+.36,z);mesh(new T3.CylinderGeometry(.035,.035,2.05,8),0x746858,x,JI_LOW+1.05,z);mesh(new T3.ConeGeometry(1.42,.38,8),0xe9e2cf,x,JI_LOW+2.1,z);
 }
 sign('지곡회관',...(()=>{const [x,z]=avg(JI_POLY);return[x,JI_EAVE+3.8,z]})(),.8);
}
function paintJigok(g,map=false){
 // Existing footpaths retained; a small brick forecourt and terrace landing are explicit.
 const d=JI_DOOR[0],p=jiRect(d.f,0,4.0,10.0,8.0);
 fillPoly(g,p,map?'#e9dfd4':'#b5a399');
 if(!map){
  g.save();trace(g,p);g.closePath();g.clip();g.strokeStyle='#8f847c70';g.lineWidth=.65;
  for(let x=34;x<55;x+=.66)strokePath(g,[[x,-97],[x,-67]],.034,'#80776d70');
  for(let z=-97;z<-67;z+=.38)strokePath(g,[[34,z],[55,z]],.034,'#726c6460');
  g.restore();
 }
 strokePath(g,[jiPoint(JI_DOOR[2].f,0,2.2),jiPoint(JI_DOOR[2].f,0,9.8)],4.3,map?'#eee6d9':'#c7c1b4');
 for(const d of JI_DOOR.slice(1))fillPoly(g,jiRect(d.f,0,d.depth/2,d.w+.3,d.depth+.3),map?'#eee6d9':'#c7c1b4');
 // Pond perimeter (the OSM footpaths mark the actual existing trail).
 if(map)for(const d of JI_DOOR){const [x,z]=jiPoint(d.f,0,d.depth+.3);g.fillStyle=d.key==='rear'?'#28737b':'#9f5142';g.beginPath();g.arc((x-X0)*S,(z-Z0)*S,3.2,0,Math.PI*2);g.fill()}
}
function createJigokLandscape(){
 const h=JI_WATER,rand=(()=>{let s=857;return()=>(s=s*16807%2147483647)/2147483647})();
 const boundary=JI_POND;
 // Lake surface is a single quiet, dark green-blue plane with broken glints.
 const waterTex=canvasTex(256,256,g=>{g.fillStyle='#42665b';g.fillRect(0,0,256,256);
  for(let i=0;i<1400;i++){g.fillStyle=i%3===0?'#c1dad125':i%3===1?'#173d4123':'#9cbba51c';g.fillRect(rand()*256,rand()*256,3+rand()*25,.5+rand()*1.1)}
 });waterTex.wrapS=waterTex.wrapT=T3.RepeatWrapping;waterTex.repeat.set(.17,.17);const wm=new T3.MeshPhongMaterial({map:waterTex,color:0xb0c2b9,shininess:100,specular:0xb0c3c0,side:T3.DoubleSide});
 flatPoly(boundary,h,wm);
 const ripples=new T3.Group();scene.add(ripples);
 const fountains=[[68,-47],[110,-29]];
 for(const [x,z] of fountains){
  const rg=new T3.RingGeometry(.4,.46,48);
  for(let i=0;i<4;i++){const o=mesh(rg,new T3.MeshBasicMaterial({color:0xb0d3cc,side:T3.DoubleSide,transparent:true,opacity:.15}),x,h+.025+i*.002,z,ripples);o.rotation.x=-Math.PI/2;o.scale.setScalar(2+i*3.1)}
  const N=1350,arr=new Float32Array(N*3),g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(arr,3));const o=new T3.Points(g,new T3.PointsMaterial({color:0xe1f4f2,size:.09,transparent:true,opacity:.65,depthWrite:false}));o.frustumCulled=false;scene.add(o);
  const data=Array.from({length:N},(_,i)=>[rand()*Math.PI*2,rand(),i<250?.3+rand()*.7:1.8+rand()*3.6,i<250?2.2+rand()*1.45:.5+rand()*1.35]);JI_SPRAY.push({x,z,h,g,data});
 }
 // Lily pads clustered near the shore, open water around fountains.
 const positions=[];
 for(let i=0;i<26000&&positions.length<4700;i++){
  const x=47+rand()*86,z=-62+rand()*51;if(!pointIn(x,z,boundary))continue;
  const dst=edgeDist(x,z,boundary),fd=Math.min(...fountains.map(p=>Math.hypot(x-p[0],z-p[1])));
  if(fd<5.0||dst<.45||rand()>(dst<5?.92:dst<12?.73:.44))continue;
  if(Math.sin(x*.39+z*.56)+Math.cos(x*.72-z*.36)<-.9)continue;
  positions.push([x,z,.22+rand()*.36,rand()*Math.PI*2])
 }
 const pg=new T3.CircleGeometry(1,11,.30,Math.PI*2-.42);pg.rotateX(-Math.PI/2);
 const pads=new T3.InstancedMesh(pg,new T3.MeshLambertMaterial({color:0xffffff,side:T3.DoubleSide}),positions.length),dummy=new T3.Object3D(),colors=[0x769b40,0x8dad49,0x527b39,0x9eae4a,0x628b41];
 positions.forEach(([x,z,r,a],i)=>{dummy.position.set(x,h+.035+rand()*.022,z);dummy.scale.set(r,1,r*(.8+rand()*.35));dummy.rotation.set(0,a,0);dummy.updateMatrix();pads.setMatrixAt(i,dummy.matrix);pads.setColorAt(i,new T3.Color(colors[i%colors.length]))});scene.add(pads);
 // Irregular stone bank, low grasses, and reeds in a few groups.
 const rocks=[],reed=[];
 for(let i=0;i<boundary.length;i++){
  const a=boundary[i],b=boundary[(i+1)%boundary.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.9);
  for(let j=0;j<n;j++){const t=(j+.3)/n,x=a[0]+(b[0]-a[0])*t+(rand()-.5)*.42,z=a[1]+(b[1]-a[1])*t+(rand()-.5)*.42;rocks.push([x,z,.35+rand()*.34]);if(i%7<2&&rand()<.65){const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;let nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(pointIn(mx+nx*.6,mz+nz*.6,boundary)){nx=-nx;nz=-nz}reed.push([x+nx*.65,z+nz*.65])}}
 }
 const ri=new T3.InstancedMesh(new T3.IcosahedronGeometry(1,0),new T3.MeshLambertMaterial({color:0xffffff,flatShading:true}),rocks.length);
 rocks.forEach(([x,z,s],i)=>{dummy.position.set(x,Math.max(h-.02,jiLand(x,z)-.12),z);dummy.scale.set(s*1.35,s*.62,s*.85);dummy.rotation.set(rand()*.45,rand()*6.28,rand()*.36);dummy.updateMatrix();ri.setMatrixAt(i,dummy.matrix);ri.setColorAt(i,new T3.Color([0x99998a,0xafac98,0x878b7e,0xbcb29a][i%4]))});scene.add(ri);
 const stems=new T3.InstancedMesh(new T3.ConeGeometry(.065,1,4),mat(0x879e59),reed.length*8);let k=0;
 for(const [x,z] of reed)for(let i=0;i<8;i++){const xx=x+(rand()-.5)*.75,zz=z+(rand()-.5)*.75,H=.45+rand()*.75;dummy.position.set(xx,Math.max(h,jiLand(xx,zz))+H*.48,zz);dummy.scale.set(1,H,1);dummy.rotation.set((rand()-.5)*.3,0,(rand()-.5)*.3);dummy.updateMatrix();stems.setMatrixAt(k++,dummy.matrix)}scene.add(stems);
 // Hand-placed landscaped trees: small ornamental trees and larger sculptural pines.
 const roadOK=(x,z)=>!DATA.roads.some(r=>r.pts.some((p,i)=>{if(!i)return false;const a=r.pts[i-1],b=p,dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<r.w/2+1.5}));
 const candidates=[[72,-69,1.6],[82,-70,1.7],[93,-68,1.9],[105,-69,1.6],[114,-63,1.5],[87,-60,1.5],[95,-56,1.15],[101,-54,1.3],[50,-63,1.1],[42,-61,1.2],[41,-48,1.4],[47,-34,1.2],[56,-26,1.7],[78,-12,1.8],[95,-6,1.6],[123,-9,1.5],[137,-31,1.4],[134,-46,1.4],[119,-119,1.1],[103,-119,1.1],[62,-120,1.05],[40,-103,1.2],[37,-91,1.2]];
 function pine(x,z,s,index){
  const y=jiLand(x,z);mesh(new T3.CylinderGeometry(.13*s,.25*s,3.6*s,7),0x776045,x,y+1.8*s,z);solid(x,z,.48*s,.48*s,y-.2,y+3*s);
  for(let i=0;i<5;i++){const a=index*1.7+i*2.4,dx=Math.cos(a)*s*(.6+i%2*.5),dz=Math.sin(a)*s*(.65+i%2*.55),sy=y+(2.05+i*.42)*s;jiBeam([x,y+1.45*s+i*.31*s,z],[x+dx,sy,z+dz],.07*s,0x73614b);const o=mesh(new T3.IcosahedronGeometry(1,1),[0x416a3a,0x567a42,0x345d36][i%3],x+dx,sy+.55*s,z+dz);o.scale.set(1.4*s,.72*s,1.15*s)}
 }
 for(let i=0;i<110&&candidates.length<42;i++){const x=38+rand()*103,z=-76+rand()*66;if((edgeDist(x,z,boundary)<9||z<-61)&&!candidates.some(p=>Math.hypot(x-p[0],z-p[1])<5)&&roadOK(x,z)&&!pointIn(x,z,JI_POLY)&&!pointIn(x,z,boundary)&&edgeDist(x,z,JI_POLY)>3&&edgeDist(x,z,boundary)>2)candidates.push([x,z,1.1+rand()*.45])}
 candidates.forEach(([x,z,s],i)=>{if(!roadOK(x,z)||pointIn(x,z,JI_POLY)||pointIn(x,z,boundary)||JI_DOOR.some(d=>Math.hypot(x-d.f.x,z-d.f.z)<7))return;pine(x,z,s,i)});
 for(let i=0;i<480;i++){const x=40+rand()*96,z=-73+rand()*62;if(pointIn(x,z,boundary)||pointIn(x,z,JI_POLY)||edgeDist(x,z,JI_POLY)<2.4||!roadOK(x,z)||JI_DOOR.some(d=>Math.hypot(x-d.f.x,z-d.f.z)<7))continue;
  const y=jiLand(x,z),s=.42+rand()*.88;const o=mesh(new T3.IcosahedronGeometry(1,1),[0x557b39,0x77923f,0x496e36,0x9c5e43][i%4],x,y+s*.40,z);o.scale.set(s*1.4,s*.6,s)
 }
 // A couple of wooden lakeside benches; do not obstruct the paths.
 for(const [x,z,angle] of [[91,-55,.35],[106,-52,.08],[76,-15,-.5],[132,-25,Math.PI/2]]){
  if(pointIn(x,z,boundary))continue;const y=jiLand(x,z),f={x,z,tx:Math.cos(angle),tz:Math.sin(angle),nx:-Math.sin(angle),nz:Math.cos(angle)};
  jiBox(f,0,0,y+.42,1.95,.12,.6,0x885b3a);for(let j=0;j<3;j++)jiBox(f,0,-.27,y+.64+j*.13,1.95,.09,.065,0x9b7047);for(const u of [-.72,.72])jiBox(f,u,0,y+.22,.09,.45,.57,0x555b56);
 }
}
function jigokAnimate(t){
 for(const f of JI_SPRAY){const a=f.g.attributes.position.array;for(let i=0;i<f.data.length;i++){
  const [ang,phase,range,high]=f.data[i],p=(phase+t*.68)%1,r=p*range;a[i*3]=f.x+Math.cos(ang)*r;a[i*3+1]=f.h+.035+4*p*(1-p)*high;a[i*3+2]=f.z+Math.sin(ang)*r;
 }f.g.attributes.position.needsUpdate=true}
}
// Simplified rooms in the game's existing separate interior spaces.
// Interior partition layouts are placeholders until floor plans become available.
function buildJigokInteriors(){
 const F=room('jigok1','지곡회관 · 1층',6,30,21,0xd7d1c6,0xe6ddcf,{exit:false,rc:true,ceiling:4.2});
 const C=F.cx,D=F.d/2;
 function Idoor(R,x,z,y,label,action){
  R.put(x,y,z,2.5,2.65,.1,0x5e4941,false);
  sign(label,R.cx+x,y+3,z-.12,.42);spot(R.cx+x,y,z-.9,1.7,label,action)
 }
 // Glass vestibule at +0.90m; five indoor steps descend to the main 1F corridor.
 F.put(-8,0,D-1.05,4.6,.90,2.10,0xbcbcb4);
 for(let j=0;j<5;j++)F.put(-8,0,D-2.1-(j+.5)*.45,4.6,.72-j*.18+.01,.45,0xc8c7bc);
 Idoor(F,-8,D-.13,.9,'78계단 쪽 유리 입구',()=>{backTo=jiOutside.arch;leave()});
 Idoor(F,8,D-.13,0,'연못 쪽 1층 출구',()=>{backTo=jiOutside.side;leave()});
 // Open corridor along the stores, functional approximations.
 for(const [x,name,c] of [[-10,'GS25',0x168e9d],[0,'BURGER KING',0xae5836],[10,'콜로세움',0x48577c]]){
  F.put(x,0,-9,8,3.3,.25,0xece4d4);
  F.put(x,0,-6.7,7.2,1,.9,c);sign(name,C+x,3.0,-8.5,.6);
  if(x===-10){for(const u of [-2,0,2]){F.put(x+u,0,-3.3,1.15,1.6,3.3,0xaaa59d);for(let i=0;i<4;i++)F.put(x+u,1.6,-4.5+i*.72,.9,.23,.6,[0x5691ba,0xa8443c,0xe2bd48,0x66a66a][i],false)}}
  else for(const u of [-2,2]){F.put(x+u,.7,-2.9,1.8,.13,1.15,0x9c754e);F.put(x+u,0,-2.9,.26,.7,.26,0x545451,false);for(const v of [-.9,.9])F.put(x+u,0,-2.9+v,1.5,.5,.36,0x7d5544,false)}
 }
 // Central stair access, schematic floor transition.
 F.put(0,0,6.8,3.4,.17,2.1,0xafaaa1);sign('2층 학생식당 ↑',C,2.8,7.3,.52);spot(C,0,6.25,2.2,'2층 식당으로 이동',()=>jigokInsideFloor('jigok'));
 const R=room('jigok','지곡회관 · 2층 학생식당',1,34,23,0xd9d2c5,0xf1e3cc,{exit:false,rc:true,ceiling:4.3});
 R.put(0,0,-10.3,22,1.1,1.3,0x8d8478);sign('해동 · 아우름홀',R.cx,3.25,-10.8,.74);
 for(const x of[-12,-7,-2.5,2.5,7,12])for(const z of[-3,2,6]){
  R.put(x,.7,z,2.2,.12,1.3,0xb07a4f);R.put(x,0,z,.3,.7,.3,0x555555,false);
  for(const s of[-1,1])R.put(x,0,z+s*1.05,1.6,.45,.4,0x6b4a32,false)
 }
 for(const x of [-14,14]){R.put(x,0,-7.5,3.4,.95,1.15,0x86705c);sign(x<0?'그여든':'위즈덤',R.cx+x,2.75,-8.3,.48)}
 const eat=(n,msg)=>[n,()=>{boost=40;beep(660);toast(msg+' (40초 동안 발이 빨라져요)')}];
 spot(R.cx,0,-8.7,2.4,'주문하기',()=>talk('배식대','오늘은 뭘 먹을까?',[eat('돈까스','3초 만에 나온 돈까스!'),eat('철솥비빔밥','뜨끈한 철솥비빔밥!'),eat('짜장면','따뜻한 짜장면!'),['다음에']]));
 R.npc(-4.5,.5,0x2e7d5b,'밥 먹는 선배','시험 기간엔 밥 먹는 시간이 유일한 휴식이야.');
 Idoor(R,0,R.d/2-.13,0,'기숙사 쪽 2층 출구',()=>{backTo=jiOutside.rear;leave()});
 R.put(14.9,0,R.d/2-2.1,2.5,.17,2.0,0xaca799);sign('1층 ↓',R.cx+14.9,2.8,R.d/2-1.7,.45);
 spot(R.cx+14.9,0,R.d/2-2.8,2.1,'1층으로 이동',()=>jigokInsideFloor('jigok1'));
}
