'use strict';
// CHANGEUP GROUND — player-scale reconstruction from supplied plans and photos.
// Coordinates: x = northeast/library side, z = southeast/plaza side. Interior geometry
// is separated from the terrain, as in the library. Dimensions/furniture are approximate.
const CGI_X=2400,CGI_Y=[0,6.15,12.3,16.8,21.3,25.8,30.3,34.8];
const CGI_NAMES=['B1 · 주차장 / 도서관 연결 통로','1F · 주차장','2F · 로비 / EVENT HALL','3F · Maker Space','4F · Music Lounge / POS DEN','5F · 입주공간 / BACKPACKER','6F · 입주공간 / 라운지','7F · Wet Lab'];
const CGI_SIZE=[[29,41],[29,41],[24,34],[26,37],[26,37],[29,41],[29,41],[26,37]];
const CGI_NOTCH={2:[-2.5,5.5,30],3:[-9,-3.1,32.8],4:[-2.2,9,33],7:[-4.8,4.8,30.5]};
const CGI_SOLIDS=[],CGI_STAIRS=[],CGI_PLANS=Array.from({length:8},()=>[]);
let CGI_GROUP=null,CGI_ROOM=null,CGI_BRIDGE_OUT=null,CGI_MAIN_OUT=null;
const cgiFloor=y=>CGI_Y.reduce((a,h,i)=>Math.abs(h-y)<Math.abs(CGI_Y[a]-y)?i:a,0);
const cgiLabel=f=>f===0?'B1':f+'F';
const cgiInside=(x,z,r)=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3];
const cgiRect=(x,z,w,d)=>[x-w/2,x+w/2,z-d/2,z+d/2];
function cgiSolid(x,z,w,d,y0,y1,see=false){CGI_SOLIDS.push({x0:CGI_X+x-w/2,x1:CGI_X+x+w/2,z0:z-d/2,z1:z+d/2,y0,y1,see})}
function cgiStairHeight(wx,z,y){
 const x=wx-CGI_X;let h=null;
 for(const s of CGI_STAIRS){
  if(Math.abs(x-s.x)>s.w/2+.08||z<Math.min(s.z0,s.z1)-.06||z>Math.max(s.z0,s.z1)+.06)continue;
  let t=clamp((z-s.z0)/(s.z1-s.z0),0,1);const v=lerp(s.y0,s.y1,t);
  if(v<=y+.55&&(h===null||v>h))h=v;
 }return h;
}
function cgiGround(wx,z,y){let g=0;for(const b of CGI_SOLIDS)if(b.y1<=y+.55&&b.y1>g&&insideSolid(b,wx,z))g=b.y1;
 const h=cgiStairHeight(wx,z,y);return h===null?g:Math.max(h,g)}
