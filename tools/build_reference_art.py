from PIL import Image, ImageDraw, ImageOps, ImageFilter
from pathlib import Path
import json, sys
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'design'
out=root/'assets'/'reference-ui';out.mkdir(exist_ok=True)
tav=Image.open(src/'酒馆设计图.png').convert('RGB')
inv=Image.open(src/'仓库设计图.webp').convert('RGB')
acad=Image.open(src/'学院设计图.webp').convert('RGB')
morale=Image.open(src/'士气技能设定和美术画面.jpg').convert('RGB')
manifest={}
def cut(im,name,box,source):
    im.crop(box).save(out/(name+'.png'))
    manifest[name]={'source':source,'box':box}
cut(inv,'inventory-title',(24,34,164,76),'仓库设计图.webp')
cut(acad,'academy-title',(24,34,164,76),'学院设计图.webp')
cut(tav,'tavern-title',(15,18,331,105),'酒馆设计图.png')
cut(tav,'gold',(533,31,586,83),'酒馆设计图.png')
cut(tav,'gem',(721,29,777,87),'酒馆设计图.png')
cut(tav,'cup',(754,532,789,565),'酒馆设计图.png')
cut(inv,'close',(413,39,441,68),'仓库设计图.webp')
for name,box in [('axe',(54,123,84,155)),('bow',(111,122,143,157)),('staff',(164,122,190,157))]:cut(inv,name,box,'仓库设计图.webp')
cut(inv,'wood',(168,38,244,79),'仓库设计图.webp')
cut(tav,'wood-wide',(15,119,118,211),'酒馆设计图.png')
cut(tav,'paper',(104,441,249,490),'酒馆设计图.png')
def empty_panel(im,name,box,inset,color):
    manifest[name]={'source':('酒馆设计图.png' if im is tav else '仓库设计图.webp' if im is inv else '士气技能设定和美术画面.jpg'),'box':box,'nineSlice':inset,'interiorFill':color}
    p=im.crop(box); d=ImageDraw.Draw(p); d.rectangle((inset,inset,p.width-inset-1,p.height-inset-1),fill=color);p.save(out/(name+'.png'))
empty_panel(tav,'paper-frame',(79,389,270,604),14,(201,171,124))
empty_panel(inv,'detail-frame',(272,92,436,300),15,(234,205,158))
empty_panel(tav,'wood-button',(94,526,248,575),11,(105,63,34))
empty_panel(morale,'iron-button',(120,560,290,622),13,(71,72,69))
# Crop the independent morale portraits and original stat icons; never display the composite sheet as a card.
icon_boxes=[(126,88,272,211),(507,89,656,210),(896,89,1044,211),(129,715,275,848),(505,716,655,846),(898,716,1044,846),(125,1348,276,1486)]
for i,b in enumerate(icon_boxes):cut(morale,'academy-'+str(i+1),b,'士气技能设定和美术画面.jpg')
for name,box in [('heart',(68,418,133,477)),('attack',(174,418,239,477)),('defense',(275,418,341,477)),('morale',(32,77,65,112)),('scroll',(306,79,335,108)),('troop',(94,251,126,289)),('academy-header',(23,29,112,57)),('academy-wood',(310,530,350,588))]:cut(morale,name,box,'士气技能设定和美术画面.jpg')
empty_panel(morale,'academy-frame',(18,18,385,638),23,(89,68,49))
# Replace the annotated upper-right corner of the button with the mirrored clean left corner.
button=Image.open(out/'wood-button.png');corner=button.crop((0,0,11,11)).transpose(Image.Transpose.FLIP_LEFT_RIGHT);button.paste(corner,(button.width-11,0));button.save(out/'wood-button.png')
# Hand-traced silhouettes of the four supplied tavern characters. No new characters are drawn.
polys=[[(142,164),(149,152),(154,129),(166,156),(183,161),(193,145),(193,130),(200,150),(198,169),(209,175),(215,190),(207,204),(238,203),(251,205),(252,215),(218,220),(217,231),(207,237),(209,247),(180,247),(175,239),(164,239),(163,248),(140,248),(139,240),(148,230),(142,212),(133,211),(135,194),(145,186)],[(363,134),(372,131),(373,120),(382,130),(392,132),(405,143),(414,172),(415,187),(430,185),(442,181),(451,186),(445,197),(434,196),(420,212),(417,222),(427,233),(435,236),(440,223),(445,231),(450,239),(452,245),(443,249),(437,244),(427,246),(419,240),(406,234),(398,238),(398,249),(375,250),(370,243),(353,244),(350,234),(340,230),(343,215),(335,214),(341,201),(346,191),(348,160),(356,142)],[(572,101),(581,93),(592,93),(602,103),(607,124),(606,143),(619,148),(630,134),(641,126),(654,137),(667,141),(679,156),(694,173),(682,184),(664,174),(663,190),(646,203),(640,218),(649,239),(660,246),(660,251),(638,250),(628,234),(618,224),(606,225),(600,243),(604,250),(583,249),(586,231),(580,215),(569,212),(559,230),(556,246),(562,251),(539,252),(544,234),(549,213),(548,198),(537,190),(529,176),(532,164),(542,158),(552,163),(559,184),(565,185),(568,162),(571,143)],[(779,99),(788,92),(802,93),(815,110),(817,143),(830,143),(843,128),(855,133),(866,146),(879,160),(893,177),(881,185),(868,176),(864,195),(847,208),(847,228),(861,247),(852,252),(839,245),(829,225),(813,225),(807,243),(811,251),(790,250),(792,232),(785,214),(774,213),(764,232),(764,247),(770,251),(747,251),(753,232),(757,211),(749,198),(738,188),(731,171),(734,163),(744,159),(755,168),(763,184),(769,181),(772,160),(779,140)]]
portrait_dir=root/'assets'/'common';portrait_dir.mkdir(exist_ok=True)
for i,pts in enumerate(polys):
    mask=Image.new('L',tav.size,0);ImageDraw.Draw(mask).polygon(pts,fill=255)
    rgba=tav.convert('RGBA');rgba.putalpha(mask)
    box=mask.getbbox();p=rgba.crop(box);canvas=Image.new('RGBA',(220,220));p.thumbnail((206,206),Image.Resampling.LANCZOS);canvas.alpha_composite(p,((220-p.width)//2,210-p.height));canvas.save(portrait_dir/f'common-{i+1}.png')
manifest['common-portraits']={'source':'酒馆设计图.png','polygons':polys}
(out/'sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print('Cropped UI textures, icons and four ordinary hero silhouettes.')
