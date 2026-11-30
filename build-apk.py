from pathlib import Path
import subprocess,shutil,zipfile,json,hashlib,os
from PIL import Image
R=Path(__file__).parent;WEB=R/'web' if (R/'web').exists() else R;SDK=Path(os.environ.get('MW_ANDROID_SDK',r'C:\Users\guoqi\Documents\Codex\2026-11-14\ni\work\android-sdk'));BT=SDK/'android-15';JDK=Path(os.environ.get('JAVA_HOME',r'C:\Program Files\Java\jdk-24'))/'bin';A=R/'android';B=R/'build';B.mkdir(exist_ok=True)
env=dict(os.environ);env['JAVA_HOME']=str(JDK.parent);env['PATH']=str(JDK)+os.pathsep+env['PATH']
def run(args):
 p=subprocess.run(list(map(str,args)),env=env,capture_output=True,text=True,encoding='utf8',errors='replace')
 if p.returncode:raise RuntimeError(p.stdout+'\n'+p.stderr)
 return p.stdout+p.stderr
(A/'res/drawable').mkdir(parents=True,exist_ok=True)
im=Image.open(WEB/'assets/heritage/crest.webp').convert('RGBA');im.thumbnail((192,192));im.save(A/'res/drawable/icon.png')
run([BT/'aapt2.exe','compile','--dir',A/'res','-o',B/'resources.zip'])
run([BT/'aapt2.exe','link','-o',B/'resources.apk','-I',SDK/'android-35/android.jar','--manifest',A/'AndroidManifest.xml',B/'resources.zip','--min-sdk-version','23','--target-sdk-version','35'])
classes=B/'classes';classes.mkdir(exist_ok=True)
run([JDK/'javac.exe','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',SDK/'android-35/android.jar','-d',classes,*A.glob('src/**/*.java')])
dex=B/'dex';dex.mkdir(exist_ok=True)
run([JDK/'java.exe','-cp',BT/'lib/d8.jar','com.android.tools.r8.D8','--lib',SDK/'android-35/android.jar','--min-api','23','--output',dex,*classes.glob('**/*.class')])
unsigned=B/'unsigned.apk';shutil.copy2(B/'resources.apk',unsigned)
with zipfile.ZipFile(unsigned,'a',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 z.write(dex/'classes.dex','classes.dex')
 files=[p for p in WEB.iterdir() if p.suffix in ['.js','.css','.html','.json']]
 files+=list((WEB/'assets').rglob('*'))
 for p in files:
  if not p.is_file():continue
  # Source sheets and superseded map tiles are not referenced by the vector renderer.
  rel=p.relative_to(WEB).as_posix()
  if rel.startswith('assets/atlas/tiles/') or rel in ['assets/atlas/living-map.svg','assets/atlas/map-motion.svg']:continue
  if p.suffix.lower() not in ['.js','.css','.html','.json','.png','.jpg','.jpeg','.webp','.svg','.wav','.mp3','.woff','.woff2']:continue
  z.write(p,'assets/game/'+rel)
key=A/'offline-test.keystore'
if not key.exists():run([JDK/'keytool.exe','-genkeypair','-keystore',key,'-storepass','android','-keypass','android','-alias','offline-test','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=Mini Warriors Offline Test','-noprompt'])
aligned=B/'aligned.apk';run([BT/'zipalign.exe','-f','-p','4',unsigned,aligned])
out=R/'mini-warriors-offline-0.1.1.apk'
run([JDK/'java.exe','-jar',BT/'lib/apksigner.jar','sign','--ks',key,'--ks-key-alias','offline-test','--ks-pass','pass:android','--key-pass','pass:android','--out',out,aligned])
verify=run([JDK/'java.exe','-jar',BT/'lib/apksigner.jar','verify','--verbose',out]);print(verify)
print(run([BT/'aapt.exe','dump','badging',out])[:1700])
(R/'apk-verification.json').write_text(json.dumps({'file':out.name,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'signature_verification':verify,'physical_device_tested':False},indent=2))
print('APK',out,'MB',round(out.stat().st_size/1048576,1),flush=True)
