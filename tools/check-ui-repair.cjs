const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require(process.argv[2]||'playwright');
(async()=>{const root=path.resolve(__dirname,'..'),b=await chromium.launch({executablePath:process.argv[3],headless:true});try{
 const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await c.newPage();p.setDefaultTimeout(7000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let v;Object.defineProperty(window,'MW_RENDERER',{get:()=>v,set:x=>{v=x;const R=x.Renderer;x.Renderer=class extends R{constructor(...a){super(...a);window.reviewBattle=a[1]}}}})});
 await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
 await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});await p.click('#authSwitch');await p.fill('#account','布局修复验收');await p.fill('#password','local245');await p.click('#authSubmit');if(await p.locator('#guideSkip').isVisible())await p.click('#guideSkip');
 await p.evaluate(()=>{const k='mw245-prototype-v3',s=JSON.parse(localStorage.getItem(k));s.level=160;s.equipment=Object.fromEntries(Object.keys(MW_ARMORY.catalog).map(id=>[id,1]));s.campaignUnlocked=12;for(let i=1;i<=22;i++){const id='hero-'+String(i).padStart(2,'0');s.owned.push(id);s.heroProgress[id]={...MW_PROGRESSION.fresh(),level:120,soldierLevel:120,troopTier:2,soldiers:25}}s.owned=[...new Set(s.owned)];s.formation=Array.from({length:28},(_,i)=>i<22?'hero-'+String(i+1).padStart(2,'0'):null);localStorage.setItem(k,JSON.stringify(s))});await p.reload();await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});
 const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('mw245-prototype-v3')));assert.equal(state.formation.length,28);assert.equal(state.formation.filter(Boolean).length,22);assert(state.owned.includes('hero-21')&&state.owned.includes('hero-22'));
 const cd=await c.newCDPSession(p);
 const home=async()=>{const h=p.locator('.view.active .home-button');if(await h.count())await h.click()};
 const shot=async n=>{await p.waitForTimeout(150);await p.screenshot({path:path.join(root,'verification/repair-'+n+'.png')})};
 async function assertRewards(sel){
  const d=await p.locator(sel).evaluate(e=>{const outer=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();return {inset:[r.left-outer.left,r.top-outer.top,outer.right-r.right,outer.bottom-r.bottom],scroll:e.scrollWidth>e.clientWidth,overflow:[...e.querySelectorAll('.reward-card>div')].some(c=>{const q=c.getBoundingClientRect();return q.top<r.top-1||q.bottom>r.bottom+1})}});
  assert(d.inset.every(n=>n>=10),JSON.stringify(d));assert(!d.overflow,JSON.stringify(d));assert(d.scroll);
  await p.locator(sel).evaluate(e=>e.scrollLeft=0);
  const r=await p.locator(sel).boundingBox(),x=r.x+r.width*.8,y=r.y+r.height*.5;
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
  for(let i=1;i<=6;i++){await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-r.width*.6*i/6,y,id:0}]});await p.waitForTimeout(18)}
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(220);
  assert(await p.locator(sel).evaluate(e=>e.scrollLeft>0),'Reward rail must respond to a real touch swipe');
 }
 for(const size of [{width:844,height:390},{width:667,height:320},{width:390,height:844},{width:1160,height:740}]){
  await p.setViewportSize(size);await home();await shot('map-'+size.width);
  const icons=await p.locator('.map-wallet i img').evaluateAll(a=>a.map(i=>{const r=i.getBoundingClientRect();return {w:r.width,h:r.height,loaded:i.complete&&i.naturalWidth>0}}));
  assert.equal(icons.length,3);assert(icons.every(i=>i.loaded&&Math.abs(i.w-icons[0].w)<1&&Math.abs(i.h-icons[0].h)<1&&i.w>=28),JSON.stringify(icons));
  assert(!/[×X]/.test(await p.locator('.map-wallet').innerText()));
  await p.click('[data-campaign="main-3"]');await assertRewards('.stage-rewards');await shot('stage-'+size.width);await p.click('[data-close="stageModal"]');
  await p.click('[data-screen="formationView"]');await shot('camp-'+size.width);
  assert.equal(await p.locator('#formationSlots .order-cell').count(),28);
  assert(await p.locator('#viewHeroes').evaluate(e=>!!e.closest('.formation-head')));
  const layout=await p.locator('.orders-layout').boundingBox();assert(layout.x>10&&layout.x+layout.width<size.width-5,JSON.stringify({size,layout}));assert(Math.abs(layout.x+layout.width/2-size.width/2)<5);
  await home();await p.click('[data-campaign="main-1"]');await p.click('[data-fight="main-1"]');await shot('prepare-'+size.width);
  assert.equal(await p.locator('#enemySlots .order-cell').count(),28);assert(!await p.locator('#deployHero').isVisible());assert(await p.locator('.command-banner').isVisible());
  const left=await p.locator('.allied-sheet').boundingBox(),right=await p.locator('.enemy-sheet').boundingBox();assert(left.x>8&&right.x+right.width<size.width-5);
  await p.click('#openReserves');await p.click('#hideReserves');await p.click('#formationBack');
  await p.click('[data-screen="inventoryView"]');await shot('inventory-'+size.width);
  const stats=await p.locator('#inventoryDetail .item-stats').innerText();assert(!/攻击|幸运|生命|闪避|防御/.test(stats));
  assert(await p.locator('#inventoryDetail .item-stats b').first().evaluate(e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(e).borderTopWidth==='0px'));
  await home();await p.click('[data-screen="tavernView"]');await shot('tavern-'+size.width);
  assert(await p.locator('.refresh-card').first().evaluate(e=>getComputedStyle(e).backgroundImage.includes('heritage/parchment.webp')));
 }
 await home();await p.setViewportSize({width:844,height:390});await p.click('[data-campaign="main-3"]');await p.click('[data-fight="main-3"]');await p.click('#formationFight');await p.waitForTimeout(2300);await p.evaluate(()=>reviewBattle.finish('ally'));await p.locator('#battleContinue').waitFor({state:'visible'});
 for(const size of [{width:844,height:390},{width:667,height:320},{width:390,height:844},{width:1160,height:740}]){await p.setViewportSize(size);await assertRewards('#rewardSummary');await shot('victory-'+size.width)}
 assert.deepEqual(errors,[]);console.log('PASS 4 sizes: equal PNG HUD icons, no X, separate inset rewards, 4x7 migration, centered camp/prebattle, header controls, inventory icon-values and clean tavern parchment.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

