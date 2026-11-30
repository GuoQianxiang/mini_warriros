const assert=require('node:assert/strict'),fs=require('node:fs');
const P=require('../progression.js'),R=require('../game-rules.js'),D=require('../combat-data.js'),C=require('../campaign.js'),{Battle}=require('../battle-engine.js');
const heroes=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../heroes.json'),'utf8'));
let checks=0;function test(name,fn){fn();checks++;console.log('PASS '+name)}
const rich=()=>({level:275,gold:1e12,gems:1000,xpBooks:1e6,skillBooks:1e6,redSkillBooks:1e6,yellowSkillBooks:1e6,silverTokens:1e6,goldTokens:1e6,soldierTokens:1e6,relicMarks:1e6});
const spec=(i,level=100,slot=14)=>({hero:heroes[i],slot,progress:{...P.fresh(),level,soldierLevel:level*2,activeLv:12}});
const small=()=>new Battle({allies:[spec(0)],enemies:[spec(8)],seed:891,initialMorale:18});
const run=(b,secs)=>{for(let i=0;i<secs*20&&!b.result;i++)b.tick(.05)};
test('72 distinct original skill records map to 72 canonical heroes and all effect branches',()=>{assert.equal(Object.keys(D).length,72);const engine=fs.readFileSync(require('node:path').join(__dirname,'../battle-engine.js'),'utf8');for(const h of heroes){const d=D[h.id];assert(d?.skill.name);assert(d.skill.description);assert(d.referenceStats.hp>0);assert(engine.includes("'"+d.skill.effect+"'"),d.skill.effect);assert(fs.existsSync(require('node:path').join(__dirname,'..',d.skill.icon)));assert(d.skill.chance>=0&&d.skill.chance<=1);assert(d.skill.cooldown>=0)}});
test('source XP milestones are preserved; new troop costs telescope',()=>{for(const [lv,xp]of P.heroXP){assert.equal(P.xpAt(lv),xp);assert.equal(P.levelFromXP(xp),lv)}for(const [lv,gold]of P.troopGold){const p={...P.fresh(),level:275};assert.equal(P.soldierCost(p,lv-1).gold,Math.round(3*(lv-1)+.4*(lv*lv-1)))}const p={...P.fresh(),level:100},s=rich(),before=s.gold;P.levelSoldiers(s,p,10);P.levelSoldiers(s,p,10);assert.equal(before-s.gold,P.soldierCost({...P.fresh(),level:100},20).gold)});
test('all upgrade gates are enforced atomically, and skill/relic tracks stay separate',()=>{const p=P.fresh(),s=rich(),h=heroes[0],snap=JSON.stringify(s);assert(!P.upgradeRelic(s,h,p).ok);assert(!P.upgradeSkill(s,h,p).ok);assert.equal(JSON.stringify(s),snap);P.useBooks(s,p,100);assert(p.level>10);assert(P.feedSkill(s,p,'redSkillBooks').ok);assert(P.upgradeSkill(s,h,p).ok);assert.equal(p.relicLv,0);p.level=100;assert(P.upgradeRelic(s,h,p).ok);assert.equal(p.activeLv,2);assert.equal(p.relicLv,1);assert.equal(P.heroStats(h,p).attack,Math.round(P.heroStats(h,{...p,relicLv:0}).attack*1.12));const poor={...rich(),gold:0},before=JSON.stringify(p);assert(!P.levelSoldiers(poor,p,10).ok);assert(!P.expand(poor,p).ok);assert.equal(JSON.stringify(p),before)});
test('troop promotions require hero50/troop100 then hero100/troop200, branch swaps cost20',()=>{const p=P.fresh(),s=rich();assert(!P.promote(s,p).ok);p.level=50;p.soldierLevel=100;const gems=s.gems;assert(P.promote(s,p).ok);assert.equal(s.gems,gems);assert.equal(p.troopTier,2);assert(!P.promote(s,p).ok);p.level=100;p.soldierLevel=200;assert(P.promote(s,p,1).ok);assert(P.promote(s,p,0).ok);assert.equal(s.gems,gems-20);assert(!P.promote(s,p,0).ok);for(let i=0;i<12;i++)assert(P.expand(s,p).ok);assert.equal(p.soldiers,30);assert(!P.expand(s,p).ok)});
test('ordinary skill upgrades increase the actual combat damage',()=>{const h=R.commons[0],p={...P.fresh(),level:100};const before=P.skill(h,p).damage;p.activeLv=12;assert(P.skill(h,p).damage>before)});
test('formation coordinates change actual deployed positions; both armies have real soldiers',()=>{const a=new Battle({allies:[spec(0,100,0)],enemies:[spec(1,100,24)]}),b=new Battle({allies:[spec(0,100,14)],enemies:[spec(1)]});assert.equal(a.units.length,38);assert.notEqual(a.units[0].x,b.units[0].x);assert.notEqual(a.units[0].y,b.units[0].y);assert(a.health('ally').current>0);run(a,2);assert.equal(a.result,null)});
test('ranged damage including arcane waits for impact and dead targets count as misses',()=>{const b=small(),a=b.units[0],v=b.units.find(u=>u.team==='enemy');for(const u of b.units){u.speed=0;u.nextAttack=999;u.nextSkill=999;}v.dodge=0;a.range=1000;a.luck=0;a.arcane=1;a.skill.trigger='none';a.x=200;v.x=700;const hp=v.hp;b.attack(a,v);a.nextAttack=999;assert.equal(v.hp,hp);assert.equal(b.projectiles.length,0);run(b,.25);assert.equal(b.projectiles.length,1);run(b,.1);assert.equal(v.hp,hp);run(b,1.6);assert(v.hp<hp);assert.equal(b.report.projectileHits,1);b.launch(a,v,100,'arrow');b.kill(v,a);run(b,2);assert.equal(b.report.projectileMisses,1)});
test('each real hero death on either side awards6, duplicate kills and clones cannot farm morale',()=>{const b=small(),a=b.units[0],v=b.units.find(u=>u.team==='enemy'),m=b.morale;b.kill(a,v);assert.equal(b.morale,m+6);b.kill(a,v);assert.equal(b.morale,m+6);b.kill(v,a);assert.equal(b.morale,m+12);const clone=b.clone(a,a);b.kill(clone,v);assert.equal(b.morale,m+12)});
test('all seven academy spells use selected position, costs, cooldown and effect',()=>{for(const d of R.academy){const b=small();b.morale=100;const cost=R.academyStats(d.id,1).cost;for(const u of b.units){u.x=800;u.y=400;u.hp*=.5;u.speed=0;u.nextAttack=999;u.nextSkill=999;}const hp=b.health('enemy').current,ally=b.health('ally').current,n=b.units.length;assert(b.castMorale(d.id,{x:800,y:400}).ok);assert.equal(b.morale,100-cost);assert(!b.castMorale(d.id,{x:800,y:400}).ok);assert.equal(b.morale,100-cost);if(d.id==='bomb')assert(b.health('enemy').current<hp);if(d.hp){assert(b.units.length>n);assert(b.units.at(-1).summoned);assert(Math.abs(b.units.at(-1).x-800)<100)}run(b,1);if(d.id==='blessing')assert(b.health('ally').current>ally);if(d.id==='mist')assert.equal(b.units[0].buffs.find(x=>x.key==='mist').value,.25)}const b=small();b.morale=0;assert(!b.castMorale('militia').ok);b.paused=true;b.morale=100;assert(!b.castMorale('militia').ok)});
test('all 72 skill paths execute with nearby allies, enemies, wounded and fallen units',()=>{for(let i=0;i<72;i++){const b=new Battle({allies:[spec(i),spec((i+3)%72)],enemies:[spec((i+1)%72),spec((i+2)%72)],seed:11});for(const u of b.units){u.x=780+(u.id%7)*5;u.y=380+(u.id%5)*5;u.hp*=.45;}const h=b.units[0];b.castHero(h);run(b,3);assert(b.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y)),heroes[i].name);assert(b.report.casts>0)}});
test('seeded simulation is deterministic, pause freezes time, timeout draws, defeat is possible',()=>{const a=small(),b=small();run(a,12);run(b,12);assert.equal(a.report.damage,b.report.damage);assert.equal(a.morale,b.morale);a.paused=true;const t=a.time;a.tick(.1);assert.equal(a.time,t);const c=new Battle({allies:[spec(0,1)],enemies:[spec(8,200)]});run(c,180);assert.equal(c.result.winner,'enemy');const d=new Battle({allies:[spec(0)],enemies:[spec(0)],timeLimit:1});run(d,2);assert.equal(d.result.winner,'draw')});
test('campaign has 24 ordered main stages, six daily branches and no access to locked stages',()=>{assert.equal(C.main.length,24);assert.equal(C.special.length,6);assert(C.unlocked({campaignUnlocked:1},C.main[0]));assert(!C.unlocked({campaignUnlocked:1},C.main[1]));assert(!C.unlocked({campaignUnlocked:1},C.special[0]));for(const st of C.all)assert(C.enemies(st,[...heroes,...R.commons],P).every(s=>s.hero&&s.progress.level>=1))});
test('1364-unit stress battle remains finite and summoned alive units are capped',()=>{const specs=Array.from({length:22},(_,i)=>({...spec(i,100,i),progress:{...spec(i).progress,soldiers:30}}));const start=performance.now(),b=new Battle({allies:specs,enemies:specs});assert(b.units.length>=1364);run(b,8);assert(b.units.every(u=>Number.isFinite(u.hp)));for(let i=0;i<400;i++)b.addUnit({summoned:true});assert(b.units.filter(u=>u.alive&&u.summoned).length<=320);console.log('  stress: '+Math.round(performance.now()-start)+' ms for 8 simulated seconds')});
test('mages strike after wind-up without projectiles; battle reports use effective HP loss and effective healing',()=>{
 const b=small(),a=b.units[0],foe=b.units.find(u=>u.team==='enemy'&&u.isHero),troop=b.units[1];
 a.kind='mage';a.luck=foe.dodge=0;a.skill.trigger='none';a.range=300;const hp=foe.hp;
 b.attack(a,foe);assert.equal(foe.hp,hp);for(const u of b.units){u.nextAttack=999;u.nextSkill=999;u.speed=0}run(b,.25);assert(foe.hp<hp);assert.equal(b.projectiles.length,0);assert(b.effects.some(e=>e.type==='staffcast'&&e.target===foe.id));
 const ledger=b.companies[a.group];assert(Math.abs(ledger.heroDamage-(hp-foe.hp))<1e-8);const before=ledger.heroDamage;
 b.damage(foe,21,a,'skill',{trueDamage:true});assert.equal(ledger.skillDamage,21);assert.equal(ledger.heroDamage,before+21);
 b.damage(foe,14,troop,'attack',{trueDamage:true});assert.equal(ledger.troopDamage,14);
 b.heal(foe,999999,a);assert(Math.abs(ledger.heroHealing-(before+35))<1e-8);assert.equal(foe.healAt,b.time);
 b.heal(foe,999999,a);assert.equal(ledger.heroHealing,b.companies[foe.group].heroRecovered);
});
test('leaders deploy ahead of every soldier; type-restricted five-slot equipment conserves inventory',()=>{
 const b=small();for(const h of b.units.filter(u=>u.isHero))for(const v of b.squad(h).filter(u=>!u.isHero))assert(h.team==='ally'?h.x>v.x:h.x<v.x);
 const A=require('../armory.js'),p={...P.fresh(),weapon:'axe'},inventory={axe:0,'sword-4':1,helmet:1,armor:1,boots:1,charm:1};
 assert(!A.change(inventory,p,'helmet','sword-4'));for(const slot of Object.keys(A.slots))assert(A.change(inventory,p,slot,slot==='weapon'?'sword-4':slot));
 assert.equal(inventory.axe,1);assert.equal(Object.keys(A.loadout(p)).length,5);
 assert(!A.change(inventory,p,'weapon','sword-4'));for(const slot of Object.keys(A.slots))assert(A.change(inventory,p,slot,null));
 assert.equal(Object.keys(A.loadout(p)).length,0);assert.equal(inventory['sword-4'],1);
});
test('the nine castle gates are difficult main encounters with a measurable training threshold',()=>{
 const pool=heroes.concat(R.commons),stage=C.main[2];
 assert.equal(C.main.filter(v=>v.boss).length,9);
 assert(stage.boss&&stage.gems===4&&stage.books>C.main[3].books);
 const fresh=['common-01','common-04','common-03'];
 for(const [ids,level,winner] of [[fresh,1,'enemy'],[['hero-01','hero-07','hero-19',...fresh],30,'ally']]){
  const team=ids.map((id,i)=>({hero:pool.find(v=>v.id===id),slot:[14,10,17,6,22,25][i],progress:{...P.fresh(),level,soldierLevel:2*level,soldiers:level>10?30:25,activeLv:level>10?5:1}}));
  for(const seed of [1,2,3]){const b=new Battle({allies:team,enemies:C.enemies(stage,pool,P),seed});run(b,192);assert.equal(b.result.winner,winner)}
 }
});

