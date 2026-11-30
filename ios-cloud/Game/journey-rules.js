(function(root){'use strict';
// Offline balance version 1; all paid products are simulated, never charged.
const milestones=[[1,3,5],[2,4,8],[3,4,12],[5,5,18],[8,6,28],[12,8,42],[18,10,60],[25,12,80],[35,14,100],[50,16,140],[70,18,180],[95,22,220],[125,25,250],[160,28,275]];
function limits(level){return milestones.filter(m=>level>=m[0]).at(-1)||milestones[0]}
const heroCap=level=>limits(level)[2],slots=level=>limits(level)[1];
const lordTarget=level=>Math.round(90+level*30+Math.pow(level,1.35)*8);
const academyUnlock={militia:1,blessing:3,ninja:8,bomb:5,giant:18,mist:12,dragon:35};
const packs=[
{id:'gold-small',kind:'gold',amount:600,price:6},{id:'gold-medium',kind:'gold',amount:3300,price:30},{id:'gold-large',kind:'gold',amount:7200,price:60},
{id:'gems-small',kind:'gems',amount:60,price:6},{id:'gems-medium',kind:'gems',amount:330,price:30},{id:'gems-large',kind:'gems',amount:720,price:60},
{id:'month',kind:'month',amount:120,price:30},{id:'training-slots',kind:'training',amount:3,price:30}];
function day(now=Date.now()){return Math.floor((now+8*3600000)/86400000)}
function calendar(s,now=Date.now()){const today=day(now),last=s.journey?.lastDay??today;return {today,valid:today>=last}}
function dailyQuote(s,now){const c=calendar(s,now),j=s.journey||{},index=((j.loginCount||0)-(j.loginDay===c.today?1:0)+7)%7;return {...c,index,gold:100+index*20,gems:index===6?3:1,ok:c.valid&&j.loginDay!==c.today}}
function claimDaily(s,now){const q=dailyQuote(s,now);if(!q.ok)return false;s.gold+=q.gold;s.gems+=q.gems;s.journey={...s.journey,lastDay:q.today,loginDay:q.today,loginCount:(s.journey?.loginCount||0)+1};return true}
function monthQuote(s,now){const c=calendar(s,now),m=s.journey?.month;return {...c,remaining:Math.max(0,(m?.end??c.today)-c.today),ok:!!m&&c.valid&&c.today<m.end&&c.today>=m.start&&m.claimed!==c.today,gold:80,gems:10}}
function claimMonth(s,now){const q=monthQuote(s,now);if(!q.ok)return false;s.gold+=q.gold;s.gems+=q.gems;s.journey.lastDay=q.today;s.journey.month.claimed=q.today;return true}
function purchase(s,id,receipt,now=Date.now()){const p=packs.find(p=>p.id===id),c=calendar(s,now);if(!p||!c.valid||typeof receipt!=='string'||receipt.length<6||s.journey?.receipts?.[receipt])return false;
 if(p.kind==='month'&&monthQuote(s,now).remaining>0||p.kind==='training'&&s.trainingExpansion)return false;
 s.journey={...s.journey,lastDay:c.today,receipts:{...s.journey?.receipts,[receipt]:{pack:id,price:p.price,time:now,simulated:true}}};
 if(p.kind==='month'){s.gems+=p.amount;s.journey.month={start:c.today,end:c.today+30,claimed:null}}else if(p.kind==='training')s.trainingExpansion=true;else s[p.kind]+=p.amount;return true}
function rewards(stage,first=false,lordLevel=1){const main=stage.kind==='main',scroll=stage.kind==='scroll',tokens=stage.kind==='tokens',late=(stage.index||0)>=9;
 return {tickets:main&&first&&(stage.index===1||stage.boss)?1:0,silverTokens:tokens&&lordLevel>=12?3:main&&first&&stage.boss&&stage.index>=6?4:0,goldTokens:tokens&&lordLevel>=35?1:main&&first&&stage.boss&&stage.index>=12?3:0,gold:stage.gold*(main&&first?2:1),gems:main&&first?(stage.gems||0):0,heroXP:stage.xp,lordXP:lordLevel>=275?0:stage.lordXP||40,
 xpBooks:stage.books||0,skillBooks:scroll?2:main&&first?1:0,soldierTokens:tokens?12:main&&first?3:1,moraleBooks:scroll?2:main&&first?1:0,relicMarks:tokens?3:stage.boss&&first?2:0,redSkillBooks:scroll||stage.boss&&first?1:0,yellowSkillBooks:late&&stage.boss&&first?1:0,chests:stage.kind==='chest'?1:0,equipment:stage.kind==='equip'?1:0}}
function grant(s,r,ids,P){for(const k of ['tickets','silverTokens','goldTokens','gold','gems','xpBooks','skillBooks','soldierTokens','moraleBooks','relicMarks','redSkillBooks','yellowSkillBooks','chests'])s[k]=(s[k]||0)+(r[k]||0);
 const old=s.level;s.xp+=r.lordXP||0;while(s.level<275&&s.xp>=lordTarget(s.level)){s.xp-=lordTarget(s.level);s.level++}if(s.level>=275)s.xp=0;
 for(const id of ids)P.addXP(s.heroProgress[id],r.heroXP||0,Math.max(s.heroProgress[id].level,heroCap(s.level)));return s.level-old}
const api={milestones,heroCap,slots,lordTarget,academyUnlock,packs,day,dailyQuote,claimDaily,monthQuote,claimMonth,purchase,rewards,grant};
root.MW_JOURNEY=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
