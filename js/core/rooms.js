'use strict';
const rooms={};
// The virtual interior spaces must not overlap. Custom multi-floor buildings use this same check.
function registerRoom(R){
 if(rooms[R.id])throw new Error("Duplicate room ID: "+R.id);
 for(const other of Object.values(rooms)){
  if(Math.abs(R.cx-other.cx)<(R.w+other.w)/2+1&&Math.abs((R.cz??0)-(other.cz??0))<(R.d+other.d)/2+1)
   throw new Error("Room coordinate overlap: "+R.id+" / "+other.id);
 }
 rooms[R.id]=R;return R;
}
function room(id,name,i,w,d,floorC,wallC,opts={}){
  const cx=1000+i*100;
  const H=opts.ceiling||3.8,R={id,name,cx,cz:0,w,d,ceiling:H,rc:!!opts.rc};registerRoom(R);
  box(cx,-.25,0,w,.5,d,floorC);
  for(const[x,z,ww,dd]of[[cx,-d/2-.2,w,.4],[cx,d/2+.2,w,.4],[cx-w/2-.2,0,.4,d],[cx+w/2+.2,0,.4,d]]){box(x,H/2,z,ww,H,dd,wallC);solid(x,z,ww,dd,-1,6)}
  if(opts.rc){box(cx,H+.08,0,w+.15,.16,d+.15,0xe4e4df);for(const a of [-1,1]){box(cx+a*(w/2-.025),.065,0,.055,.13,d,0x696f70);box(cx,.065,a*(d/2-.025),w,.13,.055,0x696f70)}}
  if(opts.exit!==false){box(cx,1.3,d/2-.02,2.2,2.6,.1,0x5a3d2a);mesh(new T3.PlaneGeometry(1.6,.5),new T3.MeshBasicMaterial({map:canvasTex(256,80,g=>{g.fillStyle='#1f8a5b';g.fillRect(0,0,256,80);g.fillStyle='#fff';g.font='700 46px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('나가기',128,42)})}),cx,3,d/2-.1).rotation.y=Math.PI;
  spot(cx,0,d/2-1.2,1.8,'밖으로 나가기',()=>leave());}
  R.put=(x,y,z,ww,h,dd,c,hard=true)=>{box(cx+x,y+h/2,z,ww,h,dd,c);if(hard)solid(cx+x,z,ww,dd,y,y+h)};
  R.npc=(x,z,shirt,who,line,ry=0)=>{const o=person(shirt);o.position.set(cx+x,0,z);o.rotation.y=ry;npcs.push(o);spot(cx+x,0,z,2.4,who+'와 대화',()=>talk(who,line))};
  return R}

let quizI=0,score=0;
CampusZones.interiors();
