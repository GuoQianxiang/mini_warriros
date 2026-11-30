"""Pack two transparent four-by-four ImageGen sheets for the barracks and canvas."""
from pathlib import Path
import sys
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'troops'
KINDS = ('infantry', 'shield', 'spear', 'cavalry', 'archer', 'crossbow', 'gunner',
         'mage', 'mountedArcher', 'militia', 'ninja', 'giant', 'dragon', 'demon',
         'skeleton', 'stone')
CELL = 128
ICON = 256

def heraldry(image):
    """Replace blue/teal textiles with burgundy, keeping their painted highlights."""
    hsv = np.asarray(image.convert('RGB').convert('HSV')).copy()
    hue, saturation = hsv[:, :, 0], hsv[:, :, 1]
    cloth = (hue >= 112) & (hue < 178) & (saturation >= 39)
    hue[cloth] = (248 + (hue[cloth].astype(int) - 145) // 5) % 256
    saturation[cloth] = np.maximum(saturation[cloth], 100)
    red = Image.frombytes('HSV', image.size, hsv.tobytes()).convert('RGB')
    red.putalpha(image.getchannel('A'))
    return red

def split_subjects(sheet):
    """Label opaque horizontal runs so a long spear is never cut at a grid edge."""
    width, height = sheet.size
    alpha = np.asarray(sheet.getchannel('A'))
    labels = np.zeros(alpha.shape, dtype='int32')
    parents = [0]

    def root(label):
        while parents[label] != label:
            parents[label] = parents[parents[label]]
            label = parents[label]
        return label

    previous = []
    for y, line in enumerate(alpha):
        changes = np.diff(np.r_[False, line > 3, False].astype('int8'))
        starts, ends = np.flatnonzero(changes == 1), np.flatnonzero(changes == -1)
        current = []
        for start, end in zip(starts, ends):
            touching = [root(label) for x0, x1, label in previous
                        if x1 >= start and x0 <= end]
            if touching:
                label = touching[0]
                for other in touching[1:]:
                    parents[root(other)] = root(label)
            else:
                label = len(parents)
                parents.append(label)
            labels[y, start:end] = label
            current.append((start, end, label))
        previous = current
    labels = np.asarray([root(i) for i in range(len(parents))])[labels]
    ys, xs = np.nonzero(labels)
    ids = labels[ys, xs]
    masses = np.bincount(ids, minlength=len(parents))
    weights = np.maximum(masses, 1)
    cols = (np.bincount(ids, weights=xs, minlength=len(parents)) / weights * 4/width).astype(int)
    rows = (np.bincount(ids, weights=ys, minlength=len(parents)) / weights * 4/height).astype(int)
    slots = rows*4 + cols
    slots[masses < 12] = -1
    slots[0] = -1
    return slots[labels]

def pack(sheet_path, pose):
    sheet = Image.open(sheet_path).convert('RGBA')
    slots = split_subjects(sheet)
    alpha = np.asarray(sheet.getchannel('A'))
    sheets = {team: Image.new('RGBA', (CELL * 4, CELL * 4))
              for team in ('ally', 'enemy')}
    for i, kind in enumerate(KINDS):
        column, row = i % 4, i // 4
        mask = Image.fromarray(np.where(slots == i, alpha, 0).astype('uint8'))
        bounds = mask.getbbox()
        if not bounds:
            raise ValueError(f'Missing {kind} in {sheet_path}')
        crop = sheet.crop(bounds)
        crop.putalpha(mask.crop(bounds))
        crop.thumbnail((ICON - 14, ICON - 18), Image.Resampling.LANCZOS)
        portrait = Image.new('RGBA', (ICON, ICON))
        portrait.alpha_composite(crop, ((ICON-crop.width)//2, ICON-8-crop.height))
        if pose == 'ready':
            portrait.save(OUT / (kind+'.png'), optimize=True)
        for team, surface in sheets.items():
            art = heraldry(portrait) if team == 'enemy' else portrait
            surface.alpha_composite(art.resize((CELL, CELL), Image.Resampling.LANCZOS),
                                    (column*CELL, row*CELL))
    for team, surface in sheets.items():
        surface.save(OUT / f'{team}-{pose}.png', optimize=True)

if __name__ == '__main__':
    for path, pose in zip(sys.argv[1:], ('ready', 'attack'), strict=True):
        pack(path, pose)
