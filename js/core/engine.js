'use strict';
// Renderer, materials, collision geometry and shared building helpers.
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

function polySolid(pts,y0,y1){solids.push({x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),z0:Math.min(...pts.map(p=>p[1])),z1:Math.max(...pts.map(p=>p[1])),y0,y1,pts})}
function insideSolid(b,x,z,pad=0){if(x<b.x0-pad||x>b.x1+pad||z<b.z0-pad||z>b.z1+pad)return false;return !b.pts||pointIn(x,z,b.pts)||(pad>0&&edgeDist(x,z,b.pts)<pad)}
function beam(a,b,r,c){const aa=new T3.Vector3(...a),bb=new T3.Vector3(...b),o=mesh(new T3.CylinderGeometry(r,r,aa.distanceTo(bb),8),c,0,0,0);o.position.copy(aa.clone().add(bb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),bb.clone().sub(aa).normalize());return o}
function quad(p,q,r,s,m){
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([...p,...q,...r,...p,...r,...s],3));g.computeVertexNormals();return mesh(g,m,0,0,0)
}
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

const deckGlass=new T3.MeshPhongMaterial({color:0x9fdaed,transparent:true,opacity:.25,side:T3.DoubleSide,shininess:95,specular:0xdaeff6,depthWrite:false});
