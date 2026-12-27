'use strict';
/* plaza, fountain, Nobel park and water */
const drops=[];
{const [x,z]=FOUNTAIN,y=height(x,z);
 mesh(new T3.CylinderGeometry(6,6.3,.8,48),0xd4cfc4,x,y+.4,z);mesh(new T3.CylinderGeometry(5.3,5.3,.09,48),0x74b5d0,x,y+.84,z);
 mesh(new T3.CylinderGeometry(.6,.9,2.3,16),0xd0cbc1,x,y+1.9,z);solid(x,z,11,11,y-1,y+.8);solid(x,z,1.5,1.5,y,y+3);
 for(let i=0;i<70;i++){const o=mesh(new T3.SphereGeometry(.075,5,4),new T3.MeshBasicMaterial({color:0xbfe6fa}),x,y,z);o.userData={a:i*2.4,p:i/70,y};drops.push(o)}
 sign('중앙분수대',x,y+5,z,.65)
}
const PED={x:PED_POS[0],z:PED_POS[1],y:height(...PED_POS)};
box(PED.x,PED.y+.8,PED.z,1.8,1.6,1.8,0x55595f);solid(PED.x,PED.z,1.8,1.8,PED.y-1,PED.y+1.6);sign('미래의 한국 과학자',PED.x,PED.y+4.3,PED.z,.65);
{const[x,z]=STATUE_POS,y=height(x,z);box(x,y+.7,z,2.4,1.4,2.4,0x77746e);box(x,y+2.3,z,1.1,1.8,.7,0x72614a);mesh(new T3.SphereGeometry(.45,12,10),0x72614a,x,y+3.6,z);solid(x,z,2.4,2.4,y-1,y+4);sign('설립이사장 조각상',x,y+5,z,.55)}
for(const a of DATA.areas.filter(q=>q.kind==='water')){
 if(CampusZones.any("water",a))continue;
 const h=(TERRAIN.waterLevel[a.id]??land(...avg(a.pts)))+.07;flatPoly(a.pts,h,new T3.MeshPhongMaterial({color:0x599eb8,shininess:42,specular:0x486c72,side:T3.DoubleSide}));
 polySolid(a.pts,h-3,h+1.2);
}
sign('지곡연못',POND_GOAL[0],height(...POND_GOAL)+2.2,POND_GOAL[1],.62);sign('폭풍의 언덕',STORM[0],height(...STORM)+3.5,STORM[1],.85);
sign('노벨동산',PARK[0],height(...PARK)+4.5,PARK[1],.85);
/* Ground vegetation distributed away from OSM paths and physical obstacles */
{let seed=99;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,g=groundCv.getContext('2d',{willReadFrequently:true}),pixels=g.getImageData(0,0,GW,GH).data,pos=[];
 function grass(x,z){const ix=(x-X0)*S|0,iz=(z-Z0)*S|0,i=(iz*GW+ix)*4;return pixels[i+1]>pixels[i]+18&&pixels[i+1]>pixels[i+2]+28}
 // Dense planting on the hillside visible in the construction rendering.
 for(let i=0;i<16;i++){const a=-5+i*2.6,b=-10-(i%3)*3.7,[x,z]=stPoint(a,b);if(!solids.some(o=>insideSolid(o,x,z,2))&&grass(x,z))pos.push([x,z,1.1+rnd()*.45])}
 // 생활관 사이 숲 (참고 항공사진). 건물 및 실제 보행로와 겹치지 않는 곳에 한정.
 for(let i=0;i<700&&pos.length<130;i++){const x=-173+rnd()*365,z=-388+rnd()*331;if(CampusZones.any("excludeDormTrees",x,z)||!grass(x,z)||!grass(x+1.4,z)||!grass(x-1.4,z)||!grass(x,z+1.4)||!grass(x,z-1.4))continue;if(solids.some(o=>insideSolid(o,x,z,2.7))||pos.some(p=>Math.hypot(p[0]-x,p[1]-z)<5.6)||Math.hypot(x-DOORS.dorm[0],z-DOORS.dorm[2])<8)continue;pos.push([x,z,.9+rnd()*.8])}
 for(let i=0;i<12000&&pos.length<1000;i++){
 const x=X0+6+rnd()*(X1-X0-12),z=Z0+6+rnd()*(Z1-Z0-12);
 if(!grass(x,z)||!grass(x+2,z)||!grass(x-2,z)||!grass(x,z+2)||!grass(x,z-2))continue;
 if(CampusZones.any("excludeTrees",x,z))continue;
 if(solids.some(b=>insideSolid(b,x,z,2))||Math.hypot(x-FOUNTAIN[0],z-FOUNTAIN[1])<14||Math.hypot(x-PARK[0],z-PARK[1])<12||Math.hypot(x-STORM[0],z-STORM[1])<12)continue;
 const [a,b]=stCoord(x,z);if(a>-12&&a<ST_LEN+13&&Math.abs(b)<18)continue;
 if(Object.values(DOORS).some(p=>Math.hypot(p[0]-x,p[2]-z)<8))continue;
 pos.push([x,z,.75+rnd()*.9])}
 const trunk=new T3.InstancedMesh(new T3.CylinderGeometry(.24,.34,2.5,6),mat(0x796449),pos.length),crown=new T3.InstancedMesh(new T3.IcosahedronGeometry(2.05,1),new T3.MeshLambertMaterial({color:0xffffff,flatShading:true}),pos.length),m=new T3.Object3D(),cols=[0x416e43,0x567c49,0x4c884b,0x769459];
 pos.forEach(([x,z,s],i)=>{const y=land(x,z);m.scale.set(s,s*1.1,s);m.position.set(x,y+1.25*s,z);m.updateMatrix();trunk.setMatrixAt(i,m.matrix);m.position.y=y+3.6*s;m.updateMatrix();crown.setMatrixAt(i,m.matrix);crown.setColorAt(i,new T3.Color(cols[i%4]));solid(x,z,.6,.6,y-1,y+3);crowns.push([x,y+3.6*s,z,2.4*s])});scene.add(trunk,crown)
}
const bulb=new T3.MeshBasicMaterial({color:0x999999});
function lamp(x,z){const y=height(x,z);box(x,y+2.2,z,.14,4.4,.14,0x515c60);box(x,y+4.4,z,.65,.13,.24,bulb);solid(x,z,.24,.24,y-1,y+4)}
for(const b of [-1,1])for(let i=0;i<3;i++){const [x,z]=stPoint((i+.5)*ST_LEN/3,b*(ST_W/2+1.25));lamp(x,z)}
for(const p of [FOUNTAIN,LIB,PARK]){lamp(p[0]-8,p[1]+7);lamp(p[0]+8,p[1]+7)}
CampusZones.run("lamps");
const stars=(()=>{const a=[];for(let i=0;i<500;i++){const u=Math.random()*Math.PI*2,v=Math.random()*1.3+.1;a.push(Math.cos(u)*Math.cos(v)*600,Math.sin(v)*600,Math.sin(u)*Math.cos(v)*600)}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(a,3));const p=new T3.Points(g,new T3.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false}));scene.add(p);return p})();