test('troop transfer conserves training and rejects incompatible or over-capacity exchanges atomically',()=>{
 const a={id:'common-01',type:'步兵'},b={id:'common-10',type:'步兵'},c={id:'common-99',type:'法师'};
 const from={...P.fresh(),level:120,soldierLevel:200,soldiers:30,troopTier:3,troopBranch:1},to={...P.fresh(),level:120,soldierLevel:100,soldiers:26,troopTier:2};
 const sums=[from.soldierLevel+to.soldierLevel,from.soldiers+to.soldiers],snap=JSON.stringify([from,to]);
 assert(!P.transferTroops(a,from,c,to).ok);assert.equal(JSON.stringify([from,to]),snap);
 assert(!P.transferTroops(a,from,a,from).ok);assert.equal(JSON.stringify([from,to]),snap);
 to.level=20;const capped=JSON.stringify([from,to]);assert(!P.transferTroops(a,from,b,to).ok);assert.equal(JSON.stringify([from,to]),capped);to.level=120;
 assert(P.transferTroops(a,from,b,to).ok);assert.deepEqual([from.soldierLevel,to.soldierLevel],[100,200]);assert.equal(to.troopTier,3);assert.equal(to.troopBranch,1);
 assert.deepEqual([from.soldierLevel+to.soldierLevel,from.soldiers+to.soldiers],sums);assert.equal(from.level,120);assert.equal(to.level,120);
});
test('battle report snapshots preserve deployed hero and troop levels after progression changes',()=>{
 const h={id:'common-01',name:'test',type:'步兵',rarity:2},p={...P.fresh(),level:24,soldierLevel:40};
 const b=new Battle({allies:[{hero:h,progress:p}],enemies:[]});b.finish('ally');p.level=99;p.soldierLevel=198;
 assert.equal(b.result.companies[0].heroLevel,24);assert.equal(b.result.companies[0].soldierLevel,40);assert.equal(b.result.companies[0].rarity,2);
});
console.log('\n'+checks+' combat/progression checks passed.');
