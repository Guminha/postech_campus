'use strict';
// 미니맵, 전체 지도, 스탬프 마커 및 길 안내

/* ===== 7b. Campus minimap and full map (north-up) ===== */
const mx=x=>(x-X0)*S,mz=z=>(z-Z0)*S;
const mapCv=document.createElement('canvas');mapCv.width=GW;mapCv.height=GH;
{const g=mapCv.getContext('2d');g.fillStyle='#dce5d1';g.fillRect(0,0,GW,GH);
 for(const a of DATA.areas)fillPoly(g,a.pts,({green:'#b4cda4',pitch:'#91b38f',parking:'#d1d6d6',water:'#8fc9da'})[a.kind]);
 for(const r of DATA.roads)strokePath(g,r.pts,r.w+1.6,'#b8c0b8');
 for(const r of DATA.roads)strokePath(g,r.pts,r.w,['footway','path','steps','cycleway'].includes(r.kind)?'#f3eee1':'#f7f7f2');
 strokePath(g,[stPoint(ST_LEN+4,0),stPoint(ST_LEN+8,-10),STORM],3.5,'#f3eee1');
 // The stair promenade and the Mueunjae round court use the same world coordinates as the walkable model.
 const points=[];for(let a=.5;a<=237;a+=1.5)points.push(engPoint(a,engMid(a)-engWidth(a)));
 for(let a=237;a>=.5;a-=1.5)points.push(engPoint(a,engMid(a)+engWidth(a)));
 fillPoly(g,points,'#e8dfd1');
 for(const f of ENG_FLIGHTS)for(let j=0;j<f.n;j++){const a=f.s+(f.e-f.s)*j/f.n;strokePath(g,[engPoint(a,engMid(a)-engWidth(a)),engPoint(a,engMid(a)+engWidth(a))],.13,'#a8a49d')}
 {const [x,z]=engPoint(...ENG_PLAZA);g.fillStyle='#e6d5b9';g.beginPath();g.arc(mx(x),mz(z),16.1*S,0,Math.PI*2);g.fill();g.strokeStyle='#a7a6a0';g.lineWidth=1.5*S;g.beginPath();g.arc(mx(x),mz(z),13*S,0,Math.PI*2);g.stroke();g.fillStyle='#575d51';g.beginPath();g.arc(mx(x),mz(z),2*S,0,Math.PI*2);g.fill()}
 for(const b of DATA.buildings){fillPoly(g,b.pts,b.id==='d21'?'#d7a45c':b.source==='osm'?'#a3aab4':'#c5b5ab');trace(g,b.pts);g.closePath();g.strokeStyle='#faf8f3';g.lineWidth=1.4;g.stroke()}
 paintJigok(g,true);
 for(const seg of stairSegments){const p=stRect((seg.start+seg.end)/2,0,ST_W,seg.end-seg.start);fillPoly(g,p,seg.landing?'#f1eee5':'#ccc9bd')}
 fillPoly(g,stRect(TOWER_A,TOWER_B,SHAFT_WIDTH,SHAFT_DEPTH),'#475569');
 fillPoly(g,DECK_OUTLINE,'#8194a6');
 strokePath(g,[LIB_BRIDGE_START,LIB_BRIDGE_END],5.1,'#c9c5b7');
}
const mini=$('mini').getContext('2d'),roomIDs=['dorm','jigok','library','tongjip','union'];
function stampPoint(s){if(typeof s[2]==='number')return [s[2],s[3]];const d=DOORS[s[2].split(':')[1]];return [d[0],d[2]]}
function currentPoint(){return inRoom?[(backTo||DORM_OUT)[0],(backTo||DORM_OUT)[2]]:[P.x,P.z]}
function drawMarker(g,x,z,got,rad=8,num=null){g.beginPath();g.arc(mx(x),mz(z),rad,0,Math.PI*2);g.fillStyle=got?'#c8102e':'#fff';g.fill();g.lineWidth=rad*.24;g.strokeStyle=got?'#fff':'#c8102e';g.stroke();
 if(num!==null){g.fillStyle=got?'#fff':'#c8102e';g.font='800 '+rad*1.2+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(num,mx(x),mz(z)+.5)}}
