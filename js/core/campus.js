'use strict';
// 캠퍼스 좌표 변환, 명소 및 스탬프, NPC 대화, 과학 퀴즈

const avg=p=>p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length],[0,0]);
const B=id=>DATA.buildings.find(b=>b.id===id);
const center=id=>avg(B(id).pts);
// 78계단은 북쪽 기숙사에서 남쪽 교사 지역으로 올라간다.
const ST_BOTTOM=DATA.stairs[0],ST_TOP=DATA.stairs.at(-1),ST_LEN=Math.hypot(ST_TOP[0]-ST_BOTTOM[0],ST_TOP[1]-ST_BOTTOM[1]);
const U=[(ST_TOP[0]-ST_BOTTOM[0])/ST_LEN,(ST_TOP[1]-ST_BOTTOM[1])/ST_LEN],V=[-U[1],U[0]];
const stCoord=(x,z)=>[(x-ST_BOTTOM[0])*U[0]+(z-ST_BOTTOM[1])*U[1],(x-ST_BOTTOM[0])*V[0]+(z-ST_BOTTOM[1])*V[1]];
const stPoint=(a,b=0)=>[ST_BOTTOM[0]+U[0]*a+V[0]*b,ST_BOTTOM[1]+U[1]*a+V[1]*b];
const ST_W=12.4,ST_RISE=11.7,LANDING=1.2,TREAD=(ST_LEN-5*LANDING)/78;
// 올라가는 방향(U) 기준 왼쪽은 -V.
const STORM=stPoint(ST_LEN+16,-23),STAIR_GOAL=stPoint(ST_LEN+2,0);
const TOWER_OSM_CENTER=avg(DATA.tower),TOWER_A=stCoord(...TOWER_OSM_CENTER)[0];
// U: 기숙사에서 78계단 위쪽을 보는 방향. V: 그 방향에서 오른쪽.
// 아래서 보면 [검은 승강기 타워] [전망 보행교] [78계단] 순서다.
// 승강기 문은 +V를 향한다. 문에서 나오면 왼쪽(+U)은 교사 지역, 오른쪽(-U)은 전망대.
const SHAFT_WIDTH=4.6,SHAFT_DEPTH=6.2,DECK_WIDTH=4.4;
const DECK_NEAR_B=-(ST_W/2+1.15),DECK_B=DECK_NEAR_B-DECK_WIDTH/2;
const LIFT_FACE_B=DECK_NEAR_B-DECK_WIDTH,TOWER_B=LIFT_FACE_B-SHAFT_WIDTH/2,TOWER_CENTER=stPoint(TOWER_A,TOWER_B);
const TOWER_Y=ST_RISE,DECK_START=TOWER_A-8.8,DECK_END=ST_LEN+4.2;
// 전망 끝은 타워보다 기숙사 쪽으로 돌출되며, 상부 연결 통로는 수평이다.
// 각 단면은 [계단 방향 위치 a, 타워 쪽 가장자리 b, 하부 거더 깊이].
// 타워 측 끝부분만 살짝 넓어져 사진의 전망 플랫폼 형태를 만든다.
const DECK_PROFILE=[
 [DECK_START,LIFT_FACE_B-1.25,.24],
 [DECK_START+3.1,LIFT_FACE_B-1.25,.72],
 [TOWER_A-3.45,LIFT_FACE_B,1.55],
 [TOWER_A+2.9,LIFT_FACE_B,1.62],
 [TOWER_A+12,LIFT_FACE_B,1.05],
 [DECK_END,LIFT_FACE_B,.32]
];
const DECK_OUTLINE=[...DECK_PROFILE.map(([a,b])=>stPoint(a,b)),...DECK_PROFILE.slice().reverse().map(([a])=>stPoint(a,DECK_NEAR_B))];
const TOWER_DECK=stPoint(DECK_START+2.5,DECK_B);
const LIFT_EXIT_B=LIFT_FACE_B+2.3;
const LIFT_EXIT=stPoint(TOWER_A,LIFT_EXIT_B),LIFT_HEADING=Math.atan2(V[0],V[1]);
const FOUNTAIN=DATA.fountain,LIB=center('136182168'),PARK=DATA.park,POND=DATA.pond;
const pointIn=(x,z,p)=>{let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes};
function edgeDist(x,z,p){let d=Infinity;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz))}return d}
const DOORDEF={dorm:'d21',jigok:'136173360',library:'136182168',tongjip:'136242272',union:'union'};
function safeEdge(b,preferred=[0,1]){
 let best=null,score=Infinity;
 for(let i=0;i<b.pts.length;i++){const a=b.pts[i],c=b.pts[(i+1)%b.pts.length],mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<2)continue;
  let dx=-(c[1]-a[1])/l,dz=(c[0]-a[0])/l;if(pointIn(mx+dx*.8,mz+dz*.8,b.pts)){dx=-dx;dz=-dz}
  for(let off of [3,5,8]){const x=mx+dx*off,z=mz+dz*off;if(DATA.buildings.some(q=>pointIn(x,z,q.pts)||edgeDist(x,z,q.pts)<.75))continue;
   if(DATA.areas.some(q=>q.kind==='water'&&pointIn(x,z,q.pts)))continue;
   const rating=(1-dx*preferred[0]-dz*preferred[1])*8+off-l*.09;if(rating<score){score=rating;best={x,z,mx,mz,dx,dz}}
  }
 } return best||{x:avg(b.pts)[0],z:Math.max(...b.pts.map(p=>p[1]))+4,mx:avg(b.pts)[0],mz:Math.max(...b.pts.map(p=>p[1])),dx:0,dz:1}
}
const doorGeom=Object.fromEntries(Object.entries(DOORDEF).map(([id,b])=>[id,safeEdge(B(b),id==='library'||id==='dorm'?[-1,0]:[0,1])]));
const C5_OUT=safeEdge(B('397201294'),[-1,0]);
const POND_GOAL=(()=>{const p=DATA.areas.find(a=>a.id==='136186983').pts;const v=p.reduce((a,b)=>b[1]>a[1]?b:a);return [v[0],v[1]+4]})();
const CLOCK=[doorGeom.union.x,doorGeom.union.z],PED_POS=[PARK[0],PARK[1]],STATUE_POS=[PARK[0]+8,PARK[1]+4];
const STAMPS=[
 ['st78','78계단',...STAIR_GOAL,5,'기숙사 쪽에서 78계단을 모두 올라왔어요. 왼쪽이 폭풍의 언덕입니다.'],
 ['storm','폭풍의 언덕',...STORM,9,'캠퍼스 언덕에서 바람을 느껴 봐요.'],
 ['tower','해동78타워 전망대',...TOWER_DECK,3.5,'승강기에서 나와 오른쪽 전망대에서 캠퍼스를 둘러봐요.',TOWER_Y],
 ['clock','학생회관 시계탑',...CLOCK,7,'학생회관에 도착했어요.'],
 ['fountain','중앙분수대',...FOUNTAIN,9,'캠퍼스 중앙분수대입니다.'],
 ['pedestal','미래의 과학자 좌대',...PED_POS,6,'노벨동산의 미래 과학자를 위한 자리.'],
 ['statue','설립이사장 조각상',...STATUE_POS,6,'박태준 설립이사장을 기리는 조각상.'],
 ['pond','지곡연못',...POND_GOAL,9,'지곡회관 옆 연못. 잠깐 쉬어 가요.'],
 ['library','박태준학술정보관','room:library',0,0,'도서관 열람실에서 과학 퀴즈에 도전해요.'],
 ['jigok','지곡회관 식당','room:jigok',0,0,'학생식당에서 식사하고 가요.'],
 ['tongjip','통나무집','room:tongjip',0,0,'통나무집, 줄여서 통집.'],
 ['pal','C5',C5_OUT.x,C5_OUT.z,10,'C5에 도착했어요.'],
];

