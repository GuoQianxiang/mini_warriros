"""Restore the supplied atlas mattes and cut independent, text-free skill art."""
import argparse
from collections import deque
from io import BytesIO
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
from pypdf import PdfReader

PROJECT = Path(__file__).resolve().parents[1]
ASSETS = PROJECT / "assets"
LANCZOS = Image.Resampling.LANCZOS


def centered_sprite(im):
    rgba = np.asarray(im.convert("RGBA")).copy()
    alpha = rgba[:, :, 3]
    # JPEG2000 soft mattes carry faint fringe pixels that become visible on dark wood.
    alpha[alpha < 14] = 0
    for y in [0, len(alpha) - 1]:
        # Suppress detached one-pixel scans along the edge of the embedded originals.
        neighbor = 1 if y == 0 else -2
        alpha[y][alpha[neighbor] == 0] = 0
    mask = alpha > 16
    # Remove isolated flecks. Retain even small detached blade tips near the silhouette.
    height, width = mask.shape
    visited = np.zeros(mask.shape, dtype=bool)
    for y, x in zip(*np.where(mask)):
        if visited[y, x]:
            continue
        visited[y, x] = True
        queue = deque([(y, x)])
        component = []
        while queue:
            row, col = queue.popleft()
            component.append((row, col))
            for ry in range(max(0, row-1), min(height, row+2)):
                for cx in range(max(0, col-1), min(width, col+2)):
                    if mask[ry, cx] and not visited[ry, cx]:
                        visited[ry, cx] = True
                        queue.append((ry, cx))
        if len(component) <= 5:
            for row, col in component:
                alpha[row, col] = 0
    # For semitransparent pixels, pull edge color from nearby opaque ink.
    color = rgba[:, :, :3].astype(float)
    confidence = np.maximum((alpha.astype(float) - 100) / 155, 0) ** 2
    weight = np.pad(confidence, 1)
    weighted = np.pad(color*confidence[:, :, None], ((1, 1), (1, 1), (0, 0)))
    sums = np.zeros_like(color)
    denom = np.zeros_like(confidence)
    for dy in range(3):
        for dx in range(3):
            sums += weighted[dy:dy+height, dx:dx+width, :]
            denom += weight[dy:dy+height, dx:dx+width]
    mix = ((1-alpha/255)*(denom > .5))[:, :, None]
    rgba[:, :, :3] = np.clip(color*(1-mix) + (sums/np.maximum(.001, denom[:, :, None]))*mix, 0, 255)
    clean = Image.fromarray(rgba)
    clean = clean.crop(clean.getchannel('A').point(lambda v: 255 if v > 0 else 0).getbbox())
    scale = min(220/clean.width, 220/clean.height)
    clean = clean.resize((round(clean.width*scale), round(clean.height*scale)), LANCZOS)
    canvas = Image.new("RGBA", (256, 256))
    canvas.alpha_composite(clean, ((256-clean.width)//2, 238-clean.height))
    return canvas


def skill_medal(im):
    # The atlas has a fixed 1454x818 logical layout at several raster resolutions.
    im = im.convert("RGB").resize((1454, 818), LANCZOS)
    # Follow the outline of the gold housing, stopping above the baked-in level plate.
    crop = im.crop((1067, 270, 1195, 397)).convert('RGBA')
    rows = [(2,56,72), (4,48,80), (9,39,89), (11,16,106), (16,14,112),
            (25,14,112), (39,9,117), (54,4,122), (66,4,122), (78,6,120),
            (88,10,116), (95,13,113), (97,14,111)]
    points = [(l,y) for y,l,r in rows] + [(r,y) for y,l,r in reversed(rows)]
    scale = 4
    mask = Image.new("L", (crop.width*scale,crop.height*scale))
    ImageDraw.Draw(mask).polygon([(x*scale,y*scale) for x,y in points],fill=255)
    crop.putalpha(mask.resize(crop.size,LANCZOS))
    return crop.resize((176,176),LANCZOS)


def circular_cut(im, x, y, radius):
    crop = im.crop((x-radius,y-radius,x+radius,y+radius)).resize((180,180),LANCZOS).convert("RGBA")
    mask = Image.new("L",(720,720))
    ImageDraw.Draw(mask).ellipse((3,3,716,716), fill=255)
    crop.putalpha(mask.resize(crop.size,LANCZOS))
    return crop


def metric_art(first):
    first = first.resize((1454,818),LANCZOS)
    paths = {
        "metric-cooldown": [(1040,620),(1057,615),(1063,618),(1062,622),(1059,628),(1059,632),(1064,638),(1067,640),(1067,644),(1051,648),(1047,646),(1048,640),(1050,633),(1049,630),(1045,626),(1040,623)],
        "metric-radius": [(1154,638),(1159,634),(1166,633),(1164,627),(1167,624),(1167,619),(1173,614),(1179,617),(1182,622),(1179,631),(1186,631),(1192,635),(1192,641),(1185,646),(1173,648),(1160,645),(1155,643)],
    }
    for name, pts in paths.items():
        mask = Image.new("L",first.size)
        ImageDraw.Draw(mask).polygon(pts,fill=255)
        icon = first.convert("RGBA")
        icon.putalpha(mask.filter(ImageFilter.GaussianBlur(.45)))
        icon = icon.crop(icon.getbbox())
        art = ImageOps.contain(icon,(47,47),LANCZOS)
        canvas = Image.new('RGBA',(52,52))
        canvas.alpha_composite(art,((52-art.width)//2,(52-art.height)//2))
        canvas.save(ASSETS/"reference-ui"/(name+".png"))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources',type=Path)
    args=parser.parse_args()
    reader = PdfReader(args.sources/'圣物技能图鉴v2.4.5正式版.pdf')
    for idx,page in enumerate(reader.pages[4:76],1):
        candidates = []
        portrait=None
        for pdf_image in page.images:
            im = Image.open(BytesIO(pdf_image.data))
            if im.width > 700 and im.height > 400:
                candidates.append(im)
            elif im.mode=='RGBA' and 100<im.width<500 and 80<im.height<500:
                portrait=im
        if portrait is None or len(candidates)<2:
            raise ValueError(f'Missing reference art, hero {idx}')
        stem=f'hero-{idx:02}.png'
        centered_sprite(portrait).save(ASSETS/'portraits'/stem, optimize=True)
        frame=candidates[0 if idx==8 else -1]
        skill_medal(frame).save(ASSETS/'skills'/stem,optimize=True)
        if idx==1:
            metric_art(frame)
    morale=Image.open(args.sources/'士气技能设定和美术画面.jpg')
    centers=[(201,151),(581,151),(966,151),(200,785),(579,784),(962,784),(198,1418)]
    for idx,(x,y) in enumerate(centers,1):
        circular_cut(morale,x,y,54).save(ASSETS/'reference-ui'/f'academy-{idx}.png',optimize=True)
    print("Restored 72 hero mattes, 72 skill medallions, seven academy portraits and two metric symbols.")


if __name__=='__main__':
    main()
