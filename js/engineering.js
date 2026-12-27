'use strict';
// Engineering court — relative layout from the original campus footprints,
// architectural details and pedestrian terraces from the supplied photographs.
// Survey heights remain unchanged outside the local landscaped court.
const ENG_U=[.663,.74864344],ENG_V=[-ENG_U[1],ENG_U[0]],ENG_ORIGIN=[-60,225];
const engCoord=(x,z)=>[(x-ENG_ORIGIN[0])*ENG_U[0]+(z-ENG_ORIGIN[1])*ENG_U[1],(x-ENG_ORIGIN[0])*ENG_V[0]+(z-ENG_ORIGIN[1])*ENG_V[1]];
const engPoint=(a,b=0)=>[ENG_ORIGIN[0]+a*ENG_U[0]+b*ENG_V[0],ENG_ORIGIN[1]+a*ENG_U[1]+b*ENG_V[1]];
const ENG_ROWS=[
 ['eng4','eng2','136188889','136189135'],
 ['eng5','eng3','aud','math']
];
const ENG_IDS=new Set(['union',...ENG_ROWS.flat(),'136189133']);
const ENG_LEVELS=[[0,19.75],[10,19.75],[15.1,18.1],[36,18.1],[41.1,16.45],[70,16.45],[74.8,14.95],[97,14.95],[102.5,13.2],[172,13.2],[175.8,12.05],[210,12.05],[215.5,10.3],[242,10.3]];
const ENG_FLIGHTS=[];
for(let i=1;i<ENG_LEVELS.length;i++){const [s,h]=ENG_LEVELS[i-1],[e,k]=ENG_LEVELS[i];if(h!==k)ENG_FLIGHTS.push({s,e,h,k,n:Math.ceil((h-k)/.155)})}
const ENG_PLAZA=[143,11.5],ENG_THETA=Math.atan2(ENG_U[0],ENG_U[1]);
const engMid=a=>3+Math.min(8,Math.max(0,a)*.041);
function engWidth(a){if(a<3)return 9.5;if(a<101)return 8.6;if(a<115)return 8.6+(a-101)*(14.5/14);if(a<168)return 23.1;if(a<184)return 23.1-(a-168)*.93;return 8.2}
function engProfile(a){if(a<0)return ENG_LEVELS[0][1];for(let i=1;i<ENG_LEVELS.length;i++){const [s,h]=ENG_LEVELS[i-1],[e,k]=ENG_LEVELS[i];if(a<=e)return h+(k-h)*(a-s)/(e-s)}return ENG_LEVELS.at(-1)[1]}
function engZone(x,z){const[a,b]=engCoord(x,z);return a>-12&&a<249&&Math.abs(b-engMid(a))<engWidth(a)+12}
function engWalk(x,z){const[a,b]=engCoord(x,z);return a>=.5&&a<=237&&Math.abs(b-engMid(a))<=engWidth(a)}
function engFlight(x,z){const[a,b]=engCoord(x,z);return Math.abs(b-engMid(a))<engWidth(a)&&ENG_FLIGHTS.some(f=>a>=f.s&&a<=f.e)}
function engLand(x,z){
 const base=terrainElevation(x,z),[a,b]=engCoord(x,z),dist=Math.abs(b-engMid(a)),w=engWidth(a);
 // Raise the student-union approach and shape the court to the six-step-flight profile.
 // Fixed local elevations are approximate; blend into the survey terrain at the boundary.
 if(a<-25||a>246||dist>w+60)return base;
 let weight=1-Math.min(1,Math.max(0,(dist-w)/13));
 if(a<0)weight*=Math.max(0,1+a/25);
 if(a>237)weight*=Math.max(0,1-(a-237)/9);
 weight=weight*weight*(3-2*weight);
 let y=base+(engProfile(a)-base)*weight;
 if(!engWalk(x,z)){for(const f of ENG_FRONTS){const t=(x-f.x)*f.tx+(z-f.z)*f.tz,n=(x-f.x)*f.dx+(z-f.z)*f.dz;if(n<-.1||n>14||Math.abs(t)>10)continue;const w=Math.max(0,Math.min(1,(10-Math.abs(t))/3,(14-n)/5));y+=(engProfile(engCoord(f.x,f.z)[0])-y)*w*w*(3-2*w)}}
 return y;
}
function engMeshLand(x,z){const[a,b]=engCoord(x,z),w=engWidth(a),d=Math.abs(b-engMid(a));let y=engLand(x,z);
 // The visual granite tread mesh covers the cut. Allow a margin for the 2.5 m terrain grid.
 if(a>=-2&&a<=239&&d<w+3){const t=Math.max(0,Math.min(1,(w+3-d)/3));y-=1.05*t}
 return y;
}
function engBase(id){if(id==='union')return 19.75;if(id==='136189133')return 10.3;
 const b=B(id);if(!b)return 0;const f=engFront(b);return engProfile(engCoord(f.x,f.z)[0])+.42;
}
function engFront(b){
 const c=avg(b.pts),[a,l]=engCoord(...c),toward=b.id==='union'?ENG_U:b.id==='136189133'?ENG_U.map(v=>-v):ENG_V.map(v=>v*(l<engMid(a)?1:-1));
 let best=null,score=-Infinity;
 for(let i=0;i<b.pts.length;i++){
  const p=b.pts[i],q=b.pts[(i+1)%b.pts.length],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<6)continue;
  const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;let dx=-(q[1]-p[1])/len,dz=(q[0]-p[0])/len;
  if(pointIn(x+dx*.25,z+dz*.25,b.pts)){dx=-dx;dz=-dz}
  const align=dx*toward[0]+dz*toward[1],dist=Math.abs(engCoord(x,z)[1]-engMid(a));
  const rank=align*80+Math.min(len,45)*.24-(b.id==='union'||b.id==='136189133'?0:dist*.2);
  if(rank>score){score=rank;best={x,z,dx,dz,tx:dz,tz:-dx,len,p,q}}
 }
 return best;
}
const ENG_FRONTS=ENG_ROWS.flat().map(id=>engFront(B(id)));
function engRect(a,b,w,d){return [engPoint(a-d/2,b-w/2),engPoint(a+d/2,b-w/2),engPoint(a+d/2,b+w/2),engPoint(a-d/2,b+w/2)]}
function engBox(a,b,y,w,h,d,c,parent){const [x,z]=engPoint(a,b),o=box(x,y,z,w,h,d,c,parent);o.rotation.y=ENG_THETA;return o}
function engHard(a,b,y,w,h,d,c){engBox(a,b,y,w,h,d,c);polySolid(engRect(a,b,w,d),y-h/2,y+h/2)}
function engBeam(a,b,c,d,y,k,r,col){const p=engPoint(a,b),q=engPoint(c,d);return beam([p[0],y,p[1]],[q[0],k,q[1]],r,col)}
let ENG_MATS;
function engMaterials(){
 if(ENG_MATS)return ENG_MATS;
 const stoneTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#c8b9b0';g.fillRect(0,0,w,h);let s=99;for(let i=0;i<8000;i++){s=s*16807%2147483647;const x=s%w;s=s*16807%2147483647;g.fillStyle=i%2?'#827d753b':'#ffffff45';g.fillRect(x,s%h,1+(i%2),1)}
  g.strokeStyle='#a39b95';g.lineWidth=1.3;g.strokeRect(.5,.5,w-1,h-1);
 });stoneTex.wrapS=stoneTex.wrapT=T3.RepeatWrapping;
 const faceTex=canvasTex(512,384,(g,w,h)=>{
  g.fillStyle='#c8b8ad';g.fillRect(0,0,w,h);let s=29;for(let i=0;i<10500;i++){s=s*16807%2147483647;const x=s%w;s=s*16807%2147483647;g.fillStyle=i%2?'#8c82762b':'#ffffff37';g.fillRect(x,s%h,1,1)}
  g.strokeStyle='#a69c93';g.lineWidth=1.4;for(let i=0;i<w;i+=128){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke()}for(let y=0;y<h;y+=96){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  g.fillStyle='#d0d0cd';g.fillRect(0,0,w,43);g.fillRect(0,h-27,w,27);
  g.fillStyle='#663d40';g.fillRect(27,95,w-54,151);g.fillStyle='#37393b';g.fillRect(34,102,w-68,137);
  for(let j=0;j<4;j++){const x=38+j*111,gr=g.createLinearGradient(x,104,x+22,236);
   gr.addColorStop(0,['#48707d','#60747b','#42565c','#698089'][j]);gr.addColorStop(.45,'#627782');gr.addColorStop(.65,'#52656e');gr.addColorStop(1,'#293d45');g.fillStyle=gr;g.fillRect(x,105,103,130);if(j===1||j===3){g.fillStyle='#b0c7c31f';g.fillRect(x,108,103,8)}}
  g.fillStyle='#704247';for(let x=145;x<490;x+=111)g.fillRect(x,101,4,139);
 });faceTex.wrapS=faceTex.wrapT=T3.RepeatWrapping;
 const pavingTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#c3c0b7';g.fillRect(0,0,w,h);let n=5;for(let y=0;y<h;y+=64)for(let x=-64;x<w;x+=128){const xx=x+(y%128?64:0);n=n*16807%2147483647;const v=194+n%11;g.fillStyle='rgb('+v+','+(v-1)+','+(v-6)+')';g.fillRect(xx+1,y+1,126,62)}});
 pavingTex.wrapS=pavingTex.wrapT=T3.RepeatWrapping;
 return ENG_MATS={stone:new T3.MeshLambertMaterial({map:stoneTex,side:T3.DoubleSide}),facade:new T3.MeshLambertMaterial({map:faceTex,side:T3.DoubleSide}),pave:new T3.MeshLambertMaterial({map:pavingTex,side:T3.DoubleSide}),glass:new T3.MeshPhongMaterial({color:0x36505c,shininess:72,specular:0x91a9b3}),roof:0xa49e93,red:0x704047,grey:0xa2aaa9,brick:0x9e4b32};
}
function engWall(p,q,y,h,m,repeat=4.8){
 const l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=Math.max(1,Math.round(l/repeat)),v=m===engMaterials().facade?Math.round(h/3.35):h/1.1;
 const geom=new T3.BufferGeometry();geom.setAttribute('position',new T3.Float32BufferAttribute([p[0],y,p[1],q[0],y,q[1],q[0],y+h,q[1],p[0],y,p[1],q[0],y+h,q[1],p[0],y+h,p[1]],3));geom.setAttribute('uv',new T3.Float32BufferAttribute([0,0,u,0,u,v,0,0,u,v,0,v],2));geom.computeVertexNormals();mesh(geom,m,0,0,0);
}
function engMass(pts,y,h,window=true){
 const m=engMaterials();for(let i=0;i<pts.length;i++)engWall(pts[i],pts[(i+1)%pts.length],y,h,window?m.facade:m.stone,window?6.5:1.6);
 flatPoly(pts,y+h+.015,m.roof);polySolid(pts,y,y+h);
 // Pale stone parapet around the usable flat roof.
 for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),o=box((p[0]+q[0])/2,y+h+.27,(p[1]+q[1])/2,l,.54,.19,0xd2cbc3);o.rotation.y=-Math.atan2(dz,dx)}
}
function engClip(pts,f,depth){
 const val=p=>(p[0]-f.x)*f.dx+(p[1]-f.z)*f.dz+depth;let out=[];
 for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],a=val(p),b=val(q);if(a>=0)out.push(p);if((a>=0)!==(b>=0))out.push([p[0]+(q[0]-p[0])*a/(a-b),p[1]+(q[1]-p[1])*a/(a-b)])}return out;
}
// Local façade coordinate t along the wall, n out from it.
function engFPoint(f,t,n){return [f.x+f.tx*t+f.dx*n,f.z+f.tz*t+f.dz*n]}
function engFBox(f,t,n,y,w,h,d,c){const p=engFPoint(f,t,n),o=box(p[0],y,p[1],w,h,d,c);o.rotation.y=Math.atan2(f.dx,f.dz);return o}
function engFHard(f,t,n,y,w,h,d,c){engFBox(f,t,n,y,w,h,d,c);polySolid([engFPoint(f,t-w/2,n-d/2),engFPoint(f,t+w/2,n-d/2),engFPoint(f,t+w/2,n+d/2),engFPoint(f,t-w/2,n+d/2)],y-h/2,y+h/2)}
function engLabel(f,t,n,y,w,h,label,bg='#9b175c',fg='#ffffff'){
 const tex=canvasTex(512,128,(g)=>{g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=fg;g.font='bold '+(label.length>12?37:48)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,65)});
 const[x,z]=engFPoint(f,t,n),o=mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:tex,side:T3.DoubleSide}),x,y,z);o.rotation.y=Math.atan2(f.dx,f.dz);
}
function engDoor(b,f,y,wide=3.5,deep=.15){
 const m=engMaterials();engFBox(f,0,deep,y+1.46,wide+.43,3.06,.15,0x91928f);
 engFBox(f,0,deep+.09,y+1.4,wide,2.76,.13,0x314346);
 for(let j=0;j<4;j++){
 const t=(j-1.5)*wide/4;
 engFBox(f,t,deep+.18,y+1.4,wide/4-.055,2.64,.045,m.glass);
 engFBox(f,t,deep+.205,y+.64,wide/4-.065,1.08,.03,0x50686b);
 }
 for(let j=0;j<=4;j++)engFBox(f,(j-2)*wide/4,deep+.23,y+1.41,.06,2.79,.11,0xb7bdba);
 engFBox(f,0,deep+.23,y+1.22,wide,.07,.1,0xa8b5b4);
 for(const t of [-.13,.13])engFBox(f,t,deep+.28,y+1.3,.042,.27,.09,0xcbd0ca);
 engLabel(f,wide/2+.9,deep+.15,y+1.95,1.47,.43,b.name);
 engFBox(f,wide/2+.9,deep+.16,y+1.45,1.5,.36,.09,0xa91f60);
 // Entrance steps and an adjacent wheelchair landing. Smooth collision via their low risers.
 for(let i=0;i<3;i++){const n=deep+.4+i*.83,top=y-i*.14;engFHard(f,0,n,top-.13,wide+1.6+ i*.12,.26,1.05,0xc7c4b9)}
 const rampW=1.4,tt=(wide+1.6)/2+rampW/2;
 for(let i=0;i<5;i++){let n=deep+.35+i*.54,top=y-.42*i/4;engFHard(f,tt,n,top-.11,rampW,.22,.56,0xc7c4b9)}
 if(b.id==='union'){const q=engFPoint(f,0,deep+3.0),p=[q[0],engLand(...q),q[1],Math.atan2(f.dx,f.dz)];DOORS.union=p;const stamp=STAMPS.find(s=>s[0]==='clock');if(stamp){stamp[2]=p[0];stamp[3]=p[2]}spot(p[0],p[1],p[2],5,b.name+' 들어가기',()=>enter('union',DOORS.union))}
}
function engClock(f,y,size=4.4){
 // A square clock cage on four posts, with four radial faces and gold hands.
 const c=0xa99f94,frame=.20,base=y+.1,h=size*.52;
 for(const t of [-1,1])for(const n of [-1,1])engFBox(f,t*(size/2-frame/2),n*(size/2-frame/2),base+(h+size)/2,frame,h+size,frame,c);
 engFBox(f,0,0,base+h+size+.1,size+.12,.22,size+.12,c);engFBox(f,0,0,base+h+.01,size,.23,size,c);
 const texture=canvasTex(256,256,g=>{
  g.fillStyle='#323438';g.fillRect(0,0,256,256);g.strokeStyle='#73393d';g.lineWidth=12;g.strokeRect(5,5,246,246);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;g.strokeStyle='#936366';g.lineWidth=4;g.beginPath();g.moveTo(128,128);g.lineTo(128+111*Math.sin(a),128-111*Math.cos(a));g.stroke()}
  g.strokeStyle='#d9b65e';g.lineCap='round';g.lineWidth=7;g.beginPath();g.moveTo(128,128);g.lineTo(77,91);g.moveTo(128,128);g.lineTo(182,151);g.stroke();g.fillStyle='#e1cc85';g.beginPath();g.arc(128,128,7,0,Math.PI*2);g.fill()
 });
 const mat=new T3.MeshBasicMaterial({map:texture,side:T3.DoubleSide});
 for(let i=0;i<4;i++){const a=Math.atan2(f.dx,f.dz)+i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a);const o=mesh(new T3.PlaneGeometry(size-.33,size-.33),mat,f.x+dx*(size/2-.04),base+h+size/2,f.z+dz*(size/2-.04));o.rotation.y=a}
}
function engGlazedFront(f,y,width,levels,projection){
 // The stepped dark glazing on the memorial and the student hall.
 const m=engMaterials(),fr=m.red;
 for(let k=0;k<levels;k++){
  const w=width*(1-k*.21),n=projection*(1-k*.26),bottom=y+k*3.0,top=bottom+3;
  engFHard(f,0,n/2,bottom+1.5,w,3,n,m.glass);
  for(let j=0;j<=Math.ceil(w/1.7);j++){const t=-w/2+w*j/Math.ceil(w/1.7);engFBox(f,t,n+.035,bottom+1.5,.075,3,.11,fr)}
  for(let j=0;j<=2;j++)engFBox(f,0,n+.055,bottom+j*1.5,w,.07,.09,fr);
  if(k===levels-1)engFBox(f,0,n/2,top+.08,w+.2,.18,n+.2,fr);
  const nextN=k===levels-1?0:projection*(1-(k+1)*.26);
  // Sloping glass cap at each setback.
  const z0=engFPoint(f,-w/2,n),z1=engFPoint(f,w/2,n),z2=engFPoint(f,w/2,nextN),z3=engFPoint(f,-w/2,nextN);
  quad([z0[0],top,z0[1]],[z1[0],top,z1[1]],[z2[0],top+.65,z2[1]],[z3[0],top+.65,z3[1]],m.glass);
  for(let j=0;j<=Math.ceil(w/1.7);j++){const t=-w/2+w*j/Math.ceil(w/1.7),p=engFPoint(f,t,n),q=engFPoint(f,t,nextN);beam([p[0],top,p[1]],[q[0],top+.65,q[1]],.035,fr)}
 }
}
function engBust(f,t,n,y){
 const [x,z]=engFPoint(f,t,n);engFBox(f,t,n,y+.65,1.04,1.3,1.0,0x92908c);
 const o=mesh(new T3.CylinderGeometry(.25,.43,.53,12),0x45473e,x,y+1.57,z);o.rotation.y=Math.atan2(f.dx,f.dz);
 mesh(new T3.SphereGeometry(.235,12,10),0x45473e,x,y+2.04,z).scale.set(.85,1.27,.91);solid(x,z,1.03,1.03,y,y+2.3);
}
function createEngineeringBuilding(b){
 if(!ENG_IDS.has(b.id))return false;
 const start=scene.children.length,m=engMaterials(),f=engFront(b),y=engBase(b.id),isUnion=b.id==='union',isMem=b.id==='136188889',isAdmin=b.id==='136189133';
 const edgeGround=Math.min(...b.pts.map(p=>engLand(...p))),floors=b.id==='eng2'||b.id==='eng3'?5:4;
 // Foundation fills grade differences without changing the footprint.
 for(let i=0;i<b.pts.length;i++)engWall(b.pts[i],b.pts[(i+1)%b.pts.length],Math.min(edgeGround,y)-.45,y-Math.min(edgeGround,y)+.45,m.stone,1.6);
 polySolid(b.pts,Math.min(edgeGround,y)-.5,y);
 let mainFloor=(floors-1)*3.35; if(b.id==='aud')mainFloor=10.05;
 engMass(b.pts,y,mainFloor,true);
 let top=mainFloor+3.35;
 const cap=engClip(b.pts,f,isMem?20:isUnion?18:isAdmin?16:23);
 if(cap.length>=3)engMass(cap,y+mainFloor,3.35,true);else top=mainFloor;
 if(isUnion||isMem||isAdmin){
  if(isMem)engMemorialFace(f,y,top);
  engGlazedFront(f,y,isUnion?25:isMem?13.8:9,isUnion?3:isMem?3:2,isUnion?3.2:isMem?3.0:2.1);
  engFBox(f,0,(isUnion?3.2:isMem?3:2.1)+.035,y+1.55,isUnion?7.2:6.2,3.1,.25,0x98586c);
  engDoor(b,f,y,isUnion?5.9:4.5,isUnion?3.45:isMem?3.25:2.35);
  const[x,z]=engFPoint(f,0,-6.2);engClock({...f,x,z},y+top,isUnion?4.8:4.4);
  if(isMem){engBust(f,-8.8,2.1,y-.35);engBust(f,8.8,2.1,y-.35)}
 }else{
  engDoor(b,f,y,3.55);
  engFBox(f,0,.69,y+3.1*2,Math.min(f.len*.35,5.2),.23,1.5,0xc1beb6);
  // Red/burgundy lettering beside the door instead of floating over the doorway.
 }
 if(b.id==='eng4'){
  const [x,z]=engFPoint(f,-f.len*.25,-5.4);
  box(x,y+top+1.18,z,5.4,2.4,5.4,0xd6c9bd);
  box(x,y+top+2.36,z,5.6,.16,5.6,0x8a4f4b);
  mesh(new T3.SphereGeometry(2.58,24,12,0,Math.PI*2,0,Math.PI/2),new T3.MeshPhongMaterial({color:0xbcc4c7,shininess:60,specular:0xe9edef}),x,y+top+2.44,z).scale.y=.77;
 }
 const c=avg(b.pts);sign(b.name,c[0],y+top+2.4,c[1],.72);
 engApproach(f,y,isUnion?6.5:isMem?6.1:4.0);
 engRemember(start);
 return true;
}
function engPaving(a0,a1,lo0,hi0,lo1,hi1,y){
 const p=engPoint(a0,lo0),q=engPoint(a0,hi0),r=engPoint(a1,hi1),s=engPoint(a1,lo1),geo=new T3.BufferGeometry();
 const pos=[...p.slice(0,1),y,p[1],q[0],y,q[1],r[0],y,r[1],p[0],y,p[1],r[0],y,r[1],s[0],y,s[1]];
 geo.setAttribute('position',new T3.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T3.Float32BufferAttribute([lo0/1.65,a0/1.65,hi0/1.65,a0/1.65,hi1/1.65,a1/1.65,lo0/1.65,a0/1.65,hi1/1.65,a1/1.65,lo1/1.65,a1/1.65],2));geo.computeVertexNormals();mesh(geo,engMaterials().pave,0,0,0);
}
function engSkirt(a,b,c,d,y,k,color=0xb7b3a9){
 const p=engPoint(a,b),q=engPoint(c,d);quad([p[0],k,p[1]],[q[0],k,q[1]],[q[0],y,q[1]],[p[0],y,p[1]],engSideMaterial(color));
}
function engRailing(a,b,c,d,y,k){
 const n=Math.ceil(Math.hypot(c-a,d-b)/1.65),col=0x969d9d;
 engBeam(a,b,c,d,y+1.02,k+1.02,.035,col);engBeam(a,b,c,d,y+.43,k+.43,.024,col);
 for(let j=0;j<=n;j++){const t=j/n,aa=a+(c-a)*t,bb=b+(d-b)*t,yy=y+(k-y)*t;engBox(aa,bb,yy+.5,.065,1,.065,col)}
}
function engCourt(){
 const boundaries=[.5,3,101,115,168,184,237,...ENG_LEVELS.map(p=>p[0])];
 for(const f of ENG_FLIGHTS)for(let i=1;i<f.n;i++)boundaries.push(f.s+i*(f.e-f.s)/f.n);
 for(let a=1;a<237;a+=2)if(!ENG_FLIGHTS.some(f=>a>f.s&&a<f.e))boundaries.push(a);
 const cuts=[...new Set(boundaries.filter(a=>a>=.5&&a<=237))].sort((a,b)=>a-b);
 let prev=engProfile(cuts[0]);
 for(let i=1;i<cuts.length;i++){
  const a=cuts[i-1],c=cuts[i],f=ENG_FLIGHTS.find(f=>a>=f.s-.001&&c<=f.e+.001),h=f?f.h+(f.k-f.h)*Math.round((c-f.s)*f.n/(f.e-f.s))/f.n:engProfile((a+c)/2);
  let w=engWidth(a),w2=engWidth(c),b=engMid(a),d=engMid(c);
  engPaving(a,c,b-w,b+w,d-w2,d+w2,h);
  for(const side of [-1,1]){
   const p=engPoint(a,b+side*w),q=engPoint(c,d+side*w2),r=engPoint(c,d+side*(w2+3.15)),s=engPoint(a,b+side*(w+3.15));
   const tp=[p[0],engProfile(a)+.02,p[1]],tq=[q[0],engProfile(c)+.02,q[1]],tr=[r[0],engLand(...r)+.04,r[1]],ts=[s[0],engLand(...s)+.04,s[1]];
   quad(tp,tq,tr,ts,engSideMaterial(0xc4beb0));
  }
  if(Math.abs(h-prev)>.001)engSkirt(a,b-w,a,b+w,Math.max(h,prev),Math.min(h,prev),0xb5b2ab);
  engSkirt(a,b-w,c,d-w2,h,h-.72);engSkirt(a,b+w,c,d+w2,h,h-.72);
  if(f&&Math.abs(h-prev)>.001)engBox(a+.035,b,h+.012,w*2,.023,.07,0xa6a6a0);
  prev=h;
 }
 // Stainless steel rails divide the wide stair and a narrower side lane.
 for(const f of ENG_FLIGHTS){
  const side=4.7;
  for(const offset of [-side,side])engRailing(f.s+.15,engMid(f.s)+offset,f.e-.15,engMid(f.e)+offset,engProfile(f.s+.15),engProfile(f.e-.15));
 }
 // Circular granite paving at the Mueunjae plaza, not a fountain.
 const [pa,pb]=ENG_PLAZA,[x,z]=engPoint(pa,pb),y=engProfile(pa);
 function ring(r0,r1,col,dy=.06){const o=mesh(new T3.RingGeometry(r0,r1,96),new T3.MeshLambertMaterial({color:col,side:T3.DoubleSide}),x,y+dy,z);o.rotation.x=-Math.PI/2}
 ring(0,16.1,0xd6c7b3);ring(12.6,13.15,0x9da4a4,.105);ring(15.4,15.91,0xa7a6a2,.105);ring(5.8,6.27,0xc0b6a6,.105);
 // Monument: tapered base with a tilted, split, open metal sphere (photo-based approximation).
 mesh(new T3.CylinderGeometry(.65,.94,2.0,24),0x635b50,x,y+1,z);
 mesh(new T3.CylinderGeometry(.74,.74,.12,24),0x77716a,x,y+2.02,z);
 polySolid(engRect(pa,pb,1.9,1.9),y-.1,y+2.1);
 const sculpture=new T3.Group();sculpture.position.set(x,y+3.78,z);sculpture.rotation.set(.17,.28,-.24);scene.add(sculpture);
 const radius=2.0,bronze=new T3.MeshPhongMaterial({color:0x555950,specular:0x999b8b,shininess:58});
 function curve(points,r=.072){const path=new T3.CatmullRomCurve3(points.map(v=>new T3.Vector3(...v)));mesh(new T3.TubeGeometry(path,Math.max(12,points.length*2),r,5,false),bronze,0,0,0,sculpture)}
 function sphere(t,p){return [radius*Math.cos(t)*Math.cos(p),radius*Math.sin(t),radius*Math.cos(t)*Math.sin(p)]}
 // Lower bowl plus two distinct tall lattice wings; the V-shaped open upper edge is deliberate.
 for(let k=0;k<12;k++){const p=k*Math.PI/6,top=.27+.65*Math.abs(Math.sin(p+.65)),pts=[];for(let j=0;j<=18;j++)pts.push(sphere(-Math.PI/2+(top+Math.PI/2)*j/18,p));curve(pts,.085)}
 for(let t of [-1.1,-.75,-.38,0,.26]){
  for(const [lo,hi] of [[.15,Math.PI-.13],[Math.PI+.18,Math.PI*2-.11]]){
   const pts=[];for(let k=0;k<=28;k++)pts.push(sphere(t,lo+(hi-lo)*k/28));curve(pts,.085)
  }
 }
 for(const [lo,hi] of [[.13,Math.PI-.14],[Math.PI+.14,Math.PI*2-.13]]){
  const pts=[];for(let k=0;k<=32;k++){let p=lo+(hi-lo)*k/32;pts.push(sphere(.27+.65*Math.abs(Math.sin(p+.65)),p))}curve(pts,.15)
 }
 mesh(new T3.SphereGeometry(radius,32,12,0,Math.PI*2,Math.PI*.70,Math.PI*.30),bronze,0,0,0,sculpture);
 // Curved red-brick seat walls and planted gardens, alternating with openings.
 function arcWall(start,end,r){
  const count=Math.ceil((end-start)*r/1.15);for(let i=0;i<count;i++){const t=start+(end-start)*(i+.5)/count,a=pa+Math.cos(t)*r,b=pb+Math.sin(t)*r,l=(end-start)*r/count+.025,[wx,wz]=engPoint(a,b);
   const o=box(wx,y+.26,wz,l,.52,.65,0xa14c35);o.rotation.y=ENG_THETA-t;
   const s=box(wx,y+.55,wz,l,.105,.82,0xb87b57);s.rotation.y=o.rotation.y;
   solid(wx,wz,.7,.7,y-.1,y+.62)
  }
 }
 for(const [s,e] of [[.46,1.35],[1.75,2.63],[3.61,4.47],[4.86,5.74]]){
  arcWall(s,e,16.7);
  const n=Math.ceil((e-s)*22);
  for(let j=0;j<n;j++){
   const a=s+(e-s)*j/n,b=s+(e-s)*(j+1)/n,pt=(t,r)=>{const p=engPoint(pa+Math.cos(t)*r,pb+Math.sin(t)*r);return[p[0],y+.10,p[1]]};
   quad(pt(a,16.98),pt(b,16.98),pt(b,20.2),pt(a,20.2),engSideMaterial(0x84955e));
   if(j%3===1){const t=(a+b)/2,p=engPoint(pa+Math.cos(t)*19.4,pb+Math.sin(t)*19.4);const o=mesh(new T3.IcosahedronGeometry(.75,1),j%2?0x7d934b:0x5c7839,p[0],y+.42,p[1]);o.scale.set(1,.61,1)}
  }
 }
 sign('무은재기념관 앞 중앙광장',x,y+7,z,.54);
}
function engBridge(id1,id2,side){
 const b1=B(id1),b2=B(id2);if(!b1||!b2)return;
 const p=b1.pts.map(p=>engCoord(...p)),q=b2.pts.map(p=>engCoord(...p));
 const a=Math.max(...p.map(t=>t[0]))-.55,c=Math.min(...q.map(t=>t[0]))+.55;if(c-a<2||c-a>45)return;
 let f1=engFront(b1),f2=engFront(b2),b=engCoord(f1.x,f1.z)[1]+side*2.6,d=engCoord(f2.x,f2.z)[1]+side*2.6;
 // The 2-storey open links remain on each building row, never span the central steps.
 if(id1==='union'){b=d;const [A,B]=engCoord(...avg(b1.pts));if(Math.abs(b-B)>35)return}
 if(id2==='136189133')return;
 const width=5.4,[x0,z0]=engPoint(a,b),[x1,z1]=engPoint(c,d),dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
 const y=Math.max(engBase(id1),engBase(id2))+3.25;
 const mid=[(x0+x1)/2,(z0+z1)/2];
 const right=[Math.cos(angle),-Math.sin(angle)];
 const rect=(at,w,deep)=>[[at[0]-right[0]*w/2-dx/len*deep/2,at[1]-right[1]*w/2-dz/len*deep/2],[at[0]+right[0]*w/2-dx/len*deep/2,at[1]+right[1]*w/2-dz/len*deep/2],[at[0]+right[0]*w/2+dx/len*deep/2,at[1]+right[1]*w/2+dz/len*deep/2],[at[0]-right[0]*w/2+dx/len*deep/2,at[1]-right[1]*w/2+dz/len*deep/2]];
 function bb(x,z,y,w,h,d,col,hard=false){const o=box(x,y,z,w,h,d,col);o.rotation.y=angle;if(hard)polySolid(rect([x,z],w,d),y-h/2,y+h/2)}
 for(let k=0;k<2;k++){
  const yy=y+k*3.35;
  bb(...mid,yy-.23,width,.46,len,0xc5b9ae,true);
  for(const s of [-1,1]){const px=mid[0]+right[0]*s*(width/2-.15),pz=mid[1]+right[1]*s*(width/2-.15);
   bb(px,pz,yy+.45,.3,.9,len,0xcbbdb2,true);
   bb(px,pz,yy+.96,.055,.075,len,0x8c9291);bb(px,pz,yy+1.28,.055,.055,len,0x8c9291)
  }
 }
 bb(...mid,y+6.7-.17,width,.34,len,0xc8c1b8,true);
 const count=Math.ceil(len/5.4);for(let i=0;i<=count;i++)for(const s of [-1,1]){
  const t=i/count,px=x0+dx*t+right[0]*s*(width/2-.37),pz=z0+dz*t+right[1]*s*(width/2-.37),base=engLand(px,pz);
  bb(px,pz,(base+y+6.7)/2,.55,y+6.7-base,.55,0xc9c2ba,true)
 }
}
function engGarden(){
 let seed=117;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function tree(a,b,scale,red=false){
  const [x,z]=engPoint(a,b);if(solids.some(s=>insideSolid(s,x,z,1.5))||engWalk(x,z)&&Math.abs(b-engMid(a))<7.2)return;
  const y=engLand(x,z);mesh(new T3.CylinderGeometry(.075,.15,2.65*scale,7),0x716654,x,y+1.32*scale,z);
  const cols=red?[0xa75545,0x903c39,0xc87449]:[0x68814a,0x748845,0x4b7444];
  for(let j=0;j<5;j++){const r=.85+rand()*.7,angle=rand()*Math.PI*2,o=mesh(new T3.IcosahedronGeometry(r*scale,1),cols[j%3],x+Math.cos(angle)*.65*scale,y+(2.5+rand()*1.4)*scale,z+Math.sin(angle)*.65*scale);o.scale.set(.92,.9,.92)}
  solid(x,z,.25,.25,y-.1,y+2.5*scale);
 }
 function hedge(a,b,n=6){for(let i=0;i<n;i++){const aa=a+i*.75,[x,z]=engPoint(aa,b);if(solids.some(s=>insideSolid(s,x,z,.45)))continue;const y=engLand(x,z);mesh(new T3.IcosahedronGeometry(.54,1),i%2?0x7d903e:0x6f833c,x,y+.36,z).scale.set(1.05,.82,1)}}
 for(let a=12;a<228;a+=9.5)for(const s of [-1,1]){
  if(a>111&&a<171)continue;if(ENG_FLIGHTS.some(f=>a>f.s-1&&a<f.e+1))continue;const b=engMid(a)+s*(Math.min(engWidth(a)+1.5,11.1));
  tree(a,b,.8+rand()*.3,(Math.floor(a/9.5)+s)%3===0);hedge(a+1,b+s*.4,5);
 }
 const [pa,pb]=ENG_PLAZA;
 for(const t of [.2,1.48,2.95,3.31,5.45,5.99]){const a=pa+Math.cos(t)*19,b=pb+Math.sin(t)*19;tree(a,b,.8+rand()*.35,t<3.5)}
 for(const side of [-1,1])for(let a=24;a<226;a+=28){const b=engMid(a)+side*(Math.min(engWidth(a)-1.4,8.3)),[x,z]=engPoint(a,b);if(solids.some(s=>insideSolid(s,x,z,.7)))continue;const y=engLand(x,z);engBox(a,b,y+2.05,.13,4.1,.13,0x4f5656);engBox(a,b,y+4.11,.25,.13,.66,0x656b6b);solid(x,z,.2,.2,y,y+4.15)}
 // Stone-clad planting boxes near the two upper flights.
 for(const a of [25,54,90,188,202])for(const s of [-1,1]){const b=engMid(a)+s*(Math.min(engWidth(a)-1.7,10.1)),y=engProfile(a);
  if(solids.some(o=>insideSolid(o,...engPoint(a,b),1)))continue;engHard(a,b,y+.22,1.8,.44,3.3,0x9e503a);engBox(a,b,y+.46,1.92,.09,3.42,0xc6bca7);hedge(a-1,b,3)
 }
}
function createEngineeringCourt(){const start=scene.children.length;engCourt();for(let r=0;r<ENG_ROWS.length;r++){
 const ids=['union',...ENG_ROWS[r]];for(let i=1;i<ids.length;i++)engBridge(ids[i-1],ids[i],r===0?-1:1)
 }engGarden();engRemember(start);engBatch()}
