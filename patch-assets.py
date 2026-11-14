import os
p=r'C:\Users\guoqi\Documents\Codex\2026-11-14\ni\work\mini-warriors-prototype\index.html'
s=open(p,encoding='utf-8-sig').read()
s=s.replace("gold:12000,gems:300,tickets:3,skillBooks:12,redSkillBooks:5,yellowSkillBooks:1,soldierTokens:800,xpBooks:30","gold:84000000,gems:300,tickets:3,skillBooks:5,redSkillBooks:5,yellowSkillBooks:35,soldierTokens:1020,xpBooks:631,energy:143,maxEnergy:150")
s=s.replace("src=\"assets/heroes-reference.jpg\" alt=\"英雄美术\"", "src=\"\${h.portrait}\" alt=\"\${h.name}\"")
s=s.replace("src=\"assets/hero-data-reference.png\" alt=\"敌军美术参考\"", "src=\"\${enemyHero.portrait}\" alt=\"\${enemyHero.name}\"")
s=s.replace("for(let i=0;i<Math.max(5,used.length);i++){const f=", "for(let i=0;i<Math.max(5,used.length);i++){const enemyHero=heroData[(i+20)%heroData.length],f=")
s=s.replace(".fighter{position:absolute;font-size:25px;transform:translate(-50%,-50%);transition:all .35s}", ".fighter{position:absolute;width:54px;height:64px;transform:translate(-50%,-50%);transition:all .35s;border:2px solid #e7ca8d;border-radius:7px;background:#372619;overflow:hidden}")
s=s.replace(".node{width:58px;height:64px;z-index:2;border-radius:50% 50% 45% 45%;}", ".node{width:clamp(40px,5.4vw,70px);height:clamp(40px,5.4vw,70px);z-index:2;border-radius:50%;transform:translate(-50%,-50%);padding:3px;overflow:hidden;background:#b9935f;border:2px solid #f5d68a}.node img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}.node.focus{transform:translate(-50%,-50%) scale(1.12)}")
a=s.index('function renderNodes(){'); b=s.index("\n$('#enterStage').onclick",a)
pins="""const mapPins=[['军团战入口',9.5,22,'assets/map-pins/pin-01.jpg'],['PVP竞技场',34.8,65,'assets/map-pins/pin-02.jpg'],['兽人关',26,91,'assets/map-pins/pin-03.jpg'],['派遣任务点',36,47,'assets/map-pins/pin-04.jpg'],['技能卷轴关',64,28,'assets/map-pins/pin-05.jpg'],['士兵徽章关',62,14,'assets/map-pins/pin-06.jpg'],['士气卷轴关',51.7,78,'assets/map-pins/pin-07.jpg'],['主线任务城镇',45,28,'assets/map-pins/pin-08.jpg'],['特采关',85,82,'assets/map-pins/pin-09.jpg'],['传送门',71.8,89,'assets/map-pins/pin-10.jpg'],['军团工资',4.6,86,'assets/map-pins/pin-11.jpg']];function renderNodes(){const n=$('#nodes');n.innerHTML='';mapPins.forEach((p,i)=>{const b=document.createElement('button');b.className='node '+(i===7?'focus':'');b.style.left=p[1]+'%';b.style.top=p[2]+'%';b.innerHTML='<img src=\"'+p[3]+'\" alt=\"'+p[0]+'\">';b.title=p[0];b.setAttribute('aria-label',p[0]);b.onclick=()=>{if(i===7){alert('主线任务：'+stages[Math.min(state.stage,stages.length-1)].name+'。消耗体力后进入战斗。')}else{alert(p[0]+'：此入口已按地图设计图还原，具体模式规则待继续实现。')}};n.appendChild(b)})}"""
s=s[:a]+pins+s[b:]
s=s.replace("url('assets/world-map.jpg') center/cover", "url('assets/world-map.jpg') center/100% 100%")
s=s.replace("background:#4b3926 url('assets/world-map.jpg') center/cover", "background:#4b3926 url('assets/world-map.jpg') center/100% 100%")
s=s.replace("class=\"benchitem\"><img src=\"'+h.portrait", "class=\"benchitem\" onclick=\"window.addFormationHero(\\''+id+'\\')\"><img src=\"'+h.portrait")
s=s.replace("$('#saveFormation').onclick=", "window.addFormationHero=id=>{if(!state.formation.includes(id)&&state.formation.length<22){state.formation.push(id);save();renderFormation()}};$('#saveFormation').onclick=")
s=s.replace("state.xp+=35*state.formation.length;if(state.xp>=100)", "state.xp+=35*state.formation.length;state.formation.map(ownedHero).filter(Boolean).forEach(h=>h.xp=(h.xp||0)+35);if(state.xp>=100)")
s=s.replace("$('#normalCount').textContent='今日剩余免费 '+(state.normalFree||0)+' 次'", "$('#normalCount').textContent='今日剩余免费 '+(state.normalFree||0)+' 次';$('#refreshNormal').textContent=state.normalFree>0?'免费刷新':'金币 1,000 刷新'")
open(p,'w',encoding='utf-8').write(s)
print('patched map pins and art',len(s))
