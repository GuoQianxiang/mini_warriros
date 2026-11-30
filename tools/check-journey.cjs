const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require(process.argv[2]||'playwright');
(async()=>{const root=path.resolve(__dirname,'..'),b=await chromium.launch({executablePath:process.argv[3],headless:true});try{
 const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.setDefaultTimeout(8000);const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
 await p.addInitScript(()=>{let v;Object.defineProperty(window,'MW_RENDERER',{get:()=>v,set:x=>{v=x;const R=x.Renderer;x.Renderer=class extends R{constructor(...a){super(...a);window.reviewBattle=a[1];window.reviewRenderer=this}}}})});
 const click=async selector=>{await p.click(selector);if(await p.locator('#lootModal').isVisible())await p.locator('#lootModal .wood-button').click()};
 const shot=async name=>p.screenshot({path:path.join(root,'verification','journey-'+name+'.png')});
 const enter=async()=>{await click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'})};
 await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
 await shot('poster');assert(await p.locator('.app-shell').evaluate(e=>e.inert));await click('#startJourney');await shot('loading');await p.locator('#entryPortal').waitFor({state:'hidden'});
 await click('#authSwitch');await p.fill('#account','新手验收');await p.fill('#password','local245');await click('#authSubmit');
 await shot('guide');assert(await p.locator('#journeyGuide').isVisible());
 for(let i=0;i<4;i++)await click('#guideNext');
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(localStorage.getItem('mw245-active-save')||'mw245-prototype-v3')));
 let s=await read();assert.equal(s.gold,600);assert.equal(s.gems,35);assert.equal(s.owned.length,3);assert.equal(s.formation.length,28);assert.equal(s.formation.filter(Boolean).length,3);
 await click('[data-close="stageModal"]');await click('#openRail');await click('[data-journey-menu="daily"]');await shot('daily');await click('[data-daily-claim]');assert.equal((await read()).gold,700);assert(await p.locator('[data-daily-claim]').isDisabled());
 await click('[data-journey="month"]');await click('[data-pack="month"]');await shot('payment');await click('[data-confirm-pack]');assert.equal((await read()).gems,156);await click('[data-month-claim]');assert.equal((await read()).gems,166);
 await click('[data-close="kingdomModal"]');await click('[data-shop="gems"]');await click('[data-pack="gems-small"]');await click('[data-journey="gems"]');assert.equal((await read()).gems,166);await click('[data-pack="gems-small"]');await click('[data-confirm-pack]');assert.equal((await read()).gems,226);
 await click('[data-journey="saves"]');await click('[data-new-journey]');await click('[data-confirm-new]');assert.equal((await read()).gold,600);assert.equal((await read()).gems,35);await click('#guideSkip');
 const original=await p.evaluate(()=>JSON.parse(localStorage.getItem('mw245-prototype-v3')));assert.equal(original.gems,226);
 await p.evaluate(()=>{const key=localStorage.getItem('mw245-active-save'),s=JSON.parse(localStorage.getItem(key));s.heroProgress['common-03'].level=5;s.heroProgress['common-04'].level=3;s.journey.tutorial=99;localStorage.setItem(key,JSON.stringify(s))});await p.reload();await enter();
 await click('[data-screen="barracksView"]');assert.deepEqual(await p.locator('[data-owned-hero]').evaluateAll(a=>a.map(e=>e.dataset.ownedHero)),['common-03','common-04','common-01']);await shot('barracks');
 for(const size of [{width:844,height:390},{width:667,height:320},{width:390,height:844},{width:1160,height:740}]){
  await p.setViewportSize(size);await p.locator('.view.active [data-home]').click();await click('[data-screen="formationView"]');assert.equal(await p.locator('#formationSlots .order-cell').count(),28);await shot('formation-'+size.width);
  const layout=await p.locator('.orders-layout').boundingBox();assert(layout.x>=8&&layout.x+layout.width<=size.width-5,JSON.stringify(layout));assert(layout.y+layout.height<=size.height,JSON.stringify(layout));
  await click('#formationBack');await click('[data-campaign="main-1"]');await click('[data-fight="main-1"]');assert.equal(await p.locator('#enemySlots .order-cell').count(),28);await shot('prepare-'+size.width);await click('#formationBack');await click('[data-screen="barracksView"]');
 }
 await p.locator('.view.active [data-home]').click();await p.setViewportSize({width:844,height:390});await click('[data-campaign="main-1"]');await click('[data-fight="main-1"]');await click('#formationFight');await p.waitForTimeout(3000);
 assert.equal(await p.locator('[data-morale]').count(),1);await p.evaluate(()=>{reviewRenderer.zoomAt(2);reviewBattle.paused=true});await shot('battle');
 await p.evaluate(()=>{reviewBattle.paused=false;reviewBattle.finish('ally')});await p.locator('#battleContinue').waitFor({state:'visible'});await shot('victory');
 assert.deepEqual(errors,[]);console.log('PASS entry/loading/tutorial; isolated fresh save; daily/month/recharge idempotent UI; sorted heroes; 28 positions at four sizes; gated skills; settlement');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
