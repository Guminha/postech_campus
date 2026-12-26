'use strict';
// Height grids shared by the visible mesh and collision, stored as signed
// 16-bit five-centimetre increments (storage precision, not survey accuracy).
function decodeTerrain(d){
  const binary=atob(d.heights);
  if(binary.length!==d.nx*d.nz*2)throw new Error('Invalid terrain grid');
  const heights=new Int16Array(d.nx*d.nz);
  for(let i=0;i<heights.length;i++)heights[i]=binary.charCodeAt(i*2)|(binary.charCodeAt(i*2+1)<<8);
  return {...d,heights,scale:TERRAIN_DATA.scale};
}
const TERRAIN=decodeTerrain(TERRAIN_DATA),OUTER_TERRAIN=decodeTerrain(TERRAIN_DATA.outer);
function sampleTerrain(grid,x,z){
  const {x0,z0,step,nx,nz,scale,heights}=grid;
  const u=Math.max(0,Math.min(nx-1,(x-x0)/step)),v=Math.max(0,Math.min(nz-1,(z-z0)/step));
  const i=Math.min(nx-2,Math.floor(u)),j=Math.min(nz-2,Math.floor(v));
  const a=u-i,b=v-j,k=j*nx+i;
  const h00=heights[k],h10=heights[k+1],h01=heights[k+nx],h11=heights[k+nx+1];
  // Match PlaneGeometry's shared diagonal, avoiding player/mesh mismatches on slopes.
  return scale*(a+b<=1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b));
}
const terrainElevation=(x,z)=>sampleTerrain(TERRAIN,x,z);
function outskirtsElevation(x,z){
  const d=TERRAIN,x1=d.x0+d.step*(d.nx-1),z1=d.z0+d.step*(d.nz-1);
  const cx=Math.max(d.x0,Math.min(x1,x)),cz=Math.max(d.z0,Math.min(z1,z));
  const distance=Math.hypot(cx-x,cz-z),t=Math.min(1,distance/45),w=t*t*(3-2*t);
  const edgeAdjustment=terrainElevation(cx,cz)-sampleTerrain(OUTER_TERRAIN,cx,cz);
  return sampleTerrain(OUTER_TERRAIN,x,z)+(1-w)*edgeAdjustment;
}
