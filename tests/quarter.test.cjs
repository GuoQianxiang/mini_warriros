const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../progression.js'),J=require('../journey-rules.js'),R=require('../game-rules.js'),C=require('../campaign.js'),{Battle}=require('../battle-engine.js');
const heroes=JSON.parse(fs.readFileSync(path.join(__dirname,'../heroes.json'),'utf8')).concat(R.commons);
let n=0;function test(name,fn){fn();console.log('PASS '+name);n++}
const fresh=()=>({owned:['common-01','common-02','common-03','common-04','common-05','common-06'],heroProgress:Object.fromEntries(Array.from({length:6},(_,i)=>['common-0'+(i+1),P.fresh()])),gold:1e6,gems:1000,level:100,skillBooks:10000,redSkillBooks:10000,yellowSkillBooks:10000,soldierTokens:10000,silverTokens:10000,goldTokens:10000,trainingJobs:[],journey:{}});
test('first stage and only blue-fort first victories award a grail; repeat/special/voyage never do',()=>{
 for(const s of C.all){assert.equal(J.rewards(s,false).tickets,0);assert.equal(J.rewards(s,true).tickets,s.kind==='main'&&(s.index===1||s.boss)?1:0)}
 const s={...fresh(),tickets:0,xp:0};J.grant(s,J.rewards(C.main[0],true),[],P);assert.equal(s.tickets,1);assert.equal(s.owned.length,6)
});
test('premium probability is one roll per refresh, max ONE four-star even with exhausted ordinary pools',()=>{
 for(const kind of ['special','holy']){let seed=245,rare=0;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);for(let i=0;i<30000;i++){const row=R.offers(heroes,kind,rng,['hero-01']);assert.equal(row.length,4);assert.equal(new Set(row.map(o=>o.id)).size,4);assert(!row.some(o=>o.id==='hero-01'));const k=row.filter(o=>o.stars===4).length;assert(k<=1);rare+=k}assert(Math.abs(rare/30000-.7)<.01);assert.equal(R.offers(heroes,kind,()=>.69,heroes.filter(h=>h.common).map(h=>h.id)).length,1);assert.equal(R.offers(heroes,kind,()=>.7,heroes.filter(h=>h.common).map(h=>h.id)).length,0)}
});
test('18 initial soldiers; twelve paid expansions rotate tokens at 22/26, preserve legacy counts',()=>{
 const s=fresh(),p=s.heroProgress['common-01'];assert.equal(p.soldiers,18);let previousGold=0,previousTokens=0;
 for(let count=18;count<30;count++){const q=P.expandCost(p),before={...s};assert(q.gold>previousGold);assert(q.tokens>previousTokens);assert.equal(q.key,count<22?'soldierTokens':count<26?'silverTokens':'goldTokens');assert(P.expand(s,p).ok);assert.equal(s.gold,before.gold-q.gold);assert.equal(s[q.key],before[q.key]-q.tokens);assert.equal(p.soldiers,count+1);previousGold=q.gold;previousTokens=q.tokens}
 assert(!P.expand(s,p).ok);assert.equal(P.migrate({soldiers:27,level:50},7).soldiers,27);
 const q={...P.fresh(),soldiers:22},poor={...fresh(),silverTokens:0},snap=JSON.stringify([poor,q]);assert(!P.expand(poor,q).ok);assert.equal(JSON.stringify([poor,q]),snap)
});
test('all three books grant distinct skill XP; gold and XP consumed exactly once per valid upgrade',()=>{
 const s=fresh(),p=s.heroProgress['common-01'];p.level=120;
 for(const [book,amount] of [['skillBooks',25],['redSkillBooks',100],['yellowSkillBooks',400]]){p.skillXP=0;const stock=s[book];assert(P.feedSkill(s,p,book).ok);assert.equal(p.skillXP,amount);assert.equal(s[book],stock-1)}
 p.skillXP=100;const cash=s.gold;assert(P.upgradeSkill(s,heroes[0],p).ok);assert.equal(p.activeLv,2);assert.equal(p.skillXP,0);assert.equal(s.gold,cash-180);
 const snap=JSON.stringify([s,p]);assert(!P.upgradeSkill(s,heroes[0],p).ok);assert.equal(JSON.stringify([s,p]),snap);
 for(let lv=2;lv<12;lv++){p.skillXP=P.skillCost(p).xp;assert(P.upgradeSkill(s,heroes[0],p).ok)}assert(!P.feedSkill(s,p,'skillBooks').ok)
});
test('soldier leveling and promotions always pay; invalid requests and insufficient materials cannot mutate',()=>{
 const s=fresh(),p={...P.fresh(),level:100,soldierLevel:99};let cash=s.gold,q=P.soldierCost(p);assert(P.levelSoldiers(s,p).ok);assert.equal(s.gold,cash-q.gold);
 const cost=P.promotionCost(p),tokens=s[cost.key];cash=s.gold;assert(P.promote(s,p).ok);assert.equal(s.gold,cash-cost.gold);assert.equal(s[cost.key],tokens-cost.tokens);
 p.soldierLevel=200;s.goldTokens=0;let snap=JSON.stringify([s,p]);assert(!P.promote(s,p).ok);assert.equal(JSON.stringify([s,p]),snap);
 for(const steps of [0,-1,NaN,Infinity,1.5]){snap=JSON.stringify([s,p]);assert(!P.levelSoldiers(s,p,steps).ok);assert.equal(JSON.stringify([s,p]),snap)}
});
test('training charges up front, persists eight hours, no early claim, no duplicate hero and at most three',()=>{
 let s=fresh(),now=Date.UTC(2026,10,23),before=s.gold,q=P.trainingQuote(s,s.heroProgress['common-01'],'drill');assert(P.startTraining(s,'common-01','drill',now).ok);assert.equal(s.gold,before-q.cost);assert.equal(s.heroProgress['common-01'].totalXP,0);
 assert(!P.startTraining(s,'common-01','royal',now).ok);assert(P.startTraining(s,'common-02','study',now).ok);assert(P.startTraining(s,'common-03','master',now).ok);assert(!P.startTraining(s,'common-04','drill',now).ok);
 s=JSON.parse(JSON.stringify(s));const snap=JSON.stringify(s);assert(!P.claimTraining(s,'common-01',now+8*3600000-1).ok);assert.equal(JSON.stringify(s),snap);
 assert(P.claimTraining(s,'common-01',now+8*3600000).ok);assert.equal(s.heroProgress['common-01'].totalXP,q.xp);assert(!P.claimTraining(s,'common-01',now+8*3600000).ok);
 assert(!P.startTraining(s,'common-04','drill',now).ok)
});
test('one simulated expansion unlocks three additional training slots, receipt/repurchase are rejected',()=>{
 const s=fresh(),now=Date.UTC(2026,10,23);assert(J.purchase(s,'training-slots','test-001',now));assert(!J.purchase(s,'training-slots','test-001',now));assert(!J.purchase(s,'training-slots','test-002',now));
 for(const id of s.owned)assert(P.startTraining(s,id,'royal',now).ok);assert.equal(s.trainingJobs.length,6);assert(s.trainingJobs.every(j=>j.end-j.start===28800000))
});
test('training price and XP scale with levels; all plans require real available resources',()=>{
 for(const plan of P.trainingPlans){const s=fresh(),p=P.fresh(),a=P.trainingQuote(s,p,plan.id),b=P.trainingQuote(s,{...p,level:80},plan.id);assert(b.cost>a.cost);assert(b.xp>a.xp);s[plan.currency]=a.cost-1;const snap=JSON.stringify(s);assert(!P.startTraining(s,'common-01',plan.id).ok);assert.equal(JSON.stringify(s),snap)}
});
test('academy damage and effective healing have persistent project identities and totals',()=>{
 const h=heroes.find(h=>h.id==='common-01'),b=new Battle({allies:[{hero:h,progress:{...P.fresh(),level:100,soldierLevel:100}}],enemies:[{hero:h,progress:{...P.fresh(),level:100,soldierLevel:100}}],academy:{bomb:10,blessing:5},initialMorale:100});
 const target=b.units.find(u=>u.team==='enemy');target.x=800;target.y=400;target.dodge=0;assert(b.castMorale('bomb',{x:800,y:400}).ok);assert(b.companies['support-bomb'].supportDamage>0);assert.equal(b.companies['support-bomb'].academyId,'bomb');
 const ally=b.units[0];ally.hp-=200;assert(b.castMorale('blessing',{x:ally.x,y:ally.y}).ok);b.tick(.05);assert(b.companies['support-blessing'].supportHealing>0);
 assert(b.castMorale('militia',{x:800,y:400}).ok);const militia=b.units.find(u=>u.group==='support-militia');const victim=b.units.find(u=>u.alive&&u.team==='enemy');b.damage(victim,10,militia,'attack',{trueDamage:true});assert.equal(b.companies['support-militia'].supportDamage,10);
 b.finish('ally');assert(b.result.companies.some(c=>c.academyId==='bomb'&&c.academyLevel===10));assert.equal(JSON.parse(JSON.stringify(b.result)).companies.find(c=>c.academyId==='militia').supportDamage,10)
});
console.log(n+' quartermaster checks passed.');

