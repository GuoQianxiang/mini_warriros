const fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require(process.argv[2]||'playwright');
(async()=>{const b=await chromium.launch({executablePath:process.argv[3],headless:true});try{
 const p=await b.newPage({viewport:{width:128,height:128},deviceScaleFactor:2});
 // Experience emblems now use the generated bronze/enamel art; do not overwrite them.
 for(const name of ['energy']){
  const file=path.resolve(__dirname,'../assets/reference-ui/'+name);
  const svg=await fs.readFile(file+'.svg','utf8');
  await p.setContent('<style>html,body{margin:0;width:128px;height:128px;background:transparent}svg{width:128px;height:128px;display:block}</style>'+svg);
  await p.screenshot({path:file+'.png',omitBackground:true});
 }
 console.log('Rasterized the shared stamina icon; generated XP artwork preserved.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
