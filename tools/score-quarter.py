"""Original synthesized score and sound effects; no third-party samples.
Re-run preserves the pre-update map under market.wav once.
"""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parents[1]
audio=root/'assets/audio'
if not (audio/'market.wav').exists():shutil.copy2(audio/'map.wav',audio/'market.wav')
exec((root/'tools/score.py').read_text(encoding='utf-8').split('# Pitches are scale degrees.')[0])
def brass(midi,length,voice='trumpet'):
 t=np.arange(round(length*SR))/SR;f=440*2**((midi-69)/12);ph=TAU*f*t+.024*np.sin(TAU*5*t)
 if voice=='piano':
  y=sum(np.sin(ph*n*(1+.00012*n*n))*np.exp(-t*(2.2+n*.7))/n**1.5 for n in range(1,10));env=np.minimum(1,t/.004)*np.minimum(1,(length-t)/.07)
 else:
  y=sum(np.sin(ph*n)*np.exp(-n/(5 if voice=='trumpet' else 2.3))/n**.3 for n in range(1,13))
  env=np.minimum(1,t/(.025 if voice=='trumpet' else .05))*np.minimum(1,(length-t)/.08)*(.8+.2*np.exp(-t*8))
 return y*env
beat=60/132;out=np.zeros((round(32*4*beat*SR),2));scale=[0,2,4,5,7,9,10]
def add(at,y,amp=.2,pan=0,loop=True):
 i=round(at*SR)%len(out);z=y[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])*amp;n=min(len(z),len(out)-i);out[i:i+n]+=z[:n]
 if loop and n<len(z):out[:len(z)-n]+=z[n:]
def pitch(d):return 60+scale[d%7]+12*(d//7)
motifs=[[0,2,4,4,5,4,2,1],[3,5,7,6,5,3,2,4],[4,4,7,5,4,2,1,2],[3,2,1,4,2,1,0,0]]
for bar in range(32):
 chord=[0,3,0,4,5,3,1,4][bar%8];base=bar*4*beat
 for j,d in enumerate(motifs[bar%4]):
  if j in (3,7) and bar%2==0:continue
  add(base+j*.5*beat,brass(pitch(d+(7 if 16<=bar<24 else 0)),beat*.42),.22,.18)
 for j in range(8):
  add(base+j*.5*beat,brass(pitch(chord+[-7,-3,0,-5][j%4]),beat*.8,'piano'),.29,-.4)
 for off in [0,2]:
  add(base+off*beat,brass(pitch(chord-7),beat*1.1,'horn'),.14,.45)
  add(base+off*beat,instrument('bass',pitch(chord-14),beat*.9),.15,-.12)
  add(base+off*beat,drum('low'),.22)
 for off in [1,3]:add(base+off*beat,drum('skin'),.19,-.15)
 for off in [.5,1.5,2.5,3.5]:add(base+off*beat,drum('brush'),.16,.35)
dry=out.copy()
for delay,gain in [(.055,.09),(.113,.06),(.23,.03)]:out+=np.roll(dry[:,::-1],int(SR*delay),axis=0)*gain
out=np.tanh(out);out*=.82/max(.01,np.abs(out).max());write('map',out)
def metal(length=.75):
 t=np.arange(int(SR*length))/SR
 y=sum(np.sin(TAU*f*t+rng.uniform(0,6))*np.exp(-t*d)*a for f,d,a in [(810,8,.3),(1237,6,.25),(2181,5,.17),(3239,10,.13),(5087,15,.06)])
 y+=rng.normal(size=len(t))*.24*np.exp(-t*50)
 return y
def shout(length,pitch=130):
 t=np.arange(int(SR*length))/SR;f=pitch*(1+.035*np.sin(TAU*5*t));phase=TAU*np.cumsum(f)/SR
 # Broad human-vowel formant weighting across vocal harmonics.
 y=np.zeros_like(t)
 for n in range(1,min(65,int(6000/pitch))):
  hz=n*pitch;w=sum(a*np.exp(-((hz-fm)/bw)**2) for fm,bw,a in [(650,180,1),(1100,240,.7),(2600,450,.25)])
  y+=w*np.sin(n*phase)/max(1,n**.35)
 env=np.sin(np.pi*t/length)**.65
 return (y+.05*rng.normal(size=len(t)))*env
def saveFX(name,y):
 y=np.asarray(y);y=y/(max(.01,np.abs(y).max()))*.72;write(name,np.stack([y,np.roll(y,int(SR*.011))*.9],axis=1))
saveFX('clash',np.concatenate([metal(.23)*.6,metal(1)]))
for name in ['lightning','fire','heal','ward','arrow','strike']:
 t=np.arange(int(SR*(.6 if name not in ['heal','ward'] else .8)))/SR;n=rng.normal(size=len(t))
 if name=='lightning':y=n*np.exp(-t*10)+.35*np.sin(TAU*(90*t+4*(1-np.exp(-t*12))))*np.exp(-t*7)
 elif name=='fire':y=np.convolve(n,np.ones(9)/9,'same')*np.exp(-t*6)+.15*np.sin(TAU*70*t)*np.exp(-t*5)
 elif name=='arrow':y=n*np.sin(np.pi*t/t[-1])**2*np.exp(-t*10)
 elif name=='strike':y=metal(len(t)/SR)
 else:y=sum(np.sin(TAU*f*t)*np.exp(-t*4) for f in ([660,880,1320] if name=='heal' else [330,495,990]))*.2
 saveFX('skill-'+name,y)
for name,notes in [('victory',[60,64,67,72,76,79,84]),('defeat',[62,60,57,53,50]),('reward',[76,79,84])]:
 length=3.2 if name=='victory' else 2.5 if name=='defeat' else .75
 out=np.zeros((round(length*SR),2))
 for i,m in enumerate(notes):add(i*(.27 if name!='reward' else .12),brass(m,.8 if name!='reward' else .45,'piano' if name=='reward' else 'horn'),.24,(-1)**i*.15,False)
 out*=.78/max(.01,np.abs(out).max());write(name,out)
# Unpitched battle ambience: many overlapping crowd calls, clashing steel,
# low footsteps and cloth/noise swells. No melody or musical accompaniment.
out=np.zeros((32*SR,2))
for i in range(280):
 y=shout(rng.uniform(.3,1.4),rng.uniform(90,210));add(rng.uniform(0,32),y,rng.uniform(.012,.045),rng.uniform(-1,1))
for i in range(190):add(rng.uniform(0,32),metal(rng.uniform(.15,.6)),rng.uniform(.025,.12),rng.uniform(-1,1))
for i in range(260):add(rng.uniform(0,32),drum('low'),.025,rng.uniform(-1,1))
out=np.tanh(out*1.4);out*=.64/max(.01,np.abs(out).max());write('battle',out)
print('Generated 132 BPM map brass/piano march, market preserved, crowd battle and ten short cues.')

