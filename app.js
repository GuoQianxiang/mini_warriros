(()=>{
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const heroes=Array.isArray(window.HEROES)?window.HEROES:[];
const canonicalNames=["加拉哈德","尼克莱","雷哈德","沙佐","赫尔玛","萨齐","梅林","贝尔斯","威廉姆","乌利亚","卡特","希尔达","克撒","萨拉","凯丽","莫甘娜","兰斯洛特","坎农","罗宾汉","爱德华","贞德","列奥尼达斯","伊丽莎白","爱德华四世","高文","腓里努斯","赫德维格","熙德","屋大维","吉尔·德·莱斯","查理·马特","阿拉什","喀耳刻","伊格内修斯","锡德里克","尤金","海叶森思","沙默斯","阿纳托尔","塞思","特里姆","柏勒洛丰","玛莉·瑞德","朗纳尔","哲罗姆","曼托","阿喀琉斯","萨拉丁","查理大帝","埃纳尔","威廉·退尔","佩蒂弗","坎特洛","巴富特","帕里斯","艾琳","莱弗蒂","美猴王","利利克罗普","戴莉亚","布卢伊特","塔普斯特","崔莹","乙支文德","金庾信","拿破仑","鲍德温四世","君士坦丁","薇薇安","马可波罗","狮心王理查德","摩根·勒·菲"];
const classOverrides={
"hero-16":"法师","hero-17":"骑兵","hero-22":"步兵","hero-24":"法师","hero-30":"盾兵","hero-32":"弩兵",
"hero-33":"法师","hero-38":"步兵","hero-42":"弓骑","hero-44":"步兵","hero-45":"法师","hero-50":"弓骑",
"hero-52":"步兵","hero-54":"蛮法","hero-58":"特殊","hero-59":"弩兵","hero-62":"法师","hero-64":"骑兵",
"hero-65":"弓兵","hero-67":"骑兵","hero-68":"盾兵","hero-71":"骑兵"
};
const troopDefaults={"骑兵":"突击骑兵","弓骑":"帕提亚弓骑","步兵":"链甲兵","盾兵":"神殿盾兵","枪兵":"长枪兵","弓兵":"弓箭兵","弩兵":"弩兵","火枪":"火枪兵","法师":"战法师","蛮骑":"野蛮骑兵","蛮法":"野蛮法师","特殊":"特殊兵团"};
const heroName=h=>canonicalNames[Number(h.id.slice(5))-1]||h.fullName||h.name||"英雄";
const heroClass=h=>classOverrides[h.id]||(h.type&&h.type!=="待核对"&&h.type!=="三星"?h.type:"步兵");
const troopName=h=>(h.troopType&&h.troopType!=="兵种待核对"&&h.troopType!=="待核对"?h.troopType:troopDefaults[heroClass(h)]||"标准方阵");
const byId=id=>heroes.find(h=>h.id===id);
const fmt=n=>Number(n||0).toLocaleString("zh-CN");
const DEFAULT={
 account:"",energy:143,maxEnergy:150,gold:462132676,gems:12600,tickets:81,
 skillBooks:5,redSkillBooks:5,yellowSkillBooks:35,soldierTokens:1020,xpBooks:631,
 level:275,xp:0,owned:["hero-01","hero-03","hero-07","hero-11","hero-12"],
 formation:["hero-01","hero-03","hero-07","hero-11","hero-12"],
 normalUsed:7,refreshDate:new Date().toISOString().slice(0,10),offers:[],heroProgress:{},stageWins:0,reports:[]
};
let state={...DEFAULT},authMode="login",screenBeforeBattle="mapView",selectedHero="hero-01",barracksTab="troop",benchPick="",selectedSlot=-1,battleTimerId=0,battleTick=0,currentStage=null,toastTimer=0;
const key="mw245-prototype-v3";
const stages=[
{id:"fortune",name:"奇怪的占卜师",cost:12,xp:16412,medal:26612,gold:129236,special:"装备特殊关",bonus:"无特殊奖励",kind:"equip"},
{id:"bandits",name:"土匪小分队",cost:6,xp:37269,medal:32604,gold:363000,special:"金币特殊关",bonus:"金币奖励",kind:"gold"},
{id:"revenge",name:"复仇的少年",cost:12,xp:74538,medal:97814,gold:363000,special:"经验特殊关",bonus:"英雄经验奖励",kind:"xp"},
{id:"priest",name:"横死的牧师",cost:12,xp:16412,medal:26612,gold:129236,special:"宝箱特殊关",bonus:"宝箱 ×2",kind:"chest"}
];
const pins=[
{name:"军团战入口",x:9.5,y:22,asset:"pin-01.jpg",action:"legion"},
{name:"PVP",x:34.8,y:65,asset:"pin-02.jpg",action:"arena"},
{name:"兽人关",x:26,y:91,asset:"pin-03.jpg",action:"stage"},
{name:"派遣任务点",x:36,y:47,asset:"pin-04.jpg",action:"dispatch"},
{name:"技能卷轴关",x:64,y:28,asset:"pin-05.jpg",action:"stage"},
{name:"士兵徽章关",x:62,y:14,asset:"pin-06.jpg",action:"stage"},
{name:"士气卷轴关",x:51.7,y:78,asset:"pin-07.jpg",action:"stage"},
{name:"主线任务城镇",x:45,y:28,asset:"pin-08.jpg",action:"stage"},
{name:"特殊关卡",x:85,y:82,asset:"pin-09.jpg",action:"stage"},
{name:"传送门",x:71.8,y:89,asset:"pin-10.jpg",action:"portal"},
{name:"军团工资",x:4.6,y:86,asset:"pin-11.jpg",action:"inventory"}
];
const moraleNames=["民兵","战争祝福","忍者","爆弹","巨人","迷雾","巨龙"];
function progress(id){if(!state.heroProgress[id])state.heroProgress[id]={skillLv:0,soldiers:25,xp:0,level:233};return state.heroProgress[id]}
function load(){
 try{const old=JSON.parse(localStorage.getItem(key)||localStorage.getItem("mw245save")||"null");if(old)state={...state,...old}}catch(e){}
 state.owned=[...new Set((state.owned||DEFAULT.owned).filter(id=>byId(id)))];
 if(!state.owned.length)state.owned=DEFAULT.owned.slice();
 let form=Array.isArray(state.formation)?state.formation.filter(Boolean):state.owned.slice(0,5);
 form=[...new Set(form.filter(id=>state.owned.includes(id)))].slice(0,22);
 state.formation=form;
 if(state.refreshDate!==new Date().toISOString().slice(0,10)){state.refreshDate=new Date().toISOString().slice(0,10);state.normalUsed=0}
 heroes.forEach(h=>{const p=progress(h.id);h.soldiers=p.soldiers;h.skillLv=p.skillLv;h.xp=p.xp});
}
function save(){heroes.forEach(h=>{const p=progress(h.id);p.soldiers=h.soldiers||p.soldiers;p.skillLv=h.skillLv||p.skillLv;p.xp=h.xp||p.xp});localStorage.setItem(key,JSON.stringify(state));refreshHud()}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function showModal(id){const el=$("#"+id);el.classList.add("show");el.setAttribute("aria-hidden","false")}
function hideModal(id){const el=$("#"+id);el.classList.remove("show");el.setAttribute("aria-hidden","true")}
function showGeneric(title,body){$("#genericTitle").textContent=title;$("#genericBody").innerHTML=body;showModal("genericModal")}
function refreshHud(){
 ["energy","gold","gems"].forEach(id=>{const el=$("#"+id);if(el)el.textContent=id==="energy"?state.energy:fmt(state[id])});
 $("#energyCap").textContent="/"+state.maxEnergy;$("#playerLevel").textContent=state.level;$("#playerName").textContent=state.account||"dooby.No.2";$("#playerXp").textContent=fmt(state.xp);
 ["tavernGold","barracksGold","inventoryGold"].forEach(id=>$("#"+id).textContent=fmt(state.gold));
 ["tavernGems","barracksGems","inventoryGems"].forEach(id=>$("#"+id).textContent=fmt(state.gems));
 $("#tavernTickets").textContent=fmt(state.tickets);
}
function setScreen(id){
 $$(".view").forEach(el=>el.classList.toggle("active",el.id===id));
 $$("#bottomNav button").forEach(el=>el.classList.toggle("active",el.dataset.screen===id));
 if(id==="mapView")renderMap();if(id==="tavernView")renderTavern();if(id==="barracksView")renderBarracks();if(id==="formationView")renderFormation();if(id==="inventoryView")renderInventory();if(id==="academyView")renderAcademy();if(id==="legionView")renderLegion();
}
function renderMap(){
 const box=$("#mapNodes");box.innerHTML="";
 pins.forEach((p,i)=>{const b=document.createElement("button");b.className="map-node"+(i===7?" current":"");b.style.left=p.x+"%";b.style.top=p.y+"%";b.title=p.name;b.setAttribute("aria-label",p.name);
 b.innerHTML='<img src="assets/map-pins/'+p.asset+'" alt=""><span class="node-label">'+p.name+"</span>";b.onclick=()=>openMapNode(p);box.appendChild(b)});
}
function openMapNode(p){if(p.action==="stage"){openStages(p.name);return}if(p.action==="legion"){setScreen("legionView");return}if(p.action==="arena"){setScreen("legionView");toast("已进入军团竞技入口");return}if(p.action==="inventory"){setScreen("inventoryView");return}if(p.action==="dispatch"){showGeneric("派遣任务点","<p>此处对应地图上的派遣任务入口。</p><p>派遣任务玩法接口已预留，可继续接入任务计时与英雄派遣。</p>");return}showGeneric("传送门","<p>地图中的传送门入口已按设计图定位。</p><p>后续可用于章节跳转与地图缩放。</p>")}
function openStages(label){$("#stageTitle").textContent=label==="主线任务城镇"?"主线任务":label||"特殊关卡";$("#stageSubtitle").textContent="选择关卡 · 体力消耗与胜利奖励";$("#stageCards").innerHTML=stages.map(s=>'<article class="stage-card" data-stage-card="'+s.id+'"><div class="difficulty"><span>◉ 190</span><span>★</span></div><h3>'+s.name+'</h3><div class="stage-reward"><span>🛡 基础奖励</span><b>'+fmt(s.xp)+'</b></div><div class="stage-reward"><span>🌟 关卡奖励</span><b>'+fmt(s.medal)+'</b></div><div class="stage-reward"><span>◆ 金币</span><b>'+fmt(s.gold)+'</b></div><div class="stage-special">'+s.special+'<br><small>'+s.bonus+'</small></div><button class="gold-button stage-fight" data-fight="'+s.id+'">⚡ '+s.cost+'　出战！</button></article>').join("");showModal("stageModal")}
function renderTavern(){
 if(!state.offers||!state.offers.length)rollOffers();
 const out=$("#tavernCandidates");
 out.innerHTML=state.offers.map(o=>{const h=byId(o.id);if(!h)return"";return'<div class="tavern-candidate" data-candidate="'+h.id+'"><img class="hero-on-shelf" src="'+h.portrait+'" alt="'+heroName(h)+'"><div class="candidate-plaque"><b>'+heroName(h)+'</b><small>'+heroClass(h)+' · '+troopName(h)+'</small><span class="stars">'+("★".repeat(o.stars))+'</span><button class="gold-button" data-hire="'+h.id+'">招募</button></div></div>'}).join("");
 $("#normalCount").textContent="今日次数："+state.normalUsed+"/10";const free=state.normalUsed<10;const normal=$('[data-refresh="normal"]');normal.textContent=free?"免费刷新":"金币 1,000 刷新";
 renderCodex();refreshHud();
}
function rollOffers(){
 const pool=heroes.filter(h=>!state.owned.includes(h.id));pool.sort(()=>Math.random()-.5);
 state.offers=pool.slice(0,4).map((h,i)=>{const r=Math.random()*100;const stars=i===0?(r<35?1:r<98.9?2:r<99.9?3:4):(r<35?1:2);return{id:h.id,stars}});
}
function refreshTavern(kind){
 if(kind==="normal"){if(state.normalUsed<10)state.normalUsed++;else if(state.gold>=1000)state.gold-=1000;else return toast("金币不足")}
 if(kind==="super"){if(state.gold<1000)return toast("金币不足");state.gold-=1000}
 if(kind==="special"){if(state.gems<80)return toast("钻石不足");state.gems-=80}
 if(kind==="holy"){if(state.tickets<1)return toast("圣杯不足");state.tickets--}
 rollOffers();save();renderTavern();toast("酒馆候选已刷新")
}
function hireHero(id){
 if(state.owned.includes(id))return toast("该英雄已经招募");
 state.owned.push(id);const empty=state.formation.indexOf(null);if(empty>=0)state.formation[empty]=id;else if(state.formation.length<22)state.formation.push(id);
 state.offers=(state.offers||[]).filter(o=>o.id!==id);if(state.offers.length<4)rollOffers();
 save();renderTavern();renderBarracks();renderFormation();toast("已招募 "+heroName(byId(id)))
}
function renderCodex(){
 const search=($("#codexSearch").value||"").trim().toLowerCase(),kind=$("#codexType").value;
 const list=heroes.filter(h=>(!kind||heroClass(h)===kind)&&(!search||(heroName(h)+heroClass(h)+troopName(h)+(h.relicEffects||[]).join("")).toLowerCase().includes(search)));
 $("#dexCount").textContent=list.length+" / "+heroes.length;
 $("#codexGrid").innerHTML=list.map(h=>'<button class="codex-card" data-hero-peek="'+h.id+'"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><b>'+heroName(h)+'</b><small>'+heroClass(h)+' · '+troopName(h)+'</small><small>'+(state.owned.includes(h.id)?"已招募":"英雄图鉴")+'</small></button>').join("");
}
function showHeroPeek(id){
 const h=byId(id);if(!h)return;const effects=(h.relicEffects||[]).map(x=>"<li>"+x+"</li>").join("");
 $("#heroPeekBody").innerHTML='<div class="peek-hero"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><div><h2>'+heroName(h)+'</h2><b>'+heroClass(h)+' · '+troopName(h)+'</b><p>军团人数：'+h.soldiers+'　圣物星级：'+(h.skillLv||0)+'/5</p><h3>2.4.5 圣物效果</h3><ul>'+effects+'</ul>'+(state.owned.includes(id)?'<button class="gold-button" data-open-owned="'+id+'">前往兵营</button>':'<button class="gold-button" data-hire="'+id+'">招募英雄</button>')+'</div></div>';
 showModal("heroPeek")
}
function renderBarracks(){
 const ids=state.owned.filter(id=>byId(id));if(!ids.includes(selectedHero))selectedHero=ids[0];
 $("#ownedCount").textContent=ids.length+"/170";
 $("#ownedHeroList").innerHTML=ids.map(id=>{const h=byId(id);return'<button class="owned-hero '+(id===selectedHero?"active":"")+'" data-owned-hero="'+id+'"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><b>'+heroName(h)+'</b></button>'}).join("");
 const h=byId(selectedHero);if(!h)return;const p=progress(h.id);
 $("#heroShowcase").innerHTML='<div class="showcase-name">'+heroName(h)+'</div><img class="showcase-art" src="'+h.portrait+'" alt="'+heroName(h)+'"><div class="showcase-meta">'+heroClass(h)+' · '+troopName(h)+'<br>英雄等级 '+p.level+'　军团人数 '+h.soldiers+'/30</div><div class="showcase-stats"><div class="stat-token">❤️ 生命<b>英雄属性</b></div><div class="stat-token">⚔ 攻击<b>军团属性</b></div><div class="stat-token">🛡 防御<b>战斗属性</b></div></div>';
 const effects=(h.relicEffects||[]).map((x,i)=>"<li>"+x+"</li>").join("");
 const head='<div class="detail-heading"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><div><b>'+heroName(h)+'</b><small>'+heroClass(h)+' · '+troopName(h)+'</small></div></div>';
 let body="";
 if(barracksTab==="troop"){
  const n=h.soldiers-25,t=[120,150,200,250,300][n],g=[2000000,4000000,8000000,20000000,50000000][n];
  body='<div class="detail-card"><h3>部队 · '+troopName(h)+'</h3><p>军团人数：<b>'+h.soldiers+'/30</b></p><p>兵种：'+heroClass(h)+'　方阵：'+troopName(h)+'</p><small>升级至 '+(h.soldiers<30?h.soldiers+1:"上限")+' 人 · 兵符 '+(t||"—")+' · 金币 '+(g?fmt(g):"—")+'</small><div class="detail-actions"><button class="gold-button" data-upgrade-troop="'+h.id+'" '+(h.soldiers>=30?"disabled":"")+'>扩编部队</button></div></div><div class="detail-card"><h3>英雄经验</h3><p>累计经验：'+fmt(p.xp)+'　等级：'+p.level+'</p><button class="wood-button" data-train-hero="'+h.id+'">经验书 ×1 · +50,000经验</button></div>';
 }else if(barracksTab==="skill"){
  const i=h.skillLv||0,books=["skillBooks","redSkillBooks","yellowSkillBooks","yellowSkillBooks","yellowSkillBooks"],cost=[5,5,5,10,20],gold=[781250,1640625,2734375,3828125,8750000];
  body='<div class="detail-card"><h3>主动技能 · 圣物升阶 '+i+'/5</h3><p>圣物技能会随英雄升阶解锁强化效果。</p><ol class="effect-list">'+effects+'</ol><div class="detail-actions"><button class="gold-button" data-upgrade-skill="'+h.id+'" '+(i>=5?"disabled":"")+'>升级圣物 · '+(i<5?cost[i]+" 本卷轴 / "+fmt(gold[i])+" 金币":"已满阶")+'</button></div></div>';
 }else if(barracksTab==="gear"){
  body='<div class="detail-card"><h3>圣物与装备</h3><div class="gear-layout"><img class="relic-picture" src="assets/relics/relic-'+String(Number(h.id.split("-")[1])).padStart(2,"0")+'.jpg" alt="该英雄图鉴中的圣物"><div><b>专属圣物 · 图鉴实物切片</b><p>升阶 '+(h.skillLv||0)+'/5</p><small>圣物效果随英雄技能升阶解锁。</small></div></div><div class="gear-slots"><div class="gear-slot"><i>⚔</i>武器</div><div class="gear-slot"><i>🛡</i>护甲</div><div class="gear-slot"><i>♜</i>头盔</div><div class="gear-slot"><i>◇</i>项链</div><div class="gear-slot"><i>◈</i>戒指</div><div class="gear-slot"><i>✦</i>圣物</div></div><ol class="effect-list">'+effects+'</ol></div>';
 }else if(barracksTab==="training"){
  const n=h.soldiers-25,t=[120,150,200,250,300][n],g=[2000000,4000000,8000000,20000000,50000000][n];
  body='<div class="detail-card"><h3>训练 · 士兵人数升级</h3><p>当前规模 '+h.soldiers+'/30　下一阶 '+(h.soldiers<30?h.soldiers+1:"满级")+'</p><p>消耗兵符 '+(t||"—")+' · 金币 '+(g?fmt(g):"—")+'</p><button class="gold-button" data-upgrade-troop="'+h.id+'" '+(h.soldiers>=30?"disabled":"")+'>扩编士兵</button></div><div class="detail-card"><h3>英雄经验</h3><p>当前等级 '+p.level+' · 已获经验 '+fmt(p.xp)+'</p><button class="wood-button" data-train-hero="'+h.id+'">使用经验书 ×1</button></div>';
 }else{
  body='<div class="detail-card"><h3>英雄外观</h3><img class="showcase-art" src="'+h.portrait+'" alt="'+heroName(h)+'"><p>当前使用图鉴中的原始形象。此版本资料未包含该英雄的其他皮肤切图。</p><button class="wood-button" disabled>默认外观已装备</button></div>';
 }
 $("#heroDetails").innerHTML=head+'<div class="detail-card"><b>'+({troop:"部队",skill:"技能",gear:"装备",training:"训练",skin:"皮肤"}[barracksTab])+'</b><small> · 英雄 '+heroName(h)+'</small></div>'+body;
}
function upgradeSkill(id){
 const h=byId(id),i=h.skillLv||0,books=["skillBooks","redSkillBooks","yellowSkillBooks","yellowSkillBooks","yellowSkillBooks"],cost=[5,5,5,10,20],gold=[781250,1640625,2734375,3828125,8750000];
 if(i>=5)return toast("圣物已达到 5 星");if(state[books[i]]<cost[i]||state.gold<gold[i])return toast("技能卷轴或金币不足");
 state[books[i]]-=cost[i];state.gold-=gold[i];h.skillLv=i+1;progress(id).skillLv=h.skillLv;save();renderBarracks();renderInventory();toast("圣物升阶成功")
}
function upgradeTroop(id){
 const h=byId(id),i=h.soldiers-25,t=[120,150,200,250,300][i],g=[2000000,4000000,8000000,20000000,50000000][i];
 if(!t)return toast("军团人数已达到 30");if(state.soldierTokens<t||state.gold<g)return toast("兵符或金币不足");
 state.soldierTokens-=t;state.gold-=g;h.soldiers++;progress(id).soldiers=h.soldiers;save();renderBarracks();renderFormation();renderInventory();toast("部队扩编完成")
}
function trainHero(id){if(state.xpBooks<1)return toast("英雄经验书不足");state.xpBooks--;progress(id).xp+=50000;const h=byId(id);h.xp=progress(id).xp;save();renderBarracks();renderInventory();toast("英雄经验 +50,000")}
function renderFormation(){
 const own=state.owned.filter(id=>byId(id)),slots=$("#formationSlots");
 slots.innerHTML=Array.from({length:25},(_,i)=>{const id=state.formation[i],h=byId(id);if(i>=22)return'<div class="formation-slot locked"></div>';return'<button class="formation-slot '+(h?"filled":"empty")+' '+(selectedSlot===i?"selected":"")+'" data-slot="'+i+'">'+(h?'<img src="'+h.portrait+'" alt="'+heroName(h)+'"><small>'+heroName(h)+'</small>':"")+'</button>'}).join("");
 const placed=state.formation.filter(Boolean);
 $("#formationBench").innerHTML=own.filter(id=>!placed.includes(id)).map(id=>{const h=byId(id);return'<button class="bench-hero '+(benchPick===id?"selected":"")+'" data-bench-hero="'+id+'"><img src="'+h.portrait+'" alt="'+heroName(h)+'"><b>'+heroName(h)+'</b></button>'}).join("")||'<small>所有英雄已在编组中</small>';
 $("#formationCount").textContent="上阵 "+placed.length+"/22";
 const enemy=heroes.filter(h=>!state.owned.includes(h.id)).slice(20,32);$("#enemyPreview").innerHTML=enemy.map(h=>'<img src="'+h.portrait+'" alt="">').join("");
}
function placeSlot(index){
 const current=state.formation[index]||null;
 if(benchPick){const from=state.formation.indexOf(benchPick);if(from>=0){state.formation[from]=current;state.formation[index]=benchPick}else{state.formation[index]=benchPick}benchPick="";selectedSlot=-1;save();renderFormation();return}
 if(selectedSlot>=0&&selectedSlot!==index){const a=state.formation[selectedSlot]||null,b=state.formation[index]||null;state.formation[index]=a;state.formation[selectedSlot]=b;selectedSlot=-1;save();renderFormation();return}
 selectedSlot=current?index:-1;renderFormation();if(!current)toast("先从下方待命栏选择一位英雄")
}
function autoFormation(){
 const order=state.owned.slice().sort((a,b)=>{const front=h=>/盾|步兵|骑兵|枪兵/.test(heroClass(h));return Number(front(byId(b)))-Number(front(byId(a)))});
 state.formation=order.slice(0,22);benchPick="";selectedSlot=-1;save();renderFormation();toast("已根据兵种快速编组")
}
function renderInventory(){
 const items=[["金币","金色资源",state.gold,"◆"],["钻石","高级资源",state.gems,"♦"],["体力","当前 / 上限",state.energy+" / "+state.maxEnergy,"⚡"],["圣杯","酒馆特殊刷新",state.tickets,"🏆"],["技能卷轴（绿）","圣物升阶材料",state.skillBooks,"📗"],["技能卷轴（红）","圣物升阶材料",state.redSkillBooks,"📕"],["技能卷轴（黄）","圣物升阶材料",state.yellowSkillBooks,"📙"],["兵符","部队扩编材料",state.soldierTokens,"🛡"],["英雄经验书","训练与英雄经验",state.xpBooks,"📜"]];
 $("#inventoryGrid").innerHTML=items.map(x=>'<article class="inventory-card"><span>'+x[3]+'</span><b>'+x[0]+'</b><small>'+x[1]+'</small><strong>'+fmt(x[2])+'</strong></article>').join("")
}
function renderAcademy(){$("#academyGrid").innerHTML=moraleNames.map((n,i)=>'<article class="academy-card"><img src="assets/morale/morale-'+String(i+1).padStart(2,"0")+'.jpg" alt="'+n+'"><button class="wood-button" data-academy="'+i+'">查看 '+n+'</button></article>').join("")}
function renderLegion(){$("#legionSummary").innerHTML='<p>已招募英雄：<b>'+state.owned.length+'</b>　当前编组：<b>'+state.formation.filter(Boolean).length+'/22</b></p><p>战役胜场：<b>'+state.stageWins+'</b>　领主等级：<b>'+state.level+'</b></p>'}
function renderAll(){refreshHud();renderMap();renderTavern();renderBarracks();renderFormation();renderInventory();renderAcademy();renderLegion()}
function openBattle(stageId){
 const stage=stages.find(s=>s.id===stageId);if(!stage)return;
 if(state.energy<stage.cost)return toast("体力不足，无法出征");if(!state.formation.some(Boolean))return toast("请先完成编组");
 currentStage=stage;screenBeforeBattle=$$(".view").find(v=>v.classList.contains("active"))?.id||"mapView";
 state.energy-=stage.cost;save();hideModal("stageModal");
 $("#battleTitle").textContent=stage.name;$("#battleStatus").textContent="战斗进行中";$("#battleText").textContent="根据预设阵型进行自动战斗。";$("#rewardSummary").textContent="";
 $("#battleContinue").hidden=true;$("#retreat").hidden=false;$("#battleProgress").style.width="0%";
 const allies=state.formation.filter(Boolean).map(byId).filter(Boolean),enemies=heroes.filter((h,i)=>!state.owned.includes(h.id)&&i>18).slice(0,Math.max(5,Math.min(12,allies.length)));
 $("#battleAllies").innerHTML=allies.slice(0,12).map(h=>'<div class="battle-unit"><img src="'+h.portrait+'" alt="'+heroName(h)+'"></div>').join("");
 $("#battleEnemies").innerHTML=enemies.map(h=>'<div class="battle-unit"><img src="'+h.portrait+'" alt=""></div>').join("");
 $("#allyCount").textContent=allies.length;$("#enemyCount").textContent=enemies.length;showModal("battleModal");clearInterval(battleTimerId);battleTick=0;
 battleTimerId=setInterval(()=>{battleTick++;$("#battleProgress").style.width=Math.min(100,battleTick*10)+"%";$("#battleTimer").textContent="00:"+String(battleTick).padStart(2,"0");
  if(battleTick===3||battleTick===6||battleTick===9){const target=$$("#battleEnemies .battle-unit:not(.fallen)")[0];if(target)target.classList.add("fallen")}
  if(battleTick>=10)completeBattle(stage,allies)
 },700)
}
function completeBattle(stage,allies){
 clearInterval(battleTimerId);$("#battleStatus").textContent="胜利";$("#battleText").textContent="远征胜利，资源和英雄经验已加入仓库。";
 const exp=35*allies.length;state.gold+=stage.gold;state.xpBooks+=2;state.skillBooks+=1;state.soldierTokens+=80;state.stageWins++;
 state.xp+=exp;allies.forEach(h=>{const p=progress(h.id);p.xp+=35;h.xp=p.xp});
 if(stage.kind==="gold")state.gold+=stage.gold;if(stage.kind==="xp")state.xpBooks+=3;if(stage.kind==="equip")state.soldierTokens+=20;if(stage.kind==="chest")state.gems+=5;
 if(state.xp>=1000){state.level++;state.xp-=1000}
 $("#rewardSummary").textContent="金币 +"+fmt(stage.gold)+" · 英雄经验 +"+fmt(exp)+" · 经验书 +2 · 技能书 +1 · 兵符 +80";
 $("#battleContinue").hidden=false;$("#retreat").hidden=true;save();renderAll()
}
function closeBattle(retreated){
 clearInterval(battleTimerId);hideModal("battleModal");if(retreated)toast("已撤退，已消耗的体力不返还");setScreen(screenBeforeBattle)
}
function switchTavern(tab){
 const shop=tab==="shop";$("#tavernShop").hidden=!shop;$("#tavernDex").hidden=shop;
 $$("[data-tavern-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tavernTab===tab));if(!shop)renderCodex()
}
function init(){
 load();
 const types=[...new Set(heroes.map(heroClass))];$("#codexType").innerHTML='<option value="">全部兵种</option>'+types.map(t=>'<option>'+t+'</option>').join("");
 $("#authSwitch").onclick=()=>{authMode=authMode==="login"?"register":"login";$("#authSubmit").textContent=authMode==="login"?"登录":"创建演示账号";$("#authSwitch").textContent=authMode==="login"?"没有账号？创建演示账号":"已有账号？返回登录"};
 $("#authSubmit").onclick=()=>{const a=$("#account").value.trim(),p=$("#password").value;if(!a||p.length<4)return toast("请输入账号和至少 4 位密码");let users={};try{users=JSON.parse(localStorage.getItem("mw245users")||"{}")}catch(e){}
  if(authMode==="register"){if(users[a])return toast("账号已存在");users[a]=p;localStorage.setItem("mw245users",JSON.stringify(users))}
  else if(users[a]!==p)return toast("账号不存在或密码不正确");
  state.account=a;save();$("#authPanel").classList.remove("show");renderAll();setScreen("mapView")
 };
 if(state.account)$("#authPanel").classList.remove("show");
 $$("#bottomNav [data-screen]").forEach(b=>b.onclick=()=>setScreen(b.dataset.screen));
 $$("[data-home]").forEach(b=>b.onclick=()=>setScreen("mapView"));
 $$("[data-close]").forEach(b=>b.onclick=()=>hideModal(b.dataset.close));
 $$("[data-tavern-tab]").forEach(b=>b.onclick=()=>switchTavern(b.dataset.tavernTab));
 $$("[data-barracks-tab]").forEach(b=>b.onclick=()=>{$$("[data-barracks-tab]").forEach(x=>x.classList.toggle("active",x===b));barracksTab=b.dataset.barracksTab;renderBarracks()});
 $$("[data-refresh]").forEach(b=>b.onclick=()=>refreshTavern(b.dataset.refresh));
 $$("[data-map-action]").forEach(b=>b.onclick=()=>{const a=b.dataset.mapAction;if(a==="growth")setScreen("barracksView");else if(a==="arena")setScreen("legionView");else showGeneric("活动","<p>地图活动入口已按原始界面保留。</p><p>可在此继续接入活动关卡与限时奖励。</p>")});
 $$("[data-shop]").forEach(b=>b.onclick=()=>showGeneric("资源补给","<p>离线原型中不连接充值服务。</p><p>当前资源数量仅用于本机演示升级与关卡奖励。</p>"));
 $("#mainQuestBtn").onclick=()=>openStages("主线任务城镇");$("#showOdds").onclick=()=>showGeneric("招募概率","<p>普通刷新首位：1星 35%，2星 63.9%，3星 1%，4星 0.1%。</p><p>其余位置：1星 35%，2星 65%。概率按原型资料配置。</p>");
 $("#codexSearch").oninput=renderCodex;$("#codexType").onchange=renderCodex;
 $("#tavernCandidates").onclick=e=>{const hire=e.target.closest("[data-hire]");if(hire){hireHero(hire.dataset.hire);return}const card=e.target.closest("[data-candidate]");if(card)showHeroPeek(card.dataset.candidate)};
 $("#codexGrid").onclick=e=>{const card=e.target.closest("[data-hero-peek]");if(card)showHeroPeek(card.dataset.heroPeek)};
 $("#heroPeek").onclick=e=>{const hire=e.target.closest("[data-hire]");if(hire){const id=hire.dataset.hire;hireHero(id);hideModal("heroPeek");return}const owned=e.target.closest("[data-open-owned]");if(owned){selectedHero=owned.dataset.openOwned;hideModal("heroPeek");setScreen("barracksView")}};
 $("#ownedHeroList").onclick=e=>{const b=e.target.closest("[data-owned-hero]");if(b){selectedHero=b.dataset.ownedHero;renderBarracks()}};
 $("#heroDetails").onclick=e=>{const s=e.target.closest("[data-upgrade-skill]");if(s)upgradeSkill(s.dataset.upgradeSkill);const t=e.target.closest("[data-upgrade-troop]");if(t)upgradeTroop(t.dataset.upgradeTroop);const x=e.target.closest("[data-train-hero]");if(x)trainHero(x.dataset.trainHero)};
 $("#stageCards").onclick=e=>{const b=e.target.closest("[data-fight]");if(b)openBattle(b.dataset.fight)};
 $("#mapNodes").onclick=e=>{const b=e.target.closest("[data-map-action-node]");if(b)openMapNode(pins[Number(b.dataset.mapActionNode)])};
 $("#formationSlots").onclick=e=>{const b=e.target.closest("[data-slot]");if(b)placeSlot(Number(b.dataset.slot))};
 $("#formationBench").onclick=e=>{const b=e.target.closest("[data-bench-hero]");if(b){benchPick=benchPick===b.dataset.benchHero?"":b.dataset.benchHero;selectedSlot=-1;renderFormation()}};
 $("#saveFormation").onclick=()=>{save();toast("编组已保存到本机")};$("#autoFormation").onclick=autoFormation;$("#formationFight").onclick=()=>openStages("战场准备");
 $("#battleContinue").onclick=()=>closeBattle(false);$("#retreat").onclick=()=>closeBattle(true);
 $("#legionStage").onclick=()=>openStages("主线任务城镇");$("#legionArena").onclick=()=>showGeneric("竞技场","<p>PVP地图入口已对应到军团页面。</p><p>离线原型不连接在线匹配服务。</p>");
 $("#academyGrid").onclick=e=>{const b=e.target.closest("[data-academy]");if(b){const i=Number(b.dataset.academy);showGeneric(moraleNames[i],"<p>此卡片来自你提供的士气技能图。技能升级界面预留，当前展示图鉴条目与美术切片。</p>")}};
 $("#stageModal").onclick=e=>{if(e.target.id==="stageModal")hideModal("stageModal")};
 renderAll();refreshHud();if(!state.account)showModal("authPanel")
}
init();
})();

