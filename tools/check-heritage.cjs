const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.argv[2]||'playwright');
const root=path.resolve(__dirname,'..'),key='mw245-prototype-v3';
(async()=>{
 const b=await chromium.launch({executablePath:process.argv[3],headless:true,args:['--disable-sync','--disable-background-networking']});
 try{
  const c=await b.newContext({viewport:{width:844,height:390}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
  await p.addInitScript(()=>{let value;Object.defineProperty(window,'MW_RENDERER',{get:()=>value,set:v=>{value=v;const R=v.Renderer;v.Renderer=class extends R{constructor(...a){super(...a);window.inspectedRenderer=this;window.inspectedBattle=a[1]}}}})});
  const click=s=>p.locator(s).click(),read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),snap=n=>p.screenshot({path:path.join(root,'verification/heritage-'+n+'.png')});
  await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});await click('#authSwitch');await p.fill('#account','复古验收');await p.fill('#password','test245');await click('#authSubmit');if(await p.locator('#guideSkip').isVisible())await p.click('#guideSkip');
  assert(!await p.locator('#lordExperience').isVisible());await click('#lordMedal');assert(await p.locator('#lordExperience').isVisible());await click('#lordMedal');assert(!await p.locator('#lordExperience').isVisible());
  await click('[data-screen="tavernView"]');let before=await read();await click('[data-buy-gold="super"]');await snap('purchase');await click('[data-confirm-gold="super"]');let after=await read();assert.equal(after.gold,before.gold+240);assert.equal(after.gems,before.gems-20);assert.equal(after.refreshCredits.super,1);
  await p.reload();await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});await click('[data-screen="tavernView"]');assert((await p.locator('[data-refresh="super"]').innerText()).includes('赠送'));await click('[data-refresh="super"]');assert.equal((await read()).gems,after.gems);assert.equal((await read()).refreshCredits.super,0);
  for(let i=0;i<5;i++)await click('[data-refresh="normal"]');assert(await p.locator('[data-refresh="normal"]').isDisabled());assert((await p.locator('#normalCount').innerText()).includes(':'));
  await snap('cooldown');await click('#tavernView .home-button');
  await click('[data-campaign="main-1"]');await click('[data-fight="main-1"]');await click('#formationFight');assert(await p.locator('#battleOpening').isVisible());
  const rect=await p.locator('#battleCanvas').boundingBox();assert(rect.x===0&&rect.y===0&&rect.width===844&&rect.height===390);
  assert.equal(await p.locator('#battleLog').count(),0);await p.waitForTimeout(2300);await click('#battlePause');
  const paused=await p.evaluate(()=>inspectedBattle.time);await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>inspectedBattle.time),paused);await click('#battlePause');
  await p.evaluate(()=>inspectedBattle.finish('enemy'));await p.waitForFunction(()=>inspectedRenderer.reform?.length>0);assert(!await p.locator('#battleResult').isVisible());await snap('reform');
  await p.locator('#battleContinue').waitFor({state:'visible'});assert(!await p.locator('#battleStats').isVisible());await snap('defeat');
  await click('#openBattleStats');await snap('statistics');await click('#resultStats [data-report-metric="heroHealing"]');await click('#resultStats [data-report-team="enemy"]');await click('[data-close="battleStats"]');await click('#battleAgain');
  assert(await p.locator('#formationFight').isVisible());await click('#formationFight');await p.waitForTimeout(2300);await p.evaluate(()=>inspectedBattle.finish('ally'));await p.locator('#battleContinue').waitFor({state:'visible'});await snap('victory');
  await click('#battleContinue');assert.equal(await p.locator('#mapNodes .campaign-node').count(),2);
  for(const s of ['.home-button','.close-button'])assert(await p.locator(s).evaluateAll(rows=>rows.every(e=>getComputedStyle(e).backgroundImage.includes('reference-ui/close.png'))));
  assert.deepEqual(errors,[]);console.log('PASS XP disclosure, purchase/reload/gift refresh, cooldown UI, fullscreen canvas, opening/pause/reform, defeat/retry/victory, statistics, shared close art');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
