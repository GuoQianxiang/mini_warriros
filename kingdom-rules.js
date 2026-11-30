(function(root){
'use strict';
const products=[
 {id:'hero-58',name:'美猴王',group:'英雄',gems:1800},
 {id:'sword-2',group:'装备',gold:4800},{id:'sword-4',group:'装备',gems:160},
 {id:'helmet',group:'装备',gold:2200},{id:'armor',group:'装备',gold:4200},
 {id:'boots',group:'装备',gold:2000},{id:'charm',group:'装备',gems:75},
 {id:'soldierTokens',name:'兵符',group:'物资',gold:900,qty:15,art:'assets/armory/soldier-tally.png'},
 {id:'silverTokens',name:'白银兵符',group:'物资',gold:1800,qty:5,art:'assets/armory/tally-silver.png'},
 {id:'goldTokens',name:'黄金兵符',group:'物资',gems:30,qty:5,art:'assets/armory/tally-gold.png'},
 {id:'yellowSkillBooks',name:'秘典',group:'物资',gems:60,qty:2,art:'assets/armory/book-gold.png'},
 {id:'skillBooks',name:'绿色技能书',group:'物资',gold:600,qty:3,art:'assets/armory/book-green.png'},
 {id:'redSkillBooks',name:'红色技能书',group:'物资',gems:30,qty:2,art:'assets/armory/book-red.png'},
 {id:'energy',name:'行军口粮',group:'物资',gems:12,qty:20,symbol:'energy'},
 {id:'xpBooks',name:'经验书',group:'物资',gold:240,qty:2,art:'assets/armory/xp-book.png'}
];
const awards=[
 {id:'first',name:'初次凯旋',goal:1,metric:'wins',gold:120,gems:2},
 {id:'roster',name:'招贤纳士',goal:6,metric:'owned',gold:200,gems:3},
 {id:'lord5',name:'领主五级',goal:5,metric:'level',gold:250,gems:5},
 {id:'fort',name:'蓝旗易主',goal:1,metric:'forts',gold:350,gems:5},
 {id:'overseas',name:'越过迷雾',goal:3,metric:'voyages',gold:500,gems:8},
 {id:'lord25',name:'领主二十五级',goal:25,metric:'level',gold:800,gems:10}
];
function completed(s,a,campaign){
 switch(a.metric){
 case 'level':return s.level;
 case 'wins':return s.stageWins;
 case 'owned':return s.owned.length;
 case 'forts':return campaign.main.filter(n=>n.boss&&s.campaignWins[n.id]).length;
 case 'voyages':return Object.keys(s.voyageWins||{}).length;
 }
 return 0;
}
function claim(s,id,campaign){
 const a=awards.find(v=>v.id===id);
 if(!a||s.claims?.[id]||completed(s,a,campaign)<a.goal)return false;
 s.claims={...s.claims,[id]:true};s.gold+=a.gold;s.gems+=a.gems;return true;
}
function buy(s,id,armory){
 const p=products.find(v=>v.id===id);if(!p)return false;
 const currency=p.gems?'gems':'gold';
 if((id==='energy'&&s.energy>=s.maxEnergy)||s[currency]<p[currency]||(p.group==='英雄'&&s.owned.includes(p.id)))return false;
 if(p.group==='装备'&&!Object.hasOwn(armory.catalog,id))return false;
 s[currency]-=p[currency];
 if(p.group==='英雄'){s.owned.push(id);s.offers=s.offers.filter(v=>v.id!==id)}
 else if(p.group==='装备')s.equipment[id]=(s.equipment[id]||0)+1;
 else if(id==='energy'){s.energy=Math.min(s.maxEnergy,s.energy+p.qty);if(s.energy===s.maxEnergy)s.lastEnergyAt=Date.now()}
 else s[id]=(s[id]||0)+p.qty;
 return true;
}
// Only these fields travel to another player. Accounts and resources stay on the device.
function armyRows(rows,heroes,P,armory){
 if(!Array.isArray(rows)||!rows.length||rows.length>28)throw Error('阵容人数超出范围');
 const ids=new Set(),slots=new Set();
 function integer(value,lo,hi){if(!Number.isInteger(value)||value<lo||value>hi)throw Error('阵容数值不正确');return value}
 const checked=rows.map(v=>{
   const h=heroes.find(h=>h.id===v.id);
   if(!h||ids.has(v.id)||slots.has(v.slot))throw Error('英雄或阵位重复');
   const slot=integer(v.slot,0,27),level=integer(v.level,1,275);
   ids.add(v.id);slots.add(slot);
   const gear={};
   for(const [key,id] of Object.entries(v.gear||{})){
     if(!Object.hasOwn(armory.slots,key)||!Object.hasOwn(armory.catalog,id)||armory.catalog[id].slot!==key)throw Error('装备与部位不符');
     gear[key]=id;
   }
   return {id:h.id,slot,level,activeLv:integer(v.activeLv,1,12),soldierLevel:integer(v.soldierLevel,1,Math.min(550,level*2)),soldiers:integer(v.soldiers,1,30),troopTier:integer(v.troopTier,1,3),troopBranch:integer(v.troopBranch,0,1),relicLv:integer(v.relicLv,0,5),gear};
 });
 const fitted=P.fitLineup(Array.from({length:28},(_,i)=>checked.find(v=>v.slot===i)?.id||null),checked.map(v=>v.id),275);
 return fitted.flatMap((id,slot)=>id?[{...checked.find(v=>v.id===id),slot}]:[]);
}
function pack(rows){return 'MW1.'+btoa(JSON.stringify(rows))}
function unpack(code,heroes,P,armory){
 if(typeof code!=='string'||code.length>18000||!code.startsWith('MW1.'))throw Error('无效阵容码');
 return armyRows(JSON.parse(atob(code.slice(4))),heroes,P,armory);
}
root.MW_KINGDOM={products,awards,completed,claim,buy,armyRows,pack,unpack};
if(typeof module!=='undefined')module.exports=root.MW_KINGDOM;
})(typeof window==='undefined'?globalThis:window);
