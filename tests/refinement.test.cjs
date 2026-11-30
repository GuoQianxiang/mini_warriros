'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../combat-data.js');require('../armory.js');
const P=require('../progression.js'),{Battle}=require('../battle-engine.js');
const root=path.resolve(__dirname,'..');
for(const type of ['步兵','盾兵','枪兵','骑兵','弓兵','弩兵','火枪','法师','弓骑']){
 const h={id:'common-01',type,name:'兵种验收'},base={...P.fresh(),level:120,soldiers:2};
 for(const [level,tier,basic]of [[1,1,true],[99,2,true],[100,1,true],[100,2,false],[200,3,false]]){
  const progress={...base,soldierLevel:level,troopTier:tier},file=P.troopPortrait(h,progress);
  assert.equal(file.includes('/basic/'),basic);assert(fs.existsSync(path.join(root,file)));
  const battle=new Battle({allies:[{hero:h,progress}],enemies:[]});
  for(const soldier of battle.units.filter(u=>!u.isHero)){assert.equal(soldier.level,level);assert.equal(soldier.troopTier,tier)}
 }
}
const old=fs.readFileSync(path.join(root,'assets/audio/fortune.wav')),next=fs.readFileSync(path.join(root,'assets/audio/map.wav'));
assert(!old.equals(next));assert(old.length>100000&&next.length>100000);
console.log('PASS nine classes × five tier/level boundaries, combat inheritance, distinct preserved fortune and new map scores.');
