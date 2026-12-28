// npm install --no-save --package-lock=false playwright; npx playwright install chromium
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1100,height:760}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 // Simulate an earlier saved night, with an existing earned stamp.
 await p.addInitScript(()=>localStorage.setItem('postech-openworld-osm-v2',JSON.stringify({T:23,got:{st78:1},done:false})));
 await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
 await p.waitForFunction(()=>window.__game,{},{timeout:60000});
 await p.waitForFunction(()=>renderer.info.render.calls>0,{},{timeout:60000});
 assert.deepEqual(errors,[]);
 await p.locator('#start').click({timeout:60000});
 await p.waitForFunction(()=>mode==='play'&&inRoom?.id==='dorm');
 await p.evaluate(()=>{renderer.render=()=>{}});
 assert.ok(await p.evaluate(()=>Math.abs(S_.T-10)<.1&&S_.got.st78===1&&SECONDS_PER_GAME_HOUR===300));
 await p.waitForFunction(()=>!scene.getObjectByName('Winter snowfall').visible);
 await p.keyboard.press('t');
 await p.getByRole('button',{name:'밤 22:00',exact:true}).click();
 await p.waitForFunction(()=>mode==='play'&&Math.abs(S_.T-22)<.1);
 await p.locator('#clock').click();
 await p.getByRole('button',{name:'낮 12:00',exact:true}).click();
 await p.waitForFunction(()=>mode==='play'&&Math.abs(S_.T-12)<.1);
 assert.match(await p.locator('#clock').innerText(),/^12:00/);
 console.log('PASS morning start, retained stamp, time controls and indoor snowfall hidden');
 await p.keyboard.press('q');
 assert.ok(await p.evaluate(()=>!onScooter&&!scooter.visible&&$('scooterBtn').getAttribute('aria-pressed')==='false'));
 // Use an open landing beside 78 stairs, then verify mounting and rolling.
 await p.evaluate(()=>{inRoom=null;const [x,z]=stPoint(-6,0);place(x,height(x,z),z,0);grounded=true;});
 await p.keyboard.press('q');
 await p.waitForFunction(()=>onScooter&&scooter.visible&&$('scooterBtn').getAttribute('aria-pressed')==='true');
 const ride=await p.evaluate(()=>{
   const initial=P.clone(),wheel=scooter.userData.wheels[0].rotation.x;
   keys.KeyW=1;for(let i=0;i<5;i++)move(.02);keys.KeyW=0;
   jumpQ=.1;move(.02);
   const board=Math.abs(me.position.y-P.y-scooter.userData.deckTop)<.001;
   return {travel:Math.hypot(P.x-initial.x,P.z-initial.z),rolling:scooter.userData.wheels[0].rotation.x!==wheel,
    grounded,standing:board&&me.userData.legs.every(l=>Math.abs(l.rotation.x)<.1)&&me.userData.arms.every(a=>a.rotation.x<-.9)};
 });
 assert.ok(ride.travel>.25&&ride.rolling&&ride.grounded&&ride.standing);
 await p.keyboard.press('q');
 assert.ok(await p.evaluate(()=>!onScooter&&!scooter.visible&&$('scooterBtn').textContent==='스윙'));
 // Auto-dismount on stairs and reject a new mount there.
 const stairSafety=await p.evaluate(()=>{
   const [a,b]=stPoint(-.2,0);place(a,height(a,b),b,0);grounded=true;toggleScooter();
   const [x,z]=stPoint(1,0);place(x,height(x,z),z,0);move(.02);
   const dismounted=!onScooter&&!scooter.visible&&$('scooterBtn').getAttribute('aria-pressed')==='false';
   toggleScooter();return dismounted&&!onScooter;
 });
 assert.ok(stairSafety);
 // Return to the usual RC start and continue the existing route checks.
 await p.evaluate(()=>{home();grounded=true;syncPlayerPose()});
 console.log('PASS SWING controls, moving wheels, standing pose, jump lock and stair auto-dismount');
 const inventory=await p.evaluate(()=>({zones:CampusZones.ids(),rooms:Object.keys(rooms),stamps:STAMPS.length,solids:solids.length,libSolids:LIB_SOLIDS.length,cgiSolids:CGI_SOLIDS.length,rc:rooms.rcLobby.cx,jigok1:rooms.jigok1.cx}));
 for(const zone of ["stairs","changeup","engineering","jigok","residence","library","tongjip"])assert.ok(inventory.zones.includes(zone));assert.ok(inventory.rooms.length>=14);assert.ok(inventory.stamps>=12);assert.notEqual(inventory.rc,inventory.jigok1);
 assert.ok(inventory.solids>1000&&inventory.libSolids>100&&inventory.cgiSolids>100);
 console.log('PASS initialization',inventory);
 const expectRoom=async(id)=>p.waitForFunction(id=>mode==='play'&&(inRoom?.id??null)===id,id,{timeout:20000});
 const interactAt=async(label)=>{
  await p.evaluate(label=>{const s=spots.find(s=>s.label===label&&(!inRoom||Math.abs(s.x-inRoom.cx)<inRoom.w/2+.3));if(!s)throw Error('Missing spot: '+label);place(s.x,s.y,s.z,0);grounded=true;findNear();interact()},label);
 };
 await interactAt('복도로 나가기');await expectRoom('rcHall');
 await interactAt('층 이동 · 승강기');await p.getByRole('button',{name:'1층 로비 · 공용시설',exact:true}).click();await expectRoom('rcLobby');
 await interactAt('소셜키친');await expectRoom('rcKitchen');await interactAt('로비로 돌아가기');await expectRoom('rcLobby');
 console.log('PASS RC transitions');
 const moveChecks=await p.evaluate(()=>{
  function go(x,z){let i=0;while(Math.hypot(x-P.x,z-P.z)>.10&&i++<4000){const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz),s=Math.min(.12,d);push(dx*s/d,dz*s/d);const g=ground(P.x,P.z,P.y);if(Math.abs(g-P.y)<=.55)P.y=g;grounded=true}return i<4000}
  mode='play';inRoom=null;grounded=true;
  let [x,z]=stPoint(.1,0);place(x,height(x,z),z,0);grounded=true;const stairs=go(...stPoint(ST_LEN-.1,0)),stairsY=P.y;
  [x,z]=engPoint(6,engMid(6));place(x,height(x,z),z,0);grounded=true;
  const engineering=[[115,engMid(115)],[133,6.5],[151,6.5],[171,engMid(171)],[230,engMid(230)]].map(([a,b])=>go(...engPoint(a,b)));
  inRoom=CGI_ROOM;let cug=[];for(let f=0;f<7;f++){
    let x=f===0?-16.5:f===1?16.5:f%2===0?-7.8:7.8,z=f<2?(f===0?12:-12):(f%2===0?10:-10),end=-z;
    place(CGI_X+x,CGI_Y[f],z+Math.sign(z)*.22,0);grounded=true;const up=go(CGI_X+x,end-Math.sign(z)*.22),y=P.y;cug.push(up&&Math.abs(y-CGI_Y[f+1])<.4);
  }
  inRoom=null;
  return {stairs,stairsY,engineering,cug};
 });
 assert.ok(moveChecks.stairs&&Math.abs(moveChecks.stairsY-11.7)<.3);
 assert.ok(moveChecks.engineering.every(Boolean));assert.ok(moveChecks.cug.every(Boolean));
 console.log('PASS exterior routes and 7 CUG stairs',moveChecks);
 // Portal to all 3 Jigok entrances and correct exit location (1F no longer overlaps RC).
 for(const key of ['arch','side','rear']){
  await p.evaluate(key=>{mode='play';inRoom=null;place(...jiOutside[key]);grounded=true;findNear();interact()},key);
  await expectRoom(key==='rear'?'jigok':'jigok1');
  if(key==='arch'){
   const y=await p.evaluate(()=>{let n=0;while(P.z>4.5&&n++<500){push(0,-.09);const g=ground(P.x,P.z,P.y);if(Math.abs(g-P.y)<.55)P.y=g;grounded=true}return P.y});
   assert.ok(Math.abs(y)<.05);
  }
  await p.evaluate(()=>leave());await expectRoom(null);
 }
 const snow=await p.evaluate(()=>{
  const f=scene.getObjectByName('Winter snowfall'),a=f.geometry.attributes.position;
  winterSnow.update(0,0,camera.position,true);
  const before=Array.from(a.array);
  winterSnow.update(.25,1,camera.position,true);
  return f.visible&&a.count===1100&&before.some((v,i)=>i%3===1&&a.array[i]<v)&&Array.from(a.array).every(Number.isFinite);
 });
 assert.ok(snow);
 console.log('PASS Jigok three portals / 1F stairs and animated outdoor snowfall');
 await p.evaluate(()=>{mode='play';inRoom=null;place(...DOORS.library);grounded=true;setScooterMounted(true);findNear();interact()});await expectRoom('library');
 assert.ok(await p.evaluate(()=>!onScooter&&!scooter.visible&&$('scooterBtn').getAttribute('aria-pressed')==='false'));
 const lib=await p.evaluate(()=>{const levels=Array.from({length:6},(_,i)=>Math.abs(ground(LIB_IN_X-17.6,-9,libFloorY(i+1))-libFloorY(i+1))<.01);return levels});
 assert.ok(lib.every(Boolean));await p.evaluate(()=>leave());await expectRoom(null);
 await p.evaluate(()=>{place(...CGI_MAIN_OUT);grounded=true;findNear();interact()});await expectRoom('changeup');
 await p.evaluate(()=>{place(CGI_X+10.25,CGI_Y[2],-20,0);grounded=true;findNear();interact()});
 await p.getByRole('button',{name:'7F · Wet Lab',exact:true}).click();
 await p.waitForFunction(()=>mode==='play'&&Math.abs(P.y-CGI_Y[7])<.1);
 await p.evaluate(()=>leave());await expectRoom(null);console.log('PASS library and ChangeUp entry, floors and elevator');
 await p.keyboard.press('m');await p.waitForFunction(()=>mode==='panel'&&!$('panel').hidden);assert.equal(await p.locator('#stamps li').count(),inventory.stamps);
 await p.keyboard.press('Escape');await p.waitForFunction(()=>mode==='play');
 const saved=await p.evaluate(()=>{collect('jigok');save();const d=JSON.parse(localStorage.getItem(KEY));return d.got.st78===1&&d.got.jigok===1&&!('T' in d)});
 assert.equal(saved,true);assert.deepEqual(errors,[]);
 console.log('PASS campus map, stamps, save; no JavaScript errors');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
