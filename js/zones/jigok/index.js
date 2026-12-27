'use strict';
CampusZones.register('jigok',{
 order:30, interiorOrder:10, area:p=>jiZone(p.x,p.z)?{priority:40,label:"지곡회관 · 지곡연못"}:null,
 terrain:(x,z,y)=>jiLandBase(x,z,y),
 walkHeight:jiStepHeight, staircase:(x,z)=>jiStepHeight(x,z)!==null,
 exterior:b=>{if(b.id!==JI_ID)return false;const start=scene.children.length;createJigokBuilding(b);rememberStatic(start);return true},
 groundAfterBuildings:g=>paintJigok(g), mapAfterBuildings:g=>paintJigok(g,true),
 excludeTrees:jiZone, excludeDormTrees:jiZone,
 water:a=>{if(a.id!=='136186983')return false;const start=scene.children.length;createJigokLandscape();rememberStatic(start,true);flushStatic();polySolid(a.pts,JI_WATER-3,JI_WATER+1.2);return true},
 lamps:()=>{for(const p of [[77,-63],[104,-56],[52,-31],[123,-12]])if(!pointIn(...p,JI_POND))lamp(...p)},
 interior:buildJigokInteriors, frame:jigokAnimate,
 rooms:{jigok:{enter:()=>enterJigok('rear')},jigok1:{}}
});
