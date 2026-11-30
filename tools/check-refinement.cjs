const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require(process.argv[2]||'playwright');
(async()=>{const root=path.resolve(__dirname,'..'),b=await chromium.launch({executablePath:process.argv[3],headless:true});
const errors=[];try{
 const c=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const A=window.Audio;window.reviewAudio=[];window.Audio=function(...a){const el=new A(...a);window.reviewAudio.push(el);return el}});
 await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
 await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});await p.click('#authSwitch');await p.fill('#account','手机排版验收');await p.fill('#password','local245');await p.click('#authSubmit');if(await p.locator('#guideSkip').isVisible())await p.click('#guideSkip');
 await p.evaluate(()=>{const k='mw245-prototype-v3',s=JSON.parse(localStorage.getItem(k));s.level=120;s.campaignUnlocked=12;for(let i=1;i<=22;i++){const id='hero-'+String(i).padStart(2,'0');s.owned.push(id);s.heroProgress[id]={...window.MW_PROGRESSION.fresh(),level:120,soldierLevel:i===7?30:120,troopTier:i===7?1:2,soldiers:25}}s.owned=[...new Set(s.owned)];s.formation=Array.from({length:28},(_,i)=>i<22?'hero-'+String(i+1).padStart(2,'0'):null);localStorage.setItem(k,JSON.stringify(s))});await p.reload();await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});
 const shot=async name=>{await p.waitForTimeout(250);await p.screenshot({path:path.join(root,'verification/refinement-'+name+'.png')})};
 const home=async()=>{const el=p.locator('.view.active .home-button');if(await el.count())await el.click()};
 for(const size of [{width:844,height:390},{width:667,height:320},{width:390,height:844},{width:1160,height:740}]){
  await p.setViewportSize(size);await home();
  await p.click('[data-campaign="main-1"]');await shot('stage-'+size.width);
  assert.equal(await p.locator('.stage-fight img').getAttribute('src'),await p.locator('.resource-pill.energy img').getAttribute('src'));
  assert(!/金币|钻石/.test(await p.locator('#stageCards').innerText()));
  assert(await p.locator('.stage-rewards').evaluate(e=>e.clientHeight>=30),'Reward icons must not be vertically crushed');
  await p.click('[data-close="stageModal"]');await p.click('[data-screen="formationView"]');await shot('camp-'+size.width);
  if(size.width<950){const board=await p.locator('.allied-sheet').boundingBox(),command=await p.locator('.order-command').boundingBox();assert(await p.locator('#viewHeroes').evaluate(e=>!!e.closest('.formation-head')));assert(board.height>size.height*.25)}
  await home();await p.click('[data-campaign="main-1"]');await p.click('[data-fight="main-1"]');await shot('prebattle-'+size.width);
  if(size.width<950){const board=await p.locator('.allied-sheet').boundingBox(),command=await p.locator('.order-command').boundingBox();assert(command.x>=board.x+board.width-2,JSON.stringify({board,command}));}
  await p.click('#formationBack');await p.click('[data-screen="inventoryView"]');
  for(const item of ['axe','sword-1','staff']){const el=p.locator('[data-item="'+item+'"]');if(await el.count())await el.click()}
  for(const sel of ['#inventoryGrid','#inventoryDetail']){const d=await p.locator(sel).evaluate(e=>({scroll:e.scrollHeight-e.clientHeight}));assert(d.scroll<3,JSON.stringify({size,sel,d}))}
  await shot('inventory-'+size.width);await home();await p.click('[data-screen="barracksView"]');await shot('barracks-'+size.width);
 }
 await p.setViewportSize({width:844,height:390});await home();await p.click('[data-screen="tavernView"]');await shot('tavern');assert(!/金币|钻石/.test(await p.locator('#tavernView').innerText()));
 await home();await p.click('[data-campaign="fortune"]');await p.waitForTimeout(700);
 assert(await p.evaluate(()=>reviewAudio.some(a=>a.src.endsWith('/fortune.wav')&&!a.paused)));
 await p.click('[data-close="stageModal"]');await p.waitForTimeout(700);assert(await p.evaluate(()=>reviewAudio.some(a=>a.src.endsWith('/map.wav')&&!a.paused)));
 assert.deepEqual(errors,[]);console.log('PASS four viewport stage/inventory/formation layouts, shared blue stamina, icon currency and fortune/map audio routing.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
