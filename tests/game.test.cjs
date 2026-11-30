const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const root=path.resolve(__dirname,'..');const rules=require('../game-rules.js');
const P=require('../progression.js');
const canonical=JSON.parse(fs.readFileSync(path.join(root,'heroes.json'),'utf8'));
let checks=0;function test(name,fn){fn();checks++;console.log('PASS '+name)}
test('72 canonical heroes are permanently four-star; ordinary tiers are lower at equal level',()=>{
 assert.equal(canonical.length,72);assert(canonical.every(h=>h.rarity===4));
 assert.equal(rules.commons.length,144);
 for(const tier of [1,2,3]){const h=rules.commons.find(h=>h.rarity===tier);assert(h);const low=rules.heroStats(h,233),high=rules.heroStats(canonical[0],233);for(const k of ['hp','attack','defense'])assert(low[k]<high[k]);}
});
test('probabilities sum to 100%; high-star ordering, exact intervals, no random relabeling',()=>{
 for(const [kind,weights] of Object.entries(rules.rates)){assert.equal(weights.reduce((a,b)=>a+b),10000);let base=0;weights.forEach((w,i)=>{assert.equal(rules.drawRarity(kind,()=>base/10000),i+1);assert.equal(rules.drawRarity(kind,()=>(base+w-.01)/10000),i+1);base+=w});}
 for(const cutoff of [2,3])assert(rules.rates.normal.slice(cutoff).reduce((a,b)=>a+b)<rules.rates.super.slice(cutoff).reduce((a,b)=>a+b));
 assert(rules.rates.super[3]<rules.rates.special[3]);assert.deepEqual(rules.rates.special,rules.rates.holy);
 const all=[...canonical,...rules.commons];let seed=72881;const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(const kind of Object.keys(rules.rates)){const counts=[0,0,0,0];for(let i=0;i<25000;i++)for(const o of rules.offers(all,kind,rng)){assert.equal(all.find(h=>h.id===o.id).rarity,o.stars);counts[o.stars-1]++}counts.forEach((n,i)=>{const premium=['special','holy'].includes(kind),expected=premium?(i===3?.7/4:(1-.7/4)*rules.rates[kind][i]/3000):rules.rates[kind][i]/10000;assert(Math.abs(n/100000-expected)<.006)});console.log('  '+kind+' 100,000 slots: '+counts.join('/'));}
});
test('all seven academy items upgrade to 14, deduct exact resources and persist serializably',()=>{
 assert.equal(rules.academyStats('militia',2).hp,284);assert.equal(rules.academyStats('militia',2).attack,76);assert.equal(rules.academyStats('militia',2).defense,57);assert.equal(rules.academyStats('militia',2).count,12);
 assert.equal(rules.academyStats('ninja',1).hp,167);assert.equal(rules.academyStats('ninja',1).attack,118);assert.equal(rules.academyStats('ninja',14).attack,3001);
 const s={gold:1e9,moraleBooks:10000,academyLevels:{}};
 for(const d of rules.academy){for(let lv=1;lv<14;lv++){const before=rules.academyStats(d.id,lv),after=rules.academyStats(d.id,lv+1),cost=rules.academyCost(lv),gold=s.gold,books=s.moraleBooks;assert(rules.upgradeAcademy(s,d.id).ok);assert.equal(s.academyLevels[d.id],lv+1);assert.equal(s.gold,gold-cost.gold);assert.equal(s.moraleBooks,books-cost.books);for(const k of Object.keys(before))assert(after[k]>=before[k]);}const snapshot=JSON.stringify(s);assert.equal(rules.upgradeAcademy(s,d.id).ok,false);assert.equal(JSON.stringify(s),snapshot);}
 assert.deepEqual(JSON.parse(JSON.stringify(s)).academyLevels,s.academyLevels);
 const poor={gold:0,moraleBooks:0,academyLevels:{}};assert(!rules.upgradeAcademy(poor,'militia').ok);assert.equal(poor.gold,0);assert(!rules.upgradeAcademy(poor,'unknown').ok);
});
// A small DOM fixture executes the real app and its handlers without a browser.
// It tests markup/events/state only; it does not claim to validate rendering or layout.
class Element{
 constructor(tag='div',attrs={}){this.tagName=tag;this.attrs=attrs;this.id=attrs.id||'';this.dataset={};for(const [k,v]of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;this.children=[];this.style={};this.value=attrs.value||'';this.hidden='hidden'in attrs;this.clientWidth=600;this.classes=new Set((attrs.class||'').split(/\s+/));this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c),contains:c=>this.classes.has(c),toggle:(c,force)=>{const on=force??!this.classes.has(c);on?this.classes.add(c):this.classes.delete(c);return on}};}
 set className(v){this.classes=new Set(v.split(/\s+/))}get className(){return [...this.classes].join(' ')}
 set innerHTML(v){this.html=String(v);this.children=parse(this.html);for(const c of this.children)c.parent=this;}get innerHTML(){return this.html||''}
 set textContent(v){this.text=String(v);this.children=[]}get textContent(){return this.text||''}
 setAttribute(k,v){this.attrs[k]=v}appendChild(c){c.parent=this;this.children.push(c)}
 getContext(){return {}}getBoundingClientRect(){return {width:1600,height:800,left:0,top:0}}addEventListener(){}
 scrollBy(){}closest(s){let n=this;while(n){if(matches(n,s))return n;n=n.parent}return null}
}
function parse(html){const doc=new Element('root'),stack=[doc];for(const t of html.matchAll(/<\/?[a-zA-Z][^>]*>/g)){const x=t[0];if(x.startsWith('</')){const tag=x.slice(2,-1).toLowerCase();while(stack.length>1){if(stack.pop().tagName===tag)break}continue}const tag=x.match(/^<([\w-]+)/)[1].toLowerCase(),attrs={};for(const a of x.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))attrs[a[1]]=a[2]??a[3]??'';const el=new Element(tag,attrs);stack.at(-1).appendChild(el);if(!['img','input','meta','link','br','hr','source'].includes(tag))stack.push(el)}return doc.children}
function matches(el,s){if(s.includes(':not(')){const [base,not]=s.split(':not(');return matches(el,base)&&!matches(el,not.slice(0,-1))}if(s[0]==='#')return el.id===s.slice(1);if(s[0]==='.')return el.classes.has(s.slice(1));if(s[0]==='['){const [,a,v]=s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/)||[];return a in el.attrs&&(v===undefined||el.attrs[a]===v)}return el.tagName===s}
function descendants(el){const out=[],stack=[...el.children].reverse();while(stack.length){const n=stack.pop();out.push(n);for(let i=n.children.length-1;i>=0;i--)stack.push(n.children[i]);}return out}
// Established-account fixtures explicitly provision resources; check-journey covers the true fresh defaults.
function boot(saved={level:275,gold:462132676,gems:12600,tickets:81,xpBooks:631,skillBooks:5,moraleBooks:120,soldierTokens:1020,equipment:Object.fromEntries(Object.keys(require('../armory.js').catalog).map(id=>[id,1]))}){const doc=new Element('document');doc.innerHTML=fs.readFileSync(path.join(root,'index.html'),'utf8');doc.querySelectorAll=s=>{const parts=s.split(' ');return descendants(doc).filter(e=>matches(e,parts.at(-1))&&(parts.length===1||e.parent?.closest(parts[0])))};doc.querySelector=s=>doc.querySelectorAll(s)[0]||null;doc.createElement=t=>new Element(t);const storage=new Map(saved?[['mw245-prototype-v3',JSON.stringify(saved)]]:[]),intervals=new Map();let serial=0;
 const c={addEventListener:()=>{},requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},document:doc,console,Math,Date,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout:()=>1,clearTimeout:()=>{},setInterval:f=>{intervals.set(++serial,f);return serial},clearInterval:id=>intervals.delete(id)};c.window=c;vm.createContext(c);for(const file of ['heroes-data.js','game-rules.js','combat-data.js','armory.js','journey-rules.js','progression.js','campaign.js','ui-kit.js','battle-engine.js','battle-renderer.js','expedition-ui.js','kingdom-rules.js','tavern-rules.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 let code=fs.readFileSync(path.join(root,'app.js'),'utf8');code=code.replace(/init\(\);setupJourney\(\);\s*\}\)\(\);/,'init();\nwindow.testApp={get battle(){return battle},get state(){return state},completeBattle,renderBattleHud,prepareBattle,leaveFormation,placeSlot,withdrawSelected,quoteAcademy,confirmAcademy,equipItem,unequipItem,progress,heroes,byId,heroName,load,save,refreshTavern,hireHero,showHeroPeek,renderBarracks,renderAcademy,renderInventory,useItem,upgradeAcademy,upgradeSkill,confirmHeroUpgrade,trainHero,openBattle,closeBattle,setScreen,selectHero:id=>{selectedHero=id},selectTab:t=>{barracksTab=t},selectInventory:t=>{inventoryTab=t}};\n})();');vm.runInContext(code,c);return{app:c.testApp,doc,storage,intervals};}
