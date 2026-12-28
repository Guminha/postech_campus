'use strict';
// A fresh visit always begins in daylight; exploration progress still persists.
const DEFAULT_TIME=10,SECONDS_PER_GAME_HOUR=300;
const S_={got:{},T:DEFAULT_TIME,done:false,started:false};
const KEY='postech-openworld-osm-v2';
function save(){try{localStorage.setItem(KEY,JSON.stringify({got:S_.got,done:S_.done}))}catch{}}
function load(d){if(!d||typeof d!=='object')return;if(d.got)for(const s of STAMPS)if(d.got[s[0]])S_.got[s[0]]=1;S_.done=!!d.done}
const P=new T3.Vector3();let vy=0,heading=0,yaw=0,pitch=.3,zoom=7,mode='title',near=null,boost=0,onScooter=false,inRoom=null,backTo=null,muted=false,ac=null,grounded=true;
function beep(f,t=0){if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.09,s);g.gain.exponentialRampToValueAtTime(.001,s+.25);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.3)}
let toastT;function toast(t,ms=3200){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),ms)}
function talk(who,line,opts=[['알겠어']]){mode='talk';for(const k in keys)keys[k]=0;$('who').textContent=who;$('line').textContent=line;$('opts').replaceChildren(...opts.map(([n,fn])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('talk').hidden=true;mode='play';cv.focus({preventScroll:true});fn?.()};return b}));$('talk').hidden=false;$('prompt').hidden=true;$('opts').firstChild.focus({preventScroll:true})}
function quiz(){const[q,a,ans]=QUIZ[quizI++%QUIZ.length];talk('퀴즈',q,a.map((t,i)=>[t,()=>{if(i===ans){score++;beep(660);beep(990,.12);toast(`정답! 지금까지 ${score}문제 맞혔어요.`)}else{beep(180);toast(`아쉬워요. 정답은 ${a[ans]}`)}}]))}
function collect(id){if(S_.got[id])return;S_.got[id]=1;const s=STAMPS.find(s=>s[0]===id),n=Object.keys(S_.got).length;beep(523);beep(659,.1);beep(784,.2);
  toast(`🏅 ${s[1]} 스탬프! (${n}/${STAMPS.length})\n${s[5]}${n===STAMPS.length?'\n전부 모았어요! 노벨동산의 빈 좌대로 가 보세요.':''}`,5200);hud();save()}
function hud(){$('count').textContent=`🏅 스탬프 ${Object.keys(S_.got).length}/${STAMPS.length}${S_.done?' · 미래의 과학자':''}`}
function updateClock(){
  const hh=Math.floor(S_.T),mm=Math.floor((S_.T%1)*60);
  $('clock').textContent=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · 시간 변경`;
}
function openTimeControl(){
  if(mode!=='play')return;
  const choices=[['아침 09:00',9],['낮 12:00',12],['노을 18:30',18.5],['밤 22:00',22]];
  talk('캠퍼스 시간','원하는 시간대를 선택하세요. 시간은 게임 중 천천히 흐릅니다.',[
    ...choices.map(([label,t])=>[label,()=>{S_.T=t;updateClock();toast('시간을 변경했어요.')}]),
    ['취소']
  ]);
}
function sleep(t){fade(()=>{S_.T=t;toast(t<12?'좋은 아침!':t<20?'노을이 지고 있어요.':'밤이 됐어요. 창문마다 불이 켜졌네요.');save()})}
function fade(fn){$('fade').classList.add('on');mode='warp';near=null;$('prompt').hidden=true;setTimeout(()=>{fn();$('fade').classList.remove('on');mode='play';stampCheck();findNear();},260)}
let snapCam=true;
function place(x,y,z,a){P.set(x,y,z);vy=0;heading=a;yaw=a+Math.PI;const rc=x>900&&Object.values(rooms).some(r=>r.rc&&Math.abs(x-r.cx)<r.w/2+1);pitch=rc?.13:x>900?.45:.3;zoom=rc?3.0:x>900?5.5:7;snapCam=true}
function setScooterMounted(mounted){
  if(onScooter===mounted)return;
  onScooter=mounted;
  const b=$('scooterBtn');b.classList.toggle('on',mounted);b.setAttribute('aria-pressed',String(mounted));
  b.textContent=mounted?'내리기':'스윙';
  jumpQ=0;syncPlayerPose();
}
function warp(x,y,z,a,after){setScooterMounted(false);fade(()=>{place(x,y,z,a);after?.()})}
function enter(id,out){const custom=CampusZones.room(id);if(custom?.enter)return custom.enter();const R=rooms[id];backTo=out;warp(R.cx,0,R.d/2-3.6,Math.PI,()=>{inRoom=R;if(STAMPS.some(s=>s[0]===id))collect(id)})}
const DORM_OUT=DOORS.dorm;
function leave(){const custom=CampusZones.room(inRoom?.id);if(custom?.exit)return custom.exit();const o=backTo||DORM_OUT;warp(o[0],o[1],o[2],o[3],()=>inRoom=null)}
function home(){inRoom=rooms.dorm;backTo=DORM_OUT;const [x,z,a]=inRoom.spawn;place(inRoom.cx+x,0,z,a);pitch=.10;zoom=2.6}
let statue=null;
function finish(){S_.done=true;save();hud();statue??=person(0xc8102e);statue.position.set(PED.x,PED.y+1.6,PED.z);statue.visible=true;beep(523);beep(659,.15);beep(784,.3);beep(1046,.45);confettiT=6;
  talk('🎉 미래의 과학자','빈 좌대에 당신이 올라섰다. 스탬프 12개를 모두 모은 캠퍼스 탐험 완료!',[['계속 돌아다니기']])}
const confetti=[];let confettiT=0;
for(let i=0;i<140;i++){const o=box(0,-99,0,.22,.04,.16,[0xc8102e,0xf28c28,0xf0d24a,0x3b6ea5,0x2e7d5b][i%5]);o.userData={dx:Math.random()*10-5,dz:Math.random()*10-5,p:Math.random()};confetti.push(o)}


