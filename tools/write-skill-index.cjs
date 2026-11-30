const fs=require('node:fs'),path=require('node:path'),D=require('../combat-data.js');
const root=path.resolve(__dirname,'..'),heroes=JSON.parse(fs.readFileSync(path.join(root,'heroes.json'),'utf8'));
const trigger={attack:'普攻概率',interval:'周期施放',battleStart:'开战生效',health:'低于50%生命',death:'阵亡',hurt:'受伤概率'};
const lines=['# 72位四星英雄技能索引','','来自用户图鉴第5–76页。表中数值是截图12级技能参考值；当前战斗伤害按英雄和技能等级缩放，具体边界见实现说明。','','| 英雄 | 兵种 | 技能 | 触发 | 冷却秒 | 图鉴效果 |','|---|---|---|---|---:|---|'];
const P=require('../progression.js');
for(const h of heroes){const s=D[h.id].skill;lines.push('| '+[h.fullName||h.name,P.className(h),s.name,trigger[s.trigger]+(['attack','hurt'].includes(s.trigger)?' '+Math.round(s.chance*100)+'%':''),s.cooldown,s.description].join(' | ')+' |')}
fs.writeFileSync(path.join(root,'docs/hero-skills.md'),lines.join('\n')+'\n');console.log('Wrote 72-hero skill index.');
