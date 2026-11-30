from pathlib import Path
import json,hashlib,plistlib,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1]
manifest=json.loads((R/'asset-manifest.json').read_text())
for name,h in manifest.items():
 p=R/'Game'/name
 assert p.is_file(),name
 data=p.read_bytes()
 if p.suffix in ['.js','.css','.html','.json','.svg']:data=data.replace(b'\r\n',b'\n')
 assert hashlib.sha256(data).hexdigest()==h,name
info=plistlib.loads((R/'ios/App/Info.plist').read_bytes())
assert set(info['UISupportedInterfaceOrientations'])=={'UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight'}
ET.parse(R/'ios/MiniWarriors.xcodeproj/xcshareddata/xcschemes/MiniWarriors.xcscheme')
for f in ['index.html','app.js']:
 s=(R/'Game'/f).read_text(encoding='utf8');assert 'assets/atlas/living-map.svg' not in s
assert not list(R.rglob('*.p12')) and not list(R.rglob('*.mobileprovision'))
print('PASS',len(manifest),'offline asset hashes; landscape plist; shared scheme; optimized map; no signing credentials. Xcode compilation still required.')
