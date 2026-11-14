import os,json,re
from pypdf import PdfReader
root=r'C:\Users\guoqi\Documents\Codex\2026-11-14\ni\work\mini-warriors-prototype'
heroes=json.load(open(os.path.join(root,'heroes.json'),encoding='utf-8'))
d=PdfReader(r'D:\mini-warriors\圣物技能图鉴v2.4.5正式版.pdf')
fixes={'黑骑':('加拉哈德','骑兵','突击骑兵'),'大姐':('尼克莱','弓骑','帕提亚/弓箭'),'白盾':('雷哈德','步兵','链甲兵'),'黑锤':('沙佐','盾兵','神殿盾兵'),'河马':('赫尔玛','步兵','链甲兵'),'萨奇':('萨齐','火枪','皆可'),'梅林':('梅林','法师','战法法'),'羊法':('贝尔斯','法师','战法法'),'49':('乌利亚','骑兵','皆可'),'剑圣':('威廉姆','步兵','链甲兵'),'国王':('卡特','盾兵','皆可'),'白骑':('希尔达','骑兵','突击骑兵')}
for i,h in enumerate(heroes):
    txt=d.pages[i+4].extract_text() or ''
    txt=re.sub(r'\s*\n\s*(?=(?:害|分摊|\+?\d+%))','',txt)
    h['relicEffects']=[x.strip() for x in txt.splitlines() if x.strip()]
    h['sourcePage']=i+5
    if h['name'] in fixes:
        h['fullName'],h['type'],h['troop']=fixes[h['name']]
        h['troopType']=h['troop']
    elif h['type']=='三星':
        h['type']='待核对'
    h['soldiers']=25
json.dump(heroes,open(os.path.join(root,'heroes.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
open(os.path.join(root,'heroes-data.js'),'w',encoding='utf-8').write('window.HEROES='+json.dumps(heroes,ensure_ascii=False,separators=(',',':'))+';')
p=os.path.join(root,'index.html'); s=open(p,encoding='utf-8-sig').read()
s=s.replace("'>'+h.type+' · '+h.troop+'</div><button class=\"btn gold\" onclick=\"window.hireHero", "'>'+h.type+' · '+h.troop+'</div><div style=\"color:#a77316\">'+('★'.repeat(h.tavernStars||1))+'</div><button class=\"btn gold\" onclick=\"window.hireHero")
s=s.replace("function renderTavern(){const box=$('#tavernSlots');if(!box)return;if(!tavernChoices.length)tavernChoices=heroData.filter(h=>!state.owned.includes(h.id)).sort(()=>Math.random()-.5).slice(0,4);", "function rollStars(i){const r=Math.random()*100;return i===0?(r<35?1:r<98.9?2:r<99.9?3:4):(r<35?1:2)}function renderTavern(){const box=$('#tavernSlots');if(!box)return;if(!tavernChoices.length)tavernChoices=heroData.filter(h=>!state.owned.includes(h.id)).sort(()=>Math.random()-.5).slice(0,4);tavernChoices.forEach((h,i)=>{if(!h.tavernStars)h.tavernStars=rollStars(i)})")
s=s.replace("'<br>军团人数：'+h.soldiers+'（25–30）</div>", "'<br>军团人数：'+h.soldiers+'（25–30） · 英雄经验：'+(h.xp||0)+'</div>")
s=s.replace("window.gainXp=id=>{const h=ownedHero(id);if(state.xpBooks<=0){alert('经验书不足');return}state.xpBooks--;h.hp+=10;save();detailHero(id)}", "window.gainXp=id=>{const h=ownedHero(id);if(state.xpBooks<=0){alert('经验书不足');return}state.xpBooks--;h.xp=(h.xp||0)+50000;save();detailHero(id)}")
s=s.replace("tavernChoices=heroData.filter(h=>!state.owned.includes(h.id)).sort(()=>Math.random()-.5).slice(0,4);save();renderTavern()", "tavernChoices=heroData.filter(h=>!state.owned.includes(h.id)).sort(()=>Math.random()-.5).slice(0,4);tavernChoices.forEach((h,i)=>h.tavernStars=rollStars(i));save();renderTavern()")
open(p,'w',encoding='utf-8').write(s)
print('hero records',len(heroes),'skills clean',heroes[0]['relicEffects'][:2])