let run;
test('full offline app initialization renders all screens and resolves static DOM hooks',()=>{run=boot({level:275,gold:462132676,gems:12600,tickets:81,xpBooks:631,skillBooks:5,moraleBooks:120,soldierTokens:1020,equipment:Object.fromEntries(Object.keys(require('../armory.js').catalog).map(id=>[id,1]))});assert(run.app);assert.equal(run.app.heroes.length,216);assert.equal(run.doc.querySelectorAll('[data-chapter]').length,2);assert.equal(run.doc.querySelectorAll('[data-item]').length,11);assert.equal(run.doc.querySelectorAll('[data-refresh]').length,4);assert.equal(run.doc.querySelectorAll('[data-hero-peek]').length,216)});
test('old save migration retains heroes, resources and empty formation positions; resets mislabeled offers',()=>{const old={owned:['hero-01','hero-03'],formation:[null,'hero-01',null,'hero-03'],gold:12345,offers:[{id:'hero-02',stars:1}],heroProgress:{'hero-01':{skillLv:2,soldiers:27,xp:900,level:233}}};const {app}=boot(old);assert.equal(app.state.gold,12345);assert.equal(app.state.formation[0],null);assert.equal(app.state.formation[1],'hero-01');assert.equal(app.state.formation[3],'hero-03');assert.equal(app.byId('hero-01').soldiers,27);assert.equal(app.state.heroProgress['hero-01'].relicLv,2);assert.equal(app.state.heroProgress['hero-01'].activeLv,1);assert.equal(app.state.heroProgress['hero-01'].level,233);assert(app.state.offers.every(o=>app.byId(o.id).rarity===o.stars));assert.equal(app.state.schemaVersion,8)});
test('codex cannot grant unoffered heroes; recruiting removes just the selected visitor and persists',()=>{const {app,doc,storage}=run;app.state.offers=[{id:'common-02',stars:1},{id:'common-05',stars:2},{id:'common-07',stars:3},{id:'hero-08',stars:4}];const n=app.state.owned.length;app.hireHero('hero-09');assert.equal(app.state.owned.length,n);app.showHeroPeek('hero-09');assert(!doc.querySelector('#heroPeekBody').innerHTML.includes('data-hire'));const before=JSON.stringify(app.state.offers);app.hireHero('common-02');assert.equal(app.state.owned.length,n+1);assert.deepEqual(Array.from(app.state.offers,o=>o.id),JSON.parse(before).slice(1).map(o=>o.id));assert(JSON.parse(storage.get('mw245-prototype-v3')).owned.includes('common-02'));app.hireHero('common-02');assert.equal(app.state.owned.length,n+1)});
test('refresh charges current currency, enforces daily limit and refuses insufficient resources',()=>{
 const {app}=run;
 for(const [kind,field,cost] of [['super','gems',20],['special','gems',80],['holy','tickets',1]]){
  const before=app.state[field];app.refreshTavern(kind);assert.equal(app.state[field],before-cost);
  app.state[field]=0;const offers=JSON.stringify(app.state.offers);app.refreshTavern(kind);assert.equal(JSON.stringify(app.state.offers),offers);app.state[field]=before;
 }
 app.state.normalUsed=10;const old=JSON.stringify(app.state.offers);app.refreshTavern('normal');assert.equal(JSON.stringify(app.state.offers),old);
 app.state.normalUsed=0;const gold=app.state.gold;app.refreshTavern('normal');assert.equal(app.state.normalUsed,1);assert.equal(app.state.gold,gold);
});
test('normal refresh cooldown persists, expires exactly, and resets on next day',()=>{
 const T=require('../tavern-rules.js'),now=new Date(2026,10,21,12).getTime(),s={gold:0,gems:100,tickets:1};
 for(let i=0;i<5;i++)assert(T.refresh(s,'normal',now).ok);
 assert.equal(T.quote(s,'normal',now).wait,1800000);assert(!T.refresh(s,'normal',now+1799999).ok);
 const loaded=JSON.parse(JSON.stringify(s));assert(T.refresh(loaded,'normal',now+1800000).ok);
 for(let i=0;i<4;i++)assert(T.refresh(loaded,'normal',now+1800001).ok);
 assert(!T.refresh(loaded,'normal',now+1800002).ok);assert(T.refresh(loaded,'normal',now+86400000).ok);assert.equal(loaded.normalUsed,1);
});
test('gold purchase grants durable single-use credit; repeated purchases and overspending are blocked',()=>{
 const T=require('../tavern-rules.js'),now=new Date(2026,10,21,12).getTime();
 for(const kind of ['super','special','holy']){
  const b=T.bundles[kind],s={gold:0,gems:10000,tickets:5};const funds=s[b.currency];
  assert(T.purchase(s,kind,now).ok);assert.equal(s.gold,b.gold);assert.equal(s[b.currency],funds-b.cost);
  const snapshot=JSON.stringify(s);assert(!T.purchase(s,kind,now).ok);assert.equal(JSON.stringify(s),snapshot);
  const loaded=JSON.parse(snapshot);assert(T.refresh(loaded,kind,now+86400000).ok);assert.equal(loaded[b.currency],funds-b.cost);assert.equal(loaded.refreshCredits[kind],0);
  assert(T.refresh(loaded,kind,now+86400001).ok);assert.equal(loaded[b.currency],funds-2*b.cost);
 }
 const s={gold:0,gems:200,tickets:0};for(let i=0;i<10;i++)assert(T.refresh(s,'super',now).ok);
 s.gems=200;assert(!T.refresh(s,'super',now).ok);assert(!T.purchase(s,'super',now).ok);assert.equal(s.gems,200);
 const poor={gold:0,gems:0,tickets:0};assert(!T.purchase(poor,'super',now).ok);assert.equal(poor.gold,0);
});
test('equipped items remain visible; transfers never mark old equipment as new',()=>{
 const {app,doc}=boot();app.selectHero('common-01');app.equipItem('axe');assert(!app.state.newEquipment.axe);
 app.renderInventory();assert(doc.querySelector('#inventoryGrid').innerHTML.includes('已装备'));
 app.equipItem('bow');assert(!app.state.newEquipment.axe);app.state.equipment.axe++;app.save();assert(app.state.newEquipment.axe);
});

