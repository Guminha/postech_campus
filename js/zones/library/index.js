'use strict';
CampusZones.register('library',{
 order:50, interiorOrder:20,
 exterior:b=>{if(b.kind!=='library')return false;createLibraryExterior(b);return true},
 mapAfterZoneDetails:g=>strokePath(g,[LIB_BRIDGE_START,LIB_BRIDGE_END],5.1,'#c9c5b7'),
 interior:buildLibraryInterior, frame:()=>{LIB_INTERIOR.visible=!!inRoom?.library},
 stepAllowance:nearLibraryBridge,
 rooms:{library:{enter:()=>libraryEnter(1),exit:()=>libraryExit(libWhichFloor(P.y)>=5?5:1),solids:()=>LIB_SOLIDS,
 stairHeight:libStairHeight,mini:libraryMini,guide:()=> '1층 정문 · 5층 연결 보행교 · E 승강기',
 place:()=>inRoom.name+' · '+libWhichFloor(P.y)+'층', multiLevel:true,
 railSlide:(dx,dz)=>{
    const S=LIB_SPIRAL,x=P.x-LIB_IN_X,r=Math.hypot(x,P.z),h=libStairHeight(P.x,P.z);
    if(h===null||Math.abs(P.y-h)>1.5||r<S.ri||r>S.ro-.3)return null;
    const nx=x+dx,nz=P.z+dz,nr=Math.hypot(nx,nz),s=libSpiralS(nx,nz);if(s<0||s>S.end)return null;
    const open=libSpiralLanding(s-1.8)&&libSpiralLanding(s+1.8);
    const k=clamp(nr,S.ri+.39,open?Infinity:S.ro-.39)/nr;return[LIB_IN_X+nx*k,nz*k];
 } }}
});
