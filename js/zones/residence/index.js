'use strict';
CampusZones.register('residence',{
 order:40, interiorOrder:0,
 area:p=>RC_TERRACE&&Math.abs(p.y-RC_TERRACE.y)<1.7&&pointIn(p.x,p.z,RC_TERRACE.pts)?{priority:0,label:"RC · 11층 테라스"}:null,
 foundedExterior:(b,base,top)=>{if(b.id==='d21'){createRCExterior(b,base);return true}
 if(b.kind==='dormitory'||b.name.startsWith('대학원생 아파트')){decorateOtherDorm(b,base,top);return true}return false},
 groundAfterBuildings:g=>{const d=doorGeom.dorm;strokePath(g,[[d.mx,d.mz],[d.x,d.z],[d.x+d.dx*5,d.dz*5+d.z]],3.0,'#d8d4c9')},
 interior:buildRCInteriors
});
