from pathlib import Path
from PIL import Image
import json,shutil
root=Path(__file__).resolve().parents[1]
entries=json.loads((root/'assets/refinement-sources.json').read_text(encoding='utf-8'))
out=root/'assets/troops/basic';out.mkdir(parents=True,exist_ok=True)
order=['infantry','shield','spear','cavalry','archer','crossbow','gunner','mage','mountedArcher']
sheets={pose:Image.open(root/'assets/troops'/('ally-'+pose+'.png')).convert('RGBA') for pose in ['ready','attack']}
def fit(im,n=256):
 box=im.getchannel('A').getbbox()
 if not box:raise ValueError('empty image')
 im=im.crop(box);im.thumbnail((round(n*.94),round(n*.94)),Image.Resampling.LANCZOS)
 tile=Image.new('RGBA',(n,n));tile.alpha_composite(im,((n-im.width)//2,n-im.height-round(n*.03)));return tile
for e in entries:
 source=root/e['packagedSource'] if e.get('packagedSource') else Path(e['source'])
 im=Image.open(source).convert('RGBA')
 assert im.getchannel('A').getextrema()==(0,255),e['kind']
 if e['group']=='stat':
  fit(im,128).save(root/'assets/reference-ui'/(e['kind']+'.png'))
 else:
  k=order.index(e['kind']);w,h=im.size
  for half,pose in enumerate(['ready','attack']):
   tile=fit(im.crop((half*w//2,0,(half+1)*w//2,h)))
   if half==0:tile.save(out/(e['kind']+'.png'))
   sheets[pose].paste(tile.resize((128,128),Image.Resampling.LANCZOS),(k%4*128,k//4*128))
  # Preserve the actual generated source alongside the manifest.
  target=out/(e['kind']+'-source.png')
  if source.resolve()!=target.resolve():shutil.copy2(source,target)
for team in ['ally','enemy']:
 for pose,im in sheets.items():im.save(out/(team+'-'+pose+'.png'))
print('Packed nine basic troop pairs and five alpha stat icons.')
