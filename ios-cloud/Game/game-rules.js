(function(root){
'use strict';
// Prototype balance. These probabilities are deliberately conservative, not asserted to be original server values.
const rates={normal:[7500,2390,100,10],super:[5500,4150,300,50],special:[840,1320,840,7000],holy:[840,1320,840,7000]};
const names={normal:'普通刷新',super:'超级刷新',special:'特级刷新',holy:'圣杯刷新'};
const commonSpecs=[
 ['common-01','斯图尔特',1,'步兵','链锤步兵'],['common-02','佩兴特',1,'骑兵','轻骑兵'],['common-03','贾伯',1,'骑兵','轻骑兵'],
 ['common-04','奥德',2,'步兵','斧兵'],['common-05','链锤卫士',2,'步兵','链锤步兵'],['common-06','巡防骑士',2,'骑兵','轻骑兵'],
 ['common-07','斧兵队长',3,'步兵','斧兵'],['common-08','重装卫士',3,'步兵','链锤步兵'],['common-09','骑士队长',3,'骑兵','突击骑兵']
];
// Keep the original nine IDs so existing saves refer to the same people.
const firstNames = ['埃达','卡洛','诺拉','伊沃','卢卡','罗莎','阿黛尔','艾文','莱娅','塞缪尔','贝娅','安塞尔','薇拉','里奥','伊莎'];
const houses = ['灰岩','河湾','白榆','东岭','青港','金谷','霜桥','赤松','星泉'];
const retinues = [
 ['步兵','步兵','infantry'],['弓兵','弓箭手','archer'],['骑兵','轻骑兵','cavalry'],
 ['法师','见习法师','mage'],['盾兵','盾卫','shield'],['枪兵','长枪兵','spear'],
 ['弩兵','弩手','crossbow'],['弓骑','弓骑兵','mountedArcher'],['火枪','火枪手','gunner']
];
for (let i=0;i<135;i++) {
  const [type,troop,art]=retinues[i%retinues.length];
  const name=firstNames[Math.floor(i/houses.length)]+'·'+houses[i%houses.length];
  commonSpecs.push(['common-'+String(i+10).padStart(2,'0'),name,1+Math.floor(i/45),type,troop,art]);
}
const commons=commonSpecs.map(([id,name,rarity,type,troopType,art])=>({id,name,fullName:name,rarity,type,troopType,portrait:art?'assets/troops/'+art+'.png':'assets/common/'+id+'.webp',common:true,relicEffects:[],skill:'战斗训练',soldiers:25}));
function drawRarity(kind,rng=Math.random){let v=rng()*10000;const p=rates[kind]||rates.normal;for(let i=0;i<p.length;i++){if(v<p[i])return i+1;v-=p[i]}return 4}
function offers(heroes,kind,rng=Math.random,owned=[]) {
  const excluded=new Set(owned), pools=[[],[],[],[]];
  for (const hero of heroes) if (!excluded.has(hero.id)) pools[hero.rarity-1].push(hero);
  const weights=rates[kind]||rates.normal, result=[],premium=['special','holy'].includes(kind);
  const rare=premium&&rng()<.7;
  if(rare&&pools[3].length){const h=pools[3].splice(Math.min(pools[3].length-1,Math.floor(rng()*pools[3].length)),1)[0];result.push({id:h.id,stars:4})}
  while(result.length<4) {
    const lowerTotal=weights.slice(0,3).reduce((sum,w,i)=>sum+(pools[i].length?w:0),0);
    if(!lowerTotal&&(premium||!pools[3].length))break;
    let tier=3;
    if(premium||lowerTotal&&(!pools[3].length||rng()>=weights[3]/10000)){
      let roll=rng()*lowerTotal;
      for(tier=0;tier<3;tier++){if(!pools[tier].length)continue;if(roll<weights[tier])break;roll-=weights[tier]}
    }
    const pool=pools[tier];if(!pool?.length)break;
    const hero=pool.splice(Math.min(pool.length-1,Math.floor(rng()*pool.length)),1)[0];
    result.push({id:hero.id,stars:hero.rarity});
  }
  // Shuffle position so the exceptional visitor does not always stand on the left.
  for(let i=result.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[result[i],result[j]]=[result[j],result[i]]}

  return result;
}
function heroStats(hero,level=233){const scale=[0,.35,.52,.72,1][hero.rarity||4];const growth=(1+Math.max(0,level-1)*.018)*(hero.common?1+(hero.skillLv||0)*.03:1);return{hp:Math.round(4200*scale*growth),attack:Math.round(620*scale*growth),defense:Math.round(250*scale*growth)}}
const academy=[
 {id:'militia',name:'民兵',art:1,cost:6,startCost:3,cd:7,count:[12,26],start:{level:2,hp:284,attack:76,defense:57,count:12},hp:11064,attack:1096,defense:652,description:'轻武装的义勇军，在战场上协助进行战斗。'},
 {id:'blessing',name:'战争祝福',art:2,cost:8,cd:13,start:{level:1,heal:40},heal:1351,duration:12,description:'每秒恢复指定范围内己方单位的生命值，持续12秒。'},
 {id:'ninja',name:'忍者',art:3,cost:7,startCost:5,cd:5,count:[6,22],start:{level:1,hp:167,attack:118,defense:26,count:6},hp:6365,attack:3001,defense:520,description:'优秀的刺客，行动敏捷，会优先攻击敌人的英雄。'},
 {id:'bomb',name:'爆弹',art:4,cost:4,cd:3,start:{level:1,damage:500},damage:63644,description:'在指定地点施放炸弹，爆炸后对范围内敌人造成伤害。'},
 {id:'giant',name:'巨人',art:5,cost:12,cd:7,count:[3,5],start:{level:1,hp:1500,attack:200,defense:70,count:3},hp:35438,attack:3317,defense:949,description:'强壮的巨人向敌人投掷巨石，对范围内敌人造成伤害。'},
 {id:'mist',name:'迷雾',art:6,cost:10,cd:20,start:{level:1,dodge:25},dodge:95,duration:9,description:'提高范围内己方英雄与士兵的闪避值，持续9秒。'},
 {id:'dragon',name:'巨龙',art:7,cost:30,cd:7,count:[1,1],start:{level:1,hp:6000,attack:500,defense:100,count:1},hp:233968,attack:18976,defense:2527,description:'召唤一枚龙蛋，数秒后巨龙破壳进入战斗。'}
];
function academyStats(id,level){const d=academy.find(x=>x.id===id);if(!d)throw Error('Unknown academy skill');const lv=Math.max(1,Math.min(14,level));const t=(lv-1)/13,s={level:lv,cost:Math.round((d.startCost||d.cost)+(d.cost-(d.startCost||d.cost))*t)};for(const k of ['hp','attack','defense','heal','damage','dodge'])if(d[k])s[k]=d.start?.[k]?Math.round(d.start[k]*Math.pow(d[k]/d.start[k],(lv-d.start.level)/(14-d.start.level))):Math.round(d[k]*(.25+.75*t));if(d.count)s.count=d.start?Math.round(d.start.count+(d.count[1]-d.start.count)*(lv-d.start.level)/(14-d.start.level)):Math.round(d.count[0]+(d.count[1]-d.count[0])*t);return s}
function academyCost(level){return level>=14?null:{gold:240*level*level,books:2+Math.floor(level/3)}}
function upgradeAcademy(state,id){if(state.level<(root.MW_JOURNEY?.academyUnlock[id]||1))return{ok:false,message:'领主等级不足'};if(!academy.some(x=>x.id===id))return{ok:false,message:'未知学院项目'};const lv=state.academyLevels[id]||1,cost=academyCost(lv);if(!cost)return{ok:false,message:'已达最高等级'};if((state.gold||0)<cost.gold||(state.moraleBooks||0)<cost.books)return{ok:false,message:'金币或士气卷轴不足'};state.gold-=cost.gold;state.moraleBooks-=cost.books;state.academyLevels[id]=lv+1;return{ok:true,level:lv+1}}
const api={rates,names,commons,drawRarity,offers,heroStats,academy,academyStats,academyCost,upgradeAcademy};
root.MW_RULES=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
