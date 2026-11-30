(function(root){'use strict';
const TAU=Math.PI*2;
const TROOP_ORDER = ['infantry', 'shield', 'spear', 'cavalry', 'archer', 'crossbow',
 'gunner', 'mage', 'mountedArcher', 'militia', 'ninja', 'giant', 'dragon', 'demon',
 'skeleton', 'stone'];
const troopIndex = new Map(TROOP_ORDER.map((kind, i) => [kind, i]));
const sheetPaths = ['ally-ready', 'ally-attack', 'enemy-ready', 'enemy-attack']
 .map(name => 'assets/troops/' + name + '.png');
for(const team of ['ally','enemy'])for(const kind of ['stride','strike','actions'])sheetPaths.push('assets/troops/'+team+'-'+kind+'.webp');
sheetPaths.push(...sheetPaths.map(p=>p.replace('assets/troops/','assets/troops/basic/')));
const largeTroops = new Set(['giant', 'dragon', 'demon', 'stone']);
const mounted = new Set(['cavalry', 'mountedArcher']);
class Renderer{
 constructor(canvas, battle) {
  this.canvas = canvas;
  this.ctx = canvas.getContext('2d');
  this.battle = battle;
  this.assets = new Map();
  this.targeting = null;
  this.hover = null;
  this.showNames = true;
  this.frame = 0;this.resetLens();this.visualTime=0;
  this.load('background', 'assets/painted/battlefield-v2.png');
  for (const path of sheetPaths) this.load(path, path);
  for (const unit of battle.units) {
   if (unit.portrait) this.load(unit.portrait, unit.portrait);
  }
 }
 beginReform(){
  this.reform=[];this.reformTime=0;
  for(const team of ['ally','enemy']){
   const groups=[...new Set(this.battle.units.filter(u=>u.alive&&u.team===team).map(u=>u.group))];
   groups.forEach((group,index)=>{
    const members=this.battle.units.filter(u=>u.alive&&u.team===team&&u.group===group).sort((a,b)=>Number(b.isHero)-Number(a.isHero));
    const height=98,cx=members.reduce((a,u)=>a+u.x,0)/members.length,cy=members.reduce((a,u)=>a+u.y,0)/members.length,baseX=Math.max(45,Math.min(1435,cx-55)),baseY=Math.max(60,Math.min(700,cy-25));
    const leaders=members.filter(u=>u.isHero),soldiers=members.filter(u=>!u.isHero);
    leaders.forEach((u,j)=>this.reform.push({id:u.id,x:u.x,y:u.y,tx:baseX+(team==='ally'?120:-15),ty:baseY+j*17}));
    const gap=Math.min(15,(height-12)/Math.max(1,Math.ceil(soldiers.length/7)));
    soldiers.forEach((u,j)=>this.reform.push({id:u.id,x:u.x,y:u.y,tx:baseX+(j%7)*16,ty:baseY+Math.floor(j/7)*gap}));
   });
  }
 }
 advanceReform(t){this.reformTime=t}
 load(key,src){if(this.assets.has(key)||typeof Image==='undefined')return;const i=new Image();this.assets.set(key,null);i.onload=()=>this.assets.set(key,i);i.src=src}
resetLens(){this.zoom=1;this.manual=null}
 camera(width,height){
  if(!this.manual)return this.baseCamera(width,height);
  const s=Math.min(width/1600,height/800)*this.manual.fit*this.zoom;
  const anchor=(size,span,center)=>span*s<=size?(size-span*s)/2:Math.min(0,Math.max(size-span*s,size/2-center*s));
  return {scale:s,x:anchor(width,1600,this.manual.cx),y:anchor(height,800,this.manual.cy)};
 }
 zoomAt(factor,clientX,clientY){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  const a=clientX==null?r.width/2:clientX-r.left,b=clientY==null?r.height/2:clientY-r.top;
  const cam=this.camera(r.width,r.height),wx=(a-cam.x)/cam.scale,wy=(b-cam.y)/cam.scale;
  const fit=this.manual?.fit||cam.scale/Math.min(r.width/1600,r.height/800);
  this.zoom=Math.max(1,Math.min(6,this.zoom*factor));const scale=fit*Math.min(r.width/1600,r.height/800)*this.zoom;
  this.manual={fit,cx:wx+(r.width/2-a)/scale,cy:wy+(r.height/2-b)/scale};
 }
 pan(dx,dy){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  if(!this.manual)this.zoomAt(1);
  const cam=this.camera(r.width,r.height);
  this.manual.cx=(r.width/2-cam.x-dx)/cam.scale;this.manual.cy=(r.height/2-cam.y-dy)/cam.scale;
 }

 baseCamera(width,height) {
  const fullScale=Math.min(width/1600,height/800);
  if(width/height<=2.15||this.overview)return {scale:fullScale,x:(width-1600*fullScale)/2,y:(height-800*fullScale)/2};
  let top=800,bottom=0;
  for(const u of this.battle.units)if(u.alive){top=Math.min(top,u.y);bottom=Math.max(bottom,u.y)}
  if(top>bottom){top=0;bottom=800}
  const visibleHeight=Math.max(360,Math.min(800,bottom-top+125));
  const scale=Math.min(width/1600,height/visibleHeight);
  const center=Math.max(height/(2*scale),Math.min(800-height/(2*scale),(top+bottom)/2-15));
  return {scale,x:(width-1600*scale)/2,y:height/2-center*scale};
 }
 position(clientX,clientY){const r=this.canvas.getBoundingClientRect(),{scale,x:ox,y:oy}=this.camera(r.width,r.height);return{x:Math.max(0,Math.min(1600,(clientX-r.left-ox)/scale)),y:Math.max(0,Math.min(800,(clientY-r.top-oy)/scale))}}
 resize(){if(!this.canvas.getBoundingClientRect)return;const r=this.canvas.getBoundingClientRect(),dpr=Math.min(2,root.devicePixelRatio||1),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}}
 ellipse(x,y,rx,ry,fill,stroke){const c=this.ctx;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
 line(points,color,width=2){const c=this.ctx;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()}
 draw(alpha=1){const c=this.ctx,b=this.battle;this.alpha=alpha;this.visualTime=Math.max(0,b.time-(1-alpha)*.05)+(this.reformTime||0);this.frame++;c.setTransform(1,0,0,1,0,0);c.fillStyle='#222e1c';c.fillRect(0,0,this.canvas.width,this.canvas.height);const backdrop=this.assets.get('background');if(backdrop){const cover=Math.max(this.canvas.width/backdrop.width,this.canvas.height/backdrop.height);c.drawImage(backdrop,(this.canvas.width-backdrop.width*cover)/2,(this.canvas.height-backdrop.height*cover)/2,backdrop.width*cover,backdrop.height*cover)}const {scale:s,x:ox,y:oy}=this.camera(this.canvas.width,this.canvas.height);c.setTransform(s,0,0,s,ox,oy);
  const bg=this.assets.get('background');if(bg)c.drawImage(bg,0,0,1600,800);else{c.fillStyle='#86934b';c.fillRect(0,0,1600,800);for(let i=0;i<250;i++){const x=(i*239)%1600,y=(i*131)%800;this.ellipse(x,y,12,3,'#78863f55')}}
  const glow=c.createLinearGradient(0,0,1600,0);glow.addColorStop(0,'#24437d22');glow.addColorStop(.4,'#ffffff00');glow.addColorStop(.6,'#ffffff00');glow.addColorStop(1,'#a3362322');c.fillStyle=glow;c.fillRect(0,0,1600,800);
  for(const z of this.reform?[]:b.zones)this.drawZone(z);
  const visible=b.units.filter(u=>u.alive||b.time-(u.deathAt??-9)<2.5).sort((a,b)=>a.y-b.y);
  for(const u of visible){if(u.x*s+ox< -80*s||u.x*s+ox>this.canvas.width+80*s||u.y*s+oy< -10*s||u.y*s+oy>this.canvas.height+90*s)continue;this.drawUnit(u)}
  for(const p of this.reform?[]:b.projectiles)this.drawProjectile(p);
  for(const e of this.reform?[]:b.effects)this.drawEffect(e);
  if(this.targeting){const p=this.hover||{x:800,y:400};c.save();c.setLineDash([12,7]);this.ellipse(p.x,p.y,110,70,'#d2edff22','#a9efff');c.setLineDash([]);this.line([[p.x-20,p.y],[p.x+20,p.y]],'#d4fbff',2);this.line([[p.x,p.y-20],[p.x,p.y+20]],'#d4fbff',2);c.font='bold 18px Microsoft YaHei';c.textAlign='center';c.fillStyle='#fff4d1';c.strokeStyle='#26321a';c.lineWidth=4;c.strokeText('点击战场施放',p.x,p.y-85);c.fillText('点击战场施放',p.x,p.y-85);c.restore()}
  if(b.paused){c.fillStyle='#15211877';c.fillRect(0,0,1600,800);c.fillStyle='#f6e8c9';c.font='bold 42px Microsoft YaHei';c.textAlign='center';c.fillText('战斗暂停',800,400)}
 }
 drawUnit(u){
  const c=this.ctx,b=this.battle,t=this.visualTime,dead=!u.alive,age=Math.max(0,t-(u.deathAt??t));
  let x=u.prevX+(u.x-u.prevX)*this.alpha,y=u.prevY+(u.y-u.prevY)*this.alpha;
  const side=u.team==='ally',r=this.reform?.find(v=>v.id===u.id);
  if(r){const a=Math.min(1,this.reformTime/2.2),ease=a*a*(3-2*a);x=r.x+(r.tx-r.x)*ease;y=r.y+(r.ty-r.y)*ease}

  const duration=u.poseDuration||.38,phase=dead?-1:(t-(u.poseStart??-100))/duration;
  const action=phase>=0&&phase<1?phase:-1,cast=action>=0&&u.poseType==='cast';
  const moving=r?this.reformTime<2.2:action<0&&!dead&&u.anim==='walk',stride=t*10+u.id*1.9;
  c.save();c.translate(x,y);
  if(dead){const fall=Math.min(1,age/.38);c.globalAlpha=Math.max(0,1-age/2.5)*(.88-.25*fall);c.rotate((side?1:-1)*1.27*fall*(2-fall))}
  if(u.hatchUntil>b.time){this.ellipse(0,0,15,9,'#35432155');this.ellipse(0,-14,14,20,'#d1c68c','#594b31');this.line([[-6,-28],[2,-18],[-3,-10],[5,0]],'#716240',2);c.restore();return}
  const big=u.isHero?1.2:['giant','dragon','demon'].includes(u.kind)?2:1;
  this.ellipse(0,3,9*big,3.5*big,'#27301d44');if(u.isHero){c.lineWidth=1.5;this.ellipse(0,2,14,5,null,side?'#6db3e2bb':'#df786bbb')}
  if(u.spawnAt&&b.time-u.spawnAt<1){c.globalAlpha*=Math.min(1,(b.time-u.spawnAt)*2);this.ellipse(0,0,24,9,null,'#aaf9e1')}
  const face=u.facing||(side?1:-1);
  const hit=Math.max(0,1-Math.max(0,t-(u.hitAt??-100))/.16);
  c.scale(face,1);c.translate(-hit*1.8,0);
  if(this.has(u,'sheep')){this.ellipse(0,-8,13,10,'#e8e1cf','#685b40');this.ellipse(12,-8,6,6,'#544c39');this.line([[-7,0],[-8,6]],'#594d35',3);this.line([[7,0],[8,6]],'#594d35',3)}
  else if(u.isHero&&this.assets.get(u.portrait)){
   const im=this.assets.get(u.portrait);c.scale(mounted.has(u.kind)?.77:.65,mounted.has(u.kind)?.77:.65);
   const wind=action>=0&&action<.34?Math.sin(action/.34*Math.PI):0;
   const reach=action<.23?0:Math.sin((action-.23)/.77*Math.PI)**1.3;
   const ranged=u.range>75,step=moving?Math.sin(stride):0;
   const thrust=cast?-1.2*reach:(ranged?-2.8:5.6)*reach;
   const lift=moving?-Math.abs(step)*1.8:Math.sin(t*2+u.id)*.36;
   c.save();c.translate(thrust-1.7*wind,lift+(cast?-3.6:1)*reach+.8*wind);
   c.rotate(step*.035-.055*wind+reach*(cast?-.10:ranged?-.065:.115));
   c.scale(1+.024*reach,1-.022*reach);
   const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
   for(let leg=0;leg<2;leg++){c.save();c.translate(-14+leg*28,-51+56*.71);c.rotate(moving?(leg?1:-1)*step*.38:0);c.translate(0,moving?-Math.max(0,(leg?1:-1)*step)*3:0);c.drawImage(im,leg*w/2,h*.71,w/2,h*.29,-14,0,28,56*.29);c.restore()}
   c.drawImage(im,0,0,w,h*.71,-28,-51,56,56*.71);
   if(action>=0){c.save();c.translate(10,-24);c.rotate(cast?-1.25*reach:ranged?-.35*reach:-1.4+2.2*reach);
     this.line([[0,1],[8,1]],'#917047',4);this.ellipse(8,1,2.8,2.8,'#caa16f','#493321');
     if(u.kind==='mage'){this.line([[9,12],[9,-24]],'#7f5f36',2.5);this.ellipse(9,-26,3,4,'#9cd9e9','#cfb373')}
     else if(['archer','mountedArcher'].includes(u.kind)){c.strokeStyle='#c6a374';c.lineWidth=1.8;c.beginPath();c.arc(9,0,14,-1.45,1.45);c.stroke();this.line([[11,-14],[5-reach*7,0],[11,14]],'#dfd7b7',.7)}
     else if(['cavalry','spear'].includes(u.kind)){this.line([[-10,1],[36,1]],'#a0814c',2);this.line([[36,1],[43,1]],'#e0dfcc',3)}
     else if(u.kind==='shield'){this.line([[9,12],[9,-17]],'#886536',2.4);c.fillStyle='#c6c5b3';c.fillRect(9,-20,10,9)}
     else this.line([[9,1],[27,1]],'#c7c9bf',3);
     c.restore();
   }c.restore();
  }else this.drawSoldier(u,moving,action);
  c.restore();
  if(dead)return;
  if(u.portrait&&!this.assets.has(u.portrait))this.load(u.portrait,u.portrait);
  c.save();
  c.translate(x-u.x,y-u.y);this.drawVitality(u, side);
  if(this.has(u,'stun')){for(let i=0;i<3;i++){const a=b.time*4+i*TAU/3;this.ellipse(u.x+Math.cos(a)*10,u.y-28+Math.sin(a)*3,2.1,2.1,'#ffdf68')}}
  if(this.has(u,'silence')){c.font='bold 13px serif';c.fillStyle='#d9a8f5';c.textAlign='center';c.fillText('×',u.x,u.y-34)}
  if(this.has(u,'invincible')||this.has(u,'absorb')||u.apple){c.lineWidth=2;this.ellipse(u.x,u.y-18,26,34,'#adceff11',this.has(u,'absorb')?'#d4aff9aa':'#e7db86bb')}
  if(u.plague){this.ellipse(u.x,u.y-9,10,16,'#a2cd6c33')}
  c.restore();
 }
 has(u,key){return this.battle.has(u,key)}
 troopSize(unit) {
  if (largeTroops.has(unit.kind)) return 53;
  if (mounted.has(unit.kind)) return 39;
  return 31;
 }
drawSoldier(unit,moving,phase){
  const index=troopIndex.get(unit.kind)??0,c=this.ctx,t=this.visualTime;
  const size=this.troopSize(unit),horse=mounted.has(unit.kind),heavy=largeTroops.has(unit.kind);
  const stride=t*(horse?1.85:heavy?1.05:1.58)+unit.id*.293;
  const charge=(unit.chargeUntil||0)>t,cycle=((stride*(charge?1.4:1))%1+1)%1;
  const ranged=['archer','mountedArcher','crossbow','gunner','mage','giant','dragon'].includes(unit.kind);
  const prep=phase>=0&&phase<.25?Math.sin(phase/.25*Math.PI):0;
  const reach=phase<.24?0:phase<.42?(phase-.24)/.18:phase<.55?1:Math.max(0,(1-phase)/.45);
  const recoil=phase>.42?Math.sin(Math.PI*(phase-.42)/.58):0;
  const basic=index<9&&!(unit.level>=100&&unit.troopTier>=2);
  const prefix='assets/troops/'+(basic?'basic/':'')+unit.team+'-';
  const paintedAction=phase>=0&&[1,2,3].includes(index);
  const type=paintedAction?'actions':phase>=0?'strike':moving?'stride':'ready';
  const sheet=this.assets.get(prefix+type+(type==='ready'?'.png':'.webp'));
  if(!sheet){const fallback=this.assets.get(prefix+'ready.png');if(fallback)c.drawImage(fallback,index%4*128,Math.floor(index/4)*128,128,128,-size/2,-size+3,size,size);return}
  const frame=paintedAction?Math.min(7,Math.floor(phase*8)):type==='stride'?Math.floor(cycle*24):Math.round(reach*17);
  const sx=type==='ready'?index%4*128:frame*128,sy=type==='ready'?Math.floor(index/4)*128:index*128;
  c.save();
  c.translate(phase>=0?(ranged?-2*recoil:4*reach)-1.6*prep:0,moving?-Math.abs(Math.cos(cycle*TAU))*(horse?1.25:.55):Math.sin(t*2+unit.id)*.22);
  c.rotate(phase>=0?-.045*prep+(ranged?-.05:.075)*reach:moving?Math.sin(cycle*TAU)*.025:0);
  if(charge){c.save();c.globalAlpha=.28;for(let j=0;j<3;j++)this.ellipse(-size*.4-j*5,2-j%2,4+j,2,'#c6b490');c.restore();c.rotate(.045)}
  if(moving&&!heavy){
   // Articulated lower-body slices: hip/hoof pivots, opposite contact and flight phases.
   const split=horse?.62:.68,legs=horse?4:2;
   for(let leg=0;leg<legs;leg++){const seg=128/legs,local=-size/2+(leg+.5)*size/legs,angle=Math.sin(cycle*TAU+leg*(horse?1.65:Math.PI));
    c.save();c.translate(local,-size+3+size*split);c.rotate(angle*(horse?.32:.42));c.translate(0,-Math.max(0,angle)*size*.06);
    c.drawImage(sheet,sx+leg*seg,sy+128*split,seg,128*(1-split),-size/legs/2,0,size/legs,size*(1-split));c.restore()}
   c.drawImage(sheet,sx,sy,128,128*(split+.025),-size/2,-size+3,size,size*(split+.025));
  }else c.drawImage(sheet,sx,sy,128,128,-size/2,-size+3,size,size);
  c.restore();
 }

 drawVitality(unit, ally) {
  const time = this.battle.time;
  const sinceHit = time - (unit.hitAt ?? -Infinity);
  const sinceHeal = time - (unit.healAt ?? -Infinity);
  const recentlyHit = sinceHit >= 0 && sinceHit < 1.9;
  const recentlyHealed = sinceHeal >= 0 && sinceHeal < 2.2;
  if (!unit.isHero && !recentlyHit && !recentlyHealed) return;
  const c = this.ctx;
  const width = unit.isHero ? 29 : 17;
  const height = unit.isHero ? 4 : 2;
  const left = Math.round(unit.x - width / 2);
  const top = unit.y - (unit.isHero ? (mounted.has(unit.kind)?42:35) : this.troopSize(unit) - 2);
  const fraction = Math.min(1, Math.max(0, unit.hp / unit.maxHp));
  c.fillStyle = recentlyHealed ? '#a4d982' : unit.isHero ? '#c8aa71' : '#5e583e';
  c.fillRect(left - 1, top - 1, width + 2, height + 2);
  c.fillStyle = '#2c2822';
  c.fillRect(left, top, width, height);
  c.fillStyle = recentlyHealed ? '#95de87' : ally ? '#58a3b3' : '#bf6754';
  c.fillRect(left, top, width * fraction, height);
  if (unit.isHero && this.showNames) {
   c.font = 'bold 10px Microsoft YaHei, sans-serif';
   c.textAlign = 'center';
   c.lineWidth = 2.6;
   c.strokeStyle = '#352d21';
   c.strokeText(unit.name, unit.x, top - 3);
   c.fillStyle = ally ? '#e4f1ed' : '#ffe6d0';
   c.fillText(unit.name, unit.x, top - 3);
  }
 }
 drawStaffCast(effect, progress) {
  const target = this.battle.unitIndex?.get(effect.target);
  const offsetX = (target?.x ?? effect.x) - effect.x;
  const offsetY = (target?.y ?? effect.y) - effect.y - 12;
  const color = effect.team === 'ally' ? '#91ded8' : '#e6aaff';
  const originX = effect.sourceX - effect.x;
  const originY = effect.sourceY - effect.y - 26;
  const c = this.ctx;
  // The staff ignites and the sigil appears on the struck unit in the same frame.
  if (progress < .42) {
   this.ellipse(originX, originY, 3.5, 3.5, '#fff3c5');
   this.ellipse(originX, originY, 7 * (1-progress), 7 * (1-progress), null, color);
  }
  c.translate(offsetX, offsetY);
  const radius = 6 + 10 * progress;
  c.lineWidth = 1.1;
  this.ellipse(0, 0, radius, radius * .64, null, color);
  for (let ray = 0; ray < 5; ray++) {
   const angle = ray * TAU / 5 + progress * .45;
   const x = Math.cos(angle), y = Math.sin(angle);
   this.line([[x*3,y*3],[x*radius,y*radius]], ray%2 ? '#fff0bf' : color, 1.7);
  }
  this.ellipse(0, -1, 2.7, 3.5, '#fffbe1');
 }
 drawProjectile(p){const c=this.ctx,age=(this.visualTime-p.born)/p.duration,t=Math.max(0,Math.min(1,age)),dx=p.endX-p.startX,dy=p.endY-p.startY,arc=['arrow','tracking','execute','rock'].includes(p.type)?Math.min(90,Math.hypot(dx,dy)*.18):0,x=p.startX+dx*t,y=p.startY+dy*t-Math.sin(Math.PI*t)*arc-12,angle=Math.atan2(dy-Math.cos(Math.PI*t)*arc*Math.PI,dx);c.save();c.translate(x,y);c.rotate(angle);
  if(['arrow','tracking','execute','poison'].includes(p.type)){this.line([[-15,0],[5,0]],p.type==='poison'?'#9fcd64':'#5e4830',2);this.line([[-14,-3],[-10,0],[-14,3]],'#ded9bd',1);c.fillStyle=p.type==='execute'?'#ca88f6':'#d6dfcf';c.beginPath();c.moveTo(9,0);c.lineTo(2,-3);c.lineTo(2,3);c.closePath();c.fill();if(p.type==='execute'){c.shadowColor='#bc7afa';c.shadowBlur=8;c.fill()}}
  else if(p.type==='rock'){c.rotate(t*8);this.ellipse(0,0,8,6,'#8e8e79','#555e50');this.line([[-3,-3],[3,-2],[5,1]],'#bfc1a5',2)}
  else if(p.type==='bullet'){this.line([[-16,0],[4,0]],'#fff0b5',2);this.ellipse(4,0,2,2,'#fffbd7')}
  else{const col=p.type==='fireball'?'#ffb34d':p.team==='ally'?'#a3d8ff':'#d6a5f5',g=c.createRadialGradient(0,0,1,0,0,13);g.addColorStop(0,'#ffffff');g.addColorStop(.3,col);g.addColorStop(1,'#ffffff00');this.ellipse(0,0,13,13,g);this.line([[-25,0],[0,0]],col+'88',3)}c.restore();
 }
 drawZone(z){const c=this.ctx,t=this.visualTime,a=Math.min(1,(z.until-t)/1.5),heal=['blessing','fountain','healaura'].includes(z.kind),color=heal?'#91e2af':z.kind==='mist'?'#c6dce6':z.team==='ally'?'#9ec4ee':'#d78cd6';c.save();c.globalAlpha=a*.28;c.lineWidth=2;this.ellipse(z.x,z.y,z.radius,z.radius*.65,color+'30',color);c.setLineDash([9,12]);this.ellipse(z.x,z.y,z.radius-7,z.radius*.65-5,null,color);c.setLineDash([]);if(z.kind==='mist'){for(let i=0;i<7;i++)this.ellipse(z.x+Math.sin(t*.3+i)*z.radius*.6,z.y+Math.cos(i)*35,65,27,'#d3e1dc55')}if(heal){c.globalAlpha=.6;for(let i=0;i<4;i++){const x=z.x+Math.sin(i*4.1)*z.radius*.65,y=z.y+Math.cos(i*2.3)*45-(t*10+i*20)%40;this.line([[x-4,y],[x+4,y]],color,2);this.line([[x,y-4],[x,y+4]],color,2)}}c.restore()}
 drawEffect(e){const c=this.ctx,t=Math.max(0,this.visualTime-e.born),f=t/e.life,a=1-f,r=Math.min(e.radius||35,220);c.save();c.globalAlpha=a;c.translate(e.x,e.y);
  if(e.type==='staffcast')this.drawStaffCast(e,f);
  else if(['number','heal','skillname'].includes(e.type)){c.font=(e.type==='skillname'?'bold 15':'12')+'px Microsoft YaHei';c.textAlign='center';c.strokeStyle='#263224';c.lineWidth=3;c.strokeText(e.text||'',0,-t*22);c.fillStyle=e.color||(e.type==='heal'?'#b7f5ae':'#fff0b0');c.fillText(e.text||'',0,-t*22)}
  else if(e.type==='slash'){c.rotate(e.angle||0);c.strokeStyle='#f4e5b2';c.lineWidth=3;c.beginPath();c.arc(-7,0,19,-1.2+f,1.2+f);c.stroke()}
  else if(e.type==='lightning'){for(let i=0;i<5;i++){const x=Math.sin(i*9.8)*r*.8,y=Math.cos(i*7.1)*r*.4,points=[[x-15,-170]];for(let j=1;j<7;j++)points.push([x+Math.sin(i*33+j*12+Math.floor(t*20))*17,y-170+j*28]);this.line(points,'#b878f0',6);this.line(points,'#f0ddff',2)}this.ellipse(0,0,r*.7,r*.35,'#d8b2ff33')}
  else if(['bomb','fire','fireball'].includes(e.type)){for(let i=0;i<9;i++){const angle=i*2.4,rr=r*.5*f;this.ellipse(Math.cos(angle)*rr,Math.sin(angle)*rr*.6-20*f,18*(1-f)+4,25*(1-f)+5,i%2?'#e8a44f':'#f8d58c')}this.ellipse(0,2,r*f,r*f*.55,null,'#efdf9d')}
  else if(['summon','revive','holystrike','healwave','shield','warcry','rage','whirlwind','stun','counter','charm','mark','curse','blood','silence','sheep','multishot','poison'].includes(e.type)){const col=['healwave','revive'].includes(e.type)?'#b3f1aa':['blood','rage','curse'].includes(e.type)?'#d986a7':e.type==='whirlwind'?'#eee6cc':'#b7c8f1';c.lineWidth=2;this.ellipse(0,0,r*(.3+.7*f),r*(.3+.7*f)*.6,null,col);c.rotate(t*3);for(let i=0;i<6;i++){const angle=i*TAU/6;this.line([[Math.cos(angle)*r*.3,Math.sin(angle)*r*.2],[Math.cos(angle)*r*.7,Math.sin(angle)*r*.45]],col,1.5)}}
  else if(['hit','impact','spark'].includes(e.type)){for(let i=0;i<4;i++){const angle=i*1.7;this.line([[Math.cos(angle)*3,Math.sin(angle)*3],[Math.cos(angle)*(8+f*9),Math.sin(angle)*(8+f*9)]],e.color||'#f7e4ba',1.5)}}c.restore();
 }
}
root.MW_RENDERER={Renderer,sheetPaths};if(typeof module!=='undefined')module.exports=root.MW_RENDERER;
})(typeof window==='undefined'?globalThis:window);
