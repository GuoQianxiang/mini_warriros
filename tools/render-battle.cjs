// Uses the real runtime renderer and simulation, without a browser or DOM.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require(process.argv[2]||'@napi-rs/canvas');
const {Battle}=require('../battle-engine.js'),{Renderer,sheetPaths}=require('../battle-renderer.js'),P=require('../progression.js');
const root=path.resolve(__dirname,'..'),out=path.join(root,'verification');fs.mkdirSync(out,{recursive:true});
const heroes=JSON.parse(fs.readFileSync(path.join(root,'heroes.json'),'utf8'));
function specs(ids){return ids.map((n,i)=>({hero:heroes[n-1],slot:[14,9,12,7,17,22,2,19][i],progress:{...P.fresh(),level:100,soldierLevel:200,activeLv:8,troopTier:3,troopBranch:i%2}}))}
async function main(){
 const b=new Battle({allies:specs([1,9,7,14,19,20,45,58]),enemies:specs([3,4,8,6,50,17,12,68]),seed:24515,initialMorale:30});
 const canvas=createCanvas(1600,800),renderer=new Renderer(canvas,b);
 const pictures = new Set([...sheetPaths, ...b.units.map(unit=>unit.portrait).filter(Boolean)]);
 for(const [key,src]of [['background','assets/painted/battlefield-v2.png'], ...Array.from(pictures,p=>[p,p])])renderer.assets.set(key,await loadImage(path.join(root,src)));
 const snapshots=new Set([0,120,240,400,600,900]);
 const frames=path.join(out,'frames');fs.mkdirSync(frames,{recursive:true});
 for(let step=0;step<=1100&&!b.result;step++){
  if(step===220)b.castMorale('militia',{x:800,y:340});if(step===290)b.castMorale('ninja',{x:1050,y:420});if(step===400)b.castMorale('blessing',{x:790,y:360});
  if(step===480)b.castMorale('bomb',{x:910,y:340});
  if(snapshots.has(step)){renderer.draw();fs.writeFileSync(path.join(out,'battle-'+String(step/20).padStart(2,'0')+'s.png'),canvas.toBuffer('image/png'));}
  if(step>=150&&step<=390&&step%4===0){renderer.draw();const small=createCanvas(960,480);small.getContext('2d').drawImage(canvas,0,0,960,480);fs.writeFileSync(path.join(frames,String(step).padStart(4,'0')+'.png'),small.toBuffer('image/png'));}
  b.tick(.05);
 }
 fs.writeFileSync(path.join(out,'battle-report.json'),JSON.stringify({time:b.time,units:b.units.length,result:b.result,report:b.report,ally:b.health('ally'),enemy:b.health('enemy'),events:b.events.slice(-15)},null,2));
 console.log('Rendered actual battle frames to '+out);console.log(JSON.stringify(b.report));
}
main().catch(e=>{console.error(e);process.exit(1)});
