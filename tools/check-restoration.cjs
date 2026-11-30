const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require(process.argv[2]||'playwright');
const root=path.resolve(__dirname,'..'),key='mw245-prototype-v3';
(async()=>{
 const b=await chromium.launch({executablePath:process.argv[3],headless:true,args:['--disable-sync','--disable-background-networking']});
 const errors=[];
 try{
 const c=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let v;Object.defineProperty(window,'MW_RENDERER',{get:()=>v,set:x=>{v=x;const R=x.Renderer;x.Renderer=class extends R{constructor(...a){super(...a);window.reviewBattle=a[1];window.reviewRenderer=this}}}})});
 await p.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
 const click=s=>p.locator(s).click(),shot=n=>p.screenshot({path:path.join(root,'verification/restoration-'+n+'.png')});
 await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});await click('#authSwitch');await p.fill('#account','原图对照');await p.fill('#password','local245');await click('#authSubmit');if(await p.locator('#guideSkip').isVisible())await p.click('#guideSkip');
 const cd=await c.newCDPSession(p),touch=(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const map=await p.locator('#mapViewport').boundingBox(),mx=map.x+map.width*.45,my=map.y+map.height*.5;
 async function drag(x,y,dx,dy,hold){await touch('touchStart',[{x,y,id:0}]);for(let i=1;i<=6;i++)await touch('touchMove',[{x:x+dx*i/6,y:y+dy*i/6,id:0}]);if(hold)await hold();await touch('touchEnd',[]);await p.waitForTimeout(450)}
 await drag(mx,my,100,55,async()=>{assert(Number(await p.locator('#mapViewport').getAttribute('data-pan-x'))>20);assert(Number(await p.locator('#mapViewport').getAttribute('data-pan-y'))>10);await shot('map-edge')});
 assert(Math.abs(Number(await p.locator('#mapViewport').getAttribute('data-pan-x')))<1);assert(Math.abs(Number(await p.locator('#mapViewport').getAttribute('data-pan-y')))<1);
 assert.equal(await p.locator('#stageModal.show').count(),0);
 const node=await p.locator('[data-campaign="main-1"]').boundingBox();
 await drag(node.x+node.width/2,node.y+node.height/2,60,-40);
 assert.equal(await p.locator('#stageModal.show').count(),0);
 await p.locator('[data-campaign="main-1"]').tap();assert(await p.locator('#stageModal').isVisible());await click('[data-close="stageModal"]');

 await touch('touchStart',[{x:mx-30,y:my,id:0},{x:mx+30,y:my,id:1}]);
 for(const d of [40,50,65])await touch('touchMove',[{x:mx-d,y:my,id:0},{x:mx+d,y:my,id:1}]);await touch('touchEnd',[]);await p.waitForTimeout(450);
 assert(Number(await p.locator('#mapViewport').getAttribute('data-zoom'))>170);
 const before=Number(await p.locator('#mapViewport').getAttribute('data-pan-x'));
 await drag(mx,my,-65,-25);assert(Number(await p.locator('#mapViewport').getAttribute('data-pan-x'))<before-20);
 await p.reload();await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});
 // A separate test save includes 22 real recruited heroes, to exercise scrollable reports and every formation row.
 await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.level=120;
 for(let i=1;i<=22;i++){const id='hero-'+String(i).padStart(2,'0');s.owned.push(id);s.heroProgress[id]={...(s.heroProgress[id]||{}),level:120,totalXP:window.MW_PROGRESSION.xpAt(120),soldierLevel:120,soldiers:25,troopTier:2,activeLv:1,relicLv:0};}
 s.owned=[...new Set(s.owned)];s.formation=Array.from({length:28},(_,i)=>i<22?'hero-'+String(i+1).padStart(2,'0'):null);
 localStorage.setItem(k,JSON.stringify(s));},key);await p.reload();await p.click('#startJourney');await p.locator('#entryPortal').waitFor({state:'hidden'});
 async function view(id){const home=p.locator('.view.active .home-button');if(await home.count())await home.click();if(id!=='mapView')await click('[data-screen="'+id+'"]')}
 for(const id of ['tavernView','inventoryView','academyView','barracksView']){
  await view(id);await shot(id+'-phone');
 }
 await click('[data-owned-hero="hero-01"]');await click('#rosterNext');
 const nextPage=await p.locator('[data-owned-hero]').evaluateAll(a=>a.map(e=>e.dataset.ownedHero));
 const oldbg=await p.locator('[data-owned-hero="'+nextPage[0]+'"]').evaluate(e=>getComputedStyle(e).backgroundImage);
 await click('[data-owned-hero="'+nextPage[1]+'"]');assert.equal(await p.locator('[data-owned-hero="'+nextPage[0]+'"]').evaluate(e=>getComputedStyle(e).backgroundImage),oldbg);
 for(const size of [{width:844,height:390},{width:667,height:320},{width:1160,height:740}]){
  await p.setViewportSize(size);for(const tab of ['troop','skill','gear']){await click('[data-barracks-tab="'+tab+'"]');await shot('barracks-'+tab+'-'+size.width)}
 }
 await p.setViewportSize({width:844,height:390});await click('[data-barracks-tab="troop"]');await click('[data-open-transfer]');await shot('troop-transfer');const transfer= p.locator('[data-transfer-to]:enabled').first();if(await transfer.count()){await transfer.click();assert(!await p.locator('#kingdomModal').isVisible())}else await click('[data-close="kingdomModal"]');
 await view('mapView');await click('[data-campaign="main-1"]');await click('[data-fight="main-1"]');await shot('council-phone');
 await click('#formationFight');await p.waitForTimeout(900);await shot('opening-phone');await p.waitForTimeout(1400);await shot('battle-phone');
 const circles=await p.locator('.morale-skill').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)}));assert(circles.every(n=>n<1));
 await p.evaluate(()=>{for(let i=0;i<300&&!reviewBattle.result;i++)reviewBattle.tick(.05);reviewBattle.finish('ally')});
 await p.locator('#battleContinue').waitFor({state:'visible'});await p.waitForTimeout(700);await shot('victory-phone');
 const buttons=await p.locator('.result-actions button').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().width));assert(Math.max(...buttons)-Math.min(...buttons)<1);
 assert(await p.locator('#rewardSummary').evaluate(e=>e.scrollWidth>e.clientWidth));
 await p.locator('#rewardSummary').evaluate(e=>e.scrollLeft=200);assert(await p.locator('#rewardSummary').evaluate(e=>e.scrollLeft>0));await shot('rewards-scrolled');
 await click('#openBattleStats');assert.equal(await p.locator('#resultStats .report-ranking li').count(),22);
 assert(await p.locator('#resultStats .report-ranking').evaluate(e=>e.scrollHeight>e.clientHeight));
 await shot('statistics-phone');const title=await p.locator('#resultStats .report-heading').innerText();await click('#resultStats [data-report-step="1"]');assert.notEqual(await p.locator('#resultStats .report-heading').innerText(),title);
 const ar=await p.locator('#resultStats .report-swipe-area').boundingBox();
 await drag(ar.x+ar.width*.8,ar.y+ar.height*.4,-ar.width*.5,0);assert((await p.locator('#resultStats .report-heading').innerText()).includes('技能'));
 await drag(ar.x+ar.width*.5,ar.y+ar.height*.8,0,-ar.height*.5);assert(await p.locator('#resultStats .report-ranking').evaluate(e=>e.scrollTop>0));await shot('statistics-scrolled');
 await click('#resultStats [data-report-team="enemy"]');assert.equal(await p.locator('#resultStats .report-ranking li').count(),2);
 await click('[data-close="battleStats"]');await click('#battleContinue');
 await p.setViewportSize({width:1160,height:740});await view('barracksView');await shot('barracks-desktop');
 assert.deepEqual(errors,[]);console.log('PASS real touch single-finger pan, elastic bounds, pinch then pan, reference roster selection, symmetric reward actions, horizontal rewards, vertical hero list, horizontal metrics, square skills, 22-hero formations with legacy roster retained, no page exceptions');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
