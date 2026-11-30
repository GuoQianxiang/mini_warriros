(function(root){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function gestures(el,{zoom,pan,tap,canPan,onStart,onEnd}){
  const pointers=new Map();
  let moved=false,origin=null,blockUntil=0;
  const span=p=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
  const middle=p=>({x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2});
  el.addEventListener('wheel',e=>{
    if(!e.deltaY)return;
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-180,180)*.0025),e.clientX,e.clientY);
  },{passive:false});
  el.addEventListener('pointerdown',e=>{
    if((e.pointerType!=='touch'&&e.button!==0)||pointers.size>=2)return;
    const point={x:e.clientX,y:e.clientY};
    if(!pointers.size){origin=point;moved=false;blockUntil=0;if(onStart)onStart()}
    pointers.set(e.pointerId,point);
    if(pointers.size===2){moved=true;for(const id of pointers.keys())el.setPointerCapture(id)}
  });
  el.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const before=[...pointers.values()],old=pointers.get(e.pointerId),now={x:e.clientX,y:e.clientY};
    if(before.length===1&&!moved&&Math.hypot(now.x-origin.x,now.y-origin.y)<5)return;
    pointers.set(e.pointerId,now);moved=true;el.setPointerCapture(e.pointerId);
    if(before.length===2){
      const after=[...pointers.values()],a=middle(before),b=middle(after);
      zoom(span(after)/Math.max(1,span(before)),a.x,a.y);
      pan(b.x-a.x,b.y-a.y);
    }else if(canPan())pan(now.x-old.x,now.y-old.y);
  });
  function finish(e,cancel){
    if(!pointers.delete(e.pointerId))return;
    if(moved||cancel)blockUntil=Date.now()+360;
    else if(tap)tap(e.clientX,e.clientY);
    if(!pointers.size){origin=null;if(onEnd)onEnd()}else if(pointers.size===1)origin=[...pointers.values()][0];
  }
  el.addEventListener('pointerup',e=>finish(e,false));
  el.addEventListener('pointercancel',e=>finish(e,true));
  // Touch starts with implicit capture on a child; transferring capture to the
  // viewport must not end the gesture when that child's loss event bubbles up.
  el.addEventListener('lostpointercapture',e=>{if(e.target===el)finish(e,true)});
  el.addEventListener('pointerleave',e=>{if(!el.hasPointerCapture(e.pointerId))finish(e,true)});
  el.addEventListener('click',e=>{if(e.detail&&Date.now()<blockUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
}
function mapCamera(view,plane,layer){
  let scale=1,x=0,y=0,shownX=0,shownY=0,dragging=false,frame=0,spring=0,idle=0,rect=view.getBoundingClientRect(),epoch=0;
  const tiles=new Map(),rubber=(v,min,max,size)=>v<min?min-size*(1-Math.exp((v-min)/size)):v>max?max+size*(1-Math.exp((max-v)/size)):v;
  function position(){shownX=dragging?rubber(x,rect.width*(1-scale),0,Math.min(140,rect.width*.23)):x;shownY=dragging?rubber(y,rect.height*(1-scale),0,Math.min(110,rect.height*.23)):y;}
  function paint(){frame=0;position();plane.style.transform='translate3d('+shownX+'px,'+shownY+'px,0) scale('+scale+')';view.dataset.zoom=String(Math.round(scale*100));view.dataset.panX=String(shownX);view.dataset.panY=String(shownY);}
  function draw(){position();if(!frame)frame=root.requestAnimationFrame(paint)}
  function stopSpring(){if(spring)root.cancelAnimationFrame(spring);spring=0;view.dataset.rebounding='false'}
  function busy(){clearTimeout(idle);epoch++;plane.style.willChange='transform';view.classList.add('map-interacting')}
  function later(){clearTimeout(idle);idle=setTimeout(()=>{if(dragging)return;view.classList.remove('map-interacting');plane.style.willChange='auto';refine()},180)}
  async function refine(){
    if(!layer||document.hidden||!view.closest('.view')?.classList.contains('active'))return;
    const token=epoch;
    if(scale<1.7){for(const img of tiles.values())img.remove();tiles.clear();return}
    const cw=rect.width*scale/12,ch=rect.height*scale/6,visible=[];
    for(let row=clamp(Math.floor(-shownY/ch),0,5);row<=clamp(Math.floor((rect.height-shownY)/ch),0,5);row++)
      for(let col=clamp(Math.floor(-shownX/cw),0,11);col<=clamp(Math.floor((rect.width-shownX)/cw),0,11);col++)visible.push([col,row]);
    const keep=new Set(visible.map(([c,r])=>c+'-'+r));for(const [key,img] of tiles)if(!keep.has(key)){img.remove();tiles.delete(key)}
    const queue=visible.filter(([c,r])=>!tiles.has(c+'-'+r));
    async function worker(){while(queue.length&&token===epoch){const [c,r]=queue.shift(),key=c+'-'+r,img=new Image();img.alt='';img.draggable=false;img.decoding='async';img.src='assets/atlas/perf/'+key+'.webp';try{await img.decode()}catch{continue}if(token!==epoch||document.hidden)return;img.style.cssText='left:'+c*100/12+'%;top:'+r*100/6+'%;width:'+Math.min(513,6144-c*512)*100/6144+'%;height:'+Math.min(513,3072-r*512)*100/3072+'%';layer.appendChild(img);tiles.set(key,img);await new Promise(r=>setTimeout(r,0))}}
    await Promise.all([worker(),worker()]);
  }
  function settle(){stopSpring();position();dragging=false;const sx=shownX,sy=shownY,tx=clamp(sx,rect.width*(1-scale),0),ty=clamp(sy,rect.height*(1-scale),0);x=sx;y=sy;
    if(Math.abs(tx-sx)<.1&&Math.abs(ty-sy)<.1){x=tx;y=ty;draw();later();return}
    let start=null;view.dataset.rebounding='true';function step(now){if(start===null)start=now;const t=Math.min(1,(now-start)/380),e=1-(1-t)**3;x=sx+(tx-sx)*e;y=sy+(ty-sy)*e;draw();if(t<1)spring=root.requestAnimationFrame(step);else{spring=0;view.dataset.rebounding='false';later()}}spring=root.requestAnimationFrame(step);
  }
  function zoom(factor,clientX,clientY){stopSpring();busy();position();const cx=clientX==null?rect.width/2:clientX-rect.left,cy=clientY==null?rect.height/2:clientY-rect.top,next=clamp(scale*factor,1,4),k=next/scale;x=cx-(cx-shownX)*k;y=cy-(cy-shownY)*k;scale=next;if(!dragging){x=clamp(x,rect.width*(1-scale),0);y=clamp(y,rect.height*(1-scale),0)}draw();if(!dragging)later()}
  gestures(view,{zoom,pan(dx,dy){busy();x+=dx;y+=dy;draw()},canPan:()=>true,onStart(){stopSpring();busy();rect=view.getBoundingClientRect();position();x=shownX;y=shownY;dragging=true},onEnd:settle});
  if(root.ResizeObserver)new root.ResizeObserver(()=>{stopSpring();rect=view.getBoundingClientRect();dragging=false;x=clamp(shownX,rect.width*(1-scale),0);y=clamp(shownY,rect.height*(1-scale),0);draw();later()}).observe(view);
  view.addEventListener('keydown',e=>{if(e.target===view&&['+','=','-','0'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?.8:e.key==='0'?1/scale:1.25)}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){busy();stopSpring()}else{draw();later()}});
  draw();return{zoom,reset(){stopSpring();busy();dragging=false;scale=1;x=y=0;draw();later()},reveal(a,b){if(scale<=1)return;stopSpring();busy();dragging=false;x=clamp(rect.width*(.5-scale*(a.x+b.x)/200),rect.width*(1-scale),0);y=clamp(rect.height*(.5-scale*(a.y+b.y)/200),rect.height*(1-scale),0);draw();later()}};
}
function soundscape(initialMute,storeMute,update){
  const tracks=new Map(),calls=new Map(),voices={'hero-07':'merlin','hero-22':'leonidas','hero-21':'joan','hero-16':'morgan'};
  let nativePaused=false;
  let scene='map',muted=initialMute,unlocked=false,fade=0,lastCall=0,pending=null;
  function music(name){
    if(!tracks.has(name)){const a=new Audio(name==='map'?'assets/audio/map-recomposed.mp3':'assets/audio/'+name+'.wav');a.loop=true;a.preload='auto';a.volume=0;tracks.set(name,a)}
    return tracks.get(name);
  }
  function sync(){
    update(muted);if(typeof Audio==='undefined'||!unlocked)return;
    cancelAnimationFrame(fade);
    if(muted||nativePaused||document.hidden||scene==='silence'){pending=null;for(const a of [...tracks.values(),...calls.values()]){a.pause();a.volume=0}return}
    const current=music(scene);
    if(current.paused&&pending!==current){pending=current;current.play().catch(()=>{}).finally(()=>{if(pending===current)pending=null})}
    const start=performance.now(),levels=[...tracks].map(([name,a])=>({a,from:a.volume,to:name===scene ? .52 : 0}));
    function step(time){
      const t=clamp((time-start)/450,0,1);
      for(const {a,from,to} of levels){a.volume=from+(to-from)*t;if(t===1&&!to)a.pause()}
      if(t<1)fade=requestAnimationFrame(step);
    }
    fade=requestAnimationFrame(step);
  }
  function unlock(){if(!unlocked){unlocked=true;sync()}else if(!muted&&!document.hidden&&tracks.get(scene)?.paused)sync()}
  document.addEventListener('pointerup',unlock,true);document.addEventListener('keydown',unlock,true);
  document.addEventListener('visibilitychange',sync);
  const activeFX=new Set();
  document.addEventListener('mwNativePause',()=>{nativePaused=true;sync();for(const a of activeFX)a.pause();activeFX.clear()});
  document.addEventListener('mwNativeResume',()=>{nativePaused=false;sync()});
  function effect(name){
   if(muted||nativePaused||!unlocked||document.hidden||typeof Audio==='undefined')return;
   if(activeFX.size>=8){if(!['clash','victory','defeat','reward'].includes(name))return;const oldest=activeFX.values().next().value;oldest.pause();activeFX.delete(oldest)}
   const a=new Audio('assets/audio/'+name+'.wav');a.volume=name==='clash'?.75:.6;activeFX.add(a);a.onended=()=>activeFX.delete(a);a.onerror=()=>activeFX.delete(a);a.play().catch(()=>activeFX.delete(a));
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const a of activeFX)a.pause();activeFX.clear()}});
  return {effect,skill(id,kind){
   const category=id==='hero-07'?'lightning':/heal|bless|revive|fountain|regenerat/.test(kind)?'heal':/fire|bomb|dragon|meteor/.test(kind)?'fire':/lightning|thunder|judgement/.test(kind)?'lightning':/arrow|tracking|spear|hunter/.test(kind)?'arrow':/shield|guard|aura|mist|faith|resist/.test(kind)?'ward':'strike';
   effect('skill-'+category);
  },set(name){if(scene!==name){scene=name;sync()}},toggle(){muted=!muted;unlocked=true;storeMute(muted);if(muted){for(const a of activeFX)a.pause();activeFX.clear()}sync()},cry(id){
    if(muted||nativePaused||!unlocked||document.hidden||!voices[id]||typeof Audio==='undefined'||Date.now()-lastCall<1000)return;
    const name=voices[id];if(!calls.has(name))calls.set(name,new Audio('assets/audio/'+name+'.wav'));
    const a=calls.get(name);a.currentTime=0;a.volume=.68;lastCall=Date.now();a.play().catch(()=>{});
  }};
}
root.MW_EXPEDITION={gestures,mapCamera,soundscape};
})(typeof window==='undefined'?globalThis:window);