test('ordinary barracks tabs have valid art, lower stats and functioning training',()=>{const {app,doc}=run;app.selectHero('common-02');for(const t of ['troop','skill','gear','training','skin']){app.selectTab(t);app.renderBarracks();assert(!doc.querySelector('#heroDetails').innerHTML.includes('NaN'));assert(!doc.querySelector('#heroDetails').innerHTML.includes('relic-02'))}const p=app.state.heroProgress['common-02'];app.state.gold=1e8;app.state.skillBooks=100;const xp=p.totalXP;app.trainHero('common-02',2);assert.equal(p.totalXP,xp+1000);assert(p.level>1);p.level=10;p.skillXP=100;app.upgradeSkill('common-02');app.confirmHeroUpgrade();assert.equal(p.activeLv,2)});
test('equipment sale and chest use are single-consumption; material actions navigate',()=>{const {app}=run;const before=app.state.gold;app.useItem('axe');assert.equal(app.state.equipment.axe,0);assert.equal(app.state.gold,before+98);app.useItem('axe');assert.equal(app.state.gold,before+98);app.state.chests=1;const books=app.state.moraleBooks;app.useItem('chests');assert.equal(app.state.chests,0);assert.equal(app.state.moraleBooks,books+1);app.useItem('moraleBooks');assert(run.doc.querySelector('#academyView').classList.contains('active'))});
test('academy handlers upgrade all seven items and survive a save reload',()=>{const {app,storage}=run;app.state.gold=1e9;app.state.moraleBooks=1000;for(const d of rules.academy)app.upgradeAcademy(d.id);const reopened=boot(JSON.parse(storage.get('mw245-prototype-v3')));for(const d of rules.academy)assert.equal(reopened.app.state.academyLevels[d.id],2)});
test('actual battle settles victory once; demo, defeat and retreat grant no rewards',()=>{
 const {app}=boot();const energy=app.state.energy,gold=app.state.gold,xp=app.state.heroProgress['common-01'].totalXP;
 app.openBattle('main-1');assert(app.battle);assert.equal(app.state.energy,energy-4);
 for(let i=0;i<3601&&!app.battle.result;i++)app.battle.tick(.05);
 assert.equal(app.battle.result.winner,'ally');app.completeBattle();assert.equal(app.state.stageWins,1);assert.equal(app.state.gold,gold+require('../campaign').main[0].gold*2);assert.equal(app.state.heroProgress['common-01'].totalXP,xp+require('../campaign').main[0].xp);
 const earned=app.state.gold;app.completeBattle();assert.equal(app.state.gold,earned);app.closeBattle(false);
 app.openBattle('main-2');app.battle.finish('enemy');app.completeBattle();assert.equal(app.state.gold,earned);app.closeBattle(false);
 const snapshot=JSON.stringify(app.state);app.openBattle('demo');app.battle.finish('ally');app.completeBattle();assert.equal(JSON.stringify(app.state),snapshot);app.closeBattle(false);
 app.openBattle('main-2');app.closeBattle(true);assert.equal(app.state.gold,earned);
});
test('equipment exchange updates combat stats, returns previous item and preserves inventory',()=>{const {app}=boot();const p=app.progress('common-01'),h=app.byId('common-01');app.selectHero(h.id);const attack=P.heroStats(h,p).attack;app.equipItem('axe');assert.equal(P.heroStats(h,p).attack,attack+196);assert.equal(app.state.equipment.axe,0);app.equipItem('bow');assert.equal(app.state.equipment.axe,1);assert.equal(app.state.equipment.bow,0);assert.equal(P.heroStats(h,p).attack,attack+168)});
test('all 216 heroes in five tabs and stylesheet-referenced local assets exist',()=>{run.app.state.owned=run.app.heroes.map(h=>h.id);for(const id of run.app.heroes.map(h=>h.id)){run.app.state.owned=[id];run.app.selectHero(id);for(const t of ['troop','skill','gear','training','skin']){run.app.selectTab(t);run.app.renderBarracks();checkImages(run.doc.querySelector('#heroDetails'))}}for(const t of ['chests','equipment','items']){run.app.selectInventory(t);run.app.renderInventory();checkImages(run.doc)}for(const file of ['game.css','reference.css','combat.css','heritage.css'])for(const m of fs.readFileSync(path.join(root,file),'utf8').matchAll(/url\(["']?([^\)"']+)["']?\)/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);function checkImages(doc){for(const src of new Set(descendants(doc).map(e=>e.attrs.src).filter(Boolean)))assert(fs.existsSync(path.join(root,src)),src)}});
test('pre-battle draft is cancellable; last explicitly confirmed slots become actual hero positions',()=>{
 const {app,doc}=boot(),original=JSON.stringify(app.state.formation),energy=app.state.energy;
 app.prepareBattle('main-1');assert.equal(app.state.energy,energy);app.placeSlot(0);app.placeSlot(14);app.leaveFormation();
 assert.equal(JSON.stringify(app.state.formation),original);assert.equal(app.state.energy,energy);
 app.prepareBattle('main-1');app.placeSlot(0);app.withdrawSelected();doc.querySelector('#deployHero').onclick();app.placeSlot(14);
 doc.querySelector('#viewTroops').onclick();assert(doc.querySelector('#formationSlots').innerHTML.includes('assets/troops/'));
 doc.querySelector('#formationFight').onclick();
 assert.equal(app.state.formation[14],'common-01');assert.equal(app.battle.units.find(u=>u.heroId==='common-01'&&u.team==='ally').y,383);
 assert.equal(app.state.energy,energy-4);
});
test('academy opening or cancelling a quote consumes nothing; confirmation only charges once',()=>{
 const {app,doc}=boot(),before=app.state.gold,books=app.state.moraleBooks;
 assert(!doc.querySelector('#academyGrid').innerHTML.includes('academy-upgrade-cost'));
 app.quoteAcademy('ninja');assert.equal(app.state.gold,before);assert(doc.querySelector('#academyQuote').innerHTML.includes('morale-scroll'));
 app.confirmAcademy();app.confirmAcademy();assert.equal(app.state.gold,before-240);assert.equal(app.state.moraleBooks,books-2);
});
test('owned/exhausted heroes never appear and a full collection cannot be charged',()=>{
 const {app}=boot(),ids=app.heroes.map(h=>h.id);app.state.owned=ids.slice(1);
 const last=app.heroes[0];app.state.offers=rules.offers(app.heroes,'special',()=>.5,app.state.owned);assert.equal(app.state.offers.length,1);assert.equal(app.state.offers[0].id,last.id);
 app.hireHero(last.id);const gems=app.state.gems;app.refreshTavern('special');assert.equal(app.state.gems,gems);assert.equal(app.state.offers.length,0);
 assert.equal(rules.rates.holy[3],7000);assert.equal(rules.rates.special[3],7000);
});
test('camp presets survive reload and preserve forward and rear deployments',()=>{
 const {app,doc,storage}=boot();const original=Array.from(app.state.formation);
 doc.querySelector('[data-squad="1"]').onclick();
 assert.equal(app.state.formation.filter(Boolean).length,0);
 const hero=doc.querySelector('[data-bench-hero="common-01"]');
 doc.querySelector('#formationBench').onclick({target:hero});
 app.placeSlot(19);assert.equal(app.state.formation[19],'common-01');
 doc.querySelector('[data-squad="0"]').onclick();assert.deepEqual(Array.from(app.state.formation),original);
 const reopened=boot(JSON.parse(storage.get('mw245-prototype-v3')));
 reopened.doc.querySelector('[data-squad="1"]').onclick();
 assert.equal(reopened.app.state.formation[19],'common-01');
});
test('enemy preview matches the actual mirrored formations in campaign and demo',()=>{
 for(const id of ['main-1','demo']){
  const {app,doc}=boot();app.prepareBattle(id);
  const preview=doc.querySelectorAll('[data-enemy-slot]').map(b=>({slot:Number(b.dataset.enemySlot),name:b.attrs['aria-label'].split(' 等级')[0]}));
  assert.equal(preview.length,id==='demo'?8:2);app.openBattle(id);
  const actual=app.battle.units.filter(u=>u.team==='enemy'&&u.isHero);
  for(const p of preview)assert(actual.some(u=>u.x===1470-(p.slot%4)*102-38 && u.y===95+Math.floor(p.slot/4)*96));
 }
});
test('lord progress ring rolls over and capped saves retain their level',()=>{
 const {app,doc}=boot({level:1,xp:require('../journey-rules').lordTarget(1)*.9});assert.equal(doc.querySelector('#lordMedal').attrs['aria-valuenow'],'90');
 app.openBattle('main-1');app.battle.finish('ally');app.completeBattle();
 assert.equal(app.state.level,2);const expected=require('../campaign').main[0].lordXP-require('../journey-rules').lordTarget(1)*.1;assert(Math.abs(app.state.xp-expected)<1e-8);assert.equal(doc.querySelector('#lordArc').attrs['stroke-dasharray'],(app.state.xp/require('../journey-rules').lordTarget(2)*100)+' 100');
 const old=boot({level:275,xp:840});assert.equal(old.doc.querySelector('#playerXp').textContent,'已满级');assert.equal(old.doc.querySelector('#lordArc').attrs['stroke-dasharray'],'100 100');
});
test('the campaign reveals one frontier after settlement and retains it across reload',()=>{
 const {app,doc,storage}=boot();
 const pins=()=>doc.querySelectorAll('[data-campaign]').map(el=>el.dataset.campaign);
 function settle(id,winner){app.openBattle(id);app.battle.finish(winner);app.completeBattle()}
 assert.deepEqual(pins(),['main-1']);
 settle('main-1','ally');assert.equal(app.state.pendingPath,2);
 const resumed=boot(JSON.parse(storage.get('mw245-prototype-v3')));
 assert(resumed.doc.querySelector('#mapNodes').innerHTML.includes('drawing'));
 app.closeBattle(false);
 assert.deepEqual(pins(),['main-1','main-2']);assert.equal(app.state.pendingPath,null);
 settle('main-1','ally');assert.equal(app.state.pendingPath,null);app.closeBattle(false);
 settle('main-2','enemy');app.closeBattle(false);assert.deepEqual(pins(),['main-1','main-2']);
 settle('main-2','ally');app.closeBattle(false);assert(!pins().includes('bandits'));
 settle('main-3','ally');app.closeBattle(false);
 assert.deepEqual(pins(),['main-1','main-2','main-3','main-4','bandits']);
});
test('fortress rewards, overseas conquest and arena results settle once with separate progress',()=>{
 const {app}=boot(),s=app.state;
 s.campaignUnlocked=3;const before=s.gems;
 function win(id){app.openBattle(id);assert(app.battle);app.battle.finish('ally');app.completeBattle();app.completeBattle();app.closeBattle(false)}
 win('main-3');assert.equal(s.gems,before+require('../campaign').main[2].gems);win('main-3');assert.equal(s.gems,before+require('../campaign').main[2].gems);
 const main=s.campaignUnlocked;
 app.openBattle('voyage-2');assert(!app.battle);
 win('voyage-1');assert(s.voyageWins['voyage-1']);const after=s.gold;
 app.openBattle('voyage-1');assert(!app.battle);assert.equal(s.gold,after);
 win('voyage-2');win('voyage-3');assert.equal(Object.keys(s.voyageWins).length,3);assert.equal(s.campaignUnlocked,main);
 s.arenaArmy=[{id:'common-01',slot:9,...P.fresh()}];const energy=s.energy,gold=s.gold,wins=s.stageWins;
 win('arena-duel');assert.equal(s.arenaWins,1);assert.equal(s.energy,energy);assert.equal(s.stageWins,wins);assert.equal(s.gold,gold);
});
test('shop and milestones reject insufficient or duplicate claims, and restore full energy exactly',()=>{
 const {app}=boot(),s=app.state,K=require('../kingdom-rules'),C=require('../campaign'),A=require('../armory');
 s.gems=1799;assert(!K.buy(s,'hero-58',A));assert.equal(s.gems,1799);s.gems++;
 assert(K.buy(s,'hero-58',A));assert(!K.buy(s,'hero-58',A));assert.equal(s.gems,0);
 s.level=1;assert(!K.claim(s,'lord25',C));s.level=25;assert(K.claim(s,'lord25',C));assert(!K.claim(s,'lord25',C));
 s.energy=s.maxEnergy-3;s.gems=20;const gems=s.gems;assert(K.buy(s,'energy',A));assert.equal(s.energy,s.maxEnergy);assert(!K.buy(s,'energy',A));assert.equal(s.gems,gems-12);
});

test('overnight save restores daily encounters and refreshes while keeping gifts',()=>{
 const {app}=boot({refreshDate:'2001-01-01',dailyWins:{'gold-1':1},normalUsed:10,superUsed:10,refreshCredits:{super:1}});
 assert.equal(Object.keys(app.state.dailyWins).length,0);assert.equal(app.state.normalUsed,0);assert.equal(app.state.superUsed,0);assert.equal(app.state.refreshCredits.super,1);
});
test('postbattle reformation is visual only, keeps leaders in front and covers all survivors',()=>{
 const R=require('../battle-renderer.js').Renderer,{app}=boot();app.openBattle('main-1');
 const b=app.battle,before=JSON.stringify(b.units),r=new R({getContext:()=>({})},b);
 r.beginReform();r.advanceReform(2.4);assert.equal(JSON.stringify(b.units),before);assert.equal(r.reform.length,b.units.filter(u=>u.alive).length);
 for(const p of r.reform){assert(p.tx>=0&&p.tx<=1600&&p.ty>=0&&p.ty<=800);}
 for(const h of b.units.filter(u=>u.alive&&u.isHero)){
  const leader=r.reform.find(p=>p.id===h.id);
  for(const s of b.units.filter(u=>u.alive&&!u.isHero&&u.group===h.group)){const p=r.reform.find(p=>p.id===s.id);assert(h.team==='ally'?leader.tx>p.tx:leader.tx<p.tx);}
 }
});
test('fortress reward illustrations all resolve; holy grail totals appear only in the tavern',()=>{
 const {app,doc}=boot({campaignUnlocked:3});app.openBattle('main-3');app.battle.finish('ally');app.completeBattle();
 const html=doc.querySelector('#rewardSummary').innerHTML;assert(html.includes('book-red.png'));
 for(const m of html.matchAll(/src="([^"]+)"/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);
 app.selectInventory('items');app.renderInventory();assert(!doc.querySelector('#inventoryGrid').innerHTML.includes('data-item="tickets"'));
});
console.log('\n'+checks+' integration and balance checks passed. DOM fixture only; no browser visual test.');
