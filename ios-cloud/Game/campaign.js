(function(root){'use strict';
// Positions are percentages of the untrimmed 1774:887 painting, at the castle gates.
const points=[[23.9,77.4],[30.2,78.3],[37.3,79.1],[33.8,64],[26.3,57.8],[19.1,43.4],[23,33],[29,24],[22.1,13.4],[32.7,18],[36.7,28],[44.3,29.5],[45.8,22.7],[47.5,16.8],[51.7,14.5],[65.3,15.9],[82.7,14.6],[77.5,25.3],[81.3,37.4],[74,47.2],[64.2,63.5],[70.3,64.3],[79.4,68.3],[85.8,74.3]];
const names=['南境哨站','浅滩营火','南岬蓝堡','石桥争夺','松林伏兵','西崖蓝堡','山麓集结','雪松隘口','霜冠蓝堡','雪线驿站','林间营垒','翠岭蓝堡','群峰商路','高地弓阵','北境蓝堡','金原前哨','东岭蓝堡','瀑布渡口','临海蓝堡','麦田守卫','赤岩蓝堡','峡谷营地','荒原追击','王庭蓝堡'];
const levels=[1,2,6,9,12,18,24,30,40,48,58,72,85,100,115,130,145,160,175,190,205,220,235,260];
const fortress=new Set([3,6,9,12,15,17,19,21,24]);
const main=points.map(([x,y],i)=>{
 const n=i+1,boss=fortress.has(n),P=root.MW_PROGRESSION||(typeof require==='function'?require('./progression.js'):null),J=root.MW_JOURNEY||(typeof require==='function'?require('./journey-rules.js'):null),lord=J.milestones.find(m=>m[2]>=levels[i])?.[0]||160;
 return {id:'main-'+n,index:n,name:names[i],x,y,level:levels[i],kind:'main',boss,
   cost:4+Math.floor(i/6)*2+(boss?2:0),gold:Math.round((70+18*Math.pow(n,1.65))*(boss?1.5:1)),
   xp:Math.max(220,Math.round((P.xpAt(Math.min(275,levels[i]+2))-P.xpAt(levels[i]))/3)),lordXP:Math.round(J.lordTarget(lord)/5),books:boss?1:0,
   gems:boss?3+Math.floor(n/3):0,enemyCount:n===3?3:Math.min(24,Math.max(2,J.slots(lord)-(n<=2?1:boss?0:1)))};
});
const special=[
 {id:'bandits',name:'土匪小分队',x:15,y:55,level:20,kind:'gold',cost:6,gold:480,xp:37269,books:1,unlock:3,enemyCount:4,icon:'coin',subtitle:'金币特殊关'},
 {id:'fortune',name:'奇怪的占卜师',x:57,y:22,level:35,kind:'equip',cost:12,gold:240,xp:16412,books:1,unlock:6,enemyCount:5,icon:'sword',subtitle:'装备特殊关'},
 {id:'revenge',name:'复仇的少年',x:57,y:81,level:50,kind:'xp',cost:12,gold:240,xp:74538,books:3,unlock:9,enemyCount:6,icon:'book',subtitle:'经验特殊关'},
 {id:'priest',name:'横死的牧师',x:82,y:55,level:60,kind:'chest',cost:12,gold:240,xp:16412,books:1,unlock:12,enemyCount:7,icon:'chest',subtitle:'宝箱特殊关'},
 {id:'scrolls',name:'遗失的卷轴',x:68,y:32,level:30,kind:'scroll',cost:8,gold:180,xp:24000,books:1,unlock:4,enemyCount:4,icon:'scroll',subtitle:'技能与士气卷轴'},
 {id:'tokens',name:'士兵的试炼',x:43,y:71,level:40,kind:'tokens',cost:8,gold:220,xp:30000,books:1,unlock:7,enemyCount:5,icon:'shield',subtitle:'兵符与圣物徽记'}
];
const enemyPool=['common-01','common-04','common-03','hero-19','hero-08','hero-03','hero-01','hero-20','hero-14','hero-09','hero-07','hero-12','hero-45','hero-17','hero-30','hero-50','hero-68','hero-54'];
function enemies(stage,heroes,P){
 const result=[],slots=[11,15,7,19,10,14,6,18,3,23,2,22,9,13,5,17,1,21,0,20,8,12,4,16,24,25,26,27];
 const pool=stage.level<40?heroes.filter(h=>h.common&&h.rarity<= (stage.level<12?2:3)):heroes.filter(h=>h.rarity===(stage.boss?4:3));
 for(let i=0;i<stage.enemyCount;i++){const h=stage.index<=2&&stage.kind==='main'?heroes.find(h=>h.id===enemyPool[i%3]):pool[(i*3+(stage.index||3))%pool.length];
 const p={...P.fresh(),level:stage.level,soldierLevel:Math.min(550,Math.max(1,stage.level*(stage.boss?2:1.5)|0)),soldiers:stage.boss&&stage.level>40?28:Math.min(26,18+Math.floor(stage.level/10)),activeLv:Math.min(12,1+Math.floor(stage.level/25)),troopTier:stage.level>=100?3:stage.level>=50?2:1,troopBranch:i%2,relicLv:stage.level>=100?Math.min(5,Math.floor((stage.level-80)/40)):0};
 result.push({hero:h,progress:p,slot:slots[i]})}return result}
const voyages=[
 {name:'雾湾登陆',level:9,enemyCount:3,gold:320,xp:18000,books:1},
 {name:'鸦松瞭望塔',level:34,enemyCount:5,gold:750,xp:125000,books:3},
 {name:'落日要塞',level:78,enemyCount:7,gold:1600,xp:630000,books:3}
].map((v,i)=>({...v,id:'voyage-'+(i+1),index:i+1,kind:'voyage',cost:6+2*i}));
function unlocked(state,stage){
 if(stage.kind==='voyage')return (state.level||1)>=8&&(stage.index===1||!!state.voyageWins?.['voyage-'+(stage.index-1)]);
 if(stage.kind==='arena')return (state.level||1)>=12;
 return stage.kind==='main'?stage.index<=(state.campaignUnlocked||1):(state.campaignUnlocked||1)>stage.unlock}
const api={main,special,voyages,all:[...main,...special,...voyages],enemies,unlocked};root.MW_CAMPAIGN=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
