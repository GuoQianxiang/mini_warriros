(function(root){'use strict';
const J=root.MW_JOURNEY||(typeof require==='function'?require('./journey-rules.js'):null);
const armory=root.MW_ARMORY||(typeof require==='function'?require('./armory.js'):null);
const atlas=root.MW_COMBAT_DATA||(typeof require==='function'?require('./combat-data.js'):{});
const heroXP=[[1,0],[80,16772702],[100,31547678],[150,91721713],[180,164653277],[200,264469493],[240,656402462],[275,1150000000]];
const troopGold=[[1,0],[100,1005151],[200,17332239],[300,91647885],[400,298585951],[480,631059796],[550,1061107761]];
function cumulative(table,level){level=Math.max(1,level);for(let i=1;i<table.length;i++){if(level<=table[i][0]){const [a,x]=table[i-1],[b,y]=table[i];const t=(level-a)/(b-a);return Math.round(x===0?y*Math.pow(t,2.5):Math.exp(Math.log(x)+(Math.log(y)-Math.log(x))*t))}}return table.at(-1)[1]}
function xpAt(level){return cumulative(heroXP,Math.min(275,level))}
function levelFromXP(xp){let lo=1,hi=275;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(xpAt(mid)<=xp)lo=mid;else hi=mid-1}return lo}
function fresh(){return{level:1,totalXP:0,xp:0,activeLv:1,relicLv:0,soldierLevel:1,soldiers:18,skillXP:0,troopTier:1,troopBranch:0,skillLv:1,training:0}}
function migrate(p,oldSchema){const x={...fresh(),...p};if(oldSchema<6){x.relicLv=p.relicLv??p.skillLv??0;x.activeLv=p.activeLv||1;x.soldierLevel=p.soldierLevel||Math.min(550,x.level*2);x.totalXP=xpAt(x.level)+(p.xp||0);x.troopTier=p.troopTier||1;}x.activeLv=Math.max(1,Math.min(12,x.activeLv));x.relicLv=Math.min(5,x.relicLv);x.level=Math.max(1,Math.min(275,x.level));x.soldierLevel=Math.max(1,Math.min(550,x.level*2,x.soldierLevel));x.soldiers=Math.max(18,Math.min(30,x.soldiers));x.skillLv=x.activeLv;return x}
function addXP(p,amount,cap=275){const before=p.level;p.totalXP=Math.min(xpAt(275),Math.max(xpAt(p.level),p.totalXP||0)+amount);p.level=Math.min(cap,levelFromXP(p.totalXP));p.xp=p.totalXP-xpAt(p.level);return p.level-before}
const classes={
 '步兵':{kind:'infantry',range:25,speed:39,interval:1.2,tiers:['步兵','精锐步兵','十字军','链甲兵'],hp:1,atk:1,def:1},
 '盾兵':{kind:'shield',range:24,speed:30,interval:1.6,tiers:['盾兵','精锐盾兵','大盾兵','神殿盾兵'],hp:1.35,atk:.7,def:1.6},
 '枪兵':{kind:'spear',range:43,speed:38,interval:1.45,tiers:['长枪兵','精锐长枪兵','长戟兵','斯巴达'],hp:.95,atk:1.2,def:.95},
 '骑兵':{kind:'cavalry',range:31,speed:78,interval:1.3,tiers:['骑兵','精锐骑兵','突击骑兵','圣殿骑兵'],hp:1.25,atk:1.1,def:1.05},
 '弓骑':{kind:'mountedArcher',range:230,speed:65,interval:1.7,tiers:['弓骑兵','精锐弓骑兵','帕提亚弓骑','游牧弓骑'],hp:.9,atk:.9,def:.75},
 '弓兵':{kind:'archer',range:270,speed:40,interval:1.55,tiers:['弓箭手','精锐弓箭手','长弓兵','游侠'],hp:.65,atk:1.35,def:.65},
 '弩兵':{kind:'crossbow',range:245,speed:37,interval:1.8,tiers:['弩兵','精锐弩兵','重弩兵','刺客'],hp:.75,atk:1.25,def:.7},
 '火枪':{kind:'gunner',range:250,speed:34,interval:2,tiers:['火枪兵','精锐火枪兵','重火枪兵','火枪游击兵'],hp:.7,atk:1.4,def:.7},
 '法师':{kind:'mage',range:245,speed:30,interval:1.9,tiers:['魔法师','精锐魔法师','战斗法师','奥能学徒'],hp:.65,atk:1.25,def:.65},
 '蛮法':{kind:'mage',range:245,speed:30,interval:1.9,tiers:['蛮族法师','精锐蛮法','蛮族祭司','蛮族术士'],hp:.8,atk:1.2,def:.65},
 '蛮骑':{kind:'cavalry',range:31,speed:78,interval:1.3,tiers:['野蛮骑兵','精锐蛮骑','重装蛮骑','狂暴蛮骑'],hp:1.3,atk:1.1,def:.8},
 '特殊':{kind:'infantry',range:35,speed:39,interval:1.2,tiers:['武僧','精锐武僧','禁卫武僧','斗战武僧'],hp:1.1,atk:1.2,def:1}
};
const overrides={'hero-16':'法师','hero-17':'骑兵','hero-22':'步兵','hero-24':'法师','hero-30':'盾兵','hero-32':'弩兵','hero-33':'法师','hero-38':'步兵','hero-42':'弓骑','hero-44':'步兵','hero-45':'法师','hero-50':'弓骑','hero-52':'步兵','hero-54':'蛮法','hero-58':'特殊','hero-59':'弩兵','hero-62':'法师','hero-64':'骑兵','hero-65':'弓兵','hero-67':'骑兵','hero-68':'盾兵','hero-71':'骑兵'};
function className(h){return overrides[h.id]||(classes[h.type]?h.type:'步兵')}
function classOf(h){return classes[className(h)]}
function troopName(h,p){const names=classOf(h).tiers;return names[p.troopTier===3?2+(p.troopBranch||0):Math.max(0,(p.troopTier||1)-1)]}
function relicBonuses(h,p){const out={hero:{},soldier:{},skillDamage:0,healOnCast:0,opening:false};if(h.common||p.level<100)return out;for(const line of (h.relicEffects||[]).slice(0,p.relicLv||0)){const m=line.match(/^(英雄|士兵)(攻击力?|血量|生命值?|防御力?|射程|幸运值?|闪避值?)\+([\d.]+)(%?)/);if(m){const k=/攻击/.test(m[2])?'attack':/血量|生命/.test(m[2])?'hp':/防御/.test(m[2])?'defense':/射程/.test(m[2])?'range':/幸运/.test(m[2])?'luck':'dodge';const bucket=out[m[1]==='英雄'?'hero':'soldier'];bucket[k+(m[4]?'Percent':'')]=(bucket[k+(m[4]?'Percent':'')]||0)+Number(m[3])/(m[4]?100:1)}const d=line.match(/^技能伤害\+([\d.]+)%/);if(d)out.skillDamage+=Number(d[1])/100;const heal=line.match(/^释放技能英雄回血([\d.]+)%/);if(heal)out.healOnCast=Number(heal[1])/100;if(line==='开场触发一次技能')out.opening=true}return out}
function applyBonuses(stats,bonus){for(const k of ['hp','attack','defense','range','luck','dodge'])stats[k]=Math.round((stats[k]||0)*(1+(bonus[k+'Percent']||0))+(bonus[k]||0));return stats}
const weapons={axe:{attack:196,luck:5,dodge:5},bow:{attack:168,luck:6,dodge:8},staff:{attack:180,luck:8,dodge:4}};
function heroStats(h,p){const ref=atlas[h.id],a=ref?.referenceStats||{hp:44000,attack:7100,defense:1800,luck:35,dodge:35},lv=p.level||1,scale=Math.pow((lv+12)/((ref?.referenceLevel||275)+12),1.14)*(h.common?[0,.35,.52,.72][h.rarity]:1);const st=applyBonuses({hp:Math.round(a.hp*scale),attack:Math.round(a.attack*scale),defense:Math.round(a.defense*scale),luck:a.luck,dodge:a.dodge,range:classOf(h).range,interval:classOf(h).interval},relicBonuses(h,p).hero);return armory.apply(st,p)}
function soldierStats(h,p){const c=classOf(h),t=p.troopTier||1,b=p.troopBranch||0,f=Math.pow((p.soldierLevel+20)/570,1.55),tier=1+(t-1)*.13;return applyBonuses({hp:Math.round(19068*f*c.hp*tier*(t===3&&b?1.18:1)),attack:Math.round(4471*f*c.atk*tier*(t===3&&!b?1.15:1)),defense:Math.round(589*f*c.def*tier),luck:25,dodge:20,range:c.range*(t===3&&!b&&c.range>100?1.15:1),interval:c.interval},relicBonuses(h,p).soldier)}
function skill(h,p){const s=atlas[h.id]?.skill||{name:'战斗训练',trigger:'attack',chance:.25,cooldown:6,radius:35,targetCount:1,damage:0,hits:1,duration:0,effect:'strike',description:'普通攻击25%概率发动强力攻击，造成180%攻击力伤害。',referenceSkillLevel:12,icon:h.portrait};const lv=p.activeLv||1,f=.35+.65*(lv-1)/11;return{...s,level:lv,referenceDamage:s.damage,damage:h.common?Math.round(heroStats(h,p).attack*1.8*f):s.damage?Math.round(s.damage*f*Math.pow((p.level+12)/287,.6)*(1+relicBonuses(h,p).skillDamage)):0,chance:s.chance,duration:s.duration,coefficient:f}}
const skillBooks={skillBooks:{xp:25,art:'book-green',name:'研习书'},redSkillBooks:{xp:100,art:'book-red',name:'精研书'},yellowSkillBooks:{xp:400,art:'book-gold',name:'秘典'}};
function skillCost(p){if(p.activeLv>=12)return null;return{gold:180*p.activeLv*p.activeLv,xp:100*p.activeLv*p.activeLv,level:p.activeLv*10}}
function feedSkill(state,p,key){const book=skillBooks[key],c=skillCost(p);if(!book||!c)return{ok:false,message:'技能已满级'};if((state[key]||0)<1)return{ok:false,message:'技能书不足'};if((p.skillXP||0)>=c.xp)return{ok:false,message:'经验充足，请先升阶'};state[key]--;p.skillXP=(p.skillXP||0)+book.xp;return{ok:true,message:'技能经验 +'+book.xp}}
function upgradeSkill(state,h,p){const c=skillCost(p);if(!c)return{ok:false,message:'主动技能已满级'};if(p.level<c.level)return{ok:false,message:'英雄达到 '+c.level+' 级后可升级'};if((state.gold||0)<c.gold||(p.skillXP||0)<c.xp)return{ok:false,message:'资源或技能经验不足'};state.gold-=c.gold;p.skillXP-=c.xp;p.activeLv++;p.skillLv=p.activeLv;return{ok:true}}
function trainingTotal(level){return Math.round(3*(level-1)+.4*(level*level-1))}
function soldierCost(p,steps=1){const target=Math.min(550,p.level*2,p.soldierLevel+steps);return{target,gold:Math.max(0,trainingTotal(target)-trainingTotal(p.soldierLevel))}}
function levelSoldiers(state,p,steps=1){if(!Number.isInteger(steps)||steps<1||steps>550)return{ok:false,message:'无效训练级数'};const c=soldierCost(p,steps);if(c.target<=p.soldierLevel)return{ok:false,message:'士兵等级上限为英雄等级的两倍，最高550级'};if(!Number.isFinite(state.gold)||(state.gold||0)<c.gold)return{ok:false,message:'金币不足'};state.gold-=c.gold;p.soldierLevel=c.target;return{ok:true}}
const tokenTiers=[{key:'soldierTokens',art:'soldier-tally',name:'青铜兵符'},{key:'silverTokens',art:'tally-silver',name:'白银兵符'},{key:'goldTokens',art:'tally-gold',name:'黄金兵符'}];
function expandCost(p){const i=p.soldiers-18;if(i<0||i>=12)return null;return{gold:80*(i+1)*(i+1),tokens:2+2*i,...tokenTiers[Math.floor(i/4)]}}
function expand(state,p){const c=expandCost(p);if(!c)return{ok:false,message:'军团人数已达到30人'};if((state.gold||0)<c.gold||(state[c.key]||0)<c.tokens)return{ok:false,message:'资源或'+c.name+'不足'};state.gold-=c.gold;state[c.key]-=c.tokens;p.soldiers++;return{ok:true}}
function promotionCost(p){return p.troopTier<3?{gold:p.troopTier===1?3000:12000,key:p.troopTier===1?'silverTokens':'goldTokens',tokens:p.troopTier===1?8:16}: {gems:20}}
function promote(state,p,branch=0){if(![0,1].includes(branch))return{ok:false,message:'无效兵种'};const next=(p.troopTier||1)+1,c=promotionCost(p);
 if(next<=3){const need=next===2?100:200;if(p.soldierLevel<need||p.level<need/2)return{ok:false,message:'需要士兵 '+need+' 级、英雄 '+need/2+' 级'};if((state.gold||0)<c.gold||(state[c.key]||0)<c.tokens)return{ok:false,message:'晋升材料不足'};state.gold-=c.gold;state[c.key]-=c.tokens;p.troopTier=next;p.troopBranch=branch;return{ok:true}}
 if(branch===p.troopBranch)return{ok:false,message:'已携带该兵种'};if((state.gems||0)<c.gems)return{ok:false,message:'转换分支需要补给'};state.gems-=c.gems;p.troopBranch=branch;return{ok:true}}
function relicCost(h,p){if(h.common||p.relicLv>=5)return null;const i=p.relicLv;return{gold:[6000,12000,20000,32000,50000][i],marks:[75,125,175,225,300][i],book:['skillBooks','redSkillBooks','yellowSkillBooks','yellowSkillBooks','yellowSkillBooks'][i],books:[5,5,5,10,20][i]}}
function upgradeRelic(state,h,p){if(p.level<100)return{ok:false,message:'英雄达到100级后开启圣物'};const c=relicCost(h,p);if(!c)return{ok:false,message:h.common?'普通英雄没有专属圣物':'圣物已满阶'};if((state.gold||0)<c.gold||(state.relicMarks||0)<c.marks||(state[c.book]||0)<c.books)return{ok:false,message:'金币、徽记或技能卷轴不足'};state.gold-=c.gold;state.relicMarks-=c.marks;state[c.book]-=c.books;p.relicLv++;return{ok:true}}
function bookXP(p){return Math.max(500,Math.round((xpAt(Math.min(275,p.level+1))-xpAt(p.level))*.25))}
function useBooks(state,p,count=1){if(!Number.isFinite(count)||count<1)return{ok:false,message:'无效数量'};count=Math.max(1,Math.min(100,Math.floor(count)));if(p.level>=J.heroCap(state.level))return{ok:false,message:'请先提升领主等级，英雄上限 '+J.heroCap(state.level)};if((state.xpBooks||0)<count)return{ok:false,message:'经验书不足'};let used=0,total=0,before=p.level;for(;used<count&&p.level<J.heroCap(state.level);used++){const amount=bookXP(p);total+=amount;addXP(p,amount,J.heroCap(state.level))}state.xpBooks-=used;return{ok:true,message:'经验 +'+total.toLocaleString()+'，提升 '+(p.level-before)+' 级'}}
const trainingHours=8,trainingPlans=[{id:'drill',currency:'gold',cost:120,factor:.5,name:'基础操练'},{id:'study',currency:'gold',cost:300,factor:1,name:'战术研修'},{id:'master',currency:'gems',cost:12,factor:1.5,name:'导师特训'},{id:'royal',currency:'gems',cost:24,factor:2,name:'皇家演练'}];
function trainingQuote(state,p,id){const t=trainingPlans.find(t=>t.id===id);if(!t)return null;return{...t,cost:t.currency==='gold'?Math.ceil(t.cost*(1+p.level/10)):t.cost+Math.floor(p.level/25),xp:Math.round(Math.max(1000,xpAt(Math.min(275,p.level+1))-xpAt(p.level))*t.factor)}}
function startTraining(state,id,plan,now=Date.now()){const p=state.heroProgress[id],q=p&&trainingQuote(state,p,plan),jobs=state.trainingJobs||[];if(!state.owned.includes(id)||!q)return{ok:false,message:'无效英雄'};if(now<(state.trainingClock||0))return{ok:false,message:'系统时间异常'};if(jobs.some(j=>j.heroId===id)||jobs.length>=(state.trainingExpansion?6:3))return{ok:false,message:'训练位置已占用'};if(p.level>=J.heroCap(state.level))return{ok:false,message:'请先提升领主等级'};if((state[q.currency]||0)<q.cost)return{ok:false,message:'训练资源不足'};state[q.currency]-=q.cost;state.trainingClock=now;state.trainingJobs=[...jobs,{heroId:id,plan,start:now,end:now+trainingHours*3600000,xp:q.xp,currency:q.currency,paid:q.cost}];return{ok:true}}
function claimTraining(state,id,now=Date.now()){const j=state.trainingJobs?.find(j=>j.heroId===id),p=state.heroProgress[id];if(!j||!p||now<j.end||now<(state.trainingClock||0))return{ok:false,message:'训练尚未完成'};state.trainingClock=now;addXP(p,j.xp,Math.max(p.level,J.heroCap(state.level)));state.trainingJobs=state.trainingJobs.filter(v=>v!==j);return{ok:true,xp:j.xp}}
function formationCap(level){return J.slots(level)}
const formationColumns=4,formationRows=7,formationCells=formationColumns*formationRows;
function transferTroops(fromHero,from,toHero,to){
 if(!fromHero||!toHero||fromHero.id===toHero.id||from===to)return{ok:false,message:'请选择另一位英雄'};
 if(classOf(fromHero).kind!==classOf(toHero).kind)return{ok:false,message:'只能转移同兵种部队'};
 if(from.soldierLevel>to.level*2||to.soldierLevel>from.level*2)return{ok:false,message:'英雄等级不足以承载转入部队'};
 for(const key of ['soldierLevel','soldiers','troopTier','troopBranch']){const old=from[key];from[key]=to[key];to[key]=old}
 return{ok:true};
}
// Preserve valid positions, then move legacy rear rows into free positions.
// Surplus heroes remain owned and available in the roster.
function fitLineup(ids,owned,level){
 const slots=Array(formationCells).fill(null),seen=new Set(),extra=[],cap=formationCap(level);
 for(let i=0;i<(ids?.length||0);i++){
  const id=ids[i];if(!owned.includes(id)||seen.has(id)||seen.size>=cap)continue;
  seen.add(id);if(i<formationCells)slots[i]=id;else extra.push(id);
 }
 for(const id of extra){const i=slots.indexOf(null);if(i>=0)slots[i]=id}
 return slots;
}
const api={trainingPlans,trainingQuote,startTraining,claimTraining,skillBooks,feedSkill,tokenTiers,promotionCost,fitLineup,troopPortrait,formationColumns,formationRows,formationCells,heroXP,troopGold,xpAt,levelFromXP,fresh,migrate,addXP,className,classOf,troopName,relicBonuses,weapons,heroStats,soldierStats,skill,skillCost,upgradeSkill,soldierCost,levelSoldiers,expandCost,expand,promote,relicCost,upgradeRelic,useBooks,bookXP,formationCap,transferTroops};function troopPortrait(h,p){return 'assets/troops/'+(p.soldierLevel>=100&&p.troopTier>=2?'':'basic/')+classOf(h).kind+'.png';}
root.MW_PROGRESSION=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
