(function(root){'use strict';
const P=root.MW_PROGRESSION||(typeof require==='function'?require('./progression.js'):null),R=root.MW_RULES||(typeof require==='function'?require('./game-rules.js'):null);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Battle{
 constructor(options={}){this.width=1600;this.height=800;this.time=0;this.units=[];this.unitIndex=new Map();this.projectiles=[];this.effects=[];this.zones=[];this.queue=[];this.events=[];this.report={damage:0,healing:0,deaths:0,casts:0,projectileHits:0,projectileMisses:0,heroDeaths:0};this.byHero={};this.companies={};this.nextId=1;this.seed=options.seed??83491;this.morale=options.initialMorale??18;this.maxMorale=100;this.moraleGain=6;this.academy=options.academy||{};this.moraleCooldowns={};this.result=null;this.limit=options.timeLimit||180;this.paused=false;this.options=options;
  for(const [team,list] of [['ally',options.allies||[]],['enemy',options.enemies||[]]])for(let i=0;i<list.length;i++)this.addSquad(team,list[i],i);
  this.initialCounts={ally:this.units.filter(u=>u.team==='ally').length,enemy:this.units.filter(u=>u.team==='enemy').length};
  for(const u of this.units.slice())if(u.isHero&&(u.skill.trigger==='battleStart'||u.relic?.opening))this.castHero(u,true);
 }
  registerCompany(group,team,name,heroId) {
    this.companies[group]={group,team,name,heroId,heroDamage:0,troopDamage:0,skillDamage:0,
      heroTaken:0,troopTaken:0,heroHealing:0,heroRecovered:0,supportDamage:0,supportHealing:0};
  }
  company(unit) {
    if(!unit)return null;
    if(!this.companies[unit.group])this.registerCompany(unit.group,unit.team,unit.name||'学院支援',null);
    return this.companies[unit.group];
  }
  recordHit(target,source,kind,amount) {
    const incoming=this.company(target);
    incoming[target.isHero&&!target.summoned?'heroTaken':'troopTaken']+=amount;
    const outgoing=this.company(source);
    if(!outgoing)return;
    if (!outgoing.heroId) outgoing.supportDamage+=amount;
    else if(source.isHero&&!source.summoned) {
      outgoing.heroDamage+=amount;
      if(kind!=='attack')outgoing.skillDamage+=amount;
    } else outgoing.troopDamage+=amount;
  }
  recordHeal(target,source,amount) {
    if(amount<=0)return;
    target.healAt=this.time;
    if(target.isHero&&!target.summoned)this.company(target).heroRecovered+=amount;
    const caster=this.company(source);
    if(caster&&!caster.heroId)caster.supportHealing+=amount;
    else if(caster&&source.isHero&&!source.summoned)caster.heroHealing+=amount;
  }
  academySource(id,name) {
    return {team:'ally',group:'support-'+id,name, damageDone:0,healed:0};
  }
 random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 event(type,data={}){const e={type,time:this.time,...data};this.events.push(e);if(this.events.length>180)this.events.shift();return e}
 effect(type,x,y,opts={}){this.effects.push({type,x,y,born:this.time,life:.7,...opts});if(this.effects.length>500)this.effects.splice(0,this.effects.length-500)}
 addUnit(v){if(this.units.filter(u=>u.alive&&u.summoned).length>=320&&v.summoned)return null;const u={id:this.nextId++,team:'ally',x:0,y:0,prevX:0,prevY:0,alive:true,hp:100,maxHp:100,attack:10,defense:0,luck:0,dodge:0,range:25,speed:43,interval:1.4,nextAttack:this.time+.2+this.random(),nextSeek:0,nextSkill:0,target:null,buffs:[],deathCount:0,animUntil:0,anim:'idle',passive:null,skillHits:0,damageDone:0,damageTaken:0,healed:0,expires:Infinity,...v};u.id=this.nextId++;u.prevX=u.x;u.prevY=u.y;this.units.push(u);this.unitIndex.set(u.id,u);return u}
 addSquad(team,spec,index){const h=spec.hero,p=spec.progress||P.fresh(),slot=spec.slot??index,row=Math.floor(slot/P.formationColumns),col=slot%P.formationColumns,c=P.classOf(h),st=P.heroStats(h,p),sold=P.soldierStats(h,p),x=team==='ally'?130+col*102:1470-col*102,y=95+row*96,group=team+'-'+index;
  this.registerCompany(group,team,h.fullName||h.name,h.id);Object.assign(this.companies[group],{heroLevel:p.level,soldierLevel:p.soldierLevel,rarity:h.rarity});
  const u=this.addUnit({team,x:x+(team==='ally'?38:-38),y,group,isHero:true,heroId:h.id,name:h.fullName||h.name,portrait:h.portrait,level:p.level,progress:{...p},kind:c.kind,hp:st.hp,maxHp:st.hp,attack:st.attack,defense:st.defense,luck:st.luck,dodge:st.dodge,range:st.range,interval:st.interval,speed:c.speed,skill:P.skill(h,p),relic:P.relicBonuses(h,p),soldierStats:sold,soldierCount:p.soldiers||25});u.ownerId=u.id;u.nextSkill=u.skill.trigger==='interval'?u.skill.cooldown:0;
  for(let j=0;j<(p.soldiers||25);j++){const ox=((j%5)-2)*13,oy=(Math.floor(j/5)-2)*13;this.addSoldier(u,x+ox+(team==='ally'?-12:12),y+oy,sold)}
 }
 addSoldier(owner,x,y,st=owner.soldierStats,extra={}){return this.addUnit({team:owner.team,group:owner.group,ownerId:owner.id,isHero:false,troopTier:owner.progress?.troopTier||1,heroId:owner.heroId,name:P.troopName({id:owner.heroId,type:this.options.heroTypes?.[owner.heroId]||this.classForKind(owner.kind)},owner.progress||P.fresh()),level:owner.progress?.soldierLevel||owner.level,kind:owner.kind,x:clamp(x,20,1580),y:clamp(y,30,770),hp:st.hp,maxHp:st.hp,attack:st.attack,defense:st.defense,luck:st.luck,dodge:st.dodge,range:st.range,interval:st.interval,speed:owner.speed,...extra})}
 classForKind(k){return{infantry:'步兵',shield:'盾兵',spear:'枪兵',cavalry:'骑兵',mountedArcher:'弓骑',archer:'弓兵',crossbow:'弩兵',gunner:'火枪',mage:'法师'}[k]||'步兵'}
 owner(u){return this.unitIndex.get(u.ownerId)||u}
 alive(team){return this.units.filter(u=>u.alive&&(!team||u.team===team))}
 enemies(u){return this.alive(u.team==='ally'?'enemy':'ally')}
 friends(u){return this.alive(u.team)}
 squad(u){return this.friends(u).filter(v=>v.group===u.group)}
 mod(u,k){return u.buffs.reduce((a,b)=>b.key===k&&b.until>this.time?a*b.value:a,1)}
 has(u,k){return u.buffs.some(b=>b.key===k&&b.until>this.time)}
 buff(u,key,value,duration=999,source=''){const until=this.time+(duration||999),old=u.buffs.find(b=>b.key===key&&b.source===source);if(old){old.value=value;old.until=until}else u.buffs.push({key,value,until,source})}
 counter(source,target){return source&&target&&({spear:['cavalry'],cavalry:['mage','archer'],shield:['spear']}[source.kind]||[]).includes(target.kind)?1.3:1}
 pressured(u){return ['mage','archer'].includes(u.kind)&&this.enemies(u).some(v=>dist(u,v)<=48)}
 attackOf(u){let n=u.attack*this.mod(u,'attack');if(u.passive==='will')n*=1+Math.floor((1-u.hp/u.maxHp)*10)*.25;return n}
 hp(u){return clamp(u.hp,0,u.maxHp)}
 health(team){const list=this.units.filter(u=>u.team===team&&!u.expired);return{current:Math.round(list.reduce((a,u)=>a+(u.alive?this.hp(u):0),0)),total:Math.round(list.reduce((a,u)=>a+u.maxHp,0)),units:list.filter(u=>u.alive).length,heroes:list.filter(u=>u.alive&&u.isHero&&!u.summoned).length}}
 pick(u,heroes=false){const pool=this.enemies(u).filter(v=>!heroes||v.isHero);let best=null,score=Infinity;for(const v of pool){const d=dist(u,v)+(Math.abs(u.y-v.y)>160?100:0);if(d<score){score=d;best=v}}return best}
 targets(u,center,radius,count=999,team='enemy',heroOnly=false){return(team==='enemy'?this.enemies(u):this.friends(u)).filter(v=>(!heroOnly||v.isHero)&&dist(v,center)<=Math.max(30,radius)).sort((a,b)=>dist(a,center)-dist(b,center)).slice(0,count)}
 delay(seconds,fn){this.queue.push({time:this.time+seconds,fn})}
 heal(u,amount,source){if(!u?.alive)return 0;amount=Math.max(0,amount*this.mod(u,'healing')*(u.passive==='will'&&this.time>=40?2:1));const n=Math.max(0,Math.min(u.maxHp-u.hp,amount));u.hp+=n;if(n>0){this.report.healing+=n;this.recordHeal(u,source,n);if(source)source.healed+=n;if(u.isHero)this.effect('heal',u.x,u.y,{text:'+'+Math.round(n),life:.8})}return n}
 damage(target,amount,source,kind='attack',flags={}){if(!target?.alive||target.hp<=0||amount<=0)return 0;if(this.has(target,'invincible')&&!flags.pierce)return 0;if(kind==='skill'&&target.apple){target.apple--;this.effect('shield',target.x,target.y);return 0}if(this.has(target,'absorb')&&!flags.pierce){this.heal(target,amount,target);return 0}
  let n=amount;if(source?.kind&&!flags.reflected&&!flags.trueDamage){n*=this.counter(source,target);if(this.pressured(source))n*=.7}if(!flags.trueDamage){let def=target.defense*this.mod(target,'defense');if(this.has(target,'sheep'))def=0;n*=100/(100+Math.max(-80,def)*.065)}
  if(kind==='attack'){n*=this.mod(target,'physicalResist');if(source&&!source.isHero)n*=this.mod(target,'soldierResist')}
  if(kind==='skill'){n*=this.mod(target,'skillResist');target.skillHits++}
  n*=this.mod(target,'vulnerable');n=Math.max(1,n);const actual=Math.min(target.hp,n);target.hp-=n;target.damageTaken+=actual;this.report.damage+=actual;this.recordHit(target,source,kind,actual);if(source){source.damageDone+=actual;const k=source.heroId+'-'+source.team;this.byHero[k]=(this.byHero[k]||0)+actual}
  target.hitAt=this.time;this.effect(kind==='skill'?'spark':'hit',target.x,target.y,{color:kind==='skill'?'#e6bdff':'#f4dfaf',life:.24});if(target.isHero&&this.random()<.4)this.effect('number',target.x,target.y-18,{text:'−'+Math.round(n),life:.7});
  if(target.passive==='reflect'&&source?.alive&&!flags.reflected)this.damage(source,n*.5,target,'reflect',{reflected:true,trueDamage:true});
  if(target.hp<=0)this.kill(target,source);else if(target.isHero&&target.skill.trigger==='hurt'&&!flags.reflected)this.trySkill(target);
  return actual;
 }
 kill(u,source,expired=false){if(!u.alive)return;if(!expired&&u.hp>0){this.recordHit(u,source,'skill',u.hp);this.report.damage+=u.hp;}u.alive=false;u.hp=0;u.deathAt=this.time;u.deathCount++;u.expired=expired;this.report.deaths++;this.effect('fall',u.x,u.y,{life:1.3});if(expired)return;
  const heroes=this.units.filter(v=>v.alive&&v.isHero&&!v.summoned);
  if(u.isHero&&!u.summoned){this.morale=Math.min(this.maxMorale,this.morale+this.moraleGain);this.report.heroDeaths++;this.event('heroDeath',{name:u.name,team:u.team,morale:this.moraleGain,id:u.id});
   for(const h of heroes){if(h.passive==='soul'&&h.team===u.team){h.attack+=u.attack*.08;h.maxHp+=u.maxHp*.08;h.hp+=u.maxHp*.08}if(h.passive==='berserk'){h.rage=(h.rage||0)+1;if(h.rage===5){h.attack*=5;h.maxHp*=1.65;h.hp*=1.65;h.enraged=true;this.effect('rage',h.x,h.y,{life:2,radius:60})}}}
  }
  for(const h of heroes){if(h.passive==='faith'&&h.team===u.team&&dist(h,u)<120)this.heal(h,h.maxHp*.07,h);if(h.passive==='tribe'&&h.group===u.group&&!u.isHero){this.heal(h,u.maxHp*.21,h);h.attack+=u.attack*.32}}
  if(source?.passive==='explosive')source.attack+=u.attack*.01;
  if(u.isHero&&u.skill.effect==='rebirth'&&!u.reborn){u.reborn=true;u.reviveAt=this.time+.7;this.delay(.7,()=>{this.revive(u,u.maxHp);u.attack*=1.2;u.defense*=1.2;this.summonSoldiers(u,20,u.x,u.y)})}
  if(!u.isHero&&u.passive==='stone'&&!u.stoneReborn){u.reviveAt=this.time+.7;this.delay(.7,()=>{u.stoneReborn=true;u.kind='stone';u.attack*=1.2;this.revive(u,u.maxHp*.7)})}
  if(u.isHero&&['windpower','windguard'].includes(u.skill.effect)&&!u.summoned){const pair=this.units.filter(v=>v.team===u.team&&['hero-56','hero-57'].includes(v.heroId)&&v.isHero&&!v.summoned);if(pair.length===2&&pair.every(v=>!v.alive)&&!pair.some(v=>v.father)){pair.forEach(v=>v.father=true);const father=this.clone(u,u,1.3,999);if(father){father.name='勒罗伊';father.kind='cavalry';father.skill={effect:'strike',trigger:'attack',chance:.6,cooldown:5,radius:90,targetCount:12,damage:u.attack*2,hits:1};father.attack*=1.8;}}}
 }
 revive(u,amount,source=u){if(u.alive)return;u.reviveAt=0;u.alive=true;u.expired=false;u.hp=Math.min(u.maxHp,amount);this.recordHeal(u,source,u.hp);this.report.healing+=u.hp;u.target=null;u.nextAttack=this.time+.5;u.nextSkill=Math.max(u.nextSkill,this.time+2);this.effect('revive',u.x,u.y,{life:1.5,radius:50});this.event('revive',{name:u.name,team:u.team})}
 summonSoldiers(owner,count,x,y,extra={}){for(let i=0;i<count;i++){const a=i*2.399,r=12+Math.sqrt(i)*10;this.addSoldier(owner,x+Math.cos(a)*r,y+Math.sin(a)*r,owner.soldierStats,{summoned:true,spawnAt:this.time,...extra})}this.effect('summon',x,y,{radius:65,life:1.2});}
 clone(owner,original,scale=1,duration=15){const u=this.addUnit({...original,id:undefined,relic:{},team:owner.team,group:owner.group,ownerId:owner.id,x:owner.x+(this.random()-.5)*70,y:owner.y+(this.random()-.5)*70,alive:true,hp:original.maxHp*scale,maxHp:original.maxHp*scale,buffs:[],summoned:true,isHero:true,portrait:original.portrait,name:original.name+'·幻影',expires:this.time+duration,nextAttack:this.time+.4,nextSkill:this.time+(original.skill.cooldown||5),passive:null,damageDone:0,deathCount:0});if(u){u.spawnAt=this.time}return u}
 trySkill(u){if(!u.alive||this.has(u,'silence')||this.has(u,'stun')||this.has(u,'sheep')||this.time<u.nextSkill)return false;if(this.random()>u.skill.chance)return false;this.castHero(u);return true}
 castHero(u,opening=false){const s=u.skill;if(!u.alive)return;u.nextSkill=this.time+(s.cooldown||999)+((u.slowSkillUntil||0)>this.time?5:0);this.report.casts++;u.casts=(u.casts||0)+1;u.poseStart=this.time;u.poseDuration=.65;u.poseType='cast';u.anim='cast';u.animUntil=this.time+.65;if(!u.summoned)this.options.onSkillVoice?.(u.heroId,s.effect);this.event('skill',{name:u.name,skill:s.name,team:u.team,id:u.id});this.effect('skillname',u.x,u.y-42,{text:s.name,life:1.3,color:u.team==='ally'?'#c8f7ff':'#ffd7b4'});
  if(u.relic?.healOnCast)this.heal(u,u.maxHp*u.relic.healOnCast,u);
  if(u.spellCurse)this.damage(u,this.attackOf(u)*.65,this.unitIndex.get(u.spellCurse),'curse',{trueDamage:true});
  const target=this.pick(u),center=target?{x:target.x,y:target.y,group:target.group}:u,own=this.squad(u),f=s.coefficient||1,damage=s.damage||this.attackOf(u)*1.8;
  const near=(at=u,r=s.radius,n=s.targetCount,hero=false)=>this.targets(u,at,r,n,'enemy',hero),friend=(hero=false)=>this.targets(u,u,s.radius||2000,s.targetCount,'ally',hero);
  const hit=(targets,kind=s.effect,n=damage)=>{this.effect(kind,center.x,center.y,{radius:s.radius||65,life:.8,team:u.team});for(const v of targets)this.damage(v,n,u,'skill',{pierce:s.effect==='hammer'})};
  const multihit=(at,kind=s.effect)=>{for(let i=0;i<(s.hits||1);i++)this.delay(i*.3,()=>{if(u.alive)hit(near(at,s.radius,s.targetCount),kind)})};
  switch(s.effect){
   case 'stun':case 'counter':case 'whirlwind':{const targets=near(u);for(let i=0;i<s.hits;i++)this.delay(i*.22,()=>{for(const v of targets.filter(v=>v.alive)){this.damage(v,damage,u,'skill');if(s.duration)this.buff(v,'stun',1,s.duration,u.id)}this.effect(s.effect,u.x,u.y,{radius:s.radius,life:.6})});break}
   case 'fire':case 'lightning':multihit(center);break;
   case 'tracking':for(const v of this.enemies(u).filter(v=>v.isHero))this.launch(u,v,damage,'tracking','skill');u.attack*=1.1;break;
   case 'invincible':this.buff(u,'invincible',1,s.duration,u.id);this.effect('shield',u.x,u.y,{life:1.2,radius:45});break;
   case 'weaken':for(const v of near(u).filter(v=>!v.isHero))this.buff(v,'attack',1-.53*f,s.duration,u.id);break;
   case 'viking':for(let i=0;i<4;i++)this.clone(u,u,.6,999);break;
   case 'sheep':for(const v of near(center)){if(!v.immuneSheep)this.buff(v,'sheep',1,s.duration,u.id)}this.effect('sheep',center.x,center.y,{radius:s.radius,life:1});break;
   case 'hammer':{const ts=near(u,s.radius,99,true).sort((a,b)=>a.hp-b.hp).slice(0,2);hit(ts,'lightning');for(const v of ts)this.buff(v,'stun',1,s.duration,u.id);break}
   case 'holyshield':for(const v of own){this.buff(v,'physicalResist',1-.65*f,999,u.id);v.immuneSheep=true;v.immuneCrit=true}break;
   case 'charm':for(const v of near(u,s.radius,99,true).sort((a,b)=>this.attackOf(b)-this.attackOf(a)).slice(0,2)){v.attack*=1-.65*f;this.effect('charm',v.x,v.y,{life:1.5})}break;
   case 'heal':{const ts=this.friends(u).filter(v=>dist(u,v)<=s.radius).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,s.targetCount);for(const v of ts)this.heal(v,damage,u);this.effect('healwave',u.x,u.y,{radius:160,life:1.2});break}
   case 'execute':{const pool=near(u,s.radius,99,true),v=pool[Math.floor(this.random()*pool.length)];if(v)this.launch(u,v,v.maxHp*10,'execute','execute');break}
   case 'silence':{const pool=near(u,s.radius,99,true),v=pool[Math.floor(this.random()*pool.length)];if(v){this.buff(v,'silence',1,s.duration,u.id);this.effect('silence',v.x,v.y,{life:1.5})}break}
   case 'holystrike':hit(near(u),'holystrike');for(const v of own.slice(0,18))this.heal(v,2886*f,u);break;
   case 'shrink':for(const v of near(u)){v.maxHp*=1-.35*f;v.hp=Math.min(v.hp*(1-.35*f),v.maxHp);this.effect('curse',v.x,v.y)}break;
   case 'mark':{const v=near(u,s.radius,99,true).sort((a,b)=>b.defense-a.defense)[0];if(v){v.defense=-v.defense*.4;v.dodge=0;this.effect('mark',v.x,v.y,{life:2})}break}
   case 'stunbomb':hit(near(center),'bomb');for(const v of near(center))this.buff(v,'stun',1,s.duration,u.id);break;
   case 'warcry':for(const v of friend().filter(v=>!v.isHero))this.buff(v,'attack',1+.55*f,s.duration,u.id);this.effect('warcry',u.x,u.y,{radius:s.radius,life:1.2});break;
   case 'crit':u.critBonus=2.5*f;break;
   case 'blood':{const v=near(u,s.radius,1,true)[0];if(v)for(let i=1;i<=4;i++)this.delay(i*2,()=>this.damage(v,u.maxHp*.18*f,u,'skill',{trueDamage:true}));this.effect('blood',v?.x||u.x,v?.y||u.y,{life:2});break}
   case 'inspire':{const pool=friend(true),v=pool[Math.floor(this.random()*pool.length)];if(v){v.attack*=1+.65*f;this.effect('warcry',v.x,v.y,{radius:45,life:1})}break}
   case 'antiheal':hit(near(u),'holystrike');for(const v of near(u))this.buff(v,'healing',1-.9*f,999,u.id);break;
   case 'greaterheal':{const ts=friend(true).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,2);for(const v of ts){this.heal(v,damage,u);for(let i=1;i<=4;i++)this.delay(i,()=>this.heal(v,3795*f,u))}break}
   case 'poisonarrow':{const pool=near(u,s.radius,99,true),v=pool[Math.floor(this.random()*pool.length)];if(v){this.launch(u,v,damage,'poison','skill');v.slowSkillUntil=this.time+s.duration;v.nextSkill+=5}break}
   case 'resistaura':case 'healaura':case 'faith':u.passive=s.effect;this.zones.push({kind:s.effect,owner:u.id,team:u.team,x:u.x,y:u.y,radius:s.radius,until:this.time+(s.duration||999),next:this.time+1,amount:damage,follow:true});break;
   case 'will':case 'reflect':case 'regenerate':case 'stone':case 'arcanearrow':case 'antidodge':case 'tenacity':for(const v of own){v.passive=s.effect;if(s.effect==='regenerate')v.regenAmount=damage;if(s.effect==='tenacity')this.buff(v,'soldierResist',1-.75*f,999,u.id)}break;
   case 'soul':case 'tribe':case 'berserk':u.passive=s.effect;break;
   case 'morale':if(u.team==='ally')this.morale=Math.min(100,this.morale+Math.round(75*f));break;
   case 'agility':u.attack*=1+.7*f;for(const v of own.filter(v=>!v.isHero))v.dodge=u.dodge*1.1;break;
   case 'illusion':{const pool=near(u,s.radius,99,true),v=pool[Math.floor(this.random()*pool.length)];if(v)this.clone(u,v,.5,s.duration);break}
   case 'arcane':for(const v of own.filter(v=>!v.isHero))v.arcane=.24*f;break;
   case 'absorb':for(const v of [u,...friend(true).filter(v=>v!==u).slice(0,1)]){this.buff(v,'absorb',1,s.duration,u.id);this.effect('shield',v.x,v.y,{life:1.2,radius:40})}break;
   case 'mech':{const v=this.enemies(u).sort((a,b)=>dist(b,u)-dist(a,u))[0];if(v){const m=this.clone(u,u,2,15);if(m){m.x=v.x-35;m.y=v.y;m.kind='dragon';m.portrait=null;m.name='机械喷火龙';m.attack=u.attack*2;m.defense=u.defense*2;m.range=140;m.skill={trigger:'none',effect:'none'};}}break}
   case 'reinforce':this.summonSoldiers(u,s.targetCount,u.x,u.y);break;
   case 'ambush':this.summonSoldiers(u,s.targetCount,center.x+(u.team==='ally'?65:-65),center.y);break;
   case 'slowshot':hit(near(center),'bomb');for(const v of near(center))this.buff(v,'attackSpeed',.5,999,u.id);break;
   case 'revive':for(const v of this.units.filter(v=>!v.alive&&v.isHero&&!v.summoned&&v.team===u.team&&dist(v,u)<=s.radius).sort((a,b)=>dist(a,u)-dist(b,u)).slice(0,2))this.revive(v,damage,u);break;
   case 'fountain':this.zones.push({kind:'fountain',owner:u.id,team:u.team,x:center.x,y:center.y,radius:80,until:this.time+s.duration,next:this.time,amount:damage,count:18});break;
   case 'rowbuff':for(const v of this.friends(u).filter(v=>Math.abs(v.y-u.y)<80&&!v.isHero))this.buff(v,'attack',1+.4*f,s.duration,u.id);break;
   case 'king':u.attack*=1+.6*f;this.summonSoldiers(u,u.soldierCount,u.x,u.y);break;
   case 'multishot':multihit(center);for(const v of near(center))this.buff(v,'defense',1-.55*f,999,u.id);break;
   case 'apple':for(const v of friend(true).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,5)){v.apple=1;this.effect('shield',v.x,v.y,{life:.7})}break;
   case 'shockaura':case 'judgement':case 'weaktrap':this.zones.push({kind:s.effect,owner:u.id,team:u.team,x:s.effect==='shockaura'?u.x:center.x,y:s.effect==='shockaura'?u.y:center.y,radius:s.radius,until:this.time+s.duration,next:this.time,follow:s.effect==='shockaura'});break;
   case 'prayer':{const a=this.friends(u).filter(v=>v.isHero).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],b=this.enemies(u).filter(v=>v.isHero).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(a)this.heal(a,damage,u);if(b)this.damage(b,damage,u,'skill');break}
   case 'windpower':for(const v of own){v.attack*=1+.65*f;v.luck*=1.65}break;
   case 'windguard':for(const v of own){v.hp*=1+.65*f;v.maxHp*=1+.65*f;v.defense*=1+.65*f}break;
   case 'monkey':for(let i=0;i<clamp(1+Math.floor((1-u.hp/u.maxHp)/.2),1,4);i++){const c=this.clone(u,u,.2,5);if(c){c.returnHealth=true;c.skill={trigger:'none',effect:'none'}}}break;
   case 'plague':{const ts=near(center,Math.max(100,s.radius),99),v=ts[Math.floor(this.random()*ts.length)];if(v){v.plague={owner:u.id,damage,next:this.time+1,end:this.time+3};this.effect('poison',v.x,v.y,{life:1.4})}break}
   case 'skeleton':{const ts=near(u,s.radius,99),v=ts[Math.floor(this.random()*ts.length)];if(v){this.damage(v,damage,u,'skill');if(v.alive)for(let i=0;i<2;i++){const c=this.clone(u,u,.36,999);if(c){c.kind='skeleton';c.portrait=null;c.x=v.x+(i?20:-20);c.y=v.y;c.attack=u.attack*.36;c.skill={trigger:'none',effect:'none'};c.name='骷髅'}}}break}
   case 'spellcurse':{const ts=near(u,s.radius,99,true),v=ts[Math.floor(this.random()*ts.length)];if(v){this.damage(v,damage,u,'skill');v.spellCurse=u.id}break}
   case 'tarot':{const n=Math.floor(this.random()*3),c=this.clone(u,u,.7,18);if(c){c.kind=['demon','skeleton','mage'][n];c.portrait=null;c.name=['恶魔','死神','女祭司'][n];c.skill=n===2?{name:'塔罗治疗',trigger:'interval',cooldown:4,chance:1,radius:180,targetCount:6,damage:u.attack,hits:1,effect:'heal'}:{trigger:'none',effect:'none'};c.attack*=n===1?1.5:1;c.range=n===2?200:35}break}
   case 'napoleon':u.luck+=20;for(const v of own.filter(v=>!v.isHero))v.napoleon=true;break;
   case 'mirror':{const v=this.friends(u).filter(v=>v.isHero&&v!==u&&!v.summoned).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(v)this.clone(u,v,1,s.duration);break}
   case 'explosive':u.passive='explosive';u.arcane=2*f;break;
   case 'sacrifice':for(const v of this.enemies(u).filter(v=>v.group===center.group))this.buff(v,'vulnerable',this.mod(v,'vulnerable')+f,s.duration,u.id);this.effect('curse',center.x,center.y,{radius:90,life:1.3});break;
   case 'strike':if(target)this.damage(target,damage,u,'skill');break;
  }
 }
 launch(source,target,damage,type,kind='attack',extra=0){const distance=dist(source,target),duration=clamp(distance/(type==='magic'?340:600),.15,1.5);this.projectiles.push({id:this.nextId++,source:source.id,target:target.id,x:source.x,y:source.y,startX:source.x,startY:source.y,endX:target.x,endY:target.y,born:this.time,duration,damage,type,kind,extra,team:source.team});}
 attack(u,v){u.inContact=true;u.nextAttack=this.time+u.interval/Math.max(.15,this.mod(u,'attackSpeed'));u.poseStart=this.time;u.poseDuration=.64;u.poseType='attack';u.anim='attack';u.animUntil=this.time+.64;u.facing=v.x>=u.x?1:-1;
  for(const z of this.zones)if(z.team!==u.team&&z.until>this.time&&dist(u,z)<=z.radius){if(z.kind==='judgement')this.damage(u,this.attackOf(u)*.3,this.unitIndex.get(z.owner),'skill',{trueDamage:true});if(z.kind==='shockaura'&&this.random()<.54){this.buff(u,'stun',1,5,z.owner);return}}
  if(u.kind==='mage') {
    u.poseType='cast';u.anim='cast';u.animUntil=this.time+.64;
    this.effect('staffcast',v.x,v.y,{sourceX:u.x,sourceY:u.y,owner:u.id,target:v.id,team:u.team,life:.36});
  }
  this.delay(.24,()=>{if(!u.alive||!v.alive||this.has(u,'stun'))return;
  const mist=v.buffs.find(b=>b.key==='mist'&&b.until>this.time)?.value||0,dodge=Math.min(.95,v.dodge/(v.dodge+300)+mist);if(!this.has(u,'sureHit')&&this.random()<dodge){this.effect('number',v.x,v.y-15,{text:'闪避',life:.6,color:'#e2ece5'});if(u.passive==='antidodge'){this.buff(u,'attack',4,6,u.id);this.buff(u,'sureHit',1,6,u.id)}if(u.isHero&&u.skill.trigger==='attack')this.trySkill(u);return}
  let n=this.attackOf(u);if(!v.immuneCrit&&this.random()<Math.min(.6,u.luck/(u.luck+180)))n*=1.5+(u.critBonus||0);if(u.passive==='arcanearrow'&&v.skillHits)n*=4;if(u.enraged&&!v.isHero)n=v.maxHp*10;
  const extra=(u.arcane?this.attackOf(u)*u.arcane:0)+(u.napoleon&&!v.isHero&&v.level<=u.level+30?v.maxHp*.25:0);u.napoleon=false;
  if(u.kind==='mage') {
    this.damage(v,n,u,'attack');
    if(extra)this.damage(v,extra,u,'arcane',{trueDamage:true});
  }else if(u.range>100){const type=['archer','crossbow','mountedArcher'].includes(u.kind)?'arrow':u.kind==='gunner'?'bullet':u.kind==='giant'?'rock':u.kind==='dragon'?'fireball':'magic';this.launch(u,v,n,type,'attack',extra)}else{this.effect('slash',v.x,v.y,{life:.25,angle:Math.atan2(v.y-u.y,v.x-u.x),team:u.team});this.damage(v,n,u);if(extra)this.damage(v,extra,u,'arcane',{trueDamage:true})}
  if(u.isHero&&u.skill.trigger==='attack')this.trySkill(u);
  });
 }
 castMorale(id,point){if(this.result||this.paused)return{ok:false,message:this.paused?'请先继续战斗':'战斗已结束'};const d=R.academy.find(x=>x.id===id);if(!d)return{ok:false,message:'未知技能'};if(this.options.lordLevel&&(root.MW_JOURNEY?.academyUnlock[id]||1)>this.options.lordLevel)return{ok:false,message:'该项目尚未解锁'};const level=this.academy[id]||1,s=R.academyStats(id,level);if((this.moraleCooldowns[id]||0)>this.time)return{ok:false,message:'技能冷却中'};if(this.morale<s.cost)return{ok:false,message:'士气不足'};this.morale-=s.cost;this.moraleCooldowns[id]=this.time+d.cd;const x=clamp(point?.x??460,45,1555),y=clamp(point?.y??400,50,750);
  const group='support-'+id;if(!this.companies[group])this.registerCompany(group,'ally',d.name,null);Object.assign(this.companies[group],{academyId:id,academyLevel:level});this.options.onSkillVoice?.('academy-'+id,id);
  this.event('morale',{skill:d.name,x,y,cost:s.cost});this.effect(id==='bomb'?'bomb':'summon',x,y,{radius:110,life:1.3});
  if(['militia','ninja','giant','dragon'].includes(id)){const kind={militia:'militia',ninja:'ninja',giant:'giant',dragon:'dragon'}[id],count=s.count||1;for(let i=0;i<count;i++){const a=i*2.399,r=12+Math.sqrt(i)*11;const unit=this.addUnit({team:'ally',group:'support-'+id,ownerId:0,name:d.name,kind,isHero:false,summoned:true,spawnAt:this.time,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,hp:s.hp,maxHp:s.hp,attack:s.attack,defense:s.defense,luck:25,dodge:id==='ninja'?80:20,speed:id==='ninja'?90:id==='giant'?25:50,range:id==='giant'?230:id==='dragon'?160:25,interval:id==='ninja'?.7:id==='giant'?2.2:1.3,level,expires:Infinity});if(id==='dragon'&&unit){unit.hatchUntil=this.time+3;unit.range=160}}}
  else if(id==='bomb'){for(const v of this.alive('enemy').filter(v=>dist(v,{x,y})<=110))this.damage(v,s.damage,this.academySource('bomb','爆弹'),'skill')}
  else if(id==='blessing')this.zones.push({kind:'blessing',team:'ally',x,y,radius:135,until:this.time+d.duration,next:this.time,amount:s.heal});
  else if(id==='mist')this.zones.push({kind:'mist',team:'ally',x,y,radius:140,until:this.time+d.duration,next:this.time,amount:s.dodge});return{ok:true};
 }
 tick(dt){if(this.result||this.paused)return;dt=Math.min(.1,Math.max(0,dt));this.time+=dt;const due=this.queue.filter(q=>q.time<=this.time);this.queue=this.queue.filter(q=>q.time>this.time);for(const q of due)q.fn();
  for(const p of this.projectiles){const v=this.unitIndex.get(p.target);if(v?.alive){p.endX=v.x;p.endY=v.y}if(this.time-p.born>=p.duration){p.done=true;const source=this.unitIndex.get(p.source);if(v?.alive){if(p.kind==='execute')this.kill(v,source);else{this.damage(v,p.damage,source,p.kind);if(p.extra)this.damage(v,p.extra,source,'arcane',{trueDamage:true})}if(p.type==='rock'&&source)for(const nearby of this.alive(v.team).filter(n=>n!==v&&dist(n,v)<35).slice(0,5))this.damage(nearby,p.damage*.45,source,'attack');this.report.projectileHits++;this.effect(p.type==='magic'?'spark':'impact',p.endX,p.endY,{life:.35,color:p.team==='ally'?'#a5e9ff':'#ffd6a0'})}else this.report.projectileMisses++;}}
  this.projectiles=this.projectiles.filter(p=>!p.done);this.effects=this.effects.filter(e=>this.time-e.born<e.life);this.zones=this.zones.filter(z=>z.until>this.time);
  for(const z of this.zones){const owner=this.unitIndex.get(z.owner);if(z.follow&&owner){z.x=owner.x;z.y=owner.y;if(!owner.alive){z.until=0;continue}}if(z.next<=this.time){z.next=this.time+1;let ts=this.alive(z.kind==='weaktrap'?(z.team==='ally'?'enemy':'ally'):z.team).filter(v=>dist(v,z)<=z.radius);if(z.count)ts=ts.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,z.count);for(const v of ts){if(['fountain','blessing','healaura'].includes(z.kind))this.heal(v,z.amount,owner||(z.kind==='blessing'?this.academySource('blessing','战争祝福'):null));if(z.kind==='mist')this.buff(v,'mist',z.amount/100,1.1,'morale');if(z.kind==='resistaura')this.buff(v,'skillResist',.25,1.1,z.owner);if(z.kind==='faith')this.buff(v,'attack',1.5,1.1,z.owner);if(z.kind==='weaktrap')this.buff(v,'attack',.25,1.1,z.owner)}}}
  const alive=this.alive(),grid=new Map();for(const u of alive){const k=Math.floor(u.x/24)+','+Math.floor(u.y/24);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(u)}
  for(const u of alive){u.prevX=u.x;u.prevY=u.y;u.buffs=u.buffs.filter(b=>b.until>this.time);if(u.expires<=this.time){if(u.returnHealth)this.heal(this.unitIndex.get(u.ownerId),u.hp,u);this.kill(u,null,true);continue}if(u.hatchUntil>this.time)continue;
   if(u.plague){const p=u.plague,source=this.unitIndex.get(p.owner);if(p.next<=this.time){p.next+=1;this.damage(u,p.damage,source,'skill')}if(p.end<=this.time){const next=this.alive(u.team).find(v=>v!==u&&!v.plague&&dist(v,u)<=100);if(next)next.plague={...p,next:this.time+1,end:this.time+3};else this.kill(u,source);u.plague=null}}
   if(!u.alive)continue;if(u.passive==='regenerate'){this.heal(u,(u.regenAmount||0)*dt*(2-u.hp/u.maxHp),u)}
   if(u.isHero&&u.skill.trigger==='health'&&u.hp/u.maxHp<.5&&!u.healthTriggered){u.healthTriggered=true;this.castHero(u)}
   if(this.has(u,'stun')||this.has(u,'sheep'))continue;
   if(u.isHero&&u.skill.trigger==='interval'&&this.time>=u.nextSkill&&!this.has(u,'silence'))this.castHero(u);
   let v=this.unitIndex.get(u.target);if(!v?.alive||this.time>=u.nextSeek){v=this.pick(u,u.kind==='ninja');if(!v)v=this.pick(u);u.target=v?.id;u.nextSeek=this.time+.8+this.random()*.6}if(!v)continue;
   const d=dist(u,v);if(d>u.range){if(u.kind==='cavalry'&&d>140&&this.time>=(u.chargeCheck||0)){u.chargeCheck=this.time+3+this.random()*3;if(this.random()<.28){u.chargeUntil=this.time+.85;this.event('charge',{id:u.id,team:u.team});}}
const charging=u.kind==='cavalry'&&(u.chargeUntil||0)>this.time;
const speed=u.speed*this.mod(u,'speed')*(charging?1.35:1),move=Math.min(speed*dt,d-u.range+1);u.x+=(v.x-u.x)/d*move;u.y+=(v.y-u.y)/d*move;u.anim='walk';u.facing=v.x>=u.x?1:-1;
   }else if(this.time>=u.nextAttack)this.attack(u,v);else if(u.animUntil<=this.time)u.anim='idle';
   const gx=Math.floor(u.x/24),gy=Math.floor(u.y/24);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const n of grid.get((gx+a)+','+(gy+b))||[]){if(n===u||!n.alive)continue;let dx=u.x-n.x,dy=u.y-n.y,dd=dx*dx+dy*dy;const r=u.isHero||n.isHero?22:15;if(dd<r*r){if(dd<.01){dx=Math.sin(u.id*7.13);dy=Math.cos(u.id*7.13);dd=1}const d=Math.sqrt(dd),push=(r-d)*.18;u.x+=dx/d*push;u.y+=dy/d*push}}
   // Until the captain reaches contact, regular soldiers keep the marching order.
   if(!u.isHero&&!u.summoned&&!u.inContact){
     const captain=this.unitIndex.get(u.ownerId);
     if(captain?.alive&&!captain.inContact&&!this.has(captain,'stun')&&!this.has(captain,'sheep')){
       u.x=u.team==='ally'?Math.min(u.x,captain.x-10):Math.max(u.x,captain.x+10);
     }
   }
   u.x=clamp(u.x,15,1585);u.y=clamp(u.y,25,775);
  }
  const a=this.alive('ally').length,b=this.alive('enemy').length;
  const pendingRevive=this.units.some(u=>!u.alive&&u.reviveAt>this.time);
  if(!pendingRevive&&(!a||!b))this.finish(!a&&!b?'draw':a?'ally':'enemy');else if(this.time>=this.limit)this.finish('draw');
 }
 finish(winner){if(this.result)return;this.result={winner,time:this.time,report:{...this.report},byHero:{...this.byHero},companies:Object.values(this.companies).map(row=>({...row}))};this.event('finish',{winner});}
}
const api={Battle,clamp,dist};root.MW_BATTLE=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
