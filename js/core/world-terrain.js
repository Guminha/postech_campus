'use strict';
const X0=-215,X1=565,Z0=-505,Z1=700,S=2;
const GW=(X1-X0)*S,GH=(Z1-Z0)*S;
// Survey-contour interpolation, shifted so the base of the stairs is y=0.
const land=(x,z)=>CampusZones.terrain(x,z);
const height=(x,z)=>CampusZones.first("walkHeight",x,z)??land(x,z);
const groundCv=document.createElement('canvas');groundCv.width=GW;groundCv.height=GH;
function trace(g,p){g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo((x-X0)*S,(z-Z0)*S):g.moveTo((x-X0)*S,(z-Z0)*S))}
function fillPoly(g,p,c){trace(g,p);g.closePath();g.fillStyle=c;g.fill()}
function strokePath(g,p,w,c){trace(g,p);g.lineWidth=w*S;g.lineCap=g.lineJoin='round';g.strokeStyle=c;g.stroke()}
(function paint(){
 const g=groundCv.getContext('2d',{willReadFrequently:true});g.fillStyle='#88a773';g.fillRect(0,0,GW,GH);
 let seed=16;const r=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<16000;i++){g.fillStyle=r()<.5?'#85a36f':'#8eac79';g.fillRect(r()*GW,r()*GH,3+r()*10,3+r()*10)}
 for(const a of DATA.areas)fillPoly(g,a.pts,a.id==='136186983'?'#42665b':({green:'#7d9f68',pitch:'#5d9261',parking:'#9caaa8',water:'#76b6cf'})[a.kind]);
 for(const a of DATA.areas.filter(a=>a.kind==='pitch')){
  trace(g,a.pts);g.closePath();g.lineWidth=2;g.strokeStyle='#f4f4db';g.stroke();
  const c=avg(a.pts),p=a.pts;strokePath(g,[[c[0]-8,c[1]],[c[0]+8,c[1]]],.25,'#eef1d9');
 }
 for(const a of DATA.roads.filter(r=>!['footway','path','steps','cycleway'].includes(r.kind))) {strokePath(g,a.pts,a.w+1.4,'#d5d2c3');strokePath(g,a.pts,a.w,'#838b8b');if(a.w>=9){g.setLineDash([9*S,7*S]);strokePath(g,a.pts,.18,'#e4deba');g.setLineDash([])}}
 for(const a of DATA.roads.filter(r=>['footway','path','steps','cycleway'].includes(r.kind)))strokePath(g,a.pts,a.w,'#d4cbb7');
 CampusZones.run("groundBeforeBuildings",g);
 for(const b of DATA.buildings)fillPoly(g,b.pts,'#b8b5ad');
 CampusZones.run("groundAfterBuildings",g);
 // central plaza and the square below the new stairs
 for(const [c,r] of [[FOUNTAIN,12],[PARK,4]]){g.fillStyle='#d1c9b6';g.beginPath();g.arc((c[0]-X0)*S,(c[1]-Z0)*S,r*S,0,Math.PI*2);g.fill()}
})();
(function terrain(){
 const geo=new T3.PlaneGeometry(X1-X0,Z1-Z0,TERRAIN.nx-1,TERRAIN.nz-1);geo.rotateX(-Math.PI/2);geo.translate((X0+X1)/2,0,(Z0+Z1)/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=CampusZones.terrain(x,z,true);y=CampusZones.first("terrainCut",x,z,y)??y;p.setY(i,y)}geo.computeVertexNormals();
 const t=new T3.CanvasTexture(groundCv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;mesh(geo,new T3.MeshLambertMaterial({map:t}),0,0,0);
})();
// A survey-derived 2km × 2km backdrop, smoothly joined to the playable map.
// The original movement boundary stays unchanged; the surrounding hills are scenery.
(function outskirts(){
 const d=OUTER_TERRAIN,loX=d.x0,hiX=d.x0+d.step*(d.nx-1),loZ=d.z0,hiZ=d.z0+d.step*(d.nz-1);
 const patches=[[loX,hiX,loZ,Z0,2.5,10],[loX,hiX,Z1,hiZ,2.5,10],
                [loX,X0,Z0,Z1,10,2.5],[X1,hiX,Z0,Z1,10,2.5]];
 const material=new T3.MeshLambertMaterial({color:0x88a773});
 for(const [ax,bx,az,bz,sx,sz] of patches){
  const geo=new T3.PlaneGeometry(bx-ax,bz-az,Math.ceil((bx-ax)/sx),Math.ceil((bz-az)/sz));
  geo.rotateX(-Math.PI/2);geo.translate((ax+bx)/2,0,(az+bz)/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,outskirtsElevation(p.getX(i),p.getZ(i)));
  geo.computeVertexNormals();mesh(geo,material,0,0,0);
 }
})();
