'use strict';
CampusZones.run("beforeBuildings");
for(const b of DATA.buildings){
 if(CampusZones.any("exterior",b))continue;
 const pts=b.pts,[x,z]=avg(pts),groundMin=Math.min(...pts.map(([x,z])=>land(x,z))),base=(TERRAIN.buildingBase[b.id]??groundMin)-.15,top=base+b.h;
 // A small plinth fills any residual gap beneath buildings fitted to a sloping pad.
 if(groundMin<base-.10){
  const foundationMat=new T3.MeshLambertMaterial({color:0x9b9990,side:T3.DoubleSide});
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];
   quad([p[0],groundMin-.30,p[1]],[q[0],groundMin-.30,q[1]],[q[0],base,q[1]],[p[0],base,p[1]],foundationMat);}
  polySolid(pts,groundMin-.30,base);
 }
 if(CampusZones.any("foundedExterior",b,base,top))continue;
 const glass=['library','glass'].includes(b.kind),c=glass?0x72aeb8:b.kind==='dormitory'?0xad7659:b.kind==='pub'?0x845d3d:b.kind==='apartments'?0xd2c1ad:b.kind==='gymnasium'?0xb2bdc3:0xb87962;
 facadeMesh(pts,base,top-base,c,glass);flatPoly(pts,top+.04,glass?0x555e62:0x9a9890);polySolid(pts,base-3,top);
 if(b.name&&!/^\d+$/.test(b.name)&&!/^posville/.test(b.name))sign(b.name.replace('포항산업과학연구원 ','RIST '),x,top+2.8,z,b.kind==='dormitory'?.64:.8);
 for(const [id,bid] of Object.entries(DOORDEF))if(bid===b.id){
  const d=doorGeom[id],y=height(d.x,d.z),o=box(d.mx+d.dx*.14,y+1.5,d.mz+d.dz*.14,3,3,.2,0x24383f);o.rotation.y=Math.atan2(d.dx,d.dz);
  const canopy=box(d.mx+d.dx*1.3,y+3.2,d.mz+d.dz*1.3,4.1,.24,2.6,0xb51b32);canopy.rotation.y=o.rotation.y;
  DOORS[id]=[d.x,y,d.z,Math.atan2(d.dx,d.dz)];spot(d.x,y,d.z,4,b.name+' 들어가기',()=>enter(id,DOORS[id]));
 }
 if(b.id==='union'){const e=doorGeom.union;const y=top;box(x,y+4,z,5,8,5,0xa75642);mesh(new T3.ConeGeometry(4.3,3,4),0x535e62,x,y+9,z).rotation.y=Math.PI/4;const face=canvasTex(128,128,g=>{g.fillStyle='#eee';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=6;g.beginPath();g.moveTo(64,22);g.lineTo(64,64);g.lineTo(90,80);g.stroke()});mesh(new T3.PlaneGeometry(3.7,3.7),new T3.MeshBasicMaterial({map:face,transparent:true}),x,y+5.5,z+2.51)}
}
CampusZones.run("afterBuildings");
