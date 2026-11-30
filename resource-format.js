/* Format resource prose at the presentation boundary; never modify saves or rules.
   Text nodes only: account names and markup cannot inject HTML. */
(()=>{
'use strict';
const skip='script,style,textarea,option,input,[data-resource],#playerName';
function decorate(node){
 if(node.nodeType!==3||!node.parentElement||node.parentElement.closest(skip))return;
 const previous=node.previousSibling;
 if(previous?.nodeType===1&&previous.tagName==='IMG'&&/\/(gold|gem)\.png$/.test(previous.getAttribute('src')||'')&&/^\s*\d/.test(node.data))node.data=' × '+node.data.trimStart();
 if(!/[金钻][币石]/.test(node.data))return;
 const source=node.data,re=/([+\u00d7]?\s*[\d,]+(?:\.\d+)?\s*)?(金币|钻石)(?:\s*([+\u00d7]?\s*[\d,]+(?:\.\d+)?))?/g;
 let m,last=0;const fragment=document.createDocumentFragment();
 while((m=re.exec(source))){
  fragment.append(source.slice(last,m.index));
  const part=document.createElement('span');part.className='resource-amount';part.dataset.resource=m[2]==='金币'?'gold':'gem';part.setAttribute('aria-label',m[2]);
  const pic=document.createElement('img');pic.className='ui-icon';pic.src='assets/reference-ui/'+part.dataset.resource+'.png';pic.alt='';
  part.append(pic);const amount=(m[1]||m[3]||'').replace(/[+\u00d7\s]/g,'');if(amount)part.append(' × '+amount);
  fragment.append(part);last=re.lastIndex;
 }
 if(last){fragment.append(source.slice(last));node.replaceWith(fragment)}
}
function scan(root){if(root.nodeType===3)return decorate(root);if(root.nodeType!==1||root.matches(skip))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(decorate)}
function start(){scan(document.body);new MutationObserver(records=>{for(const r of records)if(r.type==='characterData')decorate(r.target);else r.addedNodes.forEach(scan)}).observe(document.body,{childList:true,subtree:true,characterData:true})}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