function drawMini(){
 if(inRoom?.changeup){changeupMini(mini);return}
 if(inRoom?.library){libraryMini(mini);return}
 const[x,z]=currentPoint(),v=230*S;
 mini.fillStyle='#dce5d1';mini.fillRect(0,0,320,320);mini.save();mini.translate(160,160);mini.scale(320/v,320/v);mini.translate(-mx(x),-mz(z));mini.drawImage(mapCv,0,0);
 STAMPS.forEach(s=>drawMarker(mini,...stampPoint(s),S_.got[s[0]],10));
 mini.restore();mini.save();mini.translate(160,160);mini.rotate(Math.PI-heading);mini.fillStyle='#25374b';mini.strokeStyle='#fff';mini.lineWidth=3;mini.beginPath();mini.moveTo(0,-17);mini.lineTo(12,12);mini.lineTo(0,6);mini.lineTo(-12,12);mini.closePath();mini.fill();mini.stroke();mini.restore();
 mini.fillStyle='#25374b';mini.font='800 21px system-ui';mini.textAlign='center';mini.fillText('N',160,25);
}
function nearestGoal(){const p=currentPoint();return STAMPS.filter(s=>!S_.got[s[0]]).map(s=>{const q=stampPoint(s);return {s,q,d:Math.hypot(q[0]-p[0],q[1]-p[1])}}).sort((a,b)=>a.d-b.d)[0]}
function updateGuide(){if(inRoom?.changeup){$('guide').textContent='2F 정문 · B1 도서관 연결 · E 승강기';return}if(inRoom?.library){$('guide').textContent='1층 정문 · 5층 연결 보행교 · E 승강기';return}const n=nearestGoal();if(!n){$('guide').textContent='스탬프 완료 · 노벨동산으로!';return}const [x,z]=currentPoint(),dx=n.q[0]-x,dz=n.q[1]-z,direction=['북','북동','동','남동','남','남서','서','북서'][Math.round((Math.atan2(dx,-dz)+Math.PI*2)/(Math.PI/4))%8];$('guide').textContent='다음 명소  '+n.s[1]+' · '+Math.round(n.d)+'m '+direction}
function openMap(){
 if(mode!=='play')return;mode='panel';for(const k in keys)keys[k]=0;
 $('sheet').innerHTML='<div class="map-head"><div><b>캠퍼스 지도</b><small>빨간 마커는 방문 완료 · 방문한 명소로 이동 가능</small></div><button id="close">닫기</button></div><div class="cols"><div><div class="map-controls"><button id="zoomOut" aria-label="지도 축소">−</button><button id="zoomFit">전체</button><button id="zoomIn" aria-label="지도 확대">＋</button></div><div class="mapframe" id="mapframe"><canvas id="big" width="'+GW+'" height="'+GH+'"></canvas></div></div><ul id="stamps"></ul></div><div class="map-credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a> · 갈색 건물은 제공된 지도에서 추정한 윤곽</div>';
 const g=$('big').getContext('2d');g.drawImage(mapCv,0,0);
 g.font='700 20px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeStyle='#fff';g.fillStyle='#263747';
 for(const b of DATA.buildings.filter(b=>b.name&&!['dormitory','apartments'].includes(b.kind)&&!/^\d+$/.test(b.name))){const[x,z]=avg(b.pts),n=b.name.replace('포항산업과학연구원 ','RIST ');g.strokeText(n,mx(x),mz(z)-18);g.fillText(n,mx(x),mz(z)-18)}
 for(const [n,p] of [['21동 RC',avg(B('d21').pts)],['78계단',ST_BOTTOM],['폭풍의 언덕',STORM],['지곡연못',POND],['노벨동산',PARK],['중앙광장',engPoint(...ENG_PLAZA)]]){g.strokeText(n,mx(p[0]),mz(p[1])-20);g.fillText(n,mx(p[0]),mz(p[1])-20)}
 STAMPS.forEach((s,i)=>drawMarker(g,...stampPoint(s),S_.got[s[0]],18,i+1));
 const [x,z]=currentPoint();g.fillStyle='#1d3448';g.beginPath();g.arc(mx(x),mz(z),13,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=4;g.stroke();
 g.fillStyle='#25374b';g.font='800 30px system-ui';g.fillText('▲ N',GW-64,42);
 STAMPS.forEach((s,i)=>{const[id,name]=s,got=S_.got[id],li=document.createElement('li'),b=document.createElement('button');b.textContent=(got?'✓ ':'○ ')+(i+1)+'. '+name;if(got)b.className='got';
  if(!got){b.title='방문 후 빠른 이동 가능';b.disabled=true}
  b.onclick=()=>{closePanel();if(id==='tower')warp(TOWER_DECK[0],TOWER_Y,TOWER_DECK[1],LIFT_HEADING,()=>inRoom=null);else if(typeof s[2]==='string'){const room=s[2].split(':')[1];enter(room,DOORS[room])}else{const [x,z]=stampPoint(s);let dest=id==='fountain'?[x,z+7]:id==='pedestal'?[x,z+2.6]:id==='statue'?[x,z+3]:[x,z];warp(dest[0],height(...dest),dest[1],Math.PI,()=>inRoom=null)}};
  li.append(b);$('stamps').append(li)});
 $('panel').hidden=false;$('close').onclick=closePanel;$('close').focus({preventScroll:true});
 const frame=$('mapframe'),cvMap=$('big');let zoomLevel=1;
 const resizeMap=(z,focus=false)=>{zoomLevel=clamp(z,1,5);const w=Math.min(frame.clientWidth,frame.clientHeight*GW/GH)*zoomLevel;cvMap.style.width=w+'px';cvMap.style.height=(w*GH/GW)+'px';if(focus){frame.scrollLeft=(mx(x)/GW)*w-frame.clientWidth/2;frame.scrollTop=(mz(z)/GH)*(w*GH/GW)-frame.clientHeight/2}};
 $('zoomOut').onclick=()=>resizeMap(zoomLevel/1.45,true);$('zoomIn').onclick=()=>resizeMap(zoomLevel*1.45,true);$('zoomFit').onclick=()=>resizeMap(1);
 resizeMap(1);
 
}
function closePanel(){$('panel').hidden=true;mode='play';cv.focus({preventScroll:true})}
