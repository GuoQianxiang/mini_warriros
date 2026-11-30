const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),P=require('../progression'),J=require('../journey-rules'),R=require('../game-rules'),C=require('../campaign'),{Battle}=require('../battle-engine');
const heroes=[...JSON.parse(fs.readFileSync(path.join(__dirname,'../heroes.json'),'utf8')),...R.commons],by=id=>heroes.find(h=>h.id===id);
function fight(stage,party,seed,summon=false,lord=1){
 const b=new Battle({allies:party,enemies:C.enemies(stage,heroes,P),seed,lordLevel:lord,academy:{},timeLimit:180});let last=0;
 for(let i=0;i<3601&&!b.result;i++){b.tick(.05);if(summon&&b.time>14&&b.time-last>9&&b.morale>=3){last=b.time;const v=b.alive('enemy')[0];if(v)b.castMorale('militia',{x:v.x-65,y:v.y})}}
 return {win:b.result?.winner==='ally',time:Math.round(b.time)};
}
const starts=['common-01','common-04','common-03'],slots=[11,15,7,19,10,14,6,18];
let out={};
for(const stage of C.main.slice(0,3)){let wins=0;for(let seed=1;seed<=10;seed++)wins+=fight(stage,starts.map((id,i)=>({hero:by(id),progress:P.fresh(),slot:slots[i]})),seed).win;out['fresh-'+stage.id]=wins+'/10'}
assert.equal(out['fresh-main-1'],'10/10');
const s={level:1,xp:0,gold:600,gems:35,xpBooks:2,skillBooks:2,redSkillBooks:0,yellowSkillBooks:0,moraleBooks:3,soldierTokens:5,relicMarks:0,chests:0,heroProgress:Object.fromEntries(starts.map(id=>[id,P.fresh()])),owned:starts.slice()};
const history=[];let energy=0,frontier=1;
for(let n=0;n<60&&frontier<=3;n++){
 for(const id of s.owned){const p=s.heroProgress[id];while(p.soldierLevel<p.level*2){if(!P.levelSoldiers(s,p).ok)break}}
 if(s.owned.length<J.slots(s.level)){const h=R.commons.find(h=>!s.owned.includes(h.id)&&h.rarity===2);s.owned.push(h.id);s.heroProgress[h.id]=P.fresh()}
 // Alternate a first boss attempt with farming the previous cleared checkpoint.
 const index=frontier===3&&n%2?2:frontier,st=C.main[index-1],party=s.owned.map((id,i)=>({hero:by(id),progress:s.heroProgress[id],slot:slots[i]})),r=fight(st,party,100+n,true,s.level);energy+=st.cost;
 if(r.win){J.grant(s,J.rewards(st,index===frontier),s.owned,P);if(index===frontier)frontier++}
 history.push({battle:n+1,stage:st.id,win:r.win,lord:s.level,heroLevels:s.owned.map(id=>s.heroProgress[id].level),gold:s.gold,energySpent:energy});
}
assert(frontier>=4,'First fortress must be reachable without paid heroes or resources');
out.freeJourney=history;fs.writeFileSync(path.join(__dirname,'../verification/journey-balance.json'),JSON.stringify(out,null,2));console.log(JSON.stringify({...out,freeJourney:{battles:history.length,last:history.at(-1)}},null,2));
