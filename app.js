(()=>{
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const memoryStorage={};
function readStorage(name){try{const value=localStorage.getItem(name);return value===null?(memoryStorage[name]??null):value}catch(e){return memoryStorage[name]??null}}
function writeStorage(name,value){memoryStorage[name]=String(value);try{localStorage.setItem(name,String(value))}catch(e){}}
const rules=window.MW_RULES,P=window.MW_PROGRESSION,C=window.MW_CAMPAIGN,icon=window.MW_UI.icon;
let battle=null,battleRenderer=null,battleFrame=0,battleSpeed=1,lastBattleFrame=0,battleAccumulator=0,battleSettled=false,targetSkill="",gearPane="equipment",lastHudFrame=0,lastMoraleMarkup="";
const heroes=[...(Array.isArray(window.HEROES)?window.HEROES:[]).map(h=>({...h,rarity:4})),...rules.commons.map(h=>({...h}))];
const statArt=new Set(['heart','attack','defense','luck','dodge']);
const art=(name,cls="")=>'<img class="ui-icon '+cls+'" src="'+('assets/reference-ui/'+name+'.png')+'" alt="">';
const stars=h=>'<span class="stars rarity-'+h.rarity+'">'+"★".repeat(h.rarity)+"</span>";
const canonicalNames=["加拉哈德","尼克莱","雷哈德","沙佐","赫尔玛","萨齐","梅林","贝尔斯","威廉姆","乌利亚","卡特","希尔达","克撒","萨拉","凯丽","莫甘娜","兰斯洛特","坎农","罗宾汉","爱德华","贞德","列奥尼达斯","伊丽莎白","爱德华四世","高文","腓里努斯","赫德维格","熙德","屋大维","吉尔·德·莱斯","查理·马特","阿拉什","喀耳刻","伊格内修斯","锡德里克","尤金","海叶森思","沙默斯","阿纳托尔","塞思","特里姆","柏勒洛丰","玛莉·瑞德","朗纳尔","哲罗姆","曼托","阿喀琉斯","萨拉丁","查理大帝","埃纳尔","威廉·退尔","佩蒂弗","坎特洛","巴富特","帕里斯","艾琳","莱弗蒂","美猴王","利利克罗普","戴莉亚","布卢伊特","塔普斯特","崔莹","乙支文德","金庾信","拿破仑","鲍德温四世","君士坦丁","薇薇安","马可波罗","狮心王理查德","摩根·勒·菲"];
const classOverrides={
"hero-16":"法师","hero-17":"骑兵","hero-22":"步兵","hero-24":"法师","hero-30":"盾兵","hero-32":"弩兵",
"hero-33":"法师","hero-38":"步兵","hero-42":"弓骑","hero-44":"步兵","hero-45":"法师","hero-50":"弓骑",
"hero-52":"步兵","hero-54":"蛮法","hero-58":"特殊","hero-59":"弩兵","hero-62":"法师","hero-64":"骑兵",
"hero-65":"弓兵","hero-67":"骑兵","hero-68":"盾兵","hero-71":"骑兵"
};
const troopDefaults={"骑兵":"突击骑兵","弓骑":"帕提亚弓骑","步兵":"链甲兵","盾兵":"神殿盾兵","枪兵":"长枪兵","弓兵":"弓箭兵","弩兵":"弩兵","火枪":"火枪兵","法师":"战法师","蛮骑":"野蛮骑兵","蛮法":"野蛮法师","特殊":"特殊兵团"};
const heroName=h=>(/^hero-\d+$/.test(h.id)?canonicalNames[Number(h.id.slice(5))-1]:null)||h.fullName||h.name||"英雄";
const heroClass=h=>classOverrides[h.id]||(h.type&&h.type!=="待核对"&&h.type!=="三星"?h.type:"步兵");
const troopName=h=>(h.troopType&&h.troopType!=="兵种待核对"&&h.troopType!=="待核对"?h.troopType:troopDefaults[heroClass(h)]||"标准方阵");
const byId=id=>heroes.find(h=>h.id===id);
const fmt=n=>Number(n||0).toLocaleString("zh-CN");
const DEFAULT={
 account:"",energy:60,maxEnergy:60,gold:600,gems:35,tickets:0,
 trainingJobs:[],trainingExpansion:false,silverTokens:0,goldTokens:0,skillBooks:2,redSkillBooks:0,yellowSkillBooks:0,soldierTokens:5,xpBooks:2,chests:0,
 schemaVersion:8,campaignUnlocked:1,campaignWins:{},dailyWins:{},relicMarks:0,lastEnergyAt:Date.now(),moraleBooks:3,academyLevels:{},equipment:{},journey:{version:1,tutorial:0},level:1,xp:0,owned:["common-01","common-04","common-03"],
 formation:["common-01","common-04","common-03"],
 normalUsed:0,refreshDate:new Date().toISOString().slice(0,10),offers:[],heroProgress:{},stageWins:0,reports:[]
};
let inventoryTab="equipment",selectedItem="axe",inventoryPage=0;
let state=JSON.parse(JSON.stringify(DEFAULT)),authMode="login",screenBeforeBattle="mapView",selectedHero="hero-01",barracksTab="troop",benchPick="",selectedSlot=-1,battleTimerId=0,battleTick=0,currentStage=null,toastTimer=0;
let key=readStorage("mw245-active-save")||"mw245-prototype-v3";
const J=window.MW_JOURNEY;
const stages=C.all;
function progress(id){if(!state.heroProgress[id])state.heroProgress[id]=P.fresh();return state.heroProgress[id]}
function syncHeroes(){heroes.forEach(h=>{const p=progress(h.id);h.soldiers=p.soldiers;h.skillLv=p.activeLv;h.xp=p.totalXP})}
function dayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function regenerateEnergy(){const now=Date.now(),elapsed=Math.max(0,now-(state.lastEnergyAt||now)),gained=Math.floor(elapsed/300000);if(state.energy>=state.maxEnergy)state.lastEnergyAt=now;else if(gained){state.energy=Math.min(state.maxEnergy,state.energy+gained);state.lastEnergyAt=now-elapsed%300000}if(state.refreshDate!==dayKey()){state.dailyWins={};window.MW_TAVERN.restore(state)}}
function load(){
 let schema=6;try{const old=JSON.parse(readStorage(key)||(key==='mw245-prototype-v3'?readStorage('mw245save'):null)||'null');if(old){if(!old.journey)old.journey={version:1,tutorial:99,legacy:true,previousFormation:old.formation,previousSquads:old.squads};schema=old.schemaVersion||0;state={...state,...old,level:old.level??275}}}catch(e){}
 state.heroProgress=state.heroProgress||{};state.owned=[...new Set((state.owned||DEFAULT.owned).filter(id=>byId(id)))];if(!state.owned.length)state.owned=DEFAULT.owned.slice();
state.squadIndex=[0,1,2].includes(state.squadIndex)?state.squadIndex:0;
 state.squads=Array.from({length:3},(_,i)=>cleanLineup(state.squads?.[i]));
 state.formation=cleanLineup(state.formation);
 state.academyLevels={...state.academyLevels};state.equipment={...DEFAULT.equipment,...state.equipment};state.dailyWins={...state.dailyWins};state.campaignWins={...state.campaignWins};
 state.campaignUnlocked=Math.max(1,Math.min(25,state.campaignUnlocked||1));state.moraleBooks=Number.isFinite(state.moraleBooks)?state.moraleBooks:120;state.relicMarks=Number.isFinite(state.relicMarks)?state.relicMarks:900;
 for(const [id,p]of Object.entries(state.heroProgress))state.heroProgress[id]=P.migrate(p,schema);
 if(schema<5||!Array.isArray(state.offers)||state.offers.some(o=>!byId(o.id)||o.stars!==byId(o.id).rarity))state.offers=[];
 state.offers=state.offers.filter((o,i,a)=>!state.owned.includes(o.id)&&a.findIndex(t=>t.id===o.id)===i);
 if(schema<7)state.shopReady=state.offers.length>0;
 state.trainingJobs=Array.isArray(state.trainingJobs)?state.trainingJobs:[];state.silverTokens=state.silverTokens||0;state.goldTokens=state.goldTokens||0;state.claims={...state.claims};state.voyageWins={...state.voyageWins};
 try{state.arenaArmy=K.armyRows(state.arenaArmy,heroes,P,Armory)}catch{state.arenaArmy=[]}
 state.arenaWins=Math.max(0,Math.floor(Number(state.arenaWins)||0));
 regenerateEnergy();window.MW_TAVERN.restore(state);state.newEquipment={...state.newEquipment};state.equipmentSeen=equipmentTotals();
 state.schemaVersion=8;regenerateEnergy();syncHeroes();writeStorage(key,JSON.stringify(state));
}
function equipmentTotals(){const totals={...state.equipment};for(const id of state.owned)for(const item of Object.values(Armory.loadout(progress(id))))if(item)totals[item]=(totals[item]||0)+1;return totals}
function save(){for(const [id,n] of Object.entries(equipmentTotals())){if(n>(state.equipmentSeen?.[id]||0))state.newEquipment[id]=true}state.equipmentSeen=equipmentTotals();syncHeroes();writeStorage(key,JSON.stringify(state));refreshHud()}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function showModal(id){const el=$("#"+id);el.classList.add("show");el.setAttribute("aria-hidden","false")}
function hideModal(id){if(id==='stageModal'||id==='kingdomModal'&&bookMode==='market')music?.set('map');if(id==='academyConfirm')pendingUpgrade=null;if(id==='genericModal')archivedReport=null;const el=$("#"+id);el.classList.remove("show");el.setAttribute("aria-hidden","true")}
function showGeneric(title,body){$("#genericTitle").textContent=title;$("#genericBody").innerHTML=body;showModal("genericModal")}
function lordTarget(level){return J.lordTarget(level)}
function refreshHud(){
 ["energy","gold","gems"].forEach(id=>{const el=$("#"+id);if(el)el.textContent=id==="energy"?state.energy:fmt(state[id])});
 $("#energyCap").textContent="/"+state.maxEnergy;$("#playerLevel").textContent=state.level;$("#playerName").textContent=state.account||"dooby.No.2";const capped=state.level>=275,target=lordTarget(state.level),ratio=capped?1:Math.min(1,Math.max(0,state.xp/target));
 $("#playerXp").textContent=capped?"已满级":fmt(state.xp)+" / "+fmt(target);
 $("#lordMedal").setAttribute("aria-valuenow",String(Math.round(ratio*100)));
 $("#lordMedal").setAttribute("aria-valuetext",capped?"已满级":fmt(state.xp)+" / "+fmt(target));
 $("#lordArc").setAttribute("stroke-dasharray",(ratio*100)+" 100");
 ["tavernGold","barracksGold","inventoryGold","academyGold"].forEach(id=>$("#"+id).textContent=fmt(state.gold));
 ["tavernGems","barracksGems","inventoryGems","academyGems"].forEach(id=>$("#"+id).textContent=fmt(state.gems));

}
let mapCamera=null,music=null;
function setScreen(id){
 if(id==='voyageView'&&state.level<8)return toast('领主 8 级解锁远征');if(id==='arenaView'&&state.level<12)return toast('领主 12 级解锁斗兽场');
 if(id==='academyView')studyChapter='';
 if(id==='tavernView')switchTavern('shop');
 music?.set(id==='tavernView'?'tavern':id==='academyView'?'academy':id==='inventoryView'?'warehouse':id==='legionView'?'legion':'map');
 if(staging&&id!=='formationView'){staging=null;benchPick='';selectedSlot=-1}
 $('#bottomNav').hidden=!!staging;
 $$(".view").forEach(el=>el.classList.toggle("active",el.id===id));
 $$("#bottomNav button").forEach(el=>el.classList.toggle("active",el.dataset.screen===id));
 if(id==='voyageView')renderFrontier();if(id==='arenaView')renderArena();
 if(id==="mapView")renderMap();if(id==="tavernView")renderTavern();if(id==="barracksView")renderBarracks();if(id==="formationView")renderFormation();if(id==="inventoryView")renderInventory();if(id==="academyView")renderAcademy();if(id==="legionView")renderLegion();
}
function renderMap(){
 const frontier=Math.max(1,Math.min(C.main.length,state.campaignUnlocked));
 const nodes=C.main.slice(0,frontier),special=C.special.filter(n=>C.unlocked(state,n));
 const reveal=state.pendingPath===frontier&&!battle&&$('#mapView').classList.contains('active')&&frontier>1;
 const last=nodes[nodes.length-1],prior=nodes[nodes.length-2];
 const segment=(a,b,fresh)=>{
   const x=a.x*16,y=a.y*8,dx=(b.x-a.x)*16,dy=(b.y-a.y)*8;
   const bend=a.index%2===0 ? .13 : -.13;
   const path='M'+x+' '+y+' q'+(dx*.5-dy*bend)+' '+(dy*.5+dx*bend)+' '+dx+' '+dy;
   return '<path class="trail '+(fresh?'drawing':'')+'" pathLength="1" d="'+path+'"/>';
 };
 const paths=nodes.slice(1).map((n,i)=>segment(nodes[i],n,reveal&&n===last));

 const mainPins=nodes.map(n=>{
   const won=state.campaignWins[n.id],current=n.index===state.campaignUnlocked;
   return '<button class="campaign-node '+(won?'won ':'')+(current?'current ':'')+(n.boss?'boss ':'')+(reveal&&n===last?'discover':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" data-campaign="'+n.id+'" aria-label="第'+n.index+'关 '+n.name+'"><span>'+(won?'✓':n.index)+'</span><small>'+n.name+'</small>'+(won?'<em>'+('★'.repeat(won.stars||1))+'</em>':'')+'</button>';
 });
 const branches=special.map(n=>'<button class="special-node '+(reveal&&n.unlock===frontier-1?'discover':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" data-campaign="'+n.id+'" aria-label="'+n.subtitle+'">'+'<img src="assets/atlas/'+n.id+'.webp" alt=""><small>'+n.name+'</small></button>');
 $('#mapNodes').innerHTML='<svg class="campaign-routes" viewBox="0 0 1600 800" aria-hidden="true">'+paths.join('')+'</svg>'+mainPins.join('')+branches.join('');
 $('#mainQuestBtn').innerHTML=icon('flag')+'<span><b>'+(state.campaignUnlocked>24?'远征已通关':'第 '+last.index+' 关 · '+last.name)+'</b><small>主线 '+Math.min(24,state.campaignUnlocked-1)+' / 24</small></span><strong>›</strong>';
 if(reveal){mapCamera?.reveal(prior,last);state.pendingPath=null;writeStorage(key,JSON.stringify(state))}
}
function openStage(id){const n=stages.find(x=>x.id===id);if(!n)return;if(!C.unlocked(state,n))return toast(n.kind==='main'?'请先通关前一关':'通关主线第 '+n.unlock+' 关后开启');openStages(n.name,[n])}
function rewardCard(pic,n,label){
 return '<article class="reward-card" title="'+label+'" aria-label="'+label+' '+fmt(n)+'"><div>'+pic+'<b>× '+fmt(n)+'</b></div></article>';
}
function openStages(label,list){
 const selected=list||C.special.filter(n=>C.unlocked(state,n));
 if(!selected.length)return openStage('main-'+Math.min(24,state.campaignUnlocked));
 $('#stageTitle').textContent=label||'特殊关卡';$('#stageSubtitle').textContent='';

 $('#stageCards').innerHTML=selected.map(n=>{
 const used=n.kind==='voyage'?!!state.voyageWins?.[n.id]:n.kind!=='main'&&(state.dailyWins[n.id]||0)>=1;
 const first=!state.campaignWins[n.id];
 const r=J.rewards(n,first,state.level),rewardPictures={tickets:art('cup'),silverTokens:armoryImage('tally-silver'),goldTokens:armoryImage('tally-gold'),gold:art('gold'),gems:art('gem'),heroXP:art('hero-xp'),lordXP:art('lord-xp'),xpBooks:armoryImage('xp-book'),skillBooks:armoryImage('book-green'),soldierTokens:armoryImage('soldier-tally'),moraleBooks:armoryImage('morale-scroll'),relicMarks:armoryImage('relic-mark'),redSkillBooks:armoryImage('book-red'),yellowSkillBooks:armoryImage('book-gold'),chests:icon('chest'),equipment:armoryImage('sword-2')};
 const rewards=Object.entries(r).filter(([k,v])=>v>0).map(([k,v])=>rewardCard(rewardPictures[k],v,k==='heroXP'?'英雄经验':k==='lordXP'?'领主经验':'奖励')).join('');
 return '<article class="stage-card"><section class="stage-guard"><div class="difficulty"><span>'+icon(n.boss?'castle':'sword')+' Lv.'+n.level+'</span><span>'+(n.boss?'困难':'远征')+'</span></div><div class="stage-preview-army">'+C.enemies(n,heroes,P).slice(0,6).map(s=>'<img src="'+s.hero.portrait+'" alt="'+heroName(s.hero)+'">').join('')+'</div></section><div class="reward-paper stage-reward-paper">'+(n.kind==='main'&&first?'<b class="first-win-stamp">首胜奖励</b>':'')+'<div class="reward-scroll stage-rewards" tabindex="0" aria-label="关卡奖励，左右滑动">'+rewards+'</div></div><button class="gold-button stage-fight" data-fight="'+n.id+'" '+(used?'disabled':'')+'>'+art('energy')+' '+n.cost+'　'+(used?'已完成':'出战')+'</button></article>';

 }).join('');showModal('stageModal');
 music?.set(selected.length===1&&selected[0].id==='fortune'?'fortune':'map');
}
function renderTavern(){
 if(!state.shopReady){rollOffers("normal");save()}
 $("#tavernCandidates").innerHTML=state.offers.map(o=>{const h=byId(o.id);if(!h)return"";const owned=state.owned.includes(h.id);return '<div class="tavern-candidate rarity-'+h.rarity+'" data-candidate="'+h.id+'"><img class="hero-on-shelf" src="'+h.portrait+'" alt="'+heroName(h)+'"><div class="candidate-plaque"><b>'+heroName(h)+'</b>'+stars(h)+'</div><button class="wood-button hire-visitor" data-hire="'+h.id+'" '+(owned?'disabled':'')+'>'+(owned?'已招募':'招募')+'</button></div>'}).join('');
 if(!state.offers.length)$('#tavernCandidates').innerHTML='<p class="no-visitors">'+(state.owned.length===heroes.length?'所有英雄均已招募':'本轮来客已招募完毕，可再次刷新')+'</p>';
 renderRefreshButtons();renderCodex();refreshHud();
}
function renderRefreshButtons(){
 regenerateEnergy();
 const T=window.MW_TAVERN;
 for(const kind of ['normal','super','special','holy']){
  const q=T.quote(state,kind),b=$('[data-refresh="'+kind+'"]');
  $('#'+kind+'Count').textContent=kind==='holy'?'持有 '+state.tickets:q.wait?'冷却 '+Math.floor(Math.ceil(q.wait/1000)/60).toString().padStart(2,'0')+':'+(Math.ceil(q.wait/1000)%60).toString().padStart(2,'0'):'今日 '+q.remaining+'/'+(kind==='special'?99:10);
  b.disabled=!q.ok;
  b.innerHTML=kind==='normal'?'刷新':q.credit?'赠送刷新':art(kind==='holy'?'cup':'gem')+q.cost;
  const gift=$('[data-buy-gold="'+kind+'"]');
  if(gift){const v=T.bundles[kind];gift.innerHTML='购 '+fmt(v.gold)+' 金币 · 赠刷新';gift.disabled=!!q.credit||!q.ok}
 }
}
function rollOffers(kind="normal"){state.offers=rules.offers(heroes,kind,Math.random,state.owned);state.shopReady=true;state.lastRefresh=kind}
function refreshTavern(kind){
 if(state.owned.length>=heroes.length)return toast('所有英雄均已招募');
 const r=window.MW_TAVERN.refresh(state,kind);if(!r.ok)return toast(r.message);
 rollOffers(kind);save();renderTavern();
}
function buyTavernGold(kind){
 const v=window.MW_TAVERN.bundles[kind];if(!v)return;
 ledger('旅途补给','<p>'+art('gold')+' × '+fmt(v.gold)+'</p><p>赠送一次'+rules.names[kind]+'机会</p><button class="wood-button" data-confirm-gold="'+kind+'">'+art(kind==='holy'?'cup':'gem')+v.cost+' 购买</button>','gold');
}
function hireHero(id){
 const h=byId(id);if(!h||!state.offers.some(o=>o.id===id))return toast("请先在酒馆刷新出这位英雄");
 if(state.owned.includes(id))return toast("该英雄已经招募");
 state.owned.push(id);state.offers=state.offers.filter(o=>o.id!==id);const empty=state.formation.indexOf(null);if(empty>=0&&state.formation.filter(Boolean).length<P.formationCap(state.level))state.formation[empty]=id;
 save();renderTavern();renderBarracks();renderFormation();earned({[h.id]:1});
}
function renderCodex(){
 const search=($("#codexSearch").value||"").trim().toLowerCase(),kind=$("#codexType").value;
 const list=heroes.filter(h=>(!kind||heroClass(h)===kind)&&(!search||(heroName(h)+heroClass(h)+troopName(h)+(h.relicEffects||[]).join("")).toLowerCase().includes(search)));
 $("#dexCount").textContent=list.length+" / "+heroes.length;
 $("#codexGrid").innerHTML=list.map(h=>'<button class="codex-card" data-hero-peek="'+h.id+'"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><b>'+heroName(h)+'</b>'+stars(h)+'<small>'+heroClass(h)+' · '+troopName(h)+'</small><small>'+(state.owned.includes(h.id)?"已招募":"英雄图鉴")+'</small></button>').join("");
}
function showHeroPeek(id){const h=byId(id);if(!h)return;const p=progress(id),st=P.heroStats(h,p),sk=P.skill(h,p);const action=state.owned.includes(id)?'<button class="wood-button" data-open-owned="'+id+'">前往兵营</button>':state.offers.some(o=>o.id===id)?'<button class="wood-button" data-hire="'+id+'">招募英雄</button>':'<p>在酒馆刷新出此英雄后可招募</p>';$('#heroPeekBody').innerHTML='<div class="peek-hero"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><div><h2>'+heroName(h)+'</h2>'+stars(h)+'<p>'+heroClass(h)+' · Lv.'+p.level+'</p><p>生命 '+fmt(st.hp)+'　攻击 '+fmt(st.attack)+'　防御 '+fmt(st.defense)+'</p><h3>'+sk.name+'</h3><p>'+triggerText(sk)+'</p><p>'+sk.description+'</p>'+action+'</div></div>';showModal('heroPeek')}
function triggerText(sk){return{attack:'普通攻击时 '+Math.round(sk.chance*100)+'% 概率触发',interval:'开战后每 '+sk.cooldown+' 秒触发',battleStart:'开战时生效',health:'生命低于 50% 时触发一次',death:'阵亡时触发',hurt:'受到伤害时 '+Math.round(sk.chance*100)+'% 概率触发'}[sk.trigger]||'战斗中触发'}
function statRow(st){return '<div class="stat-medallions">'+[['heart','生命',st.hp],['attack','攻击',st.attack],['defense','防御',st.defense],['luck','幸运',st.luck],['dodge','闪避',st.dodge]].map(([a,n,v])=>'<div>'+art(a)+'<b>'+fmt(v)+'</b><small>'+n+'</small></div>').join('')+'</div>'}
function rankedHeroes(){return state.owned.filter(id=>byId(id)).slice().sort((a,b)=>progress(b).level-progress(a).level)}
function renderBarracks(){const ids=rankedHeroes();if(!ids.includes(selectedHero))selectedHero=ids[0];$('#ownedCount').textContent=ids.length+'/'+heroes.length;
 rosterPage=Math.max(0,Math.floor(ids.indexOf(selectedHero)/pageSize));
 $('#rosterNumber').textContent=(rosterPage+1)+' / '+Math.max(1,Math.ceil(ids.length/pageSize));
 $('#rosterPrev').disabled=rosterPage===0;$('#rosterNext').disabled=(rosterPage+1)*pageSize>=ids.length;
 $('#ownedHeroList').innerHTML=ids.slice(rosterPage*pageSize,(rosterPage+1)*pageSize).map(id=>{const h=byId(id),p=progress(id);return '<button class="owned-hero '+(id===selectedHero?'active':'')+'" data-rarity="'+h.rarity+'" data-owned-hero="'+id+'"><div class="roster-portrait"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><small>等级 '+p.level+'</small></div><div><b>'+heroName(h)+'</b>'+stars(h)+'</div></button>'}).join('');
 const h=byId(selectedHero);if(!h)return;const p=progress(h.id),st=P.heroStats(h,p),sold=P.soldierStats(h,p),sk=P.skill(h,p),needed=P.xpAt(Math.min(275,p.level+1))-P.xpAt(p.level),current=(p.totalXP||0)-P.xpAt(p.level);
 $('#heroShowcase').innerHTML='<div class="showcase-name" data-rarity="'+h.rarity+'">'+heroName(h)+'</div>'+stars(h)+'<img class="showcase-art" src="'+h.portrait+'" alt="'+heroName(h)+'"><span class="deployed-stamp">'+(state.formation.includes(h.id)?'已出战':'')+'</span><div class="hero-level-line"><b>Lv.'+p.level+'</b><span title="英雄经验">'+art('hero-xp')+fmt(Math.max(0,current))+' / '+(needed?fmt(needed):'MAX')+'</span><button data-train-current aria-label="升级英雄">＋</button></div><div class="hero-xp-track"><i style="width:'+(needed?Math.min(100,current/needed*100):100)+'%"></i></div>'+statRow(st);
 let body='';
 if(barracksTab==='troop'){
  const cost=P.soldierCost(p),exp=P.expandCost(p),cls=P.classOf(h),tier=p.troopTier;
  body='<h3 class="paper-panel-title">部队</h3><div class="troop-illustration"><img src="'+P.troopPortrait(h,p)+'" alt="'+P.troopName(h,p)+'"><b>'+P.troopName(h,p)+'</b></div><div class="troop-controls"><p><span>士兵等级 <b>'+p.soldierLevel+' / '+Math.min(550,p.level*2)+'</b></span><button data-soldier-level="1" '+(p.soldierLevel>=p.level*2?'disabled':'')+'>＋</button></p><p><span>军团人数 <b>'+p.soldiers+' / 30</b></span><button data-upgrade-troop="'+h.id+'" '+(!exp?'disabled':'')+'>＋</button></p></div>'+statRow(sold)+'<div class="unit-action-row"><button class="wood-button" data-open-promote>更换部队</button><button class="wood-button" data-open-transfer>部队转移</button></div><button class="troop-help" data-troop-cost aria-label="训练与扩编说明">ⓘ</button>';
 }else if(barracksTab==='skill'){
  const c=P.skillCost(p);body='<h3 class="paper-panel-title">英雄技能</h3><div class="active-skill-symbol"><img src="'+sk.icon+'" alt="'+sk.name+'"><b>Lv.'+p.activeLv+'</b></div><h2 class="active-skill-name">'+sk.name+'</h2><div class="skill-trigger">'+triggerText(sk)+'</div><button class="detail-link" data-show-skill>技能说明 ›</button><div class="skill-metrics"><span data-metric="cooldown">冷却 <b>'+((sk.cooldown||0)?sk.cooldown+' 秒':'开场／条件')+'</b></span><span data-metric="targets">目标上限 <b>'+(sk.targetCount>=99?'范围内全部':sk.targetCount)+'</b></span>'+(sk.damage?'<span data-metric="'+(['heal','greaterheal','regenerate','healaura','revive','fountain'].includes(sk.effect)?'heal':'damage')+'">'+(['heal','greaterheal','regenerate','healaura','revive','fountain'].includes(sk.effect)?'当前治疗':'当前单次伤害')+' <b>'+fmt(sk.damage)+'</b></span>':'')+(sk.radius>0&&sk.radius<2000?'<span data-metric="radius">作用范围 <b>'+sk.radius+'</b></span>':'')+(sk.hits>1?'<span data-metric="hits">连击 <b>'+sk.hits+' 次</b></span>':'')+(sk.duration?'<span data-metric="duration">持续 <b>'+sk.duration+' 秒</b></span>':'')+'</div><button class="wood-button skill-upgrade" data-upgrade-skill="'+h.id+'" '+(!c?'disabled':'')+'>'+(c?'技能升阶':'主动技能已满级')+'</button>'+(c?'<div class="skill-study-line"><span>经验 '+fmt(p.skillXP||0)+' / '+fmt(c.xp)+'</span><button class="wood-button" data-skill-study>研习</button></div>':'');
 }else if(barracksTab==='gear'){
  const c=P.relicCost(h,p),unlock=p.level>=100&&!h.common;body='<div class="detail-subtabs"><button data-gear-pane="equipment" class="'+(gearPane==='equipment'?'active':'')+'">装备</button><button data-gear-pane="relic" class="'+(gearPane==='relic'?'active':'')+'">圣物</button></div>';
  if(gearPane==='relic')body+=h.common?'<div class="empty-inventory"><h3>普通英雄</h3><p>普通英雄使用制式装备，没有专属圣物。</p></div>':'<div class="relic-showcase"><img src="assets/relics/clean/relic-'+h.id.slice(5)+'.png" alt="专属圣物"><b>'+('★'.repeat(p.relicLv)+'☆'.repeat(5-p.relicLv))+'</b></div><p class="unlock-copy">'+(unlock?'圣物已开启':'英雄达到100级后开启圣物')+'</p><button class="detail-link" data-relic-leaf>查看各阶圣物效果 ›</button><button class="wood-button skill-upgrade" data-upgrade-relic '+(!unlock||!c?'disabled':'')+'>'+(c?'圣物升阶':'已满阶')+'</button>'+(c?'<small class="cost-line">金币 '+fmt(c.gold)+' · 徽记 '+c.marks+' · '+({skillBooks:'绿',redSkillBooks:'红',yellowSkillBooks:'黄'}[c.book])+'书 '+c.books+'</small>':'');
  else body+=gearDetail(h,p);
 }else if(barracksTab==='training')body=trainingPanel(h,p);
 else body='<h3 class="paper-panel-title">英雄外观</h3><img class="training-hero" src="'+h.portrait+'" alt="'+heroName(h)+'"><p>原始外观</p><button class="wood-button" disabled>已装备</button>';
 $('#heroDetails').dataset.tab=barracksTab;$('#heroDetails').innerHTML=body;
}
function mutateHero(fn,message){if(!state.owned.includes(selectedHero))return;const r=fn(byId(selectedHero),progress(selectedHero));if(!r.ok)return toast(r.message);save();renderBarracks();renderInventory();renderFormation();toast(r.message||message)}
function upgradeSkill(id){selectedHero=id;quoteHeroUpgrade('skill')}
function upgradeTroop(id){selectedHero=id;quoteHeroUpgrade('expand')}
function trainHero(id,count=1){if(!state.owned.includes(id))return;selectedHero=id;const p=progress(id),before=p.totalXP,r=P.useBooks(state,p,count);if(!r.ok)return toast(r.message);save();renderBarracks();renderInventory();earned({heroXP:p.totalXP-before})}
const Armory=window.MW_ARMORY;
let equipmentSlot='weapon';
const armoryImage=(id,cls='')=>'<img class="ui-icon equipment-art '+cls+'" src="assets/armory/'+id+'.png" alt="">';
const qualityStars=n=>'<span class="item-stars" aria-label="'+n+'星">'+'★'.repeat(n)+'</span>';
function gearDetail(h,p) {
  const worn=Armory.loadout(p), active=worn[equipmentSlot];
  const slots=Object.entries(Armory.slots).map(([slot,label])=>{
    const item=Armory.catalog[worn[slot]];
    return '<button class="gear-slot '+(equipmentSlot===slot?'selected':'')+'" data-gear-slot="'+slot+'">'+(item?armoryImage(item.id):emptyGear(slot))+'<b>'+label+'</b><small>'+(item?item.name:'空置')+'</small></button>';
  });
  return '<div class="gear-grid">'+slots.join('')+'</div>';
}
function equipItem(id) {
  const item=Armory.catalog[id];
  if(!state.owned.includes(selectedHero)||!item)return;
  if(!Armory.change(state.equipment,progress(selectedHero),equipmentSlot,id))return toast('请选择仓库中该部位的装备');
  save();renderBarracks();renderInventory();toast('已装备 '+item.name);
}
function unequipItem() {
  if(!Armory.change(state.equipment,progress(selectedHero),equipmentSlot,null))return;
  save();renderBarracks();renderInventory();toast('装备已放回仓库');
}
function inventoryArt(item) {
  return item.asset?armoryImage(item.asset):art(item.icon,item.tint||'');
}

let staging=null, formationMode='hero', enemyPick=-1, reserveOpen=false;
function lineup(){return staging?staging.slots:state.formation}
function musterRoster(){return staging?.demo?staging.demo.map(s=>s.hero.id):state.owned}
function musterCapacity(){return staging?.demo?staging.demo.length:P.formationCap(state.level)}
function formationPortrait(h,p=troopProgress(h)) {
  return formationMode==='hero'?h.portrait:P.troopPortrait(h,p);
}
function troopProgress(h) {
  return staging?.demo?.find(s=>s.hero.id===h.id)?.progress||progress(h.id);
}
function commitLineup(){if(!staging)save();renderFormation()}
function cleanLineup(ids){return P.fitLineup(ids,state.owned,state.level)}

function clearSelection(){selectedSlot=-1;benchPick='';enemyPick=-1;reserveOpen=false}
function switchSquad(index){
  if(staging||index<0||index>2||index===state.squadIndex)return;
  state.squads[state.squadIndex]=state.formation.slice();
  state.squadIndex=index;state.formation=cleanLineup(state.squads[index]);clearSelection();save();renderFormation();
}
function chooseReserve(id){
  if(!musterRoster().includes(id))return;
  selectedSlot=lineup().indexOf(id);benchPick=selectedSlot<0?id:'';enemyPick=-1;reserveOpen=false;renderFormation();
}
function formationPower(rows){
  let sum=0;
  for(const {hero,progress:p} of rows){
    const h=P.heroStats(hero,p),s=P.soldierStats(hero,p);
    sum+=h.attack+h.hp/10+h.defense+(s.attack+s.hp/10+s.defense)*p.soldiers;
  }
  return fmt(Math.round(sum));
}
function orderCell(spec,index,enemy){
  if(!spec)return enemy?'<span class="order-cell enemy-vacant" aria-hidden="true"><i></i></span>':'<button class="order-cell vacant" data-slot="'+index+'" aria-label="阵位 '+(index+1)+' 空位"><i>✓</i></button>';
  const {hero,progress:p}=spec,name=formationMode==='hero'?heroName(hero):P.troopName(hero,p);
  return '<button class="order-cell occupied '+((enemy?enemyPick:selectedSlot)===index?'selected':'')+'" '+(enemy?'data-enemy-slot':'data-slot')+'="'+index+'" '+(enemy?'':'draggable="true"')+' aria-label="'+name+' 等级 '+p.level+'"><i><img draggable="false" src="'+formationPortrait(hero,p)+'" alt=""></i><small>'+name+'<em>Lv.'+p.level+'</em></small></button>';
}
function renderFormation(){
  const slots=lineup(),capacity=musterCapacity(),roster=musterRoster();
  const rows=slots.map((id,slot)=>id?{hero:byId(id),progress:troopProgress(byId(id)),slot}:null);
  const deployed=rows.filter(Boolean),enemies=staging?.enemies||[],enemyBySlot=new Map(enemies.map(s=>[s.slot,s]));
  const cols=P.formationColumns;
  const lines=P.formationRows;
  const view=$('#formationView');
  view.classList.toggle('troop-display',formationMode==='troop');
  view.classList.toggle('comparing',!!staging);view.classList.toggle('show-reserves',!!staging&&reserveOpen);
  $('#formationTitle').textContent=staging?'战前准备':'队伍';
  $('#formationSubtitle').textContent=staging?staging.name:'队伍 '+(state.squadIndex+1);
  $('#encounterCost').innerHTML=staging&&staging.cost?art('energy')+' × '+staging.cost:'';
  $('#saveFormation').hidden=!!staging;$('#formationFight').hidden=!staging;$('#enemySheet').hidden=!staging;
  $('#formationCount').textContent=deployed.length+' / '+capacity;
  for(const btn of $$('[data-squad]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.squad)===state.squadIndex));
  for(const [id,mode] of [['viewHeroes','hero'],['viewTroops','troop']])$('#'+id).classList.toggle('active',formationMode===mode);
  $('#formationSlots').style.gridTemplateRows='repeat('+lines+', minmax(0,1fr))';
  $('#formationSlots').innerHTML=Array.from({length:lines*cols},(_,i)=>orderCell(rows[i],i,false)).join('');
  $('#enemySlots').innerHTML=staging?Array.from({length:P.formationCells},(_,i)=>{
    const slot=i-i%cols+cols-1-i%cols;
    return orderCell(enemyBySlot.get(slot),slot,true);
  }).join(''):'';
  $('#allyPower').textContent='战斗力　'+formationPower(deployed);$('#enemyPower').textContent=staging?'战斗力　'+formationPower(enemies):'';
  $('#formationBench').innerHTML=roster.map(id=>{
    const h=byId(id),at=slots.indexOf(id),p=troopProgress(h);
    return '<button draggable="true" class="reserve-hero '+(benchPick===id||(at>=0&&selectedSlot===at)?'selected':'')+'" data-bench-hero="'+id+'"><i><img draggable="false" src="'+formationPortrait(h)+'" alt=""><small>等级 '+p.level+'</small></i><span><b>'+heroName(h)+'</b>'+stars(h)+'</span><em>'+(at<0?'待命':'上阵')+'</em></button>';
  }).join('');
  $('#reserveCount').textContent='英雄数　'+roster.length;
  const enemy=enemyBySlot.get(enemyPick),h=enemy?.hero||byId(benchPick||slots[selectedSlot]);
  $('#formationSelection').innerHTML=h?'<b>'+(enemy?'敌 · ':'')+heroName(h)+'</b><small>'+P.troopName(h,enemy?.progress||troopProgress(h))+' × '+(enemy?.progress||troopProgress(h)).soldiers+'</small>':'';
  $('#benchHero').disabled=selectedSlot<0||!slots[selectedSlot];
  $('#deployHero').disabled=!benchPick||deployed.length>=capacity;
}
function placeSlot(index){
  if(index<0||index>=P.formationCells)return;
  enemyPick=-1;
  const slots=lineup(), current=slots[index];
  if(benchPick&&musterRoster().includes(benchPick)&&!slots.includes(benchPick)){
    if(!current&&slots.filter(Boolean).length>=musterCapacity())return toast('上阵人数已满，可选已有英雄换将');
    slots[index]=benchPick;benchPick='';reserveOpen=false;selectedSlot=index;return commitLineup();
  }
  if(selectedSlot>=0&&selectedSlot!==index&&slots[selectedSlot]){
    [slots[index],slots[selectedSlot]]=[slots[selectedSlot],current];selectedSlot=index;return commitLineup();
  }
  selectedSlot=current&&selectedSlot!==index?index:-1;benchPick='';renderFormation();
}
function withdrawSelected(){
  if(selectedSlot<0||!lineup()[selectedSlot])return;
  benchPick=lineup()[selectedSlot];lineup()[selectedSlot]=null;selectedSlot=-1;commitLineup();
}
function autoFormation(){
  const slots=lineup(),capacity=musterCapacity(),roster=musterRoster().slice(0,capacity);
  slots.fill(null);
  const visibleRows=staging?P.formationRows:P.formationRows;
  const positions=Array.from({length:visibleRows*P.formationColumns},(_,i)=>i);
  for(const id of roster){
    const melee=P.classOf(byId(id)).range<100;
    const available=positions.filter(i=>!slots[i]).sort((a,b)=>(melee?-1:1)*(a%4-b%4)||Math.abs(Math.floor(a/4)-(visibleRows-1)/2)-Math.abs(Math.floor(b/4)-(visibleRows-1)/2));
    slots[available[0]]=id;
  }
  selectedSlot=-1;benchPick='';commitLineup();
}
function prepareBattle(id){
  if(battle||staging)return;
  const demo=id==='demo'?demoSpecs('ally'):null,stage=demo?{name:'演武场',cost:0}:id===arenaStage.id?arenaStage:stages.find(s=>s.id===id);
  if(!stage||(!demo&&!C.unlocked(state,stage))||(stage.kind==='arena'&&!opponentArmy().length))return;
  const origin=$$('.view').find(v=>v.classList.contains('active'))?.id||'mapView';
  const slots=demo?Array(P.formationCells).fill(null):state.formation.slice();
  if(demo)for(const s of demo)slots[s.slot]=s.hero.id;
  clearSelection();staging={id,name:stage.name,cost:stage.cost,slots,demo,origin,enemies:demo?demoSpecs('enemy'):stage.kind==='arena'?opponentArmy():C.enemies(stage,heroes,P)};
  benchPick='';selectedSlot=-1;hideModal('stageModal');setScreen('formationView');
}
function leaveFormation(){
  const origin=staging?.origin||'mapView';
  staging=null;clearSelection();setScreen(origin);
}

function inventoryItems(){
 return [
 ...Object.values(Armory.catalog).map(e=>({id:e.id,tab:'equipment',name:e.name,asset:e.id,stars:e.stars,count:state.equipment[e.id],worn:state.owned.filter(id=>Object.values(Armory.loadout(progress(id))).includes(e.id)),desc:Armory.slots[e.slot]+' · '+e.stars+'星',stats:Object.entries(e.stats).map(([k,n])=>[Armory.labels[k],n]),price:e.price})),
 {id:'chests',tab:'chests',name:'远征宝箱',icon:'cup',count:state.chests,desc:'在宝箱特殊关中获得。开启获得100补给、3青铜兵符、1士气卷轴。',action:'开启宝箱'},
 {id:'skillBooks',asset:'book-green',tab:'items',name:'绿色技能书',icon:'scroll',tint:'green',count:state.skillBooks,desc:'研习增加25技能经验，也可用于圣物升阶。',action:'前往兵营'},
 {id:'redSkillBooks',asset:'book-red',tab:'items',name:'红色技能书',icon:'scroll',tint:'red',count:state.redSkillBooks,desc:'研习增加100技能经验，也可用于圣物升阶。',action:'前往兵营'},
 {id:'yellowSkillBooks',asset:'book-gold',tab:'items',name:'黄色技能书',icon:'scroll',tint:'yellow',count:state.yellowSkillBooks,desc:'研习增加400技能经验，也可用于高阶圣物。',action:'前往兵营'},
 {id:'soldierTokens',asset:'soldier-tally',tab:'items',name:'青铜兵符',icon:'troop',count:state.soldierTokens,desc:'18至22人的扩编使用青铜兵符。',action:'前往兵营'},
 {id:'silverTokens',asset:'tally-silver',tab:'items',name:'白银兵符',count:state.silverTokens,desc:'22至26人扩编、精锐晋升使用。',action:'前往兵营'},
 {id:'goldTokens',asset:'tally-gold',tab:'items',name:'黄金兵符',count:state.goldTokens,desc:'26至30人扩编、三阶晋升使用。',action:'前往兵营'},
 {id:'xpBooks',asset:'xp-book',tab:'items',name:'英雄经验书',icon:'scroll',count:state.xpBooks,desc:'为所选英雄提供当前一级所需经验的25%，至少500。',action:'使用经验书'},
 {id:'moraleBooks',asset:'morale-scroll',tab:'items',name:'士气卷轴',icon:'morale',count:state.moraleBooks,desc:'用于学院全部七项士气技能的升级。',action:'前往学院'},
 {id:'relicMarks',asset:'relic-mark',tab:'items',name:'圣物徽记',icon:'morale',count:state.relicMarks,desc:'英雄100级后，用于专属圣物升阶。',action:'前往兵营'}];
}
function turnInventory(delta){inventoryPage=Math.max(0,inventoryPage+delta);renderInventory()}
function renderInventory(){
 $('#inventoryPrev').onclick=()=>turnInventory(-1);$('#inventoryNext').onclick=()=>turnInventory(1);
 const items=inventoryItems().filter(x=>x.tab===inventoryTab&&(x.count>0||x.worn?.length));if(!items.some(x=>x.id===selectedItem))selectedItem=items[0]?.id||'';
 $$('[data-inventory-tab]').forEach(b=>b.classList.toggle('active',b.dataset.inventoryTab===inventoryTab));
 inventoryPage=Math.min(inventoryPage,Math.max(0,Math.ceil(items.length/12)-1));
 $('#inventoryGrid').innerHTML=items.slice(inventoryPage*12,inventoryPage*12+12).map(x=>'<button class="inventory-slot '+(selectedItem===x.id?'selected':'')+'" data-item="'+x.id+'" title="'+x.name+'" aria-label="'+x.name+' '+x.count+'">'+inventoryArt(x)+(x.stars?qualityStars(x.stars):'')+'<span>'+fmt(x.count)+'</span>'+(x.worn?.length?'<em class="item-state">已装备</em>':state.newEquipment[x.id]?'<em class="item-state">新</em>':'')+'</button>').join('')+Array.from({length:Math.max(0,12-Math.min(12,items.length-inventoryPage*12))},()=>'<div class="inventory-slot vacant"></div>').join('');
 $('#inventoryPage').textContent=(inventoryPage+1)+' / '+Math.max(1,Math.ceil(items.length/12));$('#inventoryPrev').disabled=inventoryPage===0;$('#inventoryNext').disabled=(inventoryPage+1)*12>=items.length;
 const x=items.find(x=>x.id===selectedItem);$('#inventoryCapacity').textContent=items.length+'/100';
 $('#inventoryDetail').innerHTML=x?'<div class="item-portrait">'+inventoryArt(x)+'</div>'+(x.stars?qualityStars(x.stars):'')+'<h2>'+x.name+'</h2><div class="item-stats">'+(x.stats||[['持有数量',fmt(x.count)]]).map(v=>'<p title="'+v[0]+'" aria-label="'+v[0]+' '+v[1]+'">'+art(({生命:'heart',攻击:'attack',防御:'defense',幸运:'luck',闪避:'dodge'})[v[0]]||'gold')+'<b>'+v[1]+'</b></p>').join('')+'</div><p class="item-description">'+x.desc+'</p>'+(x.id==='xpBooks'?'<label class="item-target">使用对象<select id="itemHero">'+state.owned.map(id=>'<option value="'+id+'" '+(id===selectedHero?'selected':'')+'>'+heroName(byId(id))+'</option>').join('')+'</select></label>':'')+'<button class="iron-button" data-use-item="'+x.id+'" '+(!x.count?'disabled':'')+'>'+(x.price?'出售 · '+fmt(Math.max(1,Math.floor(x.price*.1)))+' 金币':x.action)+'</button>':'<div class="empty-inventory"><h3>暂无物品</h3><p>完成远征可以获得道具和宝箱。</p><button class="iron-button" data-item-stage>前往远征</button></div>';
}
function useItem(id){
 const x=inventoryItems().find(i=>i.id===id);if(!x||x.count<1)return;
 if(x.price){state.equipment[id]--;state.gold+=Math.max(1,Math.floor(x.price*.1));save();renderInventory();return earned({gold:Math.max(1,Math.floor(x.price*.1))})}
 if(id==='chests'){state.chests--;state.gold+=100;state.soldierTokens+=3;state.moraleBooks+=1;save();renderInventory();return earned({gold:100,soldierTokens:3,moraleBooks:1})}
 if(id==='xpBooks'){const target=$('#itemHero')?.value||selectedHero;selectedHero=target;return trainHero(target)}
 setScreen(id==='moraleBooks'?'academyView':id==='tickets'?'tavernView':'barracksView');
}
let selectedStudy='';
function studyImage(id){
  return ['militia','ninja','giant','dragon'].includes(id)?'assets/troops/'+id+'.png':'assets/council/'+id+'.webp';
}
function studyValues(d,st,next){
  const values=d.hp?[['heart','生命','hp'],['attack','攻击','attack'],['defense','防御','defense']]:
    d.heal?[['heart','每秒治疗','heal']]:d.damage?[['attack','范围伤害','damage']]:[['dodge','闪避提升','dodge']];
  return values.map(([iconId,label,key])=>'<div>'+art(iconId)+'<span>'+label+'</span><b>'+fmt(st[key])+'</b>'+(next?'<em>→ '+fmt(next[key])+'</em>':'')+'</div>').join('');
}
const chapters={summon:{name:'召唤类',ids:['militia','ninja','giant','dragon']},spells:{name:'法术类',ids:['blessing','bomb','mist']}};
let studyChapter='';
function turnPage(el){
 if(!el.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 el.animate([{transform:'perspective(900px) rotateY(-12deg) translateX(7px)',opacity:.4},{transform:'perspective(900px) rotateY(0deg)',opacity:1}],{duration:330,easing:'cubic-bezier(.2,.65,.2,1)'});
}
function renderAcademy(){
 $('#academyBooks').textContent=fmt(state.moraleBooks);
 $('#studyChapters').hidden=!!studyChapter;$('#studyFolio').hidden=!studyChapter;
 const chapter=chapters[studyChapter];
 $('#studyChapterName').textContent=chapter?.name||'';
 $('#academyGrid').innerHTML=(chapter?.ids||[]).map(id=>{
   const d=rules.academy.find(s=>s.id===id),lv=state.academyLevels[id]||1;
   return '<article class="folio-entry" data-skill-card="'+id+'"><img src="'+studyImage(id)+'" alt=""><div><h3>'+d.name+'</h3><small>Lv. '+lv+'</small></div><button class="wood-button" data-upgrade-academy="'+id+'">'+(state.level<J.academyUnlock[id]?'Lv.'+J.academyUnlock[id]+' 解锁':lv<14?'升级':'查看')+'</button></article>';
 }).join('');
}
function upgradeAcademy(id){const r=rules.upgradeAcademy(state,id);if(!r.ok)return toast(r.message);save();renderAcademy();renderInventory();toast(rules.academy.find(x=>x.id===id).name+'升至 Lv.'+r.level)}
let pendingUpgrade=null;
function quoteAcademy(id){
 if(state.level<J.academyUnlock[id])return toast('领主 '+J.academyUnlock[id]+' 级解锁');
 const d=rules.academy.find(skill=>skill.id===id);
 if(!d)return;
 const level=state.academyLevels[id]||1,cost=rules.academyCost(level);
 const st=rules.academyStats(id,level),next=cost?rules.academyStats(id,level+1):null;
 $('#studyStats').innerHTML='<div class="study-illustration"><img src="'+studyImage(id)+'" alt=""><p>'+d.description+'</p></div><div class="folio-facts">士气 '+st.cost+(next&&next.cost!==st.cost?' → '+next.cost:'')+'　冷却 '+d.cd+' 秒　'+(st.count?'召唤 '+st.count+(next?' → '+next.count:''):d.duration?'持续 '+d.duration+' 秒':'范围攻击')+'</div><div class="study-metrics">'+studyValues(d,st,next)+'</div>';
 if(!cost){pendingUpgrade=null;$('#confirmSkillTitle').textContent=d.name+' · 已满级';$('#academyQuote').innerHTML='';$('#confirmAcademyUpgrade').hidden=true;showModal('academyConfirm');turnPage($('#studyStats'));return}
 $('#confirmAcademyUpgrade').hidden=false;pendingUpgrade={id,level};
 $('#confirmSkillTitle').textContent=d.name+' · Lv.'+level+' → '+(level+1);
 $('#academyQuote').innerHTML='<div>'+art('gold')+'<b>× '+fmt(cost.gold)+'</b></div><div>'+armoryImage('morale-scroll')+'<b>'+fmt(cost.books)+'</b><small>士气卷轴</small></div>';
 $('#confirmAcademyUpgrade').disabled=state.gold<cost.gold||state.moraleBooks<cost.books;
 $('#confirmAcademyUpgrade').textContent=$('#confirmAcademyUpgrade').disabled?'材料不足':'确认升级';
 showModal('academyConfirm');turnPage($('#studyStats'));
}
function confirmAcademy(){
 const request=pendingUpgrade;pendingUpgrade=null;hideModal('academyConfirm');
 if(request&&(state.academyLevels[request.id]||1)===request.level)upgradeAcademy(request.id);
}
function renderLegion(){$('#legionSummary').innerHTML='<p>已招募 <b>'+state.owned.length+'</b> 位英雄 · 上阵 <b>'+state.formation.filter(Boolean).length+'</b> 支部队</p><p>主线 '+Math.min(24,state.campaignUnlocked-1)+' / 24 · 胜场 '+state.stageWins+'</p><button class="wood-button" id="demoBattle">演武场 · 全兵种演示</button><small class="quiet">演武场使用临时阵容，展示技能与士气，不消耗体力，也不改变已有英雄和资源。</small>';$('#legionSummary').innerHTML+=
 (state.reports||[]).some(r=>r?.result?.companies)?'<div class="report-history"><b>最近战报</b>'+state.reports.map((r,i)=>r?.result?.companies?'<button class="iron-button" data-archive="'+i+'">'+r.name+' · '+({ally:'胜利',enemy:'失利',draw:'平局'}[r.result.winner])+'</button>':'').join('')+'</div>':'';
 $('#demoBattle').onclick=()=>prepareBattle('demo')}
function renderAll(){refreshHud();renderMap();renderTavern();renderBarracks();renderFormation();renderInventory();renderAcademy();renderLegion()}
function demoSpecs(team){const ids=team==='ally'?['hero-01','hero-09','hero-07','hero-14','hero-19','hero-20','hero-45','hero-58']:['hero-03','hero-04','hero-08','hero-06','hero-50','hero-17','hero-12','hero-68'];const slots=[14,9,12,7,17,18,2,19];return ids.map((id,i)=>({hero:byId(id),slot:slots[i],progress:{...P.fresh(),level:100,soldierLevel:200,soldiers:25,activeLv:8,troopTier:3,troopBranch:i%2}}))}
function openBattle(stageId){if(battle&&!battle.result)return toast('请先结束当前战斗');const demo=stageId==='demo',stage=demo?{id:'demo',name:'演武场 · 全兵种对阵',kind:'demo',cost:0}:stageId===arenaStage.id?arenaStage:stages.find(s=>s.id===stageId);if(!stage)return;if(stage.kind==='arena'&&!opponentArmy().length)return toast('请先导入对手阵容');if(stage.kind==='voyage'&&state.voyageWins?.[stage.id])return toast('此据点已经攻克');regenerateEnergy();if(!demo&&!C.unlocked(state,stage))return toast('关卡尚未解锁');if(C.special.some(n=>n.id===stage.id)&&state.dailyWins[stage.id])return toast('今日已经完成该特殊关卡');if(state.energy<stage.cost)return toast('体力不足');
 const draft=staging?.id===stageId?staging:null;
 const demoRows=draft?.demo||demoSpecs('ally');
 const allies=demo?(draft?draft.slots.flatMap((id,slot)=>{const spec=demoRows.find(row=>row.hero.id===id);return spec?[{...spec,slot}]:[]}):demoRows):(draft?.slots||state.formation).map((id,slot)=>id?{hero:byId(id),progress:{...progress(id)},slot}:null).filter(Boolean).slice(0,P.formationCap(state.level));if(!allies.length)return toast('请先在编组中安排英雄');
 currentStage=stage;screenBeforeBattle=draft?.origin||$$('.view').find(v=>v.classList.contains('active'))?.id||'mapView';
 if(draft&&!demo)state.formation=draft.slots.slice();
 staging=null;benchPick='';selectedSlot=-1;$('#bottomNav').hidden=false;state.energy-=stage.cost;if(stage.cost>0)state.lastEnergyAt=Date.now();save();hideModal('stageModal');
 music?.set('battle');battle=new window.MW_BATTLE.Battle({onSkillVoice:(id,effect)=>music?.skill(id,effect),allies,enemies:draft?.enemies||(demo?demoSpecs('enemy'):stage.kind==='arena'?opponentArmy():C.enemies(stage,heroes,P)),lordLevel:demo?275:state.level,academy:{...state.academyLevels},initialMorale:18,seed:Date.now()>>>0});battleSettled=false;battleSpeed=1;targetSkill='';battleAccumulator=0;lastBattleFrame=0;lastHudFrame=0;lastMoraleMarkup='';
 $('#battleTitle').textContent=stage.name;$('#battleStatus').textContent='交战中';$('#battleContinue').hidden=true;$('#retreat').hidden=false;$('#battleResult').hidden=true;$('#battleCamera').textContent='全景';$('#battleSpeed').textContent='1×';$('#battlePause').textContent='Ⅱ';$('#battleNotice').textContent='点击下方士气技能，再点击战场选择施放地点';$('#rewardSummary').textContent='';showModal('battleModal');
 battleRenderer=new window.MW_RENDERER.Renderer($('#battleCanvas'),battle);battleRenderer.resize();$('#fieldScale').textContent='100%';renderBattleHud();cancelAnimationFrame(battleFrame);battlePhase='opening';phaseTime=0;$('#battleOpening').hidden=false;hideModal('battleStats');battleFrame=requestAnimationFrame(battleLoop);
}
let battlePhase='active',phaseTime=0;
function battleLoop(time){
 if(!battle)return;
 const dt=lastBattleFrame?Math.min(.1,(time-lastBattleFrame)/1000):0;lastBattleFrame=time;
 if(!document.hidden){
  if(battlePhase==='opening'){phaseTime+=dt;if(phaseTime>=.72&&phaseTime-dt<.72)music?.effect('clash');if(phaseTime>=2.1){battlePhase='active';$('#battleOpening').hidden=true}}
  else if(battlePhase==='reform'){phaseTime+=dt;battleRenderer.advanceReform(phaseTime);if(phaseTime>=2.4){battlePhase='result';music?.set('silence');music?.effect(battle.result.winner==='ally'?'victory':'defeat');$('#battleResult').hidden=false}}
  else if(!battle.paused&&!battle.result){battleAccumulator+=dt*battleSpeed;let loops=0;while(battleAccumulator>=.05&&loops++<8){battle.tick(.05);battleAccumulator-=.05}}
 }
 battleRenderer.resize();battleRenderer.draw(battlePhase==='active'&&!battle.paused&&!battle.result?Math.min(1,battleAccumulator/.05):1);
 if(time-lastHudFrame>=100){renderBattleHud();lastHudFrame=time}
 if(battle.result&&!battleSettled){completeBattle();$('#battleResult').hidden=true;battlePhase='reform';phaseTime=0;targetSkill='';battleRenderer.targeting=null;battleRenderer.beginReform()}
 if(battlePhase!=='result')battleFrame=requestAnimationFrame(battleLoop);
}
function renderBattleHud(){if(!battle)return;for(const team of ['ally','enemy']){const h=battle.health(team);$('#'+team+'HpText').textContent=fmt(h.current)+' / '+fmt(h.total);$('#'+team+'HpBar').style.width=(h.total?h.current/h.total*100:0)+'%';$('#'+team+'ArmyCount').textContent=h.heroes+' 英雄 · '+h.units+' 单位'}$('#battleTimer').textContent=Math.floor(battle.time/60).toString().padStart(2,'0')+':'+Math.floor(battle.time%60).toString().padStart(2,'0');$('#moraleValue').textContent=Math.floor(battle.morale);$('#moraleFill').style.width=battle.morale+'%';
 const moraleMarkup=rules.academy.filter(d=>currentStage?.kind==='demo'||state.level>=J.academyUnlock[d.id]).map(d=>{const lv=state.academyLevels[d.id]||1,st=rules.academyStats(d.id,lv),cd=Math.max(0,(battle.moraleCooldowns[d.id]||0)-battle.time),disabled=battlePhase!=='active'||battle.result||battle.paused||cd>0||battle.morale<st.cost;return '<button class="morale-skill '+(targetSkill===d.id?'selected':'')+'" data-morale="'+d.id+'" '+(disabled?'disabled':'')+' title="'+d.description+'"><img src="'+studyImage(d.id)+'" alt=""><b>'+d.name+'</b><small><img class="morale-cost-icon" src="assets/heritage/morale.webp" alt="士气">'+st.cost+'</small>'+(cd>0?'<span class="skill-cooldown">'+cd.toFixed(1)+'s</span>':'')+'</button>'}).join('');
 if(moraleMarkup!==lastMoraleMarkup){$('#moraleSkills').innerHTML=moraleMarkup;lastMoraleMarkup=moraleMarkup}

}
const reportColumns={
  heroDamage:'英雄总伤害',troopDamage:'部队总伤害',skillDamage:'英雄技能伤害',
  heroTaken:'英雄承伤',troopTaken:'部队承伤',heroHealing:'英雄治疗量',
  heroRecovered:'英雄回复生命',supportDamage:'学院支援伤害',supportHealing:'学院支援治疗'
};
const reportNotes={
  heroDamage:'英雄本体造成的有效伤害，包含英雄技能。',troopDamage:'所属部队及召唤单位造成的有效伤害。',skillDamage:'英雄伤害中由技能、反射或附加效果造成的部分。',
  heroTaken:'英雄本体实际损失的生命。',troopTaken:'士兵与召唤单位实际损失的生命。',
  heroHealing:'英雄本体为任意单位实际恢复的生命。',heroRecovered:'该英雄从所有来源实际恢复的生命，包含复活。',
  supportDamage:'学院爆弹和支援部队造成的有效伤害。',supportHealing:'学院技能实际恢复的生命。'
};
let reportPage=0;
let reportTeam='ally',reportMetric='heroDamage',archivedReport=null;
function renderBattleReport(){
 const result=archivedReport||battle?.result;if(!result)return;
 const support=reportMetric.startsWith('support'),rows=result.companies.filter(r=>r.team===reportTeam&&(support?!r.heroId:!!r.heroId)),keys=Object.keys(reportColumns),index=keys.indexOf(reportMetric);
 const ranked=rows.slice().sort((a,b)=>(b[reportMetric]||0)-(a[reportMetric]||0)),max=Math.max(1,...ranked.map(r=>r[reportMetric]||0));
 const total=ranked.reduce((sum,r)=>sum+(r[reportMetric]||0),0),metricArt=/Healing|Recovered/.test(reportMetric)?'heart':/Taken/.test(reportMetric)?'defense':'attack';
 const host=$(archivedReport?'#archivedStats':'#resultStats');
 host.innerHTML='<header class="report-banner">'+'<img class="report-crest" src="assets/council/legion.webp" alt="">'+'<nav>'+['ally','enemy'].map(t=>'<button data-report-team="'+t+'" class="'+(t===reportTeam?'active':'')+'">'+(t==='ally'?(support?'我方支援':'我方英雄'):(support?'敌方支援':'敌方英雄'))+'</button>').join('')+'</nav><span>'+(support?'支援项目：':'出阵英雄数：')+'<b>'+rows.length+'</b></span></header><div class="report-paper"><div class="report-heading">'+art(metricArt)+'<b>'+reportColumns[reportMetric]+'</b></div><button class="report-arrow previous" data-report-step="-1" aria-label="上一项统计">❮</button><div class="report-swipe-area"><ol class="report-ranking" tabindex="0" aria-label="英雄统计，上下滑动">'+(ranked.map(r=>{
 const h=byId(r.heroId),academyId=r.academyId||r.group?.replace('support-','')||rules.academy.find(d=>d.name===r.name)?.id,level=r.heroLevel||'—',soldierLevel=r.soldierLevel||'—',rarity=r.rarity||h?.rarity||1;
 return '<li><div class="report-portrait">'+(h?'<img src="'+h.portrait+'" alt="">':'<img src="'+studyImage(academyId||'militia')+'" alt="学院技能">')+'<small>'+(h?'等级 '+level:'学院支援')+'</small></div><div class="report-hero-data"><div><strong data-rarity="'+rarity+'">'+(h?heroName(h):r.name)+'</strong><span class="stars">'+(h?'★'.repeat(rarity):'')+'</span></div><small>'+(h?'部队等级：'+soldierLevel:'Lv.'+(r.academyLevel||'—'))+'</small><meter min="0" max="'+max+'" value="'+(r[reportMetric]||0)+'"></meter></div><b class="report-number">'+art(metricArt)+fmt(Math.round(r[reportMetric]||0))+'</b></li>';
 }).join('')||'<li class="empty-report">本场暂无此项记录</li>')+'</ol></div><button class="report-arrow next" data-report-step="1" aria-label="下一项统计">❯</button><footer class="report-pagination">'+keys.map((k,i)=>'<button class="'+(k===reportMetric?'active':'')+'" data-report-metric="'+k+'" aria-label="'+reportColumns[k]+'"></button>').join('')+'<small>合计 '+fmt(Math.round(total))+'</small></footer></div>';
 const area=host.querySelector?host.querySelector('.report-swipe-area'):null;
 if(area){let start=null;area.addEventListener('touchstart',e=>{if(e.touches.length===1)start={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});area.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)stepReport(dx<0?1:-1)},{passive:true});area.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepReport(e.key==='ArrowRight'?1:-1)}})}
}
function stepReport(delta){const keys=Object.keys(reportColumns);reportMetric=keys[(keys.indexOf(reportMetric)+delta+keys.length)%keys.length];renderBattleReport()}

function openArchivedReport(index){
 const entry=state.reports[index];
 if(!entry?.result?.companies)return;
 archivedReport=entry.result;reportTeam='ally';reportMetric='heroDamage';reportPage=0;
 showGeneric(entry.name+' · 战报','<div id="archivedStats"></div>');
 renderBattleReport();
}
function reportClick(event) {
 const page=event.target.closest('[data-report-step]');if(page){stepReport(Number(page.dataset.reportStep));return}
 reportPage=0;
 const metric=event.target.closest('[data-report-metric]'),team=event.target.closest('[data-report-team]');
 if(metric&&reportColumns[metric.dataset.reportMetric])reportMetric=metric.dataset.reportMetric;
 if(team&&['ally','enemy'].includes(team.dataset.reportTeam))reportTeam=team.dataset.reportTeam;
 if(metric||team)renderBattleReport();
}
function completeBattle(){if(!battle||!battle.result||battleSettled)return;battleSettled=true;const result=battle.result,win=result.winner==='ally',stage=currentStage;$('#battleStatus').textContent=win?'胜利':result.winner==='draw'?'战斗超时':'败北';$('#resultTitle').textContent=win?'远征胜利':result.winner==='draw'?'未分胜负':'远征失利';let text='';
 if(stage.kind==='demo')text='演武场结束；临时阵容与战斗结果不写入养成进度。';
 else if(stage.kind==='arena'){if(win)state.arenaWins++;text=win?'斗兽场胜场 +1':'本场切磋已记录';$('#resultTitle').textContent=win?'斗兽场胜利':result.winner==='draw'?'平局':'斗兽场惜败';save()}
 else if(win){
 const first=stage.kind==='main'&&!state.campaignWins[stage.id],r=J.rewards(stage,first,state.level),deployed=battle.units.filter(u=>u.team==='ally'&&u.isHero&&!u.summoned).map(u=>u.heroId);
 const oldSlots=P.formationCap(state.level),levels=J.grant(state,r,deployed,P);state.stageWins++;
 if(stage.kind==='main'){const alive=battle.units.filter(u=>u.team==='ally'&&u.isHero&&!u.summoned&&u.alive).length,stars=alive>=deployed.length?3:alive>=deployed.length/2?2:1;state.campaignWins[stage.id]={stars:Math.max(stars,state.campaignWins[stage.id]?.stars||0)};if(first&&stage.index===state.campaignUnlocked&&stage.index<C.main.length)state.pendingPath=stage.index+1;state.campaignUnlocked=Math.max(state.campaignUnlocked,stage.index+1)}
 else if(stage.kind==='voyage')state.voyageWins[stage.id]=true;else state.dailyWins[stage.id]=1;
 if(r.equipment){const loot=Object.keys(Armory.catalog).filter(id=>Armory.catalog[id].stars<=Math.min(5,2+Math.floor(state.level/25))),item=loot[Math.floor(Math.random()*loot.length)];if(item)state.equipment[item]=(state.equipment[item]||0)+1}
 const names={tickets:'圣杯',silverTokens:'白银兵符',goldTokens:'黄金兵符',gold:'金币',gems:'钻石',lordXP:'领主经验',heroXP:'每位英雄经验',xpBooks:'经验书',skillBooks:'技能书',soldierTokens:'兵符',moraleBooks:'士气卷轴',relicMarks:'圣物徽记',redSkillBooks:'红书',yellowSkillBooks:'黄书',chests:'宝箱',equipment:'装备'};
 text=Object.entries(r).filter(([k,v])=>v>0).map(([k,v])=>names[k]+' +'+fmt(v)).join(' · ');
 if(levels)text+=' · 领主升至 '+state.level+' 级'+(P.formationCap(state.level)>oldSlots?'，上阵席位 +'+(P.formationCap(state.level)-oldSlots):'')+'，英雄上限 '+J.heroCap(state.level);
 save();renderAll();
 }else text='本次未获得胜利奖励。可以调整编组、训练部队或尝试不同士气技能后再次出征。';
 $('#rewardHeading').textContent=win?'胜利奖励':result.winner==='draw'?'战斗结束':'战败整备';
 $('#rewardSummary').classList.toggle('no-reward',!win||['arena','demo'].includes(stage.kind));
 $('#rewardSummary').innerHTML=text.split(' · ').map(t=>{const parts=t.split(' +'),label=parts[0],amount=parts[1];const pic=t.includes('圣杯')?art('cup'):t.includes('白银兵符')?armoryImage('tally-silver'):t.includes('黄金兵符')?armoryImage('tally-gold'):t.includes('金币')?art('gold'):t.includes('钻石')?art('gem'):t.includes('卷轴')?armoryImage('morale-scroll'):t.includes('兵符')?armoryImage('soldier-tally'):t.includes('徽记')?armoryImage('relic-mark'):t.includes('宝箱')?icon('chest'):t.includes('装备')?armoryImage('sword-2'):t.includes('书')?armoryImage(t.includes('经验')?'xp-book':t.includes('红')?'book-red':t.includes('黄')?'book-gold':'book-green'):t.includes('领主经验')?art('lord-xp'):t.includes('经验')?art('hero-xp'):'';
 return amount?rewardCard(pic,Number(amount.replaceAll(',','')),label):'<p>'+t+'</p>'}).join('');
 $('#rewardSummary').scrollLeft=0;

 $('#battleResult').classList.toggle('lost',!win);
 $('#battleAgain').disabled=stage.kind==='voyage'&&!!state.voyageWins[stage.id];
$('#battleResult').hidden=false;$('#battleContinue').hidden=false;$('#retreat').hidden=true;archivedReport=null;reportTeam='ally';reportMetric='heroDamage';reportPage=0;
 if(stage.kind!=='demo'){
   state.reports=[{name:stage.name,result},...(state.reports||[]).filter(r=>r?.result?.companies)].slice(0,5);
   save();renderLegion();
 }
}
function closeBattle(retreated){cancelAnimationFrame(battleFrame);if(battle&&!battle.result&&retreated)toast(currentStage?.cost?'已撤退，已消耗的体力不返还':'已结束本次切磋');battle=null;battleRenderer=null;targetSkill='';hideModal('battleModal');setScreen(state.pendingPath?'mapView':screenBeforeBattle)}
function switchTavern(tab){
 const shop=tab==="shop";$('#openCodex').hidden=!shop;$('#tavernHeading').textContent=shop?'酒馆':'英雄图鉴';$("#tavernShop").hidden=!shop;$("#tavernDex").hidden=shop;
 if(!shop)renderCodex()
}
const K=window.MW_KINGDOM;
const pageSize=4;
let bookPage=0,bookMode='',marketGroup='英雄',gearPage=0,rosterPage=0,relicPage=0;
const tariff=p=>p.gems?fmt(p.gems)+' 钻石':fmt(p.gold)+' 金币';
function counter(page,total,kind){
 const last=Math.max(0,Math.ceil(total/pageSize)-1);
 if(!last)return '';
 return '<nav class="page-turn"><button data-page-kind="'+kind+'" data-delta="-1" '+(!page?'disabled':'')+'>‹ 上页</button><span>'+(page+1)+' / '+(last+1)+'</span><button data-page-kind="'+kind+'" data-delta="1" '+(page>=last?'disabled':'')+'>下页 ›</button></nav>';
}
function ledger(title,body,mode){
 bookMode=mode;$('#royalTitle').textContent=title;$('#royalBody').innerHTML=body;showModal('kingdomModal');
}
function market(){
 music?.set('market');
 const tabs=['英雄','装备','物资'].map(group=>'<button class="'+(marketGroup===group?'active':'')+'" data-market-group="'+group+'">'+group+'</button>').join('');
 const stock=K.products.filter(p=>p.group===marketGroup);
 const cards=stock.slice(bookPage*pageSize,(bookPage+1)*pageSize).map(p=>{
   const hero=p.group==='英雄'?byId(p.id):null,item=Armory.catalog[p.id],owned=hero&&state.owned.includes(p.id);
   const img=hero?.portrait||item?.src||p.art;
   const image=p.symbol?icon(p.symbol):'<img src="'+img+'" alt="">';
   const sub=p.id==='energy'?'补充 '+Math.min(p.qty,state.maxEnergy-state.energy)+' 点体力':hero?'★★★★ · '+P.skill(hero,progress(hero.id)).name:item?('★'.repeat(item.stars)+' · '+Armory.slots[item.slot]):'每份 ×'+p.qty;
   return '<article class="trade-card">'+image+'<div><b>'+(p.name||item.name)+'</b><small>'+sub+'</small></div><button class="wood-button" data-buy="'+p.id+'" '+(owned||(p.id==='energy'&&state.energy>=state.maxEnergy)||state[p.gems?'gems':'gold']<p[p.gems?'gems':'gold']?'disabled':'')+'>'+(owned?'已招募':tariff(p))+'</button></article>';
 });
 ledger('王国集市','<div class="royal-purse">'+art('gold')+fmt(state.gold)+art('gem')+fmt(state.gems)+'</div><nav class="royal-tabs">'+tabs+'</nav><div class="trade-grid">'+cards.join('')+'</div>'+counter(bookPage,stock.length,'market'),'market');
}
function achievements(){
 const list=K.awards.slice(bookPage*pageSize,(bookPage+1)*pageSize).map(a=>{
   const val=Math.min(a.goal,K.completed(state,a,C)),got=!!state.claims?.[a.id];
   return '<article class="trade-card"><img src="assets/council/level.webp" alt=""><div><b>'+a.name+' <small>'+val+' / '+a.goal+'</small></b><small>金币 '+fmt(a.gold)+' · 钻石 '+a.gems+'</small></div><button class="wood-button" data-claim="'+a.id+'" '+(got||val<a.goal?'disabled':'')+'>'+(got?'已领':val>=a.goal?'领取':'进行中')+'</button></article>';
 });
 ledger('领主功勋','<div class="trade-grid">'+list.join('')+'</div>'+counter(bookPage,K.awards.length,'award'),'award');
}
function openCouncilAction(type){
 bookPage=0;
 if(type==='market'){marketGroup='英雄';market()}
 if(type==='awards')achievements();
 if(type==='growth')setScreen('barracksView');
 if(type==='events'){
   const daily=C.special.filter(n=>C.unlocked(state,n));
   if(daily.length)openStages('每日委托',daily);
   else ledger('每日委托','<p>通关第三关「南岬蓝堡」后，第一处委托营地将出现在西境。已开放的委托每天可获胜一次。</p>','events');
 }
}
function renderFrontier(){
 const cleared=C.voyages.filter(n=>state.voyageWins?.[n.id]).length;
 $('#voyageProgress').textContent='据点 '+cleared+' / '+C.voyages.length;
 $('#voyageSites').innerHTML=C.voyages.map((n,i)=>{
   const won=!!state.voyageWins?.[n.id],open=C.unlocked(state,n);
   return '<button class="outpost post-'+i+'" data-voyage="'+n.id+'" '+(!open?'disabled':'')+'><span>'+(['Ⅰ','Ⅱ','Ⅲ'][i])+'</span><b>'+n.name+'</b><small>'+(won?'已攻克':open?'整队远征':'先攻克上一据点')+'</small></button>';
 }).join('');
}
function expeditionStage(id){
 const n=C.voyages.find(a=>a.id===id);if(!n||!C.unlocked(state,n))return;
 if(state.voyageWins?.[id])return toast('这处据点已攻克，远征奖励已领取');
 openStages(n.name,[n]);
}
function myArmy(){
 return state.formation.flatMap((id,slot)=>{
   if(!id)return [];
   const p=progress(id);
   return [{id,slot,level:p.level,soldierLevel:p.soldierLevel,soldiers:p.soldiers,activeLv:p.activeLv,relicLv:p.relicLv,troopTier:p.troopTier,troopBranch:p.troopBranch,gear:Armory.loadout(p)}];
 }).slice(0,P.formationCap(state.level));
}
function opponentArmy(){
 return (state.arenaArmy||[]).map(row=>({slot:row.slot,hero:byId(row.id),progress:{...P.fresh(),...row,totalXP:P.xpAt(row.level)}}));
}
const arenaStage={id:'arena-duel',name:'斗兽场 · 阵容对决',kind:'arena',cost:0};
function renderArena(){
 const rows=opponentArmy();
 $('#arenaCount').textContent='胜场 '+(state.arenaWins||0);
 $('#rivalSummary').textContent=rows.length?'对手 '+rows.length+' 位英雄 · 战力 '+formationPower(rows):'尚未载入对手阵容';
 $('#rivalFaces').innerHTML=rows.slice(0,6).map(r=>'<img src="'+r.hero.portrait+'" alt="'+heroName(r.hero)+'">').join('');
 $('#duelNow').disabled=!rows.length;
}
function formationCode(importing){
 const rows=myArmy();if(!importing&&!rows.length)return toast('请先安排至少一位英雄上阵');
 const copy=importing?'粘贴另一位玩家从斗兽场导出的阵容码。':'复制此阵容码交给另一位玩家，即可挑战这里的英雄、装备和阵位。';
 ledger(importing?'导入对手阵容':'我的阵容码','<p>'+copy+'</p><textarea id="armyCode" maxlength="18000" aria-label="阵容码" '+(importing?'':'readonly')+'></textarea><p id="codeMessage" role="status"></p><button class="wood-button" id="codeAction">'+(importing?'载入阵容':'复制阵容码')+'</button>',importing?'import':'export');
 if(!importing)$('#armyCode').value=K.pack(rows);
}
function editCode(){
 const box=$('#armyCode');
 if(bookMode==='export'){
   box.select();if(document.execCommand?.('copy'))$('#codeMessage').textContent='已复制';else $('#codeMessage').textContent='已选中，可使用系统复制';
   return;
 }
 try{state.arenaArmy=K.unpack(box.value.trim(),heroes,P,Armory);save();hideModal('kingdomModal');renderArena();toast('已载入对手阵容')}
 catch(e){$('#codeMessage').textContent='阵容码无效，请重新复制完整内容'}
}
function renderGearBook(){
 const p=progress(selectedHero),worn=Armory.loadout(p)[equipmentSlot],item=Armory.catalog[worn];
 const choices=Object.values(Armory.catalog).filter(v=>v.slot===equipmentSlot&&state.equipment[v.id]>0&&v.id!==worn);
 gearPage=Math.min(gearPage,Math.max(0,Math.ceil(choices.length/pageSize)-1));
 const cards=choices.slice(gearPage*pageSize,(gearPage+1)*pageSize).map(v=>'<article class="trade-card"><img src="'+v.src+'" alt=""><div><b>'+v.name+'</b><small>'+('★'.repeat(v.stars))+' · '+Object.entries(v.stats).map(([k,n])=>Armory.labels[k]+'+'+n).join(' ')+'</small></div><button class="wood-button" data-equip="'+v.id+'">'+(worn?'更换':'装备')+'</button></article>');
 ledger(Armory.slots[equipmentSlot]+' · 装备选择','<div class="worn-line"><b>当前 '+(item?item.name:'空置')+'</b>'+(item?'<button class="wood-button" data-unequip>换下</button>':'')+'</div><div class="trade-grid">'+(cards.join('')||'<p>仓库中暂无其他同部位装备。</p>')+'</div>'+counter(gearPage,choices.length,'gear'),'gear');
}
function showSkill(){
 const h=byId(selectedHero),p=progress(h.id),s=P.skill(h,p),c=P.skillCost(p);
 ledger(s.name,'<div class="skill-leaf"><img src="'+s.icon+'" alt=""><div><b>'+triggerText(s)+'</b><p>'+s.description+'</p><small>图鉴说明按十二级记录。兵营面板列出当前实战数值。</small></div></div>'+(c?'<p>升阶需要英雄 '+c.level+' 级、金币 '+fmt(c.gold)+' 和'+({skillBooks:'绿色',redSkillBooks:'红色',yellowSkillBooks:'黄色'}[c.book])+'技能书 ×'+c.books+'。</p>':''),'skill');
}
let transferFrom='';
function showTroopTransfer(){
 transferFrom=selectedHero;const h=byId(selectedHero),p=progress(selectedHero),rows=state.owned.filter(id=>id!==selectedHero&&P.classOf(byId(id)).kind===P.classOf(h).kind);
 ledger('部队转移','<p>选择同兵种英雄，互换部队等级、人数与兵种进阶。英雄等级须能承载调入部队。</p><div class="transfer-list">'+(rows.map(id=>{const q=progress(id),ok=q.level*2>=p.soldierLevel&&p.level*2>=q.soldierLevel;return '<button class="transfer-target" data-transfer-to="'+id+'" '+(!ok?'disabled':'')+'><img src="'+byId(id).portrait+'" alt=""><b>'+heroName(byId(id))+'</b><small>士兵 '+q.soldierLevel+'级 · '+q.soldiers+'人</small></button>'}).join('')||'<p>暂未招募其他同兵种英雄。</p>')+'</div>','transfer');
}
function showPromotion(){
 const h=byId(selectedHero),p=progress(h.id),cls=P.classOf(h);
 ledger('兵种晋升','<p>现役部队 · '+P.troopName(h,p)+'</p><p>精锐需要士兵 100 级、英雄 50 级。三阶需要士兵 200 级、英雄 100 级。晋升需要补给与兵符；选择后查看费用。三阶分支转换需要20宝石。</p><div class="royal-tabs">'+(p.troopTier===1?[0]:[0,1]).map(b=>'<button class="wood-button" data-promote="'+b+'">'+(p.troopTier===1?cls.tiers[1]:cls.tiers[b+2])+'</button>').join('')+'</div>','promotion');
}
function relicLeaf(){
 const h=byId(selectedHero),effects=h.relicEffects||[];
 relicPage=Math.max(0,Math.min(relicPage,effects.length-1));
 ledger('圣物图鉴','<p>第 '+(relicPage+1)+' 阶 · '+(relicPage<progress(h.id).relicLv?'已激活':'待开启')+'</p><p>'+ (effects[relicPage]||'无阶级说明')+'</p><nav class="page-turn"><button data-effect-page="-1" '+(!relicPage?'disabled':'')+'>‹ 上阶</button><button data-effect-page="1" '+(relicPage+1>=effects.length?'disabled':'')+'>下阶 ›</button></nav>','relic');
}
function kingdomActions(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;if(trainingAction(d)||journeyAction(d))return;
 if(b.hasAttribute('data-train-ten')){quoteHeroUpgrade('soldiers',10)}
 if(d.transferTo){const target=d.transferTo,from=transferFrom;if(!state.owned.includes(from)||!state.owned.includes(target))return;const r=P.transferTroops(byId(from),progress(from),byId(target),progress(target));if(!r.ok)return toast(r.message);save();renderBarracks();hideModal('kingdomModal');toast('两位英雄的部队已互换')}
 if(d.useXpBook!==undefined){trainHero(selectedHero);hideModal('kingdomModal')}
 if(d.confirmGold){const before=walletSnapshot(),r=window.MW_TAVERN.purchase(state,d.confirmGold);if(r.ok){save();renderTavern();hideModal('kingdomModal');rewardChange(before)}else toast(r.message)}
 if(d.marketGroup){marketGroup=d.marketGroup;bookPage=0;market()}
 if(d.pageKind==='gear'){gearPage+=Number(d.delta);renderGearBook()}
 if(d.pageKind==='market'||d.pageKind==='award'){bookPage+=Number(d.delta);if(d.pageKind==='market')market();else achievements()}
 if(d.buy){const before=walletSnapshot();if(K.buy(state,d.buy,Armory)){save();renderTavern();renderInventory();renderBarracks();market();rewardChange(before)}}
 if(d.claim){const before=walletSnapshot();if(K.claim(state,d.claim,C)){save();achievements();rewardChange(before)}}
 if(d.equip){equipItem(d.equip);renderGearBook()}
 if(b.hasAttribute('data-unequip')){unequipItem();renderGearBook()}
 if(d.promote!=null){quoteHeroUpgrade('promote',Number(d.promote))}
 if(d.effectPage){relicPage+=Number(d.effectPage);relicLeaf()}
 if(b.id==='codeAction')editCode();
}

let pendingPurchase=null;
function journeyPage(mode='daily'){
 const q=J.dailyQuote(state),m=J.monthQuote(state),money=(kind,n)=>art(kind==='gems'?'gem':'gold')+'<b>× '+fmt(n)+'</b>';
 let html='<nav class="journey-tabs">'+[['daily','每日补给'],['month','月度契约'],['road','成长之路'],['saves','旅程存档']].map(([id,n])=>'<button class="wood-button" data-journey="'+id+'">'+n+'</button>').join('')+'</nav>';
 if(mode==='daily')html+='<div class="daily-cycle">'+Array.from({length:7},(_,i)=>'<div class="'+(i===q.index?'today':'')+'"><small>第 '+(i+1)+' 次</small>'+money('gold',100+i*20)+money('gems',i===6?3:1)+'</div>').join('')+'</div><p class="journey-note">每天一份，漏领不重置累计进度。</p><button class="wood-button journey-primary" data-daily-claim '+(!q.ok?'disabled':'')+'>'+(q.ok?'领取今日补给':'今日已领取')+'</button>';
 else if(mode==='month')html+='<div class="contract"><img src="assets/council/legion.webp" alt=""><h3>王国行军契约</h3><p>30 天 · 立即 '+money('gems',120)+'</p><p>每日 '+money('gems',10)+'　'+money('gold',80)+'</p><small>按自然日领取；漏领不补发。'+(m.remaining?'剩余 '+m.remaining+' 天':'')+'</small></div><button class="wood-button journey-primary" '+(m.remaining?'data-month-claim '+(!m.ok?'disabled':''):'data-pack="month"')+'>'+(m.remaining?(m.ok?'领取今日契约':'今日已领取'):'¥30 · 模拟开通')+'</button><p class="journey-note">离线模拟，不扣真实款项。</p>';
 else if(mode==='gold'||mode==='gems')html+='<div class="pack-grid">'+J.packs.filter(p=>p.kind===mode).map(p=>'<article><div>'+money(mode,p.amount)+'</div><button class="wood-button" data-pack="'+p.id+'">¥'+p.price+' · 模拟购买</button></article>').join('')+'</div><p class="journey-note">离线模拟，不扣真实款项；资源仅保存在本机。</p>';
 else if(mode==='road')html+='<p class="journey-note">当前领主 Lv.'+state.level+' · 上阵 '+P.formationCap(state.level)+' · 英雄上限 '+J.heroCap(state.level)+'</p><div class="road-grid">'+J.milestones.map(([l,n,c])=>'<article class="'+(state.level>=l?'unlocked':'')+'"><b>Lv.'+l+'</b><span>'+n+' 席位</span><span>英雄 Lv.'+c+'</span></article>').join('')+'</div>';
 else if(mode==='saves'){let slots=[];try{slots=JSON.parse(readStorage('mw245-save-slots')||'[]')}catch{}const all=[...new Set(['mw245-prototype-v3',...slots,key])];html+='<p>新建独立的新手旅程，原有资源和英雄保留在原存档中。</p><button class="wood-button" data-new-journey>新建新手试玩</button><div class="save-list">'+all.map(k=>{let s;try{s=JSON.parse(readStorage(k)||'null')}catch{}return s?'<button class="wood-button" data-save-slot="'+k+'" '+(key===k?'disabled':'')+'>'+escapeJourney(s.account||'未命名')+' · Lv.'+s.level+(key===k?' · 当前':'')+'</button>':''}).join('')+'</div>'}
 ledger(mode==='gold'||mode==='gems'?'王国补给':'领主手札','<div class="journey-content">'+html+'</div>','journey');
}
function escapeJourney(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function journeyAction(d){
 if(d.journey){if(d.journey==='training'){hideModal('kingdomModal');renderBarracks()}else journeyPage(d.journey);return true}
 if(d.dailyClaim!==undefined){const before=walletSnapshot();if(J.claimDaily(state)){save();journeyPage('daily');rewardChange(before)}return true}
 if(d.monthClaim!==undefined){const before=walletSnapshot();if(J.claimMonth(state)){save();journeyPage('month');rewardChange(before)}return true}
 if(d.pack){const p=J.packs.find(v=>v.id===d.pack);if(!p)return true;pendingPurchase={id:p.id,receipt:'local-'+Date.now()+'-'+Math.random().toString(36).slice(2)};
 ledger('确认模拟购买','<div class="purchase-confirm"><img src="assets/council/legion.webp" alt=""><h3>¥'+p.price+'</h3><p>离线模拟，不扣真实款项。</p><p>'+(p.kind==='training'?'训练位置':art(p.kind==='gold'?'gold':'gem'))+' × '+p.amount+(p.kind==='month'?' · 30 天契约':'')+'</p><button class="wood-button" data-confirm-pack>确认模拟到账</button><button class="wood-button" data-journey="'+p.kind+'">取消</button></div>','journey');return true}
 if(d.confirmPack!==undefined){const p=pendingPurchase,before=walletSnapshot();pendingPurchase=null;if(p&&J.purchase(state,p.id,p.receipt)){save();if(p.id==='training-slots'){hideModal('kingdomModal');renderBarracks();earned({'training-slots':3})}else{journeyPage(J.packs.find(v=>v.id===p.id).kind);rewardChange(before)}}return true}
 if(d.newJourney!==undefined){ledger('新手旅程','<p>原存档将保留，可在「旅程存档」随时切换回来。</p><button class="wood-button" data-confirm-new>创建独立试玩存档</button>','journey');return true}
 if(d.confirmNew!==undefined){save();let slots=[];try{slots=JSON.parse(readStorage('mw245-save-slots')||'[]')}catch{}const old=key;key='mw245-newcomer-'+Date.now();slots.push(old,key);writeStorage('mw245-save-slots',JSON.stringify([...new Set(slots)]));writeStorage('mw245-active-save',key);state=JSON.parse(JSON.stringify(DEFAULT));state.account='新手旅程 '+new Date().toLocaleTimeString('zh-CN');state.lastEnergyAt=Date.now();load();save();hideModal('kingdomModal');renderAll();setScreen('mapView');showGuide();return true}
 if(d.saveSlot){save();writeStorage('mw245-active-save',d.saveSlot);location.reload();return true}
 return false;
}
const guideSteps=[
{screen:'mapView',target:'#mainQuestBtn',title:'欢迎来到南境',text:'三名英雄已集结。先从南境哨站出发，胜利后道路会继续延伸。'},
{screen:'formationView',target:'.allied-sheet',title:'排兵布阵',text:'点击头像，再点阵位即可移动。当前可上阵三人，领主升级后解锁更多席位。'},
{screen:'barracksView',target:'#heroDetails',title:'训练你的军团',text:'英雄通过战斗成长，部队用储备训练。英雄等级上限随领主提升，100级开启圣物。'},
{screen:'tavernView',target:'.refresh-grid',title:'招募同行者',text:'普通刷新免费，英雄不会重复招募。保留珍贵资源，先训练现有队伍。'}
];
function clearGuide(){document.querySelectorAll('.guide-focus').forEach(e=>e.classList.remove('guide-focus'));const g=$('#journeyGuide');if(g)g.hidden=true}
function showGuide(){clearGuide();if(!state.account||(state.journey?.tutorial??99)>=guideSteps.length)return;const i=state.journey.tutorial||0,g=guideSteps[i];setScreen(g.screen);const card=$('#journeyGuide');if(!card)return;card.hidden=false;$('#guideHeading').textContent=(i+1)+' / '+guideSteps.length+' · '+g.title;$('#guideText').textContent=g.text;$(g.target)?.classList.add('guide-focus');$('#guideNext').textContent=i===guideSteps.length-1?'开始第一战':'下一步'}
function setupJourney(){
 const entry=$('#entryPortal');if(!entry)return;
 const shell=$('.app-shell');shell.inert=true;
 $('#startJourney').onclick=async()=>{const button=$('#startJourney');if(button.disabled)return;button.disabled=true;$('#entryLoading').hidden=false;entry.classList.add('loading');let done=0;
 const images=[...new Set(['assets/troops/basic/infantry.png','assets/reference-ui/hero-xp.png','assets/reference-ui/lord-xp.png','assets/heritage/button.webp',...state.owned.slice(0,3).map(id=>byId(id).portrait),'assets/atlas/perf/base.webp','assets/atlas/perf/canopy.webp'])];
 const started=performance.now();await Promise.all(images.map(src=>new Promise(resolve=>{const im=new Image();im.onload=im.onerror=()=>{done++;$('#entryProgress').style.width=done/images.length*100+'%';resolve()};im.src=src})));
 await new Promise(r=>setTimeout(r,Math.max(0,1100-(performance.now()-started))));entry.classList.add('leaving');await new Promise(r=>setTimeout(r,450));entry.hidden=true;shell.inert=false;if(!state.account)showModal('authPanel');else showGuide();
 };
 $('#guideNext').onclick=()=>{state.journey.tutorial++;save();if(state.journey.tutorial>=guideSteps.length){clearGuide();setScreen('mapView');openStage('main-1')}else showGuide()};
 $('#guideSkip').onclick=()=>{state.journey.tutorial=99;save();clearGuide();setScreen('mapView')};
 document.querySelectorAll('[data-journey-menu]').forEach(b=>b.onclick=()=>journeyPage(b.dataset.journeyMenu));
}


function materialArt(key){if(key==='training-slots')return '<img class="ui-icon" src="assets/council/legion.webp" alt="训练位置">';const a={tickets:'cup',gold:'gold',gems:'gem',heroXP:'hero-xp',energy:'energy'};return a[key]?art(a[key]):armoryImage(({soldierTokens:'soldier-tally',silverTokens:'tally-silver',goldTokens:'tally-gold',skillBooks:'book-green',redSkillBooks:'book-red',yellowSkillBooks:'book-gold',xpBooks:'xp-book',moraleBooks:'morale-scroll',relicMarks:'relic-mark'})[key]||key)}
function earned(items){const rows=Object.entries(items).filter(([,n])=>n>0);if(!rows.length)return;$('#lootItems').innerHTML=rows.map(([id,n])=>'<article>'+ (byId(id)?'<img class="ui-icon" src="'+byId(id).portrait+'" alt="'+heroName(byId(id))+'">':materialArt(id))+'<b>× '+fmt(n)+'</b></article>').join('');showModal('lootModal');music?.effect('reward')}
function walletSnapshot(){const out={};for(const k of ['gold','gems','tickets','energy','xpBooks','moraleBooks','relicMarks',...Object.keys(P.skillBooks),...P.tokenTiers.map(t=>t.key)])out[k]=state[k]||0;for(const [k,v] of Object.entries(state.equipment))out[k]=v;for(const id of state.owned)out[id]=1;return out}
function rewardChange(before){const after=walletSnapshot();earned(Object.fromEntries(Object.entries(after).map(([k,n])=>[k,n-(before[k]||0)])))}
let pendingHeroUpgrade=null;
function quoteHeroUpgrade(kind,arg){const h=byId(selectedHero),p=progress(selectedHero);if(!h)return;const c=kind==='soldiers'?P.soldierCost(p,arg||1):kind==='expand'?P.expandCost(p):kind==='skill'?P.skillCost(p):kind==='relic'?P.relicCost(h,p):P.promotionCost(p);if(!c)return toast('已经达到上限');if(kind==='soldiers'&&c.target<=p.soldierLevel)return toast('士兵等级已达上限');
 const costs={};if(c.gold)costs.gold=c.gold;if(c.gems)costs.gems=c.gems;if(c.tokens)costs[c.key]=c.tokens;if(c.marks)costs.relicMarks=c.marks;if(c.books)costs[c.book]=c.books;
 pendingHeroUpgrade={hero:selectedHero,kind,arg,snapshot:JSON.stringify(p)};ledger(({soldiers:'部队训练',expand:'部队扩编',skill:'技能升阶',relic:'圣物升阶',promote:'兵种晋升'})[kind],'<div class="upgrade-quote"><h3>'+heroName(h)+'</h3><p>'+(kind==='soldiers'?'Lv.'+p.soldierLevel+' → '+c.target:kind==='expand'?p.soldiers+' → '+(p.soldiers+1)+' 人':kind==='skill'?'技能 Lv.'+p.activeLv+' → '+(p.activeLv+1)+' · 英雄需 Lv.'+c.level:'确认后消耗以下材料')+'</p><div class="quote-resources">'+Object.entries(costs).map(([k,n])=>'<span>'+materialArt(k)+fmt(n)+'</span>').join('')+'</div>'+(c.xp?'<p>技能经验 '+fmt(p.skillXP||0)+' / '+fmt(c.xp)+'</p>':'')+'<button class="wood-button" data-confirm-hero-upgrade>确认升级</button></div>','upgrade')}
function confirmHeroUpgrade(){const q=pendingHeroUpgrade;pendingHeroUpgrade=null;if(!q||!state.owned.includes(q.hero))return;selectedHero=q.hero;const p=progress(q.hero),h=byId(q.hero);if(q.snapshot!==JSON.stringify(p))return toast('状态已更新，请重新确认');const r=q.kind==='soldiers'?P.levelSoldiers(state,p,q.arg||1):q.kind==='expand'?P.expand(state,p):q.kind==='skill'?P.upgradeSkill(state,h,p):q.kind==='relic'?P.upgradeRelic(state,h,p):P.promote(state,p,q.arg||0);if(!r.ok)return toast(r.message);save();renderBarracks();renderInventory();hideModal('kingdomModal');toast('升级完成')}
function trainingPanel(h,p){const jobs=state.trainingJobs||[],job=jobs.find(j=>j.heroId===h.id);return '<h3 class="paper-panel-title">英雄训练</h3><div class="training-capacity"><b>'+jobs.length+' / '+(state.trainingExpansion?6:3)+'</b><span>8 小时</span>'+(!state.trainingExpansion?'<button class="wood-button" data-pack="training-slots">＋3 位置</button>':'')+'</div><div class="training-queue">'+jobs.map(j=>'<button data-training-select="'+j.heroId+'"><img src="'+byId(j.heroId).portrait+'" alt=""><small data-training-clock="'+j.end+'">'+trainingTime(j.end)+'</small></button>').join('')+'</div>'+(job?'<div class="training-current"><img src="'+h.portrait+'" alt=""><p>'+art('hero-xp')+fmt(job.xp)+'</p><button class="wood-button" data-claim-training="'+h.id+'" '+(Date.now()<job.end?'disabled':'')+'>'+ (Date.now()<job.end?'训练中':'领取经验')+'</button></div>':'<div class="training-plans">'+P.trainingPlans.map(t=>{const q=P.trainingQuote(state,p,t.id);return '<button class="wood-button" data-plan="'+t.id+'"><b>'+t.name+'</b><span>'+materialArt(q.currency)+q.cost+'</span><small>'+art('hero-xp')+fmt(q.xp)+'</small></button>'}).join('')+'</div>')+'<p class="training-note">离线继续计时 · 完成后领取</p>'}
function trainingTime(end){const n=Math.max(0,Math.ceil((end-Date.now())/1000));return n?String(Math.floor(n/3600)).padStart(2,'0')+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):'已完成'}
let pendingTraining=null;
function trainingAction(d){
 if(d.plan){const q=P.trainingQuote(state,progress(selectedHero),d.plan);pendingTraining={hero:selectedHero,plan:d.plan};ledger('确认训练','<div class="upgrade-quote"><h3>'+q.name+'</h3><p>8 小时后领取 '+art('hero-xp')+fmt(q.xp)+'</p><div class="quote-resources">'+materialArt(q.currency)+fmt(q.cost)+'</div><button class="wood-button" data-start-training>开始训练</button></div>','training');return true}
 if(d.startTraining!==undefined){const q=pendingTraining;pendingTraining=null;if(q){const r=P.startTraining(state,q.hero,q.plan);if(!r.ok)return toast(r.message),true;save();renderBarracks();hideModal('kingdomModal')}return true}
 if(d.claimTraining){const r=P.claimTraining(state,d.claimTraining);if(r.ok){save();renderBarracks();earned({heroXP:r.xp})}else toast(r.message);return true}
 if(d.trainingSelect){selectedHero=d.trainingSelect;renderBarracks();return true}
 if(d.feedSkill){mutateHero((h,p)=>P.feedSkill(state,p,d.feedSkill),'技能经验已增加');trainingAction({skillStudy:''});return true}
 if(d.skillStudy!==undefined){const p=progress(selectedHero),c=P.skillCost(p);if(!c)return true;ledger('技能研习','<p>经验 '+fmt(p.skillXP||0)+' / '+fmt(c.xp)+'</p><div class="book-study">'+Object.entries(P.skillBooks).map(([key,b])=>'<button class="wood-button" data-feed-skill="'+key+'">'+armoryImage(b.art)+'<b>+'+b.xp+'</b><small>持有 '+fmt(state[key])+'</small></button>').join('')+'</div>','study');return true}
 if(d.confirmHeroUpgrade!==undefined){confirmHeroUpgrade();return true}
 return false
}
function emptyGear(slot){return '<img class="empty-gear-icon" src="assets/quarter/slot-'+slot+'.svg" alt="'+Armory.slots[slot]+'">'}


function init(){

 load();
 $('#lordMedal').onclick=()=>{const panel=$('#lordExperience');panel.hidden=!panel.hidden;$('#lordMedal').setAttribute('aria-expanded',String(!panel.hidden))};
 $('#lordMedal').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#lordMedal').onclick()}};
 $$('[data-buy-gold]').forEach(b=>b.onclick=()=>buyTavernGold(b.dataset.buyGold));
 $('#openBattleStats').onclick=()=>{renderBattleReport();showModal('battleStats')};
 $('#battleAgain').onclick=()=>{const id=currentStage.id;closeBattle(false);prepareBattle(id)};
 setInterval(()=>{if($('#tavernView').classList.contains('active'))renderRefreshButtons();if($('#barracksView').classList.contains('active')&&barracksTab==='training'){$$('[data-training-clock]').forEach(e=>e.textContent=trainingTime(Number(e.dataset.trainingClock)));const b=$('[data-claim-training]');if(b?.disabled&&state.trainingJobs.some(j=>j.heroId===b.dataset.claimTraining&&j.end<=Date.now()))renderBarracks()}},1000);

 const X=window.MW_EXPEDITION;
 const paintSound=muted=>$$('[data-music]').forEach(b=>{b.textContent=muted?'♫̸':'♫';b.setAttribute('aria-pressed',String(!muted));b.setAttribute('aria-label',muted?'开启音乐':'关闭音乐')});
 const muted=readStorage('mw-audio-muted')==='1';
 music=X.soundscape(muted,v=>writeStorage('mw-audio-muted',v?'1':'0'),paintSound);paintSound(muted);
 $$('[data-music]').forEach(b=>b.onclick=()=>music.toggle());
 mapCamera=X.mapCamera($('#mapViewport'),$('#mapPlane'),$('#atlasTiles'));
 $('#openRail').onclick=()=>{const rail=$('#leftTools');rail.hidden=!rail.hidden;$('#openRail').textContent=rail.hidden?'＋':'−';$('#openRail').setAttribute('aria-expanded',String(!rail.hidden));$('#openRail').setAttribute('aria-label',rail.hidden?'展开领主菜单':'收起领主菜单')};
 $$('[data-site]').forEach(b=>b.onclick=()=>setScreen(b.dataset.site));
 $('#voyageSites').onclick=e=>{const b=e.target.closest('[data-voyage]');if(b)expeditionStage(b.dataset.voyage)};
 $('#exportArmy').onclick=()=>formationCode(false);$('#importArmy').onclick=()=>formationCode(true);$('#duelNow').onclick=()=>prepareBattle(arenaStage.id);
 $('#royalBody').onclick=kingdomActions;

 $$('.resource-pill').forEach(b=>{const i=b.children[0];if(i)i.innerHTML=b.classList.contains('gold')?art('gold','wallet-icon'):b.classList.contains('gems')?art('gem','wallet-icon'):icon('energy')});
 const types=[...new Set(heroes.map(heroClass))];$("#codexType").innerHTML='<option value="">全部兵种</option>'+types.map(t=>'<option>'+t+'</option>').join("");
 $("#authSwitch").onclick=()=>{authMode=authMode==="login"?"register":"login";$("#authSubmit").textContent=authMode==="login"?"登录":"创建演示账号";$("#authSwitch").textContent=authMode==="login"?"没有账号？创建演示账号":"已有账号？返回登录"};
 $("#authSubmit").onclick=()=>{const a=$("#account").value.trim(),p=$("#password").value;if(!a||p.length<4)return toast("请输入账号和至少 4 位密码");let users={};try{users=JSON.parse(readStorage("mw245users")||"{}")}catch(e){}
  if(authMode==="register"){if(users[a])return toast("账号已存在");users[a]=p;writeStorage("mw245users",JSON.stringify(users))}
  else if(users[a]!==p)return toast("账号不存在或密码不正确");
  state.account=a;save();$("#authPanel").classList.remove("show");renderAll();setScreen("mapView");showGuide()
 };
 if(state.account)$("#authPanel").classList.remove("show");
 $$("#bottomNav [data-screen]").forEach(b=>b.onclick=()=>setScreen(b.dataset.screen));
 $$("[data-home]").forEach(b=>b.onclick=()=>{if(b.closest('#tavernView')&&!$('#tavernDex').hidden)return switchTavern('shop');setScreen("mapView")});
 $$("[data-close]").forEach(b=>b.onclick=()=>hideModal(b.dataset.close));
 $('#openCodex').onclick=()=>switchTavern('dex');$('#closeCodex').onclick=()=>switchTavern('shop');
 $$("[data-barracks-tab]").forEach(b=>b.onclick=()=>{$$("[data-barracks-tab]").forEach(x=>x.classList.toggle("active",x===b));barracksTab=b.dataset.barracksTab;renderBarracks()});
 $$("[data-refresh]").forEach(b=>b.onclick=()=>refreshTavern(b.dataset.refresh));
 $$('[data-map-action]').forEach(b=>b.onclick=()=>openCouncilAction(b.dataset.mapAction));
 $$('[data-shop]').forEach(b=>b.onclick=()=>{bookPage=0;if(b.dataset.shop==='energy'){marketGroup='物资';market()}else journeyPage(b.dataset.shop)});
 $("#mainQuestBtn").onclick=()=>openStage("main-"+Math.min(24,state.campaignUnlocked));
 $("#codexSearch").oninput=renderCodex;$("#codexType").onchange=renderCodex;
 $("#tavernCandidates").onclick=e=>{const hire=e.target.closest("[data-hire]");if(hire){hireHero(hire.dataset.hire);return}const card=e.target.closest("[data-candidate]");if(card)showHeroPeek(card.dataset.candidate)};
 $("#codexGrid").onclick=e=>{const card=e.target.closest("[data-hero-peek]");if(card)showHeroPeek(card.dataset.heroPeek)};
 $("#heroPeek").onclick=e=>{const hire=e.target.closest("[data-hire]");if(hire){const id=hire.dataset.hire;hireHero(id);hideModal("heroPeek");return}const owned=e.target.closest("[data-open-owned]");if(owned){selectedHero=owned.dataset.openOwned;hideModal("heroPeek");setScreen("barracksView")}};
 $("#ownedHeroList").onclick=e=>{const b=e.target.closest("[data-owned-hero]");if(b){selectedHero=b.dataset.ownedHero;renderBarracks()}};

 function moveRoster(delta){const id=rankedHeroes()[(rosterPage+delta)*pageSize];if(id){selectedHero=id;renderBarracks()}}
 $('#rosterPrev').onclick=()=>moveRoster(-1);$('#rosterNext').onclick=()=>moveRoster(1);
 $('#heroShowcase').onclick=e=>{if(e.target.closest('[data-train-current]')){ledger('英雄经验','<p>'+art('hero-xp')+' 英雄上限 '+J.heroCap(state.level)+'</p><p>'+armoryImage('xp-book')+' 持有 '+state.xpBooks+'</p><button class="wood-button" data-use-xp-book>使用经验书</button>','hero-xp')}};
 $('#heroDetails').onclick=e=>{const action=e.target.closest('button');if(action&&(trainingAction(action.dataset)||journeyAction(action.dataset)))return;let b;if(b=e.target.closest('[data-upgrade-skill]'))upgradeSkill(b.dataset.upgradeSkill);if(b=e.target.closest('[data-upgrade-troop]'))upgradeTroop(b.dataset.upgradeTroop);if(b=e.target.closest('[data-train-hero]'))trainHero(b.dataset.trainHero,Number(b.dataset.bookCount||1));if(b=e.target.closest('[data-soldier-level]'))quoteHeroUpgrade('soldiers',Number(b.dataset.soldierLevel));if(e.target.closest('[data-open-promote]'))showPromotion();if(e.target.closest('[data-open-transfer]'))showTroopTransfer();
 if(e.target.closest('[data-show-skill]'))showSkill();
 if(e.target.closest('[data-relic-leaf]')){relicPage=0;relicLeaf()}
 if(e.target.closest('[data-troop-cost]')){const p=progress(selectedHero),c=P.soldierCost(p),ten=P.soldierCost(p,10),exp=P.expandCost(p);ledger('训练与扩编','<p>长矛 → 骑兵 → 弓法；盾兵 → 长矛：伤害 +30%。弓法被贴身时攻击 −30%。骑兵速度为步兵两倍；步兵比盾兵快30%；法师与盾兵同速。</p><p>士兵升一级 · '+fmt(c.gold)+' 金币</p><p>训练至 Lv.'+ten.target+' · '+fmt(ten.gold)+' 金币</p><p>'+(exp?'扩编一人 · '+exp.tokens+' '+exp.name+'、'+fmt(exp.gold)+' 金币':'部队已满编')+'</p><button class="wood-button" data-train-ten>训练十级</button>','troop')}
 if(b=e.target.closest('[data-promote]'))quoteHeroUpgrade('promote',Number(b.dataset.promote));if(e.target.closest('[data-upgrade-relic]'))quoteHeroUpgrade('relic');if(b=e.target.closest('[data-gear-pane]')){gearPane=b.dataset.gearPane;renderBarracks()}if(b=e.target.closest('[data-gear-slot]')){equipmentSlot=b.dataset.gearSlot;gearPage=0;renderBarracks();renderGearBook()}if(b=e.target.closest('[data-equip]'))equipItem(b.dataset.equip);if(e.target.closest('[data-unequip]'))unequipItem()};

 $("#stageCards").onclick=e=>{const b=e.target.closest("[data-fight]");if(b)prepareBattle(b.dataset.fight)};
 $("#mapNodes").onclick=e=>{const b=e.target.closest('[data-campaign]');if(b)openStage(b.dataset.campaign)};
 $("#formationSlots").onclick=e=>{const b=e.target.closest("[data-slot]");if(b)placeSlot(Number(b.dataset.slot))};
$("#formationBench").onclick=e=>{const b=e.target.closest("[data-bench-hero]");if(b)chooseReserve(b.dataset.benchHero)};
 $$('[data-squad]').forEach(b=>b.onclick=()=>switchSquad(Number(b.dataset.squad)));
 $('#enemySlots').onclick=e=>{const b=e.target.closest('[data-enemy-slot]');if(b){clearSelection();enemyPick=Number(b.dataset.enemySlot);renderFormation()}};
 $('#openReserves').onclick=()=>{reserveOpen=!reserveOpen;renderFormation()};
 $('#hideReserves').onclick=()=>{reserveOpen=false;renderFormation()};
 $('#cancelOrders').onclick=leaveFormation;
 $("#saveFormation").onclick=()=>{save();leaveFormation();toast("编组已保存到本机")};$("#autoFormation").onclick=autoFormation;$("#formationFight").onclick=()=>{if(staging)openBattle(staging.id)};
 $('#formationBack').onclick=leaveFormation;$('#viewHeroes').onclick=()=>{formationMode='hero';renderFormation()};$('#viewTroops').onclick=()=>{formationMode='troop';renderFormation()};
 $('#deployHero').onclick=()=>{const slot=lineup().findIndex(x=>!x);if(slot>=0&&benchPick)placeSlot(slot)};
 $('#benchHero').onclick=withdrawSelected;
 $('#confirmAcademyUpgrade').onclick=confirmAcademy;
 $('#resultStats').onclick=reportClick;
 document.addEventListener('change',e=>{if(e.target.classList?.contains('report-select')){reportMetric=e.target.value;reportPage=0;renderBattleReport()}});

 $('#genericBody').onclick=reportClick;
 $('#legionSummary').onclick=e=>{const button=e.target.closest('[data-archive]');if(button)openArchivedReport(Number(button.dataset.archive))};
 const muster=$('#formationView');
 muster.ondragstart=e=>{const cell=e.target.closest('[data-slot]'),reserve=e.target.closest('[data-bench-hero]');if(cell&&lineup()[Number(cell.dataset.slot)]){selectedSlot=Number(cell.dataset.slot);benchPick=''}else if(reserve){selectedSlot=lineup().indexOf(reserve.dataset.benchHero);benchPick=selectedSlot<0?reserve.dataset.benchHero:''}else return;e.dataTransfer.setData('text/plain','muster');e.dataTransfer.effectAllowed='move'};
 muster.ondragover=e=>{if(e.target.closest('[data-slot]')||e.target.closest('#formationBench'))e.preventDefault()};
 muster.ondrop=e=>{if(e.dataTransfer.getData('text/plain')!=='muster')return;e.preventDefault();const cell=e.target.closest('[data-slot]');if(cell)placeSlot(Number(cell.dataset.slot));else if(e.target.closest('#formationBench'))withdrawSelected()};
 $("#battleContinue").onclick=()=>closeBattle(false);$("#retreat").onclick=()=>closeBattle(true);
 $("#legionStage").onclick=()=>openStage("main-"+Math.min(24,state.campaignUnlocked));$("#legionArena").onclick=()=>prepareBattle("demo");
$('#studyChapters').onclick=e=>{const b=e.target.closest('[data-chapter]');if(!b)return;studyChapter=b.dataset.chapter;renderAcademy();turnPage($('#studyFolio'))};
 $('#backChapters').onclick=()=>{studyChapter='';renderAcademy();turnPage($('#studyChapters'))};
 $('#academyGrid').onclick=e=>{const b=e.target.closest('[data-upgrade-academy]');if(b)quoteAcademy(b.dataset.upgradeAcademy)};
 $$('[data-inventory-tab]').forEach(b=>b.onclick=()=>{inventoryTab=b.dataset.inventoryTab;renderInventory()});
 $("#inventoryGrid").onclick=e=>{const b=e.target.closest('[data-item]');if(b){selectedItem=b.dataset.item;delete state.newEquipment[selectedItem];save();renderInventory()}};
 $("#inventoryDetail").onclick=e=>{const b=e.target.closest('[data-use-item]');if(b)useItem(b.dataset.useItem);if(e.target.closest('[data-item-stage]'))openStages('远征宝箱')};

 $("#stageModal").onclick=e=>{if(e.target.id==="stageModal")hideModal("stageModal")};

 $('#battleCamera').onclick=()=>{if(!battleRenderer)return;battleRenderer.resetLens();$('#fieldScale').textContent='100%';battleRenderer.overview=!battleRenderer.overview;$('#battleCamera').textContent=battleRenderer.overview?'跟随':'全景';battleRenderer.draw()};
 $('#battlePause').onclick=()=>{if(!battle||battle.result)return;battle.paused=!battle.paused;$('#battlePause').textContent=battle.paused?'▶':'Ⅱ'};
 $('#battleSpeed').onclick=()=>{battleSpeed=battleSpeed===1?2:battleSpeed===2?4:1;$('#battleSpeed').textContent=battleSpeed+'×'};
 $('#moraleSkills').onclick=e=>{const b=e.target.closest('[data-morale]');if(!b||b.disabled||!battle||battle.result)return;targetSkill=targetSkill===b.dataset.morale?'':b.dataset.morale;battleRenderer.targeting=targetSkill;$('#battleNotice').textContent=targetSkill?'已选择 '+rules.academy.find(x=>x.id===targetSkill).name+'，点击战场施放':'点击下方士气技能，再点击战场选择地点'};
 $('#battleCanvas').onpointermove=e=>{if(battleRenderer)battleRenderer.hover=battleRenderer.position(e.clientX,e.clientY)};
const fieldZoom=(factor,x,y)=>{if(battleRenderer){battleRenderer.zoomAt(factor,x,y);$('#fieldScale').textContent=Math.round(battleRenderer.zoom*100)+'%'}};
 $('#fieldPlus').onclick=()=>fieldZoom(1.4);$('#fieldMinus').onclick=()=>fieldZoom(1/1.4);
 X.gestures($('#battleCanvas'),{zoom:fieldZoom,canPan:()=>!!battleRenderer,pan:(x,y)=>battleRenderer?.pan(x,y),tap:(x,y)=>{
   if(!battle||battlePhase!=='active'||!targetSkill)return;
   const r=battle.castMorale(targetSkill,battleRenderer.position(x,y));if(!r.ok)return toast(r.message);
   targetSkill='';battleRenderer.targeting=null;$('#battleNotice').textContent='技能已施放；英雄阵亡会增加士气';renderBattleHud();
 }});
 $('#cancelTarget').onclick=()=>{targetSkill='';if(battleRenderer)battleRenderer.targeting=null;$('#battleNotice').textContent='已取消选点'};
 window.addEventListener('keydown',e=>{if(!battle)return;if(e.code==='Space'){e.preventDefault();$('#battlePause').onclick()}if(e.key==='Escape'){targetSkill='';battleRenderer.targeting=null}});
 document.addEventListener('visibilitychange',()=>{if(battle&&document.hidden&&!battle.result){battle.paused=true;$('#battlePause').textContent='继续'}});
 setInterval(()=>{if(!battle){regenerateEnergy();refreshHud();writeStorage(key,JSON.stringify(state))}},15000);
 renderAll();refreshHud();if(!state.account)showModal("authPanel")
}
init();setupJourney();
})();

