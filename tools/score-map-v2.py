"""Original 32-bar preparation march: flute/reed lead, muted horn answers.
Only overwrites map.wav; first run preserves the previous map as fortune.wav."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parents[1]
audio=root/'assets/audio'
if not (audio/'fortune.wav').exists():shutil.copy2(audio/'map.wav',audio/'fortune.wav')
# Reuse just the deterministic instrument definitions; no other scores are rendered.
exec((root/'tools/score.py').read_text(encoding='utf-8').split('# Pitches are scale degrees.')[0])
beat=60/112
scale=[0,2,3,5,7,9,10] # D Dorian: bright sixth against a martial minor tonic.
out=np.zeros((round(32*4*beat*SR),2))
chords=[0,3,0,4,5,3,1,4]*4
phrases=[
 [(0,0,.45),(.5,2,.45),(1,4,.8),(2,5,.45),(2.5,4,.45),(3,2,.85)],
 [(0,3,.8),(1,5,.45),(1.5,6,.45),(2,5,.8),(3,3,.75)],
 [(0,2,.45),(.5,4,.45),(1,7,.85),(2,6,.45),(2.5,5,.45),(3,4,.85)],
 [(0,4,.7),(1,2,.45),(1.5,1,.45),(2,0,1.65)]
]
def add(pos,y,amp,pan):
 at=round(pos*beat*SR)%len(out)
 z=y[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])*amp
 cut=min(len(z),len(out)-at);out[at:at+cut]+=z[:cut]
 if cut<len(z):out[:len(z)-cut]+=z[cut:]
def note(bar,off,voice,d,duration,amp,pan):
 midi=62+12*(d//7)+scale[d%7]
 add(bar*4+off,instrument(voice,midi,duration*beat),amp,pan)
for bar,chord in enumerate(chords):
 note(bar,0,'bass',chord-14,1.5,.20,-.12)
 note(bar,2,'bass',chord-10,1.4,.17,-.12)
 for j in range(8):
  note(bar,j*.5,'lute',chord+[-7,-3,-5,-1][j%4],.43,.12 if j%2 else .16,-.45)
 for off,d,dur in phrases[bar%4]:
  note(bar,off,'pipe',d+(2 if 16<=bar<24 else 0),dur,.25,.2)
 # Warm brass responses with breathing spaces, no unbroken drone.
 if bar%2:
  for off,d,dur in [(2.5,chord-3,.35),(3,chord,.7)]:
   note(bar,off,'horn',d,dur,.115,.48)
 else:note(bar,.1,'viol',chord-7,2.2,.065,.5)
 for off in [0,2]:add(bar*4+off,drum('low'),.19,0)
 for off in [1,3]:add(bar*4+off,drum('skin'),.12,-.25)
 for off in [.5,1.5,2.5,3.5]:add(bar*4+off,drum('brush'),.13,.3)
 if bar%8==7:
  for off in [3.25,3.5,3.75]:add(bar*4+off,drum('skin'),.075,.35)
dry=out.copy()
for delay,amp in [(.041,.10),(.089,.075),(.163,.05),(.277,.025)]:
 out+=np.roll(dry[:,::-1],round(delay*SR),axis=0)*amp
out=np.tanh(out*1.15);out*=.78/np.max(np.abs(out))
write('map',out)
print('map.wav: 112 BPM, 4/4, 32 bars,',round(len(out)/SR,2),'seconds; old map retained as fortune.wav')
