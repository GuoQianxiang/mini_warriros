from pathlib import Path
from PIL import Image
import json,shutil,numpy as np
from importlib.util import spec_from_file_location,module_from_spec
root=Path(__file__).resolve().parents[1]
spec=spec_from_file_location('pack',root/'tools/pack-troops.py');pack=module_from_spec(spec);spec.loader.exec_module(pack)
out=root/'assets/journey';out.mkdir(exist_ok=True)
data=json.loads((out/'prompts.json').read_text(encoding='utf-8'))
def fit(im,n=256):
 b=im.getchannel('A').getbbox();im=im.crop(b);im.thumbnail((n-16,n-16),Image.Resampling.LANCZOS)
 target=Image.new('RGBA',(n,n));target.alpha_composite(im,((n-im.width)//2,n-8-im.height));return target
sheets={}
for tier in ('basic','elite'):
 folder=root/'assets/troops'/('basic' if tier=='basic' else '')
 for team in ('ally','enemy'):
  for pose in ('ready','attack'):sheets[tier,team,pose]=Image.open(folder/f'{team}-{pose}.png').convert('RGBA')
for entry in data['assets']:
 src=Path(entry['source']);dest=out/(entry['id']+'-source.png')
 if src.exists():shutil.copy2(src,dest)
 im=Image.open(dest).convert('RGBA')
 if entry['id']=='poster':im.convert('RGB').save(out/'poster.webp',quality=94,method=6);continue
 assert im.getchannel('A').getextrema()==(0,255),entry['id']
 if entry['id'].endswith('-xp'):fit(im).save(root/'assets/reference-ui'/(entry['id']+'.png'));continue
 tier,kind=entry['id'].split('-',1);folder=root/'assets/troops'/('basic' if tier=='basic' else '')
 # Assign connected subjects by centroid, preserving lance tips crossing the midpoint.
 labels=pack.split_subjects(im);alpha=np.asarray(im.getchannel('A'));parts=[]
 for side in (0,1):
  mask=Image.fromarray(np.where((labels>=0)&((labels%4<2) if side==0 else (labels%4>=2)),alpha,0).astype('uint8'));b=mask.getbbox()
  crop=im.crop(b);crop.putalpha(mask.crop(b));parts.append(crop)
 scale=min(238/max(a.width for a in parts),238/max(a.height for a in parts))
 for part,pose in zip(parts,('ready','attack')):
  part=part.resize((round(part.width*scale),round(part.height*scale)),Image.Resampling.LANCZOS)
  tile=Image.new('RGBA',(256,256));tile.alpha_composite(part,((256-part.width)//2,248-part.height))
  if pose=='ready':tile.save(folder/(kind+'.png'))
  index=pack.KINDS.index(kind)
  for team in ('ally','enemy'):
   painted=pack.heraldry(tile) if team=='enemy' else tile
   sheets[tier,team,pose].paste(painted.resize((128,128),Image.Resampling.LANCZOS),(index%4*128,index//4*128))
 entry['packagedSource']='assets/journey/'+dest.name
for (tier,team,pose),im in sheets.items():
 folder=root/'assets/troops'/('basic' if tier=='basic' else '')
 im.save(folder/f'{team}-{pose}.png')
(out/'prompts.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
print('Poster, two refined XP emblems, six troop pairs packaged with alpha.')
