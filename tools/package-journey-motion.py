from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np,json,shutil
from importlib.util import spec_from_file_location,module_from_spec
p=Path(__file__).resolve().parents[1]
spec=spec_from_file_location('pack',p/'tools/pack-troops.py');pack=module_from_spec(spec);spec.loader.exec_module(pack)
manifest=p/'assets/journey/motion-prompts.json';data=json.loads(manifest.read_text(encoding='utf-8'))
def remove_stray_ink(im):
 a=np.array(im.getchannel('A'));mask=a>16;seen=np.zeros(mask.shape,bool);parts=[]
 for y,x in zip(*np.nonzero(mask)):
  if seen[y,x]:continue
  stack=[(y,x)];seen[y,x]=True;part=[]
  while stack:
   yy,xx=stack.pop();part.append((yy,xx))
   for dy,dx in ((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)):
    ny,nx=yy+dy,xx+dx
    if 0<=ny<a.shape[0] and 0<=nx<a.shape[1] and mask[ny,nx] and not seen[ny,nx]:seen[ny,nx]=True;stack.append((ny,nx))
  parts.append(part)
 keep=np.zeros(mask.shape,'uint8');limit=max(12,max(map(len,parts),default=0)*.003)
 for part in parts:
  if len(part)>=limit:
   for y,x in part:keep[y,x]=255
 keep=np.array(Image.fromarray(keep).filter(ImageFilter.MaxFilter(3)));im.putalpha(Image.fromarray(np.where(keep,a,0).astype('uint8')));return im
actions={(tier,team):Image.new('RGBA',(128*8,128*4)) for tier in ('basic','elite') for team in ('ally','enemy')}
sheets={(tier,team,pose):Image.open(p/'assets/troops'/('basic' if tier=='basic' else '')/f'{team}-{pose}.png').convert('RGBA') for tier in ('basic','elite') for team in ('ally','enemy') for pose in ('ready','attack')}
for entry in data['assets']:
 target=p/'assets/journey'/(entry['id']+'-source.png');src=Path(entry['source'])
 if src.exists():shutil.copy2(src,target)
 entry['packagedSource']=str(target.relative_to(p)).replace('\\','/')
 im=Image.open(target).convert('RGBA');assert im.getchannel('A').getextrema()[0]==0
 tier,kind,_=entry['id'].split('-');row=pack.KINDS.index(kind);w,h=im.width//3,im.height//2
 frames=[]
 for i in range(6):
  frame=im.crop((i%3*w,i//3*h,(i%3+1)*w,(i//3+1)*h))
  # Preserve native transparent matte and normalize the generator's 253/254 opaque ceiling.
  a=np.array(frame.getchannel('A'));frame.putalpha(Image.fromarray(np.minimum(255,a.astype(float)*255/253).astype('uint8')))
  tile=Image.new('RGBA',(256,256));frame=remove_stray_ink(frame.resize((244,244),Image.Resampling.LANCZOS));tile.alpha_composite(frame,(6,6));frames.append(tile)
 folder=p/'assets/troops'/('basic' if tier=='basic' else '');frames[0].save(folder/(kind+'.png'))
 for team in ('ally','enemy'):
  sequence=[0,1,2,3,4,5,1,0]
  for i,k in enumerate(sequence):
   frame=pack.heraldry(frames[k]) if team=='enemy' else frames[k]
   actions[tier,team].paste(frame.resize((128,128),Image.Resampling.LANCZOS),(i*128,row*128))
  for pose,k in [('ready',0),('attack',3)]:
   frame=pack.heraldry(frames[k]) if team=='enemy' else frames[k]
   sheets[tier,team,pose].paste(frame.resize((128,128),Image.Resampling.LANCZOS),(row%4*128,row//4*128))
for (tier,team),im in actions.items():im.save(p/'assets/troops'/('basic' if tier=='basic' else '')/f'{team}-actions.webp',quality=94,method=4)
for (tier,team,pose),im in sheets.items():im.save(p/'assets/troops'/('basic' if tier=='basic' else '')/f'{team}-{pose}.png')
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
print('Packed six crisp painted pose sequences; all troop tiers and both teams share identities.')
