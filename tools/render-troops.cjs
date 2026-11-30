// Build a contact sheet of the actual runtime sprite pairs for visual verification.
const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require(process.argv[2] || '@napi-rs/canvas');
const root = path.join(__dirname, '..');
const names = ['步兵','盾兵','枪兵','骑兵','弓兵','弩兵','火枪兵','法师',
 '弓骑兵','民兵','忍者','巨人','巨龙','恶魔','骷髅','石人'];

async function render() {
 const folder = path.join(root, 'assets', 'troops');
 const [ready, attack] = await Promise.all([
  loadImage(path.join(folder, 'ally-ready.png')), loadImage(path.join(folder, 'enemy-attack.png'))]);
 const canvas = createCanvas(1000,720);
 const c = canvas.getContext('2d');
 c.fillStyle='#392c23';
 c.fillRect(0,0,canvas.width,canvas.height);
 for (let i=0;i<names.length;i++) {
  const x=i%4*250, y=Math.floor(i/4)*180;
  c.fillStyle = '#d8c69d';
  c.fillRect(x+4,y+4,242,172);
  for (const [j, sheet] of [ready,attack].entries()) {
   c.drawImage(sheet,(i%4)*128,Math.floor(i/4)*128,128,128,x+8+j*116,y+16,112,124);
  }
  c.textAlign='center';
  c.font='bold 17px Microsoft YaHei';
  c.fillStyle='#473220';
  c.fillText(names[i],x+125,y+161);
 }
 const output = path.join(root,'verification','troop-gallery.png');
 fs.writeFileSync(output,canvas.toBuffer('image/png'));
 console.log(output);
}
render().catch(error=>{console.error(error);process.exit(1)});
