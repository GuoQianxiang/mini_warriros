// Render only the packaged game in an isolated Chromium test context.
// Requests are fulfilled from a restricted list of project assets. No HTTP server is needed.
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.argv[2] || 'playwright');
const root=path.resolve(__dirname,'..');
const origin='https://game-preview.invalid';
const allowed=/^(?:index\.html|[a-z-]+\.(?:css|js)|assets\/[a-zA-Z0-9_./-]+\.(?:png|jpg|jpeg|webp|wav|svg))$/;
const mime={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',wav:'audio/wav',svg:'image/svg+xml'};
async function main(){
  const browser=await chromium.launch({executablePath:process.argv[3],headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run']});
  const errors=[], missing=[];
  try {
    const ctx=await browser.newContext({viewport:{width:1160,height:740},serviceWorkers:'block'});
    const serveLocal=async route=>{
      const u=new URL(route.request().url());
      const name=u.pathname.slice(1)||'index.html';
      if(u.origin!==origin||!allowed.test(name)||name.includes('..'))return route.abort();
      try {await route.fulfill({contentType:mime[name.split('.').pop()],body:await fs.readFile(path.join(root,name))});}
      catch(e){missing.push(name);await route.abort();}
    };
    await ctx.route('**/*',serveLocal);
    await ctx.addInitScript(()=>{
      const Native=window.Audio;window.playedAudio=[];
      window.Audio=new Proxy(Native,{construct(target,args){const clip=new target(...args);window.playedAudio.push(clip);return clip}});
    });
    const page=await ctx.newPage();page.setDefaultTimeout(7000);
    async function openView(view){
      if(await page.locator('#'+view+'.active').count())return;
      const exit=page.locator('.view.active .home-button');
      if(await exit.count())await exit.click();
      if(view==='mapView')return;
      await page.click('#bottomNav [data-screen="'+view+'"]');
    }
    async function snap(file){await page.screenshot({animations:'disabled',path:path.join(root,'verification',file+'.png')})}
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/index.html');
    await page.click('#authSwitch');await page.fill('#account','校场验收');await page.fill('#password','local-demo');await page.click('#authSubmit');
    assert.equal(await page.locator('#authPanel.show').count(),0);
    const listen=scene=>page.waitForFunction(s=>window.playedAudio.some(a=>a.src.endsWith('/'+s+'.wav')&&!a.paused&&a.loop&&a.currentTime>0),scene,{timeout:7000});
    await listen('map');
    await page.click('#openRail');await page.click('#mapView [data-music]');assert.equal(await page.locator('#mapView [data-music]').getAttribute('aria-pressed'),'false');
    await page.click('#mapView [data-music]');await listen('map');
    assert.equal(await page.locator('#mapNodes button').count(),1);
    assert.equal(await page.locator('#mapPlus,#mapMinus,#mapScale').count(),0);
    await page.locator('#mapPlane').hover({position:{x:300,y:160}});await page.mouse.wheel(0,-100);
    await page.waitForFunction(()=>Number(document.querySelector('#mapViewport').dataset.zoom)>120);
    await page.locator('#atlasTiles img').first().evaluate(el=>el.decode());
    await page.locator('#mapViewport').press('0');await page.click('#openRail');await snap('map-desktop');
    async function pickOwned(id){
      let pills=page.locator('[data-owned-hero="'+id+'"]');
      while(!(await pills.count())&&await page.locator('#rosterNext').isEnabled())await page.click('#rosterNext');
      while(!(await pills.count())&&await page.locator('#rosterPrev').isEnabled())await page.click('#rosterPrev');
      await pills.click();
    }
    await openView('formationView');
    assert.equal(await page.locator('#enemySheet').isVisible(),false);
    await snap('camp-desktop');
    await page.click('[data-squad="1"]');
    await page.click('[data-bench-hero="common-03"]');await page.click('[data-slot="19"]');
    await page.click('[data-squad="0"]');
    assert.equal(await page.locator('#formationSlots [data-slot="19"] img').count(),0);
    await openView('tavernView');await listen('tavern');
    await page.locator('#tavernCandidates img').first().waitFor();await page.screenshot({animations:'disabled',path:path.join(root,'verification/tavern-ui.png')});
    await page.click('#openCodex');
    for(let i=1;i<=9;i++){
      const id='common-'+String(i).padStart(2,'0');
      const portrait=page.locator('#codexGrid [data-hero-peek="'+id+'"] img');
      assert.equal(await portrait.getAttribute('src'),'assets/common/'+id+'.webp');
      await portrait.evaluate(image=>image.decode());
    }
    await page.click('#closeCodex');
    await page.click('[data-refresh="special"]');
    assert.equal(await page.locator('#tavernGems').innerText(),await page.locator('#gems').textContent());
    // Seed only the temporary test profile to exercise canonical portrait and skill panels.
    await page.evaluate(()=>{const k='mw245-prototype-v3',s=JSON.parse(localStorage.getItem(k));for(let i=1;i<=16;i++){const id='hero-'+String(i).padStart(2,'0');if(!s.owned.includes(id))s.owned.push(id)}localStorage.setItem(k,JSON.stringify(s))});
    await page.reload();await openView('barracksView');
    await page.click('[data-owned-hero="common-01"]');
    assert.equal(await page.locator('.showcase-art').getAttribute('src'),'assets/common/common-01.webp');
    await page.screenshot({animations:'disabled',path:path.join(root,'verification/stuart-barracks.png')});
    await pickOwned('hero-07');
    await page.screenshot({animations:'disabled',path:path.join(root,'verification/barracks-ui.png')});
    await page.click('[data-barracks-tab="skill"]');await page.screenshot({animations:'disabled',path:path.join(root,'verification/skills-ui.png')});
    await page.click('[data-barracks-tab="gear"]');await page.click('[data-gear-slot="helmet"]');await page.click('[data-equip="helmet"]');await page.click('[data-unequip]');await page.click('[data-close="kingdomModal"]');
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await openView('inventoryView');await listen('warehouse');await page.click('[data-item="sword-4"]');await page.screenshot({animations:'disabled',path:path.join(root,'verification/inventory-ui.png')});
    await page.click('[data-inventory-tab="items"]');
    for(const [item,asset] of [['soldierTokens','soldier-tally'],['relicMarks','relic-mark']]){
      await page.click('[data-item="'+item+'"]');
      for(const selector of ['[data-item="'+item+'"] img','#inventoryDetail .item-portrait img']){
        const icon=page.locator(selector);
        assert.equal(await icon.getAttribute('src'),'assets/armory/'+asset+'.png');
        await icon.evaluate(image=>image.decode());
      }
      await page.screenshot({animations:'disabled',path:path.join(root,'verification/'+asset+'-ui.png')});
    }
    await openView('academyView');
    await snap('academy-hall-ui');
    await listen('academy');
    assert.equal(await page.locator('#studyChapters button:visible').count(),2);
    assert.equal(await page.locator('#studyStats:visible').count(),0);
    for(const [chapter,ids] of Object.entries({spells:['blessing','bomb','mist'],summon:['militia','ninja','giant','dragon']})){
      await page.click('[data-chapter="'+chapter+'"]');
      assert.equal(await page.locator('.folio-entry').count(),ids.length);
      for(const id of ids){
        const image=page.locator('[data-skill-card="'+id+'"] img');
        assert((await image.getAttribute('src')).includes(chapter==='summon'?'assets/troops/':'assets/council/'));
        await image.evaluate(el=>el.decode());
      }
      if(chapter==='spells')await page.click('#backChapters');
    }
    await snap('academy-detail-desktop');
    await page.click('[data-upgrade-academy="militia"]');await snap('academy-upgrade-ui');await page.click('#confirmAcademyUpgrade');
    assert((await page.locator('[data-skill-card="militia"]').innerText()).includes('Lv. 2'));
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await page.setViewportSize({width:844,height:390});
    for(const [view,title,room] of [['tavernView','酒馆'],['inventoryView','仓库','warehouse'],['barracksView','兵营'],['academyView','学院','academy']]){
      await openView(view);
      const label=page.locator('#'+view+' .hall-title');
      assert.equal(await label.locator('span').textContent(),title);
      assert.match(await label.evaluate(el=>getComputedStyle(el).backgroundImage),/hall-parchment\.webp/);
      if(view!=='barracksView')assert(await label.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=110 && Array.from(el.children).every(child=>{const t=child.getBoundingClientRect();return t.left>=r.left && t.right<=r.right && t.top>=r.top && t.bottom<=r.bottom})}),view+' parchment must contain all lettering');
      const close=page.locator('#'+view+' .home-button');
      assert(await close.evaluate(el=>{const h=el.parentElement.getBoundingClientRect(),r=el.getBoundingClientRect();return h.right-r.right<55 && r.top<h.top+24}));
      if(view==='tavernView'){
        assert(await page.locator('#tavernShop').evaluate(el=>el.scrollHeight<=el.clientHeight+2),'refresh choices visible under the counter');
        await snap('tavern-mobile');
      }
      if(view==='barracksView'){
        await pickOwned('hero-16');
        assert(await page.locator('#ownedHeroList').evaluate(el=>el.scrollTop===0 && el.scrollHeight<=el.clientHeight+2));
        await page.click('[data-barracks-tab="troop"]');
        await snap('barracks-mobile');
      }
      if(room){
        const bg=await page.locator('#'+view).evaluate(el=>getComputedStyle(el).backgroundImage);
        assert(bg.includes(room+'-hall.webp'));
        if(room==='academy'){
          await page.click('[data-chapter="summon"]');
          await page.click('[data-upgrade-academy="giant"]');await snap('academy-detail-mobile');
          assert(await page.locator('#confirmAcademyUpgrade').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
          await page.locator('#academyConfirm .close-button').click();await page.click('#backChapters');
        }
        await page.screenshot({animations:'disabled',path:path.join(root,'verification/'+room+'-mobile.png')});
      }
    }
    await openView('mapView');await snap('map-mobile');
    await openView('formationView');await snap('camp-mobile');
    await page.click('[data-squad="1"]');assert.equal(await page.locator('#formationSlots [data-slot="19"] img').count(),1);
    await page.click('[data-squad="0"]');await page.click('#saveFormation');
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await openView('legionView');await page.click('#legionStage');await page.click('[data-fight="main-1"]');
    assert.equal(await page.locator('#enemySlots [data-enemy-slot]').count(),2);
    await page.click('#formationSlots [data-slot="0"]');await page.click('#formationSlots [data-slot="14"]');
    assert.equal(await page.locator('#formationSlots [data-slot="14"] img').count(),1);
    await page.click('#enemySlots [data-enemy-slot="9"]');assert((await page.locator('#formationSelection').innerText()).includes('敌'));
    await page.click('#openReserves');await page.click('#hideReserves');
    await snap('war-council-mobile');
    await page.setViewportSize({width:1160,height:740});await snap('war-council-desktop');await page.setViewportSize({width:844,height:390});
    await page.click('#viewTroops');await page.screenshot({animations:'disabled',path:path.join(root,'verification/muster-mobile.png')});
    await page.click('#formationFight');await page.click('#battleSpeed');await page.click('#battleSpeed');
    await listen('battle');await page.click('#fieldPlus');assert.equal(await page.locator('#fieldScale').innerText(),'140%');await page.click('#fieldPlus');await page.waitForTimeout(1800);await page.screenshot({animations:'disabled',path:path.join(root,'verification/combat-mobile.png')});
    await page.locator('#battleContinue').waitFor({state:'visible',timeout:85000});
    await snap('victory-mobile');await page.click('#openBattleStats');await page.click('#resultStats [data-report-metric="troopDamage"]');await page.screenshot({animations:'disabled',path:path.join(root,'verification/report-mobile.png')});
    await page.click('[data-close="battleStats"]');await page.click('#battleContinue');
    assert.equal(await page.locator('#mapView.active #mapNodes .campaign-node').count(),2);
    assert.equal(await page.locator('.trail.drawing').count(),1);
    assert.equal(await page.locator('#mapNodes [data-campaign="main-3"]').count(),0);
    await listen('map');
    assert.equal(await page.locator('#lordMedal').getAttribute('aria-valuenow'),'25');
    await snap('map-exp-mobile');await openView('legionView');await page.click('[data-archive="0"]');await page.click('#archivedStats [data-report-team="enemy"]');
    assert.equal(await page.locator('#archivedStats .report-heading').count(),1);
    const touch=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',storageState:await ctx.storageState()});
    await touch.route('**/*',serveLocal);
    const phone=await touch.newPage();
    phone.on('pageerror',e=>errors.push(e.message));
    await phone.goto(origin+'/index.html');
    const client=await touch.newCDPSession(phone);
    async function pinch(locator){
      const r=await locator.boundingBox(),x=r.x+r.width*.54,y=r.y+r.height*.55;
      const points=dist=>[{x:x-dist,y,id:0},{x:x+dist,y,id:1}];
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(30)});
      for(const d of [41,53,64,76])await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(d)});
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await pinch(phone.locator('#mapViewport'));
    assert(Number(await phone.locator('#mapViewport').getAttribute('data-zoom'))>170);
    await phone.reload();
    await phone.locator('[data-screen="academyView"]').tap();
    await phone.locator('[data-chapter="summon"]').tap();
    await phone.locator('[data-upgrade-academy="ninja"]').tap();
    assert((await phone.locator('#confirmSkillTitle').innerText()).includes('忍者'));
    await phone.locator('[data-close="academyConfirm"]').first().tap();
    await phone.locator('#academyView .home-button').tap();
    await phone.locator('#mainQuestBtn').tap();
    await phone.locator('[data-fight]').first().tap();
    const from=await phone.locator('#formationSlots [draggable="true"]').first().getAttribute('data-slot');
    const to=await phone.locator('#formationSlots .vacant').last().getAttribute('data-slot');
    await phone.locator('#formationSlots [data-slot="'+from+'"]').tap();
    await phone.locator('#formationSlots [data-slot="'+to+'"]').tap();
    assert.equal(await phone.locator('#formationSlots [data-slot="'+to+'"] img').count(),1);
    await phone.locator('#formationBack').tap();
    assert.equal(await phone.locator('#mapView.active').count(),1);
    await phone.locator('[data-campaign="main-1"]').tap();await phone.locator('[data-fight]').first().tap();
    await phone.locator('#formationFight').tap();
    await phone.locator('[data-morale="militia"]').tap();
    await pinch(phone.locator('#battleCanvas'));
    assert(parseInt(await phone.locator('#fieldScale').innerText())>170);
    assert((await phone.locator('#battleNotice').innerText()).includes('已选择'));
    await phone.locator('#battleCanvas').tap();assert((await phone.locator('#battleNotice').innerText()).includes('已施放'));
    await touch.close();
    const local=await browser.newContext({viewport:{width:1000,height:660}});
    const filePage=await local.newPage();
    await filePage.addInitScript(()=>{const A=window.Audio;window.clips=[];window.Audio=new Proxy(A,{construct(T,args){const audio=new T(...args);window.clips.push(audio);return audio}})});
    filePage.on('pageerror',e=>errors.push(e.message));
    await filePage.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
    await filePage.click('#authSwitch');await filePage.fill('#account','离线音乐验收');await filePage.fill('#password','demo245');await filePage.click('#authSubmit');
    await filePage.waitForFunction(()=>window.clips.some(a=>a.loop&&a.currentTime>.1&&a.duration>40));
    await filePage.evaluate(()=>{const a=window.clips.find(a=>a.loop);a.currentTime=a.duration-.22});
    await filePage.waitForFunction(()=>window.clips.some(a=>a.loop&&a.currentTime<1&&!a.paused));
    assert(await filePage.locator('#mapNodes .campaign-node').isVisible());await local.close();
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
    console.log('Passed isolated desktop and mobile landscape rendering, resource loading and UI interactions.');
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
