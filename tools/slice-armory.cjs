// Slice an RGBA atlas by its isolated silhouettes so artwork crossing an
// imaginary cell boundary is kept with the correct item.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.argv[3] || 'sharp');
const source = process.argv[2];
const out = path.join(__dirname, '../assets/armory');
const keys = [
  'sword-1', 'sword-2', 'sword-3', 'sword-4',
  'axe', 'bow', 'staff', 'helmet',
  'armor', 'boots', 'charm', 'xp-book',
  'book-green', 'book-red', 'book-gold', 'morale-scroll'
];

async function main() {
  const image = await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width, height} = image.info;
  const rgba = image.data;
  const owner = new Int16Array(width * height);
  owner.fill(-1);
  const queue = new Int32Array(width * height);
  const pieces = keys.map(() => []);
  // Find connected components and then assign them by their centre, instead
  // of severing bits of armour, ribbon or weapon tips at a fixed row height.
  for (let at = 0; at < owner.length; at++) {
    if (owner[at] !== -1 || rgba[4*at+3] < 7) continue;
    let length = 1, xsum = 0, ysum = 0;
    owner[at] = -2;
    queue[0] = at;
    for (let j = 0; j < length; j++) {
      const pixel = queue[j], x = pixel % width, y = Math.floor(pixel/width);
      xsum += x; ysum += y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (x+dx < 0 || x+dx >= width || y+dy < 0 || y+dy >= height) continue;
        const n = pixel + dy*width + dx;
        if (owner[n] === -1 && rgba[4*n+3] >= 7) {
          queue[length++] = n;
          owner[n] = -2;
        }
      }
    }
    if (length < 10) continue;
    const idx = Math.floor((ysum/length)*4/height)*4 + Math.floor((xsum/length)*4/width);
    for (let j = 0; j < length; j++) pieces[idx].push(queue[j]);
  }
  fs.mkdirSync(out,{recursive:true});
  for (const [idx, key] of keys.entries()) {
    const pixels = pieces[idx];
    let left=width, top=height, right=0, bottom=0;
    for (const pixel of pixels) {
      const x=pixel%width, y=Math.floor(pixel/width);
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if (pixels.length < 3000 || right-left > width*.34 || bottom-top > height*.34) {
      throw Error('Incomplete or merged silhouette: '+key+' '+pixels.length+' '+[left,top,right,bottom]);
    }
    const w=right-left+1,h=bottom-top+1, cut=Buffer.alloc(w*h*4);
    for (const pixel of pixels) {
      const pos = ((Math.floor(pixel/width)-top)*w + pixel%width-left)*4;
      rgba.copy(cut,pos,4*pixel,4*pixel+4);
    }
    const sprite=await sharp(cut,{raw:{width:w,height:h,channels:4}})
      .resize(230,230,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
    const target=path.join(out,key+'.png');
    await sharp({create:{width:256,height:256,channels:4,background:'#00000000'}})
      .composite([{input:sprite.data,left:Math.round((256-sprite.info.width)/2),top:Math.round((256-sprite.info.height)/2)}])
      .png({compressionLevel:9}).toFile(target);
    console.log(key, {pixels:pixels.length, bounds:[left,top,right,bottom]});
  }
}
main().catch(e=>{console.error(e);process.exit(1)});
