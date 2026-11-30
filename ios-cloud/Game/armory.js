(function (root) {
'use strict';
const slots = {helmet:'头盔', weapon:'武器', armor:'铠甲', boots:'靴子', charm:'饰品'};
const labels = {hp:'生命',attack:'攻击',defense:'防御',luck:'幸运',dodge:'闪避'};
const items = {
  'sword-1': ['铁制短剑','weapon',1,{attack:80},400],
  'sword-2': ['青铜卫士剑','weapon',2,{attack:154,luck:3},770],
  'sword-3': ['白银狮纹剑','weapon',3,{attack:230,defense:12,luck:7},1150],
  'sword-4': ['王冠誓约剑','weapon',4,{attack:332,defense:24,luck:12},1660],
  axe: ['战斧','weapon',2,{attack:196,luck:5,dodge:5},980],
  bow: ['长弓','weapon',2,{attack:168,luck:6,dodge:8},840],
  staff: ['法杖','weapon',2,{attack:180,luck:8,dodge:4},900],
  helmet: ['卫士铜盔','helmet',1,{hp:210,defense:14},350],
  armor: ['守城鳞甲','armor',2,{hp:440,defense:35},720],
  boots: ['斥候皮靴','boots',1,{defense:6,dodge:12},260],
  charm: ['琥珀护符','charm',3,{hp:310,luck:14},890]
};
const catalog = Object.fromEntries(Object.entries(items).map(([id,[name,slot,stars,stats,price]]) =>
  [id,{id,name,slot,stars,stats,price,src:'assets/armory/'+id+'.png'}]));
function loadout(progress) {
  const gear={...progress.gear};
  if (!gear.weapon && catalog[progress.weapon]?.slot==='weapon') gear.weapon=progress.weapon;
  for (const slot of Object.keys(gear)) if (catalog[gear[slot]]?.slot!==slot) delete gear[slot];
  return gear;
}
function change(inventory,progress,slot,id) {
  if (!Object.hasOwn(slots,slot)) return false;
  const gear=loadout(progress), old=gear[slot];
  if (id===old || (!id&&!old)) return false;
  if (id && (catalog[id]?.slot!==slot || !(inventory[id]>0))) return false;
  if (id) {inventory[id]--;gear[slot]=id;} else delete gear[slot];
  if (old) inventory[old]=(inventory[old]||0)+1;
  progress.gear=gear;
  delete progress.weapon;
  return true;
}
function apply(stats,progress) {
  for (const id of Object.values(loadout(progress))) {
    for (const [key,amount] of Object.entries(catalog[id].stats)) stats[key]+=amount;
  }
  return stats;
}
const api={slots,labels,catalog,loadout,change,apply};
root.MW_ARMORY=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