// The granite riser needs to be visible from either side of a descending stair.
const ENG_SIDE_MATS=new Map();
function engSideMaterial(c){if(!ENG_SIDE_MATS.has(c))ENG_SIDE_MATS.set(c,new T3.MeshLambertMaterial({color:c,side:T3.DoubleSide}));return ENG_SIDE_MATS.get(c)}
function engMemorialFace(f,y,h){
 const tex=canvasTex(1024,640,(g,w,hh)=>{
  g.fillStyle='#cbbfb4';g.fillRect(0,0,w,hh);
  g.fillStyle='#d6d0c7';for(let i=0;i<4;i++)g.fillRect(0,157*i+2,w,14);
  g.strokeStyle='#aca29a';g.lineWidth=1.4;for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,hh);g.stroke()}for(let yy=0;yy<hh;yy+=32){g.beginPath();g.moveTo(0,yy);g.lineTo(w,yy);g.stroke()}
  function win(x,yy,ww,h,cols,rows){g.fillStyle='#663b40';g.fillRect(x,yy,ww,h);g.fillStyle='#4f707e';g.fillRect(x+5,yy+5,ww-10,h-10);const grad=g.createLinearGradient(x,yy,x+ww,yy+h);grad.addColorStop(0,'#9aaeb4');grad.addColorStop(.48,'#587986');grad.addColorStop(1,'#324857');g.fillStyle=grad;g.fillRect(x+6,yy+6,ww-12,h-12);g.fillStyle='#4b4345';for(let i=1;i<cols;i++)g.fillRect(x+ww*i/cols-2,yy+4,4,h-8);for(let i=1;i<rows;i++)g.fillRect(x+4,yy+h*i/rows-2,ww-8,4)}
  win(210,63,45,48,1,2);win(408,61,208,48,4,1);win(769,63,45,48,1,2);
  win(80,206,255,134,4,2);win(690,206,255,134,4,2);win(80,430,249,77,4,1);win(696,430,249,77,4,1);win(72,542,257,81,4,1);win(696,542,257,81,4,1);
 });
 const [x,z]=engFPoint(f,0,.017),o=mesh(new T3.PlaneGeometry(f.len-.07,h-.04),new T3.MeshLambertMaterial({map:tex,side:T3.DoubleSide}),x,y+h/2,z);o.rotation.y=Math.atan2(f.dx,f.dz);
}
function engApproach(f,y,half){
 // Paved frontage and a narrow perpendicular access strip to the stair-side path.
 const n0=3.25,center=engFPoint(f,0,n0);
 if(engWalk(...center))return;
 let end=n0+1;
 while(end<46&&!engWalk(...engFPoint(f,0,end)))end+=.5;
 const n1=Math.min(end,45);
 for(let n=n0;n<n1;n+=.85){
  const a=n,c=Math.min(n+.85,n1),p=engFPoint(f,-half,a),q=engFPoint(f,half,a),r=engFPoint(f,half,c),s=engFPoint(f,-half,c);
  function top(p){return [p[0],engLand(...p)+.035,p[1]]}
  quad(top(p),top(q),top(r),top(s),engSideMaterial(0xc5c0b8));
 }
}
const ENG_STATIC=[];
function engRemember(start){for(let i=start;i<scene.children.length;i++){const o=scene.children[i];if(o.isMesh&&!Array.isArray(o.material)&&!o.material.transparent)ENG_STATIC.push(o)}}
// Merge architectural props by material, preserving all collision polygons and reducing
// thousands of individual draw calls on the existing WebGL campus.
function engBatch(){
 const groups=new Map();
 for(const o of ENG_STATIC){if(!o.parent)continue;o.updateMatrixWorld(true);const g=o.geometry;if(!g.attributes.position||!g.attributes.normal)continue;
  const key=o.material.uuid+':'+!!g.attributes.uv;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)}
 const v=new T3.Vector3(),n=new T3.Vector3(),normal=new T3.Matrix3();
 for(const list of groups.values()){
  if(list.length<3)continue;const first=list[0],hasUV=!!first.geometry.attributes.uv;
  let vn=0,inr=0;for(const o of list){vn+=o.geometry.attributes.position.count;inr+=o.geometry.index?.count??o.geometry.attributes.position.count}
  const positions=new Float32Array(vn*3),normals=new Float32Array(vn*3),uvs=hasUV?new Float32Array(vn*2):null,indices=new Uint32Array(inr);
  let offset=0,io=0;
  for(const o of list){const g=o.geometry,p=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv;normal.getNormalMatrix(o.matrixWorld);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(nn,i).applyMatrix3(normal).normalize();v.toArray(positions,(offset+i)*3);n.toArray(normals,(offset+i)*3);if(uv){uvs[(offset+i)*2]=uv.getX(i);uvs[(offset+i)*2+1]=uv.getY(i)}}
   if(g.index){for(let i=0;i<g.index.count;i++)indices[io++]=offset+g.index.getX(i)}else for(let i=0;i<p.count;i++)indices[io++]=offset+i;
   offset+=p.count;o.removeFromParent();
  }
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(positions,3));g.setAttribute('normal',new T3.BufferAttribute(normals,3));if(uvs)g.setAttribute('uv',new T3.BufferAttribute(uvs,2));g.setIndex(new T3.BufferAttribute(indices,1));g.computeBoundingSphere();mesh(g,first.material,0,0,0);
 }
}
