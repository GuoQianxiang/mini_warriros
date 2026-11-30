from pathlib import Path
import json,shutil
from PIL import Image
p=Path(__file__).resolve().parents[1];out=p/'assets/quarter';out.mkdir(exist_ok=True)
src=Path(r'C:\Users\guoqi\.codex\generated_images\01a1d5c9-8c6f-77a1-a473-7e9ae78207b6\exec-2f3c6b8c-af88-475f-a1c9-ed8807d8545f.png')
shutil.copy2(src,out/'materials-source.png')
im=Image.open(src).convert('RGBA');w,h=im.size
print('source alpha',im.getchannel('A').getextrema())
for i,name in enumerate(['soldier-tally','tally-silver','tally-gold','book-green','book-red','book-gold']):
 x=i%3;y=i//3;tile=im.crop((x*w//3,y*h//2,(x+1)*w//3,(y+1)*h//2));bb=tile.getchannel('A').getbbox()
 if bb:tile=tile.crop(bb)
 tile.thumbnail((224,224),Image.Resampling.LANCZOS);final=Image.new('RGBA',(256,256));final.alpha_composite(tile,((256-tile.width)//2,(256-tile.height)//2));final.save(p/'assets/armory'/f'{name}.png')
paths={
'head':'M24 44V29C24 8 56 8 56 29V44L47 51V34H33V51Z M20 31H60 M40 12V29',
'weapon':'M22 61L59 17L66 13L64 22L29 64 M21 48L39 64 M18 65L26 72',
'body':'M25 16L14 24L20 37L26 33L24 64H56L54 33L60 37L66 24L55 16L48 20H32Z M31 26V56 M49 26V56',
'feet':'M24 16H38V49L47 56V65H18V56L24 48Z M47 16H60V47L67 55V62H51',
'accessory':'M26 17H54L48 37L40 46L32 37Z M40 38L53 51L40 67L27 51Z'}
# Match Armory keys, not body labels.
for name,path in paths.items():
 (out/f'slot-{name}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><path d="'+path+'" fill="#aa885844" stroke="#684b2d" stroke-width="3" stroke-linejoin="round"/></svg>',encoding='utf-8')
print('six materials and five equipment silhouettes packaged')

