'use strict';
CampusZones.register('changeup',{
 order:10, interiorOrder:30, area:p=>cugZone(p.x,p.z)?{priority:20,label:"체인지업 그라운드"}:null, exterior:b=>{if(b.id!==CUG_ID)return false;createChangeUpGround(b);return true},
 walkHeight:cugDeck, excludeTrees:cugZone, movementAxes:(x,z)=>cugZone(x,z)?[CUG_A,CUG_B]:null,
 interior:()=>buildChangeUpInterior(),frame:()=>{CGI_GROUP.visible=!!inRoom?.changeup},
 rooms:{changeup:{enter:()=>cgiEnter(2),exit:()=>cgiExit(cgiFloor(P.y)===0?0:2),solids:()=>CGI_SOLIDS,
 ground:(x,z,y)=>cgiGround(x,z,y), mini:g=>changeupMini(g),guide:()=> '2F 정문 · B1 도서관 연결 · E 승강기',
 place:()=>inRoom.name+' · '+CGI_NAMES[cgiFloor(P.y)],multiLevel:true,
 speedLimit:(run)=>cgiStairHeight(P.x,P.z,P.y)!==null?(run?4.6:3.5):Infinity}}
});
