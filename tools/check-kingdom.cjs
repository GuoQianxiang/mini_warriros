const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.argv[2]||'playwright');
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const key='mw245-prototype-v3';
async function main(){
 const browser=await chromium.launch({executablePath:process.argv[3],headless:true,args:['--disable-sync','--disable-background-networking']});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true});
  const page=await ctx.newPage();page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
  const click=s=>page.locator(s).click(),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  async function shot(n){await page.locator('#toast.show').waitFor({state:'hidden'});await page.screenshot({animations:'disabled',path:path.join(root,'verification',n+'.png')})}
  const close=()=>click('#kingdomModal .close-button');
  await page.goto(url);await page.click('#startJourney');await page.locator('#entryPortal').waitFor({state:'hidden'});await click('#authSwitch');await page.fill('#account','地图验收');await page.fill('#password','offline245');await click('#authSubmit');if(await page.locator('#guideSkip').isVisible())await page.click('#guideSkip');
  const original=await read();await click('[data-map-action="market"]');await click('[data-buy="hero-58"]');
  let state=await read();
  assert.equal(state.gems,original.gems-1800);assert.equal(state.owned.filter(x=>x==='hero-58').length,1);
  assert(await page.locator('[data-buy="hero-58"]').isDisabled());assert(!state.offers.some(v=>v.id==='hero-58'));
  await click('[data-market-group="物资"]');await click('[data-buy="soldierTokens"]');
  await click('[data-buy="skillBooks"]');state=await read();assert.equal(state.soldierTokens,original.soldierTokens+30);assert.equal(state.skillBooks,original.skillBooks+3);
  await click('[data-market-group="装备"]');await click('[data-buy="sword-2"]');
  assert.equal((await read()).equipment['sword-2'],original.equipment['sword-2']+1);await shot('kingdom-market');await close();
  await click('.arena-site');await click('#exportArmy');const code=await page.locator('#armyCode').inputValue();await close();
  // Exchange a second player's genuine exported lineup in an independent browser save.
  const other=await browser.newContext();const friend=await other.newPage();await friend.goto(url);
  await friend.click('#authSwitch');await friend.fill('#account','友军');await friend.fill('#password','friend245');await friend.click('#authSubmit');
  await friend.click('[data-map-action="market"]');await friend.click('[data-buy="hero-58"]');await friend.click('#kingdomModal .close-button');
  await friend.click('[data-screen="formationView"]');await friend.click('[data-bench-hero="hero-58"]');await friend.click('#formationSlots [data-slot="19"]');await friend.click('#saveFormation');
  await friend.click('.arena-site');await friend.click('#exportArmy');const rival=await friend.locator('#armyCode').inputValue();assert.notEqual(rival,code);await other.close();
  await click('#importArmy');await page.fill('#armyCode','MW1.invalid');await click('#codeAction');assert((await page.locator('#codeMessage').innerText()).includes('无效'));
  await page.fill('#armyCode',rival);await click('#codeAction');assert((await read()).arenaArmy.some(row=>row.id==='hero-58'));
  await click('#duelNow');assert.equal(await page.locator('#enemySlots [data-enemy-slot="19"]').count(),1);
  const energy=(await read()).energy;await click('#formationFight');assert.equal((await read()).energy,energy);await click('#retreat');await shot('kingdom-arena');await click('#arenaView [data-home]');
  await click('.gate-site');assert.equal(await page.locator('[data-voyage]:enabled').count(),1);await shot('kingdom-voyage');
  await click('[data-voyage="voyage-1"]');await click('[data-fight="voyage-1"]');await click('#formationFight');assert.equal((await read()).energy,energy-6);await click('#retreat');
  assert.equal(await page.locator('#voyageView.active').count(),1);await click('#voyageView [data-home]');
  // A progressed fixture exercises castle alignment, every commissioned site and the rarest skill descriptions.
  await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.campaignUnlocked=24;s.stageWins=7;s.level=120;
   s.campaignWins=Object.fromEntries(Array.from({length:23},(_,i)=>['main-'+(i+1),{stars:3}]));
   for(const id of ['hero-07','hero-15','hero-16','hero-22']){if(!s.owned.includes(id))s.owned.push(id)}
   localStorage.setItem(k,JSON.stringify(s))},key);await page.reload();
  assert.equal(await page.locator('.campaign-node.boss').count(),9);assert.equal(await page.locator('.trail').count(),23);
  assert.equal(await page.locator('.special-node img').count(),6);await shot('kingdom-atlas');
  await click('#openRail');await click('[data-map-action="awards"]');const pre=await read();await click('[data-claim="fort"]');const post=await read();
  assert.equal(post.gems-pre.gems,80);assert.equal(post.gold-pre.gold,45000);assert(await page.locator('[data-claim="fort"]').isDisabled());await close();await click('#openRail');
  await page.locator('[data-campaign="main-3"]').hover();await page.mouse.wheel(0,-1000);await page.mouse.wheel(0,-1000);await page.mouse.wheel(0,-1000);await page.mouse.wheel(0,-1000);
  await page.waitForFunction(()=>Number(document.querySelector('#mapViewport').dataset.zoom)>=399);
  await page.locator('#atlasTiles img').evaluateAll(rows=>Promise.all(rows.map(im=>im.decode())));assert(await page.locator('#atlasTiles img').count()<32);await shot('kingdom-hd');
  await click('[data-campaign="main-3"]');assert((await page.locator('#stageCards').innerText()).includes('困难'));await click('[data-close="stageModal"]');
  await click('[data-screen="barracksView"]');await click('[data-owned-hero="hero-58"]');
  for(const size of [{width:844,height:390},{width:667,height:320},{width:1160,height:740},{width:390,height:844}]){
   await page.setViewportSize(size);
   for(const tab of ['troop','skill','gear','training','skin']){
    await click('[data-barracks-tab="'+tab+'"]');
    for(const box of ['#heroShowcase','#ownedHeroList','#heroDetails']){
     const data=await page.locator(box).evaluate(el=>{const r=el.getBoundingClientRect();return {scroll:el.scrollHeight-el.clientHeight,overflow:getComputedStyle(el).overflowY,bounds:[r.top,r.bottom],escaped:[...el.querySelectorAll('button:not([hidden])')].filter(b=>{const a=b.getBoundingClientRect();return a.height>0&&(a.bottom>r.bottom+2||a.top<r.top-2)}).map(b=>b.textContent)}});
     assert((data.scroll<=3||(box==='#ownedHeroList'&&data.overflow==='visible'))&&data.escaped.length===0,JSON.stringify({size,tab,box,data}));
    }
    if(tab==='skill'){await click('[data-show-skill]');await close()}
    if(tab==='gear'){await click('[data-gear-slot="weapon"]');await click('[data-page-kind="gear"][data-delta="1"]');await close();await click('[data-gear-pane="relic"]');await click('[data-relic-leaf]');await click('[data-effect-page="1"]');await close();await click('[data-gear-pane="equipment"]')}
    if(size.width===844&&['troop','skill','gear'].includes(tab))await shot('kingdom-barracks-'+tab);
   }
  }
  assert.deepEqual(errors,[]);console.log('Passed Windows file launch, two-player lineup exchange, duel and voyage deployment, shop, claims, 4x local tiles, and barracks with no scroll across four viewports.');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
