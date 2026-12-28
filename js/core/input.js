'use strict';
const keys={};let jumpQ=0,runToggle=false,joy=[0,0];
addEventListener('keydown',e=>{
  if(mode==='title')return;
  if(e.code==='Escape'){if(mode==='panel')closePanel();else if(mode==='talk'){$('talk').hidden=true;mode='play'}return}
  if(e.code==='KeyM'){mode==='panel'?closePanel():openMap();return}
  if(mode!=='play')return;
  if(/^(Arrow|Space)/.test(e.code))e.preventDefault();
  if(!e.repeat){if(e.code==='KeyE')interact();if(e.code==='Space')jumpQ=.15;if(e.code==='KeyQ')toggleScooter();if(e.code==='KeyT'){openTimeControl();return}}
  keys[e.code]=1});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const ptrs=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);cv.focus({preventScroll:true})});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p||mode==='title')return;
  if(ptrs.size===2){const o=[...ptrs].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);zoom=clamp(zoom*a/(b||1),3,30)}
  else{yaw-=(e.clientX-p[0])*.006;pitch=clamp(pitch+(e.clientY-p[1])*.005,-.15,1.35)}
  p[0]=e.clientX;p[1]=e.clientY});
for(const t of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(t,e=>ptrs.delete(e.pointerId));
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(1+e.deltaY*.001),3,30)},{passive:false});
{const st=$('stick'),knob=st.firstElementChild;let id=null;
 const mv=e=>{if(e.pointerId!==id)return;const r=st.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy=[x,y];knob.style.transform=`translate(${x*38}px,${y*38}px)`};
 st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',mv);
 for(const t of['pointerup','pointercancel'])st.addEventListener(t,()=>{id=null;joy=[0,0];knob.style.transform=''})}
$('jump').onpointerdown=e=>{e.preventDefault();jumpQ=.15};
$('run').onclick=()=>{runToggle=!runToggle;$('run').classList.toggle('on',runToggle)};
$('scooterBtn').onclick=()=>toggleScooter();
$('prompt').onclick=()=>interact();
$('mini').onclick=openMap;
$('clock').onclick=openTimeControl;
$('panel').addEventListener('pointerdown',e=>{if(e.target===$('panel'))closePanel()});
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'소리 켜기':'소리 끄기'};
function toggleScooter(){
  if(mode!=='play')return;
  if(onScooter){setScooterMounted(false);beep(440);return}
  if(inRoom)return toast('실내에서는 스윙을 탈 수 없어요.');
  if(CampusZones.any("staircase",P.x,P.z))return toast('계단은 걸어서!');
  if(!grounded)return toast('지면에 착지한 다음 스윙을 타세요.');
  setScooterMounted(true);beep(880);toast('SWING 탑승 · Q키로 내리기');
}
function interact(){if(mode==='play')near?.fn()}