const TIPS=[
 ['새내기','78계단 다 세어 봤어? 진짜 78개인지 올라가면서 확인해 봐.'],
 ['선배','계단이 힘들면 옆에 해동78타워 엘리베이터를 타. 다들 그래.'],
 ['룸메이트','통집은 통나무집 줄임말이야. 체육관 가는 길에 있어.'],
 ['동아리원','폭풍의 언덕에선 우산이 살아남지 못해.'],
 ['대학원생','C5와 연구동 쪽에도 다녀와 봐.'],
 ['알리미','노벨동산 빈 좌대, 언젠가 네 흉상이 올라갈지도 몰라.'],
 ['분반 친구','시계탑 앞에서 분반 단체사진 찍자!'],
 ['조교','과제 마감은 오늘 자정입니다. 도망가지 마세요.'],
 ['산책하는 교수님','연못가를 걸으면 안 풀리던 문제가 풀리곤 하지.'],
 ['천체 덕후','제3공학관을 지나 중앙광장으로 가 보자.'],
 ['선배','올해가 개교 40주년이래. 1986년 12월에 문을 열었어.'],
 ['새내기','학교 건물들이 지하공동구로 이어져 있다는 얘기 들었어?'],
];
const QUIZ=[
 ['진공에서 빛의 속력에 가장 가까운 값은?',['약 3×10⁸ m/s','약 3×10⁶ m/s','약 340 m/s'],0],
 ['DNA에서 아데닌(A)과 짝을 이루는 염기는?',['구아닌','티민','사이토신'],1],
 ['pH가 2 작아지면 수소 이온 농도는?',['2배','20배','100배'],2],
 ['1부터 100까지의 합은?',['5000','5050','5500'],1],
 ['eˣ를 미분하면?',['eˣ','x·eˣ⁻¹','1/x'],0],
 ['원소의 종류를 결정하는 것은?',['중성자 수','양성자 수','원자 질량'],1],
 ['공기 저항이 없을 때, 무거운 공과 가벼운 공을 동시에 놓으면?',['무거운 공이 먼저','가벼운 공이 먼저','동시에 도착'],2],
 ['91을 소인수분해하면?',['소수라서 안 된다','7×13','3×31'],1],
];
