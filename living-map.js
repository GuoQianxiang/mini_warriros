(()=>{'use strict';let opened=false;
function reveal(){const entry=document.querySelector('#entryPortal'),auth=document.querySelector('#authPanel'),map=document.querySelector('#mapView');if(opened||!map?.classList.contains('active')||entry&&!entry.hidden&&getComputedStyle(entry).display!=='none'||auth?.classList.contains('show'))return;
opened=true;const curtain=document.createElement('div');curtain.className='map-unfurl';curtain.setAttribute('aria-hidden','true');curtain.innerHTML='<i></i><i></i>';document.body.appendChild(curtain);setTimeout(()=>curtain.remove(),1750);observer.disconnect();}
const observer=new MutationObserver(reveal);for(const id of ['entryPortal','authPanel','mapView']){const el=document.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['class','hidden','style']})}reveal();
// The native shell uses this to dismiss overlays before offering to exit.
window.mwAndroidBack=()=>{const overlay=[...document.querySelectorAll('.overlay.show')].reverse().find(e=>e.id!=='authPanel');if(overlay){const close=overlay.querySelector('[data-close]');if(close){close.click();return true}}const mapButton=document.querySelector('.view.active [data-home]');if(!document.querySelector('#mapView.active')&&mapButton){mapButton.click();return true}return false};
})();

document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('map-backgrounded',document.hidden));document.addEventListener('mwNativePause',()=>document.documentElement.classList.add('map-backgrounded'));document.addEventListener('mwNativeResume',()=>document.documentElement.classList.remove('map-backgrounded'));
