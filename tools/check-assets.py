from pathlib import Path
from lxml import html
import re
root=Path(__file__).resolve().parent.parent
doc=html.fromstring((root/'index.html').read_text(encoding='utf-8'))
ids=doc.xpath('//@id')
assert len(ids)==len(set(ids)), 'Duplicate DOM IDs'
assert doc.xpath('//script/@src')==['heroes-data.js','game-rules.js','combat-data.js','armory.js','journey-rules.js','progression.js','campaign.js','ui-kit.js','battle-engine.js','battle-renderer.js','expedition-ui.js','kingdom-rules.js','tavern-rules.js','resource-format.js','app.js']
for src in doc.xpath('//script/@src | //link/@href | //img/@src'):
    assert (root/src).is_file(),src
for file in doc.xpath('//link[@rel="stylesheet"]/@href'):
    text=(root/file).read_text(encoding='utf-8')
    for src in re.findall(r'url\(["\']?([^\)"\']+)["\']?\)',text):
        assert (root/src).is_file(),src
    text=re.sub(r'/\*.*?\*/','',text,flags=re.S)
    text=re.sub(r'"[^"]*"|\'[^\']*\'','""',text)
    for a,b in [('(',')'),('{','}')]:
        depth=0
        for char in text:
            depth+=(char==a)-(char==b)
            assert depth>=0,(file,a)
        assert depth==0,(file,a,depth)
print('PASS: unique DOM IDs, script load order, all static assets, balanced CSS delimiters')

from PIL import Image
import wave
for col in range(8):
    for row in range(4):
        with Image.open(root/f'assets/atlas/tiles/{col}-{row}.webp') as tile:
            assert tile.size == (887, 887)
for name in ('bandits','fortune','revenge','priest','scrolls','tokens'):
    with Image.open(root/f'assets/atlas/{name}.webp') as stamp:
        assert stamp.mode == 'RGBA' and stamp.getchannel('A').getextrema()[0] == 0
for name in ('warehouse','map','tavern','academy','battle','fortune'):
    with wave.open(str(root/f'assets/audio/{name}.wav')) as audio:
        assert audio.getnchannels() == 2 and audio.getnframes()/audio.getframerate() > 20
print('PASS: complete 7096x3548 atlas, six transparent landmarks and six local stereo scores')

for name in ('gold','gem','cup','close'):
    with Image.open(root/f'assets/reference-ui/{name}.png') as im:
        assert im.mode=='RGBA' and im.getchannel('A').getextrema()==(0,255), name
        assert im.getpixel((0,0))[3]==0 and im.getpixel((255,255))[3]==0, name
for name in ('button','parchment','crest','sword','morale'):
    with Image.open(root/f'assets/heritage/{name}.webp') as im:
        assert im.mode=='RGBA' and im.getchannel('A').getextrema()[0]==0, name
print('PASS: shared currency/close cutouts and reference-inspired UI assets preserve actual alpha')

for name in ('heart','attack','defense','luck','dodge'):
    with Image.open(root/f'assets/reference-ui/{name}.png') as im:
        assert im.mode=='RGBA' and im.getchannel('A').getextrema()==(0,255)
for name in ('infantry','shield','spear','cavalry','archer','crossbow','gunner','mage','mountedArcher'):
    with Image.open(root/f'assets/troops/basic/{name}.png') as im:
        assert im.size==(256,256) and im.getchannel('A').getextrema()==(0,255)
for team in ('ally','enemy'):
    for pose,size in [('ready',(512,512)),('attack',(512,512)),('stride',(3072,2048)),('strike',(2304,2048))]:
        ext='png' if pose in ('ready','attack') else 'webp'
        with Image.open(root/f'assets/troops/basic/{team}-{pose}.{ext}') as im:assert im.size==size
print('PASS: nine basic troop portraits, eight full animation atlases and five simplified transparent stats')

for name in ('energy','hero-xp','lord-xp'):
    with Image.open(root/f'assets/reference-ui/{name}.png') as im:
        assert im.mode=='RGBA' and im.size==(256,256)
        assert im.getchannel('A').getextrema()==(0,255)
print('PASS: shared mobile stamina and distinct hero/lord experience PNG icons')

for tier in ('','basic/'):
    for team in ('ally','enemy'):
        with Image.open(root/f'assets/troops/{tier}{team}-actions.webp') as im:
            assert im.size==(1024,512) and im.mode=='RGBA'
            for row in (1,2,3):
                for col in range(8):
                    assert im.crop((col*128,row*128,col*128+128,row*128+128)).getchannel('A').getbbox()
with Image.open(root/'assets/journey/poster.webp') as im:assert im.width>=1600
print('PASS: six independently painted action sequences, transparent team atlases and entrance poster')

# Current quartermaster assets, including dynamic paths not present in index.html.
for name in ('soldier-tally','tally-silver','tally-gold','book-green','book-red','book-gold'):
    with Image.open(root/f'assets/armory/{name}.png') as im:
        assert im.size==(256,256) and im.mode=='RGBA' and im.getchannel('A').getextrema()[0]==0
for i in range(1,73):
    with Image.open(root/f'assets/relics/clean/relic-{i:02}.png') as im:
        assert im.mode=='RGBA' and im.size==(200,200) and im.getchannel('A').getbbox()
        assert im.getchannel('A').getextrema()[0]==0
for slot in ('helmet','weapon','armor','boots','charm'):
    assert (root/f'assets/quarter/slot-{slot}.svg').exists()
for name in ('market','clash','victory','defeat','reward','skill-lightning','skill-fire','skill-heal','skill-ward','skill-arrow','skill-strike'):
    with wave.open(str(root/f'assets/audio/{name}.wav')) as a:
        assert a.getnchannels()==2 and a.getsampwidth()==2 and a.getnframes()>12000
print('PASS: three token tiers, three skill books, 72 transparent relics, five gear silhouettes and all new audio files')