function cgiAtDoor(f,fromBridge=false){
 if(f===0)return [fromBridge?79:26,0,-2,fromBridge?-Math.PI/2:-Math.PI/2];
 return [ -8.4,CGI_Y[2],30.6,Math.PI ];
}
function cgiEnter(f=2,fromBridge=false){
 const q=cgiAtDoor(f,fromBridge);backTo=f===0?CGI_BRIDGE_OUT:CGI_MAIN_OUT;
 warp(CGI_X+q[0],q[1],q[2],q[3],()=>{inRoom=CGI_ROOM;pitch=.11;zoom=3.8;grounded=true;toast(CGI_NAMES[f],2200)});
}
function cgiExit(f){
 const o=f===0?CGI_BRIDGE_OUT:CGI_MAIN_OUT;
 warp(o[0],o[1],o[2],o[3],()=>{inRoom=null;grounded=true});
}
function cgiLift(x,z){
 const f=cgiFloor(P.y);
 talk('CHANGEUP GROUND 승강기','현재 '+cgiLabel(f)+' · 이동할 층을 선택하세요.',[...CGI_NAMES.map((name,i)=>[(i===f?'현재 · ':'')+name,()=>warp(CGI_X+x,CGI_Y[i],z,0,()=>{inRoom=CGI_ROOM;grounded=true;pitch=.10;zoom=3.6;toast(name,1700)})]),['취소']]);
}
function buildChangeUpInterior(){
 CGI_GROUP=new T3.Group();CGI_GROUP.position.x=CGI_X;scene.add(CGI_GROUP);CGI_GROUP.visible=false;
 const G=CGI_GROUP,WHITE=0xf0eeeb,TRIM=0xd5d7d5,CHAR=0x44494e,WOOD=0xb28a5e,ORANGE=0xeaa22d,BLUE=0x214f9c,GRAY=0x9da5a9,GLASS=new T3.MeshPhongMaterial({color:0xa4d4df,transparent:true,opacity:.36,shininess:90,side:T3.DoubleSide});
 const soffit=new T3.MeshLambertMaterial({color:0xf3f1ed,emissive:0x292929});
 const light=new T3.MeshBasicMaterial({color:0xfff4d9}),skyLight=new T3.MeshBasicMaterial({color:0xe1f4ff}),whiteLight=new T3.MeshBasicMaterial({color:0xf7f6ed});
 // Batch the repeated furniture/rails/steps per material to reduce draw calls.
 const batches=new Map(),matrix=new T3.Matrix4(),quat=new T3.Quaternion(),vec=new T3.Vector3(),angle=new T3.Euler();
 function put(x,y,z,w,h,d,c,hard=false,see=false,ry=0){
  if(hard)cgiSolid(x,z,w,d,y-h/2,y+h/2,see);
  const m=typeof c==='number'?mat(c):c;
  if(m.transparent){const o=box(x,y,z,w,h,d,m,G);o.rotation.y=ry;return}
  if(!batches.has(m))batches.set(m,[]);
  quat.setFromEuler(angle.set(0,ry,0));matrix.compose(vec.set(x,y,z),quat,new T3.Vector3(w,h,d));batches.get(m).push(matrix.clone());
 }
 const cyl=(x,y,z,r,h,c,rt=r)=>mesh(new T3.CylinderGeometry(rt,r,h,12),c,x,y,z,G);
 function floorTex(wood=false){
  const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle=wood?'#bc956a':'#b9b9b5';g.fillRect(0,0,w,h);
   const n=wood?8:4;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=(i*17+j*29)%15-7;g.fillStyle=wood?`rgb(${187+v},${151+v},${110+v})`:`rgb(${183+v},${184+v},${180+v})`;g.fillRect(i*w/n+1,j*h/n+1,w/n-2,h/n-2);
    if(wood){g.strokeStyle='#97754d55';g.beginPath();g.moveTo(i*w/n+4,j*h/n+7);g.lineTo((i+1)*w/n-4,j*h/n+7);g.stroke()}}});
  t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(3,3);return new T3.MeshLambertMaterial({map:t});
 }
 const tile=floorTex(),wood=floorTex(true);
 function slabRect(r,y,col=tile){const [a,b,c,d]=r,w=b-a,l=d-c;if(w<.001||l<.001)return;
  put((a+b)/2,y-.22,(c+d)/2,w,.44,l,soffit,true);
  const geo=new T3.PlaneGeometry(w,l);geo.rotateX(-Math.PI/2);
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(a+w*uv.getX(i))/12,(c+l*uv.getY(i))/12);
  mesh(geo,col,(a+b)/2,y+.008,(c+d)/2,G);
 }
 // Exact rectangular floor openings, not a painted void.
 function cut(r,h){
  const [a,b,c,d]=r,[e,f,g,j]=h,lo=Math.max(a,e),hi=Math.min(b,f),top=Math.max(c,g),bot=Math.min(d,j);
  if(lo>=hi||top>=bot)return[r];return [[a,lo,c,d],[hi,b,c,d],[lo,hi,c,top],[lo,hi,bot,d]].filter(q=>q[1]-q[0]>.001&&q[3]-q[2]>.001);
 }
 function floor(f,holes=[]){
  const [w,d]=CGI_SIZE[f],y=CGI_Y[f];let rs=[[-w,w,-d,d]];const nt=CGI_NOTCH[f];if(nt)holes=[...holes,[nt[0],nt[1],nt[2],d]];
  for(const h of holes)rs=rs.flatMap(r=>cut(r,h));
  for(const r of rs)slabRect(r,y,f<2?0xaaaead:tile);
 }
 // Plaques mounted to the wall, rather than floating world signs.
 const plaqueCache=new Map();
 function plaque(text,x,y,z,w=3,h=.55,ry=0,bg='#263b57',fg='#ffffff'){
  const key=[text,bg,fg].join('|');if(!plaqueCache.has(key)){
   const t=canvasTex(512,128,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.font='700 70px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2,W-25)});
   plaqueCache.set(key,new T3.MeshBasicMaterial({map:t,side:T3.FrontSide}));
  }
  mesh(new T3.PlaneGeometry(w,h),plaqueCache.get(key),x,y,z,G).rotation.y=ry;
 }
 function hang(text,x,y,z,w){put(x,y+3.0,z,w,.48,.12,CHAR);for(const a of [-1,1])put(x+a*(w/2-.25),y+3.62,z,.045,.85,.045,CHAR);plaque(text,x,y+3,z+.07,w-.12,.43,0);plaque(text,x,y+3,z-.07,w-.12,.43,Math.PI)}
 function wall(x,z,l,alongX,y,h,door=null,glass=false){
  const th=.19,m=glass?GLASS:WHITE,k=alongX?'x':'z';
  function part(start,end,yy,hh){if(end-start<.01||hh<.01)return;const mid=(start+end)/2;put(alongX?x+mid:x,yy+hh/2,alongX?z:z+mid,alongX?end-start:th,hh,alongX?th:end-start,m,true,glass)}
  if(door===null)part(-l/2,l/2,y,h);
  else {const [pos,dw]=door;part(-l/2,pos-dw/2,y,h);part(pos+dw/2,l/2,y,h);part(pos-dw/2,pos+dw/2,y+2.55,h-2.55);
   // Frame the clear walkthrough.
   for(const s of [-1,1])put(alongX?x+pos+s*dw/2:x,y+1.26,alongX?z:z+pos+s*dw/2,alongX?.08:.26,2.52,alongX?.26:.08,CHAR);
  }
 }
 function chair(x,y,z,ry=0,c=GRAY){put(x,y+.46,z,.54,.12,.55,c);put(x+Math.sin(ry)*.23,y+.78,z+Math.cos(ry)*.23,.54,.60,.10,c,false,false,ry);for(const a of [-1,1])for(const b of [-1,1])put(x+a*.20,y+.19,z+b*.20,.055,.38,.055,CHAR)}
 function table(x,y,z,w=2.2,d=1.0,c=WHITE,chairs=true){put(x,y+.77,z,w,.12,d,c,true);for(const a of [-1,1])for(const b of [-1,1])put(x+a*(w/2-.18),y+.36,z+b*(d/2-.10),.09,.72,.09,CHAR);if(chairs)for(const a of [-1,1])for(let i=0;i<Math.max(1,Math.floor(w/.92));i++)chair(x+(i-(Math.max(1,Math.floor(w/.92))-1)/2)*.85,y,z+a*(d/2+.48),a===1?0:Math.PI)}
 function desk(x,y,z,monitor=true){table(x,y,z,1.65,.76,WHITE,false);chair(x,y,z+.86);if(monitor){put(x,y+1.15,z-.13,.62,.38,.07,CHAR);put(x,y+.91,z-.13,.09,.16,.09,CHAR);put(x,y+.85,z-.13,.29,.035,.20,CHAR)}}
 function sofa(x,y,z,w,c=BLUE,ry=0){
  const dx=Math.sin(ry),dz=Math.cos(ry);put(x,y+.30,z,w,.38,.9,c,true);put(x+dx*.35,y+.66,z+dz*.35,w,.60,.18,c,false,false,ry);for(const s of [-1,1])put(x+s*(w/2-.09),y+.57,z,.18,.40,.92,c);
 }
 function coffee(x,y,z,r=.62){cyl(x,y+.48,z,r,.09,WOOD);cyl(x,y+.24,z,.13,.48,CHAR);cgiSolid(x,z,r*1.5,r*1.5,y,y+.53)}
 function lounge(x,y,z,w=6,d=5){
  put(x,y+.014,z,w,.028,d,0x646d77);
  sofa(x,y,z+d*.27,Math.min(w-1,3.2),BLUE);coffee(x,y,z-.15,.65);
  for(const px of [-1,1]){cyl(x+px*w*.30,y+.26,z-d*.26,.46,.52,ORANGE);cyl(x+px*w*.30,y+.26,z-d*.26+1.1,.42,.52,ORANGE)}
 }
 function arcSeat(x,y,z,rot=0){
  for(let j=0;j<8;j++){const a=rot-.95+j*1.9/7,xx=x+1.28*Math.sin(a),zz=z+1.28*Math.cos(a);
   put(xx,y+.27,zz,.42,.45,.80,ORANGE,false,false,a);put(x+1.63*Math.sin(a),y+.56,z+1.63*Math.cos(a),.39,.64,.18,WOOD,false,false,a)}
  coffee(x,y,z,.45);
 }
 function booth(x,y,z){put(x,y+.64,z,2.65,1.28,.19,0x8c969b,true);for(const s of [-1,1]){put(x+s*1.24,y+.74,z+.65,.19,1.48,1.5,0x929ba1,true);put(x+s*.77,y+.32,z+.65,.84,.45,1.3,0x5e6b76,true)}table(x,y,z+.64,.72,1.10,WHITE,false)}
 function plant(x,y,z){cyl(x,y+.28,z,.38,.56,0x8a8174,.47);for(let i=0;i<5;i++){const a=i*2.4;mesh(new T3.IcosahedronGeometry(.38,0),i%2?0x658d50:0x547641,x+Math.sin(a)*.31,y+.8+i*.13,z+Math.cos(a)*.31,G)}}
 // Room borders, door gaps and representative furnishings.
 function room(f,name,x,z,w,d,side='south',type='office'){
  const y=CGI_Y[f],h=CGI_Y[f+1]===undefined?3.8:Math.min(3.45,CGI_Y[f+1]-y-.48),g=type==='meeting';
  CGI_PLANS[f].push({name,x,z,w,d,type});
  put(x,y+.012,z,w-.12,.024,d-.12,type==='lab'?0xd3dde0:type==='terrace'?0x8f9e92:0xc4c7cc);
  if(type==='terrace'){plant(x-w*.25,y,z);plant(x+w*.25,y,z);table(x,y,z,2.1,1,WOOD);return}
  const dir=side==='south'?0:side==='north'?Math.PI:side==='east'?Math.PI/2:-Math.PI/2;
  const dw=Math.min(1.65,Math.max(1.15,w*.42));
  wall(x,z-d/2,w,true,y,h,side==='north'?[0,dw]:null,g);
  wall(x,z+d/2,w,true,y,h,side==='south'?[0,dw]:null,g);
  wall(x-w/2,z,d,false,y,h,side==='west'?[0,dw]:null,g);
  wall(x+w/2,z,d,false,y,h,side==='east'?[0,dw]:null,g);
  const px=x+(side==='east'?w/2+.12:side==='west'?-w/2-.12:0),pz=z+(side==='south'?d/2+.12:side==='north'?-d/2-.12:0);
  plaque(name,px,y+2.82,pz,Math.min(3.5,Math.max(1.6,w*.72)),.48,dir,g?'#237a72':'#2c4161');
  if(type==='closed'){// plain unmodeled service space
   put(x,y+1.0,z,Math.max(w-.55,.3),2,Math.max(d-.55,.3),0xd0d1cd,true);put(px,y+1.24,pz,side==='north'||side==='south'?dw:.10,2.48,side==='north'||side==='south'?.10:dw,0xa1a7a8,true);return;
  }
  if(type==='meeting'){table(x,y,z,Math.min(w-1.1,3.4),Math.min(d-1.6,1.35),WHITE);put(x,y+1.65,z-d/2+.15,Math.min(w-.5,2.4),1.0,.10,CHAR);return}
  if(type==='lab'){for(let i=0;i<Math.max(1,Math.floor((w-1.4)/3.0));i++) {let a=x-w/2+1.6+i*3;table(a,y,z,1.7,Math.min(d-1.6,2.1),0xe4e8e9,false);put(a,y+.39,z,1.6,.78,1.6,0x9faeae);put(a,y+.96,z-.35,.40,.25,.45,0x8ea4aa)}return}
  if(type==='maker'){for(let a of [-1,1])for(let b of [-1,1]){const xx=x+a*w*.23,zz=z+b*d*.23;table(xx,y,zz,Math.min(3.3,w*.36),1.35,WOOD);put(xx,y+1.11,zz,.64,.62,.6,CHAR);put(xx,y+1.13,zz+.31,.49,.49,.03,0xa5cbd5)}return}
  if(type==='studio'){table(x,y,z,Math.min(3,w-.8),1.45,CHAR);put(x,y+1.34,z-d/2+.18,w*.70,1.7,.09,0x283747);return}
  if(type==='lounge'){lounge(x,y,z,Math.max(2,w-1.1),Math.max(2,d-1.5));return}
  if(type==='event'){
   put(x,y+.21,z-d/2+2.4,w-1.2,.42,4.1,WOOD,true);put(x,y+2.5,z-d/2+.36,w*.75,3.05,.18,CHAR);plaque('EVENT HALL',x,y+2.55,z-d/2+.48,w*.62,1,0,'#16263d');
   for(let j=0;j<4;j++)for(let i=0;i<Math.min(10,Math.floor(w/1.1));i++)chair(x+(i-(Math.min(10,Math.floor(w/1.1))-1)/2)*1.0,y,z-d*.13+j*1.15,Math.PI,0x3f4f65);return
  }
  const rows=w>10?3:w>5?2:1;for(let i=0;i<rows;i++)desk(x+(i-(rows-1)/2)*Math.min(2.8,w/rows*.83),y,z-d*.25);
 }
 function rail(x0,z0,x1,z1,y,color=WHITE,glass=false){
  const l=Math.hypot(x1-x0,z1-z0),alongX=Math.abs(x1-x0)>Math.abs(z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;
  if(l<.01)return;
  cgiSolid(x,z,alongX?l:.14,alongX?.14:l,y,y+2.1,true);
  put(x,y+1.09,z,alongX?l:.10,.09,alongX?.10:l,color);
  put(x,y+.10,z,alongX?l:.10,.20,alongX?.10:l,WHITE);
  if(glass)put(x,y+.61,z,alongX?l:.055,.94,alongX?.055:l,GLASS);
  else {const n=Math.ceil(l/.24);for(let i=0;i<=n;i++){let t=i/n;put(lerp(x0,x1,t),y+.61,lerp(z0,z1,t),.042,.91,.042,color)}}
 }
 // A long two-run stair with a central flat resting landing. Collision follows a
 // continuous slope for each run instead of snapping to a visual tread.
 function stair(f,x,z0,z1,w,sideColor=WHITE){
  const low=CGI_Y[f],high=CGI_Y[f+1],mid=(z0+z1)/2,sg=Math.sign(z1-z0),half=(high+low)/2,zl=mid-sg*.75,zr=mid+sg*.75;
  function flight(a,b,y0,y1){
   CGI_STAIRS.push({x,z0:a,z1:b,w,y0,y1});
   const n=Math.ceil((y1-y0)/.175),len=Math.abs(b-a)/n,sign=Math.sign(b-a);
   for(let i=0;i<n;i++){const t=(i+.5)/n,yy=lerp(y0,y1,(i+1)/n),zz=lerp(a,b,t);put(x,yy-.15,zz,w,.30,len+.016,WOOD);put(x,yy+.015,zz+sign*(len/2-.044),w,.03,.085,0x82715b)}
   for(const aX of [-1,1]){const xx=x+aX*(w/2+.02),r=Math.abs(b-a),n=Math.ceil(r/.23);
    for(let i=0;i<=n;i++){let t=i/n,yy=lerp(y0,y1,t),zz=lerp(a,b,t);put(xx,yy+.56,zz,.047,1.12,.047,sideColor)}
    // Rail is visually pitched; collisions are small segments with 2m height.
    const obj=box(xx,(y0+y1)/2+1.13,(a+b)/2,.085,.085,Math.hypot(b-a,y1-y0),sideColor,G);
    obj.rotation.x=-Math.atan2(y1-y0,b-a);
    // White structural stringer below the timber stair treads.
    const stringer=box(xx,(y0+y1)/2-.35,(a+b)/2,.24,.42,Math.hypot(b-a,y1-y0),WHITE,G);stringer.rotation.x=obj.rotation.x;
    for(let i=0;i<n;i+=2){let t=(i+1)/n,yy=lerp(y0,y1,t);cgiSolid(xx,lerp(a,b,t),.15,Math.abs(b-a)*2/n+.03,yy-.35,yy+2.05,true)}
   }
  }
  flight(z0,zl,low,half);slabRect(cgiRect(x,mid,w,1.5),half,WOOD);rail(x-w/2,Math.min(zl,zr),x-w/2,Math.max(zl,zr),half,sideColor);rail(x+w/2,Math.min(zl,zr),x+w/2,Math.max(zl,zr),half,sideColor);flight(zr,z1,half,high);
 }
 // Layout: parking floors full, lobby full, above lobby real open rectangular atrium.
 const hole=[-10,10,-10,10],shaftA=[-19,-14,-12,12],shaftB=[14,19,-12,12];
 for(let f=0;f<8;f++)floor(f,[...(f>=3?[hole]:[]),...(f===1?[shaftA]:f===2?[shaftB]:[]),...(f===3?[[-26,-13,-35,-15]]:[])]);
 // Lobby to 7F central stair alternates across the void; each landing meets a ring walkway.
 const stairX=f=>f%2===0?-7.8:7.8,stairStart=f=>f%2===0?10:-10,stairEnd=f=>-stairStart(f);
 for(let f=2;f<7;f++)stair(f,stairX(f),stairStart(f),stairEnd(f),3.6,f%2?WHITE:0xf1a649);
 stair(0,-16.5,12,-12,4.0,WHITE);stair(1,16.5,-12,12,4.0,WHITE);
 for(let f=1;f<=2;f++){let y=CGI_Y[f],a=f===1?-19:14,b=a+5;rail(a,-12,a,12,y);rail(b,-12,b,12,y);rail(a,f===1?12:-12,b,f===1?12:-12,y)}
 // A third-floor portion is double-height above EVENT HALL.
 rail(-13,-35,-13,-15,CGI_Y[3],WHITE,true);rail(-26,-15,-13,-15,CGI_Y[3],WHITE,true);
 for(let f=3;f<8;f++){
  const y=CGI_Y[f];rail(-10,-10,-10,10,y,WHITE);rail(10,-10,10,10,y,WHITE,true);
  for(const z of [-10,10]){
   const openings=[];
   if(f<7&&stairStart(f)===z)openings.push(stairX(f));
   if(stairEnd(f-1)===z)openings.push(stairX(f-1));
   const ranges=openings.map(x=>[x-2,x+2]);for(const pf of [f-1,f])if(pf>=3&&pf<=6&&z===(pf%2===1?-10:10)){const pod=pf%2===1?1.1:-1.5;ranges.push([pod-2.5,pod+2.5])}let a=-10;for(const [l,r] of ranges.sort((a,b)=>a[0]-b[0])){if(l>a)rail(a,z,l,z,y,WHITE);a=Math.max(a,r)}if(a<10)rail(a,z,10,z,y,WHITE);
  }
 }
 // Facade and outer walls: glazed upper perimeter, structural white mullions.
 for(let f=0;f<8;f++){
  const [w,d]=CGI_SIZE[f],y=CGI_Y[f],h=(CGI_Y[f+1]??(y+4.5))-y;
  for(const side of [-1,1]){
   const a=side*w,b=side*d;
   // Doors at lobby main entrance and B1 corridor. Walls intentionally open there.
   wall(a,0,2*d,false,y,h,f===0&&side===1?[-2,6]:null,f>=2);
   const nt=side===1?CGI_NOTCH[f]:null;
   if(nt){const [a0,a1,z0]=nt,lx=(-w+a0)/2,rx=(a1+w)/2;wall(lx,b,a0+w,true,y,h,f===2?[-8.4-lx,5]:null,true);wall(rx,b,w-a1,true,y,h,null,true);wall((a0+a1)/2,z0,a1-a0,true,y,h,null,true);wall(a0,(z0+b)/2,b-z0,false,y,h,null,true);wall(a1,(z0+b)/2,b-z0,false,y,h,null,true)}
   else wall(0,b,2*w,true,y,h,f===2&&side===1?[-8.4,5]:null,f>=2);
   if(f>=2){for(let z=-d+2;z<d;z+=3.8)put(a,y+h/2,z,.20,h,.12,TRIM);
    for(let x=-w+2;x<w;x+=3.8)if(!nt||x<nt[0]||x>nt[1])put(x,y+h/2,b,.12,h,.20,TRIM);
    put(a,y+h-.30,0,.28,.60,2*d,WHITE);if(!nt)put(0,y+h-.30,b,2*w,.60,.28,WHITE);
    put(a,y+.35,0,.27,.7,2*d,WHITE);if(!nt&&!(f===2&&side===1))put(0,y+.35,b,2*w,.7,.27,WHITE);
   }
  }
  // Main circulation columns, without filling the open atrium.
  for(const x of [-12.4,12.4])for(const z of [-25,-12,12,25])if(!(f<=2&&x<0&&Math.abs(z)<=12))put(x,y+h/2,z,.58,h,.58,WHITE,true);
  if(f>=2)for(const z of [-25,-15,15,25])for(const x of [-15,0,15]){
   if(f===3&&x<0&&z<0)continue;put(x,y+h-.44,z,4.8,.08,.12,light);
  }
 }
 // Skylight above the shared void, framed glass grid.
 for(let f=3;f<=6;f++){
   const y=CGI_Y[f];
   for(const x of [-5.4,5.4])arcSeat(x,y,f%2?16.8:-16.8,f%2?Math.PI:0);
   if(f===4||f===6){booth(-2.5,y,-19.5);booth(2.5,y,-19.5)}
   for(const x of [-10,10])for(const z of [-7,-3,1,5])put(x+(x<0?-1:1),CGI_Y[f+1]-.48,z,.12,.06,2.8,light);
 }
 const roof=CGI_Y[7]+4.5;
 for(const r of cut([-26,26,-37,37],hole))slabRect(r,roof,WHITE);
 put(0,roof+.10,0,20,.13,20,skyLight);
 for(let i=-10;i<=10;i+=2){put(i,roof-.04,0,.10,.22,20,0x85979f);put(0,roof-.04,i,20,.22,.10,0x85979f)}
 // Under the skylight, partial-height luminous suspended volumes. On alternate
 // stories their tops are furnished lounge balconies; do not block stair lanes.
 const pods=[{f:3,x:-9.0,z:0,w:5.0,d:5.2},{f:4,x:8.7,z:-2.5,w:5.0,d:5.0},{f:5,x:-8.7,z:1.7,w:5.0,d:5.2},{f:6,x:8.7,z:2,w:5.0,d:5.1}];
 // Keep pods clear of active stair lanes. Place them protruding from the north/south
 // edge near the central axis, instead of overlapping the flights on either side.
 for(const [i,p] of pods.entries()){
  const f=p.f,x=i%2?-1.5:1.1,z=i%2?10.2:-10.2,w=5.0,d=5.5,y=CGI_Y[f],h=3.4,front=z>0?z-d/2:z+d/2;
  slabRect(cgiRect(x,z,w,d),y,WHITE);
  put(x-w/2,y+h/2,z,.25,h,d,WHITE,true);put(x+w/2,y+h/2,z,.25,h,d,WHITE,true);
  put(x,y+.32,front,w,.64,.26,WHITE,true);put(x,y+2.03,front,w-1.0,2.46,.10,GLASS,true,true);
  put(x,y+h-.25,front,w,.5,.32,i%2?WHITE:CHAR,true);
  for(const s of [-1,1])put(x+s*(w/2-.25),y+h/2,front,.49,h,.32,WHITE,true);
  for(let t=-1;t<=1;t++)put(x+t*1.4,y+1.87,front,.035,2.4,.12,TRIM);
  table(x,y,z,2.7,1.2,WHITE);
  const top=CGI_Y[f+1];slabRect(cgiRect(x,z,w,d),top,WHITE);rail(x-w/2,front,x+w/2,front,top,WHITE,true);
  rail(x-w/2,z-d/2,x-w/2,z+d/2,top,WHITE);rail(x+w/2,z-d/2,x+w/2,z+d/2,top,WHITE);
  lounge(x,top,z,4.5,4.2);
  put(x,y-.40,front,w,.08,.10,light);
  plaque('B'+(i+1),x,y+2.91,front+(z>0?-.17:.17),1,.42,z>0?Math.PI:0,'#31897e');
  // Glow grid in the tall central face.
  if(i===1||i===3){const face=front+(z>0?-.20:.20);for(let a=0;a<6;a++)for(let b=0;b<5;b++)put(x-2.0+a*.8,y+.34+b*.54,face,.76,.51,.045,whiteLight)}
  else {const face=x-w/2-.14;for(let a=0;a<8;a++)for(let b=0;b<6;b++)put(face,y+.36+b*.47,z-2.35+a*.67,.04,.45,.64,whiteLight)}
 }
 // Four lift clusters at common corridor positions. Two on each side of the atrium.
 const lifts=[[-12,-20],[12,-20],[-12,20],[12,20]];
 for(let f=0;f<8;f++)for(const [x,z] of lifts){
  const y=CGI_Y[f],s=Math.sign(x),doorX=x+s*.40;
  put(x+s*2.3,y+1.65,z,3.7,3.3,3.4,WHITE,true);
  put(doorX,y+1.43,z,.10,2.86,2.05,0x999d9c);
  put(doorX-s*.07,y+1.43,z,.025,2.82,.027,0x45484b);
  put(doorX-s*.09,y+3.05,z,.12,.25,1.10,CHAR);
  plaque(cgiLabel(f),doorX-s*.15,y+3.05,z,.82,.25,s>0?-Math.PI/2:Math.PI/2,'#18263a','#bbeafe');
  put(doorX-s*.07,y+1.22,z+1.35,.10,.34,.17,0x34649a);
  const sx=x-s*1.75;spot(CGI_X+sx,y,z,2.35,'승강기 · '+cgiLabel(f)+' 층 이동',()=>cgiLift(sx,z));
 }
 // B1 and 1F parking. Service rooms are indicated as simplified closed volumes.
 function parking(f){
  const y=CGI_Y[f];for(const s of [-1,1])for(let j=0;j<16;j++){
   let z=-35+j*4.45,x=s*25;if(f===0&&s>0&&Math.abs(z+2)<5)continue;
   put(x,y+.016,z,6.5,.025,.085,0xe4ca68);put(x-s*3.25,y+.018,z+2.18,.085,.026,4.4,0xe4ca68);
   if((j+f)%3===0){put(x,y+.47,z+1.8,4.4,.80,2.05,[0x7893a0,0xb1b9bd,0x464f57,0xd7d9d8][j%4],true);put(x,y+.99,z+1.8,2.2,.57,1.86,0x586e7c);for(const a of [-1,1])for(const b of [-1,1])put(x+a*1.40,y+.30,z+1.8+b*.99,.62,.50,.24,CHAR)}
  }
  for(let j=0;j<10;j++){const z=-35+j*7.6;put(0,y+.02,z,4,.03,.13,0xf2f3e5);if(j%2===0)put(0,y+.025,z, .13,.04,2.0,0xf2f3e5)}
  for(const x of [-7,7])for(const z of [-30,-12,12,30]){put(x,y+2.2,z,.64,4.4,.64,WHITE,true);put(x,y+.45,z,.72,.9,.72,0xd9a942);put(x,y+.45,z,.74,.12,.74,CHAR)}
  plaque('PARKING  '+cgiLabel(f),0,y+3.25,37,8,.8,Math.PI,'#273e62');
 }
 parking(0);parking(1);
 // Utility/storage rooms have only an abstract closed shell; no internal equipment layout.
 room(0,'설비 구역',0,34,30,11,'north','closed');
 room(1,'관리 / 창고',0,35.5,23,9,'north','closed');
 room(1,'창고',-15,35.5,6.4,9,'north','closed');
 // 2F public lobby, large ash/wood amphitheatre and selective public rooms.
 room(2,'201  EVENT HALL',-19,-23,9.5,18,'east','event');
 room(2,'POS ARCHIVE',-4,-28,10,9,'south','lounge');
 room(2,'202',16,-27,13,11,'south','lounge');
 room(2,'203',-17,28,12,11,'north','lounge');
 room(2,'204',17,28,12,11,'north','lounge');
 // Lobby stage/bleachers: stepped timber platform against the opposite end,
 // not part of the traversal staircase.
 {const y=CGI_Y[2];put(0,y+.016,0,17.7,.03,16.5,wood);
  for(let i=0;i<7;i++){const top=.24*(i+1),z=-4.8-i*.67;put(0,y+top/2,z,10.4,top,.66,WOOD,true);for(let j=0;j<6;j++)if((i+j)%3===0)put(-4+j*1.6,y+top+.25,z,.44,.48,.32,WHITE)}
  put(0,y+.28,13.7,7.2,.55,1.5,WHITE,true);put(0,y+.80,14.15,7.2,.55,.45,BLUE);plaque('INFORMATION',0,y+.82,14.41,5.8,.40,0,'#274c79');
  put(0,y+3.58,30,9,.84,.22,WHITE);for(const x of [-4,4])put(x,y+4.05,30,.08,.92,.08,CHAR);
  plaque('CHANGeUP GROUND',0,y+3.58,30.125,8,.72,0,'#ffffff','#254e87');
  plaque('CHANGeUP GROUND',0,y+3.58,29.875,8,.72,Math.PI,'#ffffff','#254e87');
  put(-10.8,y+1.50,6,.22,2.95,5.8,CHAR,true);put(-10.65,y+1.55,6,.04,2.45,5.2,skyLight);plaque('MEDIA WALL',-10.60,y+1.65,6,4.7,.9,Math.PI/2,'#315f91');
  for(let i=0;i<7;i++){put(21.2,y+1.1,-3+i*.82,.7,2.2,.75,0xabb4be,true);put(20.82,y+1.3,-3+i*.82,.06,.13,.22,CHAR)}
  plaque('MAIL / PARCEL',20.78,y+2.55,-.5,4.0,.52,-Math.PI/2);
  lounge(0,y,21,7,4.2);plant(-4.9,y,25);plant(5,y,25);
  // Gate banks suggested by reference photo; open lane remains wide.
  for(const x of [-11,-6,-3]){put(x,y+.52,24.6,.30,1.04,1.5,0x9ca8aa,true);put(x,y+1.05,24.6,.33,.12,1.5,CHAR);put(x,y+1.13,24.95,.21,.04,.32,0x2972cb);}
  plaque('2',-12,y+2.80,24.7,1.1,.7,0,'#f0eeeb','#215d9f');
 }
 // 3F Maker Space, perimeter offices and small meeting rooms.
 room(3,'301',13,-29,22,13,'south','office');
 for(let i=0;i<4;i++)room(3,String(302+i),21,1+i*7.4,9,7.2,'west','office');
 room(3,'306 · Maker Space',7,29,20,13,'north','maker');
 room(3,'307',-17,28,15,13,'north','office');
 room(3,'308 / 309',-20,4,10,19,'east','maker');
 room(3,'Terrace',-6,-29,11,9,'south','terrace');
 // 4F themed public spaces.
 room(4,'401',-17,-29,10,13,'south','office');room(4,'402',-7.2,-29,9.0,13,'south','office');
 room(4,'403',7.2,-29,8.4,13,'south','office');room(4,'404',17,-29,10.5,13,'south','office');
 room(4,'대회의실',21,-13,9,9,'west','meeting');
 room(4,'Terrace',21,0,9,15,'west','terrace');
 room(4,'406',21,15,9,10,'west','office');
 room(4,'교육장',17,30,14,10,'north','meeting');
 room(4,'스튜디오 & VR',-20,28,10,11,'north','studio');
 room(4,'PLAY ZONE',-8,30,11,12,'north','lounge');
 room(4,'Terrace',-21,-4,9,17,'east','terrace');
 room(4,'405',-20,17,10,8,'east','office');
 {const y=CGI_Y[4];lounge(1,y,16,7.5,5);hang('MUSIC LOUNGE',1,y,20,4.1);lounge(2,y,24,8,5);hang('POS DEN',2,y,28,3.2);
  table(1,y,-20,5.3,1.65,WOOD);for(let i=0;i<10;i++)put(-3+i*.7,y+1.9,-23,.07,3.8,.07,WHITE)}
 // 5F / 6F peripheral startup offices. Actual numbering follows plan clockwise.
 for(let f=5;f<=6;f++){
  const y=CGI_Y[f],prefix=f*100,nums=[39,1,2,3,'3-1',4,5,6,7,8,9,10,11,12],w=56/nums.length;
  const num=n=>typeof n==='string'?f+'0'+n:String(prefix+n);
  nums.forEach((n,i)=>room(f,num(n),-28+(i+.5)*w,-36,w,9,'south','office'));
  const east=[13,14,15,16,17,18],west=[38,37,36,35,34,33,32,31];
  east.forEach((n,i)=>room(f,num(n),24.3,-25+(i+.5)*56/east.length,9,56/east.length,'west','office'));
  west.forEach((n,i)=>room(f,num(n),-24.3,-25+(i+.5)*56/west.length,9,56/west.length,'east','office'));
  for(let i=0;i<12;i++)room(f,num(30-i),-23+(i+.5)*46/12,36,46/12,9,'north','office');
  // Focus rooms, meeting pods and common lounges.
  for(const s of [-1,1]){
   room(f,s<0?'C1 / C2':'C3 / C4',s*16.9,-26.1,6.5,6.5,s<0?'east':'west','meeting');
   room(f,'FOCUS ROOM',s*6.8,-26.8,5.5,6,s<0?'east':'west','meeting');
   room(f,f===5?'BACKPACKER':'휴게 공간',s*17.6,17.7,6.3,10,s<0?'east':'west','closed');
   room(f,'회의실 '+(s<0?'A':'C'),s*15.1,28,6.4,6.5,'north','meeting');
  }
  lounge(0,y,-17,8,5.5);lounge(0,y,17,8,5.5);plant(-6,y,17);plant(6,y,-17);
  room(f,f===5?'영상편집실':'D1 · 회의실',0,28,10.2,6,'north',f===5?'studio':'meeting');
 }
 // 7F laboratory suites, generic benches only.
 const labs=[['701',-18,-29,11,12],['702',-8,-29,8,12],['703',-3,-19,5.2,8],['704',3,-19,5.2,8],['705',10,-29,8,12],['706',19,-29,10,12],
 ['707',-20,28,10,12],['708',-10,30,10,9],['709',-3,23,6,7],['710',3,23,6,7],['711',11,30,9,12],['712',20,28,9,15]];
 for(const [n,x,z,w,d] of labs)room(7,n+' · LAB',x,z,w,d,z<0?'south':'north','lab');
 // Bridge corridor at B1: separate horizontal walkable reconstruction to the existing
 // library bridge approach. Floor remains at B1 elevation; terrain is untouched.
 const cr=[29,83,-5,1];slabRect(cr,0,0xc2c7c8);
 put(56,3.3,-5,54,6.6,.22,WHITE,true);put(56,3.3,1,54,6.6,.22,WHITE,true);
 put(56,6.25,-2,54,.42,6,WHITE,true);put(83,2.9,-2,.30,5.8,6,GLASS,true,true);
 for(let x=31;x<83;x+=5){put(x,3.0,-4.82,.13,6,.16,TRIM);put(x,3.0,.82,.13,6,.16,TRIM);put(x,6.02,-2,3.8,.06,.24,light)}
 plaque('박태준학술정보관 5F 연결 통로 →',43,2.8,.85,8.2,.7,Math.PI,'#294870');
 plaque('박태준학술정보관 5F',82.79,2.5,-2,4.8,.65,-Math.PI/2,'#294870');
 plaque('← CHANGEUP GROUND B1',73,2.8,-4.85,7.2,.7,0,'#294870');
 // Exterior prompts use the actual deployed plaza and library bridge coordinates.
 const [px,pz]=cugW(34.5,-8.4),exitYaw=Math.atan2(CUG_A[0],CUG_A[1]);
 CGI_MAIN_OUT=[px,CUG_D,pz,exitYaw];
 const [bx,bz]=LIB_BRIDGE_START;
 // A point at the landward end of the existing bridge, not on the library facade.
 CGI_BRIDGE_OUT=[bx-1.2,LIB_EXT.y5,bz+.25,Math.atan2(LIB_BRIDGE_END[0]-bx,LIB_BRIDGE_END[1]-bz)];
 spot(px,CUG_D,pz,3.3,'체인지업 그라운드 · 2층 로비 입장',()=>cgiEnter(2));
 spot(CGI_X-8.4,CGI_Y[2],31.6,2.6,'2층 정문 · 광장으로 나가기',()=>cgiExit(2));
 spot(CGI_X+80.3,0,-2,2.8,'도서관 5층 보행교로 나가기',()=>cgiExit(0));
 sign('CHANGEUP GROUND B1 연결',CGI_BRIDGE_OUT[0],CGI_BRIDGE_OUT[1]+2.6,CGI_BRIDGE_OUT[2],.55);
 spot(CGI_BRIDGE_OUT[0],CGI_BRIDGE_OUT[1],CGI_BRIDGE_OUT[2],3.0,'체인지업 그라운드 B1 연결 통로',()=>cgiEnter(0,true));
 // A wall behind the far passage end and boundary collisions keep player inside.
 CGI_ROOM={id:'changeup',changeup:true,name:'체인지업 그라운드',cx:CGI_X+26,cz:0,w:116,d:84,ceiling:roof+.25};
 rooms.changeup=CGI_ROOM;
 for(const [m,arr] of batches){const inst=new T3.InstancedMesh(boxGeo,m,arr.length);arr.forEach((a,i)=>inst.setMatrixAt(i,a));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();G.add(inst)}
}
function changeupMini(g){
 const f=cgiFloor(P.y),k=3.25,cx=117,cz=158,[w,d]=CGI_SIZE[f];
 g.fillStyle='#e7edef';g.fillRect(0,0,320,320);
 const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(cx+(x-w/2)*k,cz+(z-d/2)*k,w*k,d*k)};
 rect(0,0,w*2,d*2,'#c4cdd0');const nt=CGI_NOTCH[f];if(nt)rect((nt[0]+nt[1])/2,(nt[2]+d)/2,nt[1]-nt[0],d-nt[2],'#e7edef');if(f>=3)rect(0,0,20,20,'#f5f7f6');if(f===0)rect(56,-2,54,6,'#b2c3c6');
 for(const r of CGI_PLANS[f]){rect(r.x,r.z,r.w-.3,r.d-.3,r.type==='terrace'?'#9faf99':r.type==='meeting'?'#94bdb7':'#a6bad2');if(r.w>=7&&r.d>=6){g.font='10px sans-serif';g.fillStyle='#294361';g.textAlign='center';g.fillText(r.name.split(' ')[0],cx+r.x*k,cz+r.z*k+3,r.w*k-2)}}
 for(const x of [-12,12])for(const z of [-20,20])rect(x,z,3,3,'#34578b');
 if(f>=2)for(const s of CGI_STAIRS){if(Math.abs(s.y0-CGI_Y[f])<.01||Math.abs(s.y1-CGI_Y[f])<.01)rect(s.x,(s.z0+s.z1)/2,s.w,Math.abs(s.z1-s.z0),'#be945b')}
 let x=P.x-CGI_X,z=P.z;if(x>58){x=58;g.fillStyle='#315173';g.font='12px sans-serif';g.textAlign='right';g.fillText('도서관 연결 →',307,190)}
 g.save();g.translate(cx+x*k,cz+z*k);g.rotate(Math.PI-heading);g.fillStyle='#bf2e33';g.strokeStyle='white';g.lineWidth=2;g.beginPath();g.moveTo(0,-10);g.lineTo(7,7);g.lineTo(0,4);g.lineTo(-7,7);g.closePath();g.fill();g.stroke();g.restore();
 g.font='800 22px sans-serif';g.textAlign='left';g.fillStyle='#263c60';g.fillText(cgiLabel(f),10,25);
}
