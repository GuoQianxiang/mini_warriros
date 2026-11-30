"""Bake local 4x atlas tiles from the original painting with OpenCV FSRCNN.
Usage: python tools/build-map-tiles.py path/to/FSRCNN_x4.pb
The browser only reads the baked WebP tiles.
"""
from pathlib import Path
import sys
import cv2
from PIL import Image

root = Path(__file__).resolve().parents[1]
model = cv2.dnn_superres.DnnSuperResImpl_create()
model.readModel(sys.argv[1])
model.setModel('fsrcnn', 4)
cv2.setNumThreads(4)
source = cv2.imread(str(root / 'assets/painted/world-map-v2.png'))
h, w = source.shape[:2]
master = Image.new('RGB', (4*w, 4*h))
for y in range(0, h, 160):
    for x in range(0, w, 224):
        x1, y1 = min(w,x+224), min(h,y+160)
        left, top = max(0,x-18), max(0,y-18)
        block = source[top:min(h,y1+18),left:min(w,x1+18)]
        detail = model.upsample(block)
        detail = detail[(y-top)*4:(y1-top)*4,(x-left)*4:(x1-left)*4]
        master.paste(Image.fromarray(cv2.cvtColor(detail,cv2.COLOR_BGR2RGB)),(4*x,4*y))
out = root / 'assets/atlas/tiles'
out.mkdir(parents=True,exist_ok=True)
for y in range(4):
    for x in range(8):
        box = (master.width*x//8,master.height*y//4,master.width*(x+1)//8,master.height*(y+1)//4)
        master.crop(box).save(out/f'{x}-{y}.webp',quality=91,method=5)
print(master.size, sum(p.stat().st_size for p in out.glob('*.webp')))
