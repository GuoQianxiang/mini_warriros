"""Extract existing user-supplied atlas art, not replacement relic designs.
Crops remove screenshot UI; background-color mask preserves the original objects.
"""
from pathlib import Path
from PIL import Image,ImageFilter,ImageDraw
from pypdf import PdfReader
import numpy as np,json
p=Path(__file__).resolve().parents[1];out=p/'assets/relics/clean';out.mkdir(exist_ok=True)
pdf=PdfReader(r'D:\mini-warriors\code\mini_warriros\design\圣物技能图鉴v2.4.5正式版.pdf')
overrides={15:19,23:27,70:74,71:75,72:76};manifest=[]
for i in range(1,73):
 if i in overrides:
  page=overrides[i];images=[im for im in pdf.pages[page-1].images if im.image.width>1000 and im.image.height>600]
  src=images[0].image.convert('RGB');w,h=src.size
  # Interior square of bottom screenshot's relic frame, excluding its stars.
  box=tuple(round(v) for v in (w*.736,h*.355,w*.813,h*.473))
  tile=src.crop(box)
  source=f'PDF page {page}, {images[0].name}'
 else:
  src=Image.open(p/'assets/relics'/f'relic-{i:02}.jpg').convert('RGB');box=(60,88,256,270);tile=src.crop(box);source=f'assets/relics/relic-{i:02}.jpg'
 rgb=np.asarray(tile).astype(float);h,w=rgb.shape[:2]
 samples=np.concatenate([rgb[:6].reshape(-1,3),rgb[-3:].reshape(-1,3),rgb[:,:6].reshape(-1,3),rgb[:,-6:].reshape(-1,3)])
 # The dark interior background is stable across screenshots; ignore any edge highlights.
 dark=samples[(samples[:,0]<105)&(samples[:,1]<85)&(samples[:,2]<70)]
 bg=np.median(dark,axis=0) if len(dark) else np.array([54,34,21])
 distance=np.sqrt(((rgb-bg)**2).sum(2));mask=(distance>44).astype('uint8')*255
 seen=np.zeros((h,w),bool)
 for yy,xx in zip(*np.where(mask>0)):
  if seen[yy,xx]:continue
  seen[yy,xx]=True;stack=[(yy,xx)];part=[]
  while stack:
   cy,cx=stack.pop();part.append((cy,cx))
   for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
    ny,nx=cy+dy,cx+dx
    if 0<=ny<h and 0<=nx<w and not seen[ny,nx] and mask[ny,nx]:seen[ny,nx]=True;stack.append((ny,nx))
  ys=[v[0] for v in part];xs=[v[1] for v in part]
  if len(part)<12 or (min(ys)>h-18 and max(ys)-min(ys)<16) or (max(xs)-min(xs)<5 and (min(xs)<5 or max(xs)>w-6)):
   for cy,cx in part:mask[cy,cx]=0
 alpha=Image.fromarray(mask)
 if i==21:alpha=alpha.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))
 alpha=alpha.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.65))
 # Drop the one-pixel crop edge so screenshot corner antialias never remains as a frame.
 a=np.array(alpha);a[:2]=0;a[-2:]=0;a[:,:2]=0;a[:,-2:]=0
 tile=tile.convert('RGBA');tile.putalpha(Image.fromarray(a));bb=tile.getchannel('A').getbbox()
 if bb:tile=tile.crop(bb)
 ratio=180/max(tile.size);tile=tile.resize((round(tile.width*ratio),round(tile.height*ratio)),Image.Resampling.LANCZOS);canvas=Image.new('RGBA',(200,200));canvas.alpha_composite(tile,((200-tile.width)//2,(200-tile.height)//2));canvas.save(out/f'relic-{i:02}.png')
 manifest.append({'hero':i,'source':source,'crop':box})
(out/'sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
contact=Image.new('RGB',(960,864),'#dfc69b');draw=ImageDraw.Draw(contact)
for i in range(1,73):
 im=Image.open(out/f'relic-{i:02}.png');im.thumbnail((90,78));x=(i-1)%8*120;y=(i-1)//8*96;contact.paste(im,(x,y),im);draw.text((x+30,y+78),str(i),fill='#50371d')
contact.save(p/'verification/quarter-relic-clean-contact.png')
print('Extracted 72 relic-only PNGs; recovered five incorrect screenshot crops from original PDF.')

