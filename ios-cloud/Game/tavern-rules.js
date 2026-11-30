(function(root){
'use strict';
const bundles={super:{gold:240,cost:20,currency:'gems',limit:10},special:{gold:960,cost:80,currency:'gems',limit:99},holy:{gold:960,cost:1,currency:'tickets'}};
function day(now){const d=new Date(now);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function restore(s,now=Date.now()){
 s.refreshCredits={super:0,special:0,holy:0,...s.refreshCredits};
 if(s.refreshDate!==day(now)){s.refreshDate=day(now);s.normalUsed=0;s.superUsed=0;s.specialUsed=0;s.normalReadyAt=0}
 for(const k of ['normalUsed','superUsed','specialUsed'])s[k]=Math.max(0,Math.floor(Number(s[k])||0));
 // Existing daily use counts are kept, with one cooldown when an older save entered its second batch.
 if(s.normalReadyAt==null)s.normalReadyAt=s.normalUsed>=5&&s.normalUsed<10?now+1800000:0;
}
function quote(s,kind,now=Date.now()){
 restore(s,now);
 if(kind==='normal'){
  const wait=s.normalUsed>=5&&s.normalUsed<10?Math.max(0,s.normalReadyAt-now):0;
  return {ok:s.normalUsed<10&&!wait,remaining:Math.max(0,10-s.normalUsed),wait,message:s.normalUsed>=10?'今日次数已用完':wait?'第二轮尚在冷却':'免费'};
 }
 const b=bundles[kind];if(!b)return {ok:false,message:'未知刷新'};
 const remaining=b.limit?Math.max(0,b.limit-s[kind+'Used']):null,credit=s.refreshCredits[kind]||0;
 return {ok:remaining!==0&&(credit>0||s[b.currency]>=b.cost),remaining,credit,cost:b.cost,currency:b.currency,message:remaining===0?'今日次数已用完':s[b.currency]<b.cost&&!credit?'资源不足':''};
}
function refresh(s,kind,now=Date.now()){
 const q=quote(s,kind,now);if(!q.ok)return q;
 if(kind==='normal'){s.normalUsed++;if(s.normalUsed===5)s.normalReadyAt=now+1800000}
 else{if(q.credit)s.refreshCredits[kind]--;else s[q.currency]-=q.cost;if(bundles[kind].limit)s[kind+'Used']++}
 return {ok:true};
}
function purchase(s,kind,now=Date.now()){
 restore(s,now);const b=bundles[kind];if(!b)return {ok:false};
 if(s.refreshCredits[kind]>0)return {ok:false,message:'请先使用已有赠送机会'};
 if(b.limit&&s[kind+'Used']>=b.limit)return {ok:false,message:'今日刷新次数已用完'};
 if(s[b.currency]<b.cost)return {ok:false,message:'资源不足'};
 s[b.currency]-=b.cost;s.gold+=b.gold;s.refreshCredits[kind]++;return {ok:true};
}
const api={bundles,restore,quote,refresh,purchase};root.MW_TAVERN=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
