"""Render the original modal scores and synthesized vocal calls with NumPy only."""
from pathlib import Path
import wave
import numpy as np

OUT = Path(__file__).resolve().parents[1] / "assets" / "audio"
OUT.mkdir(parents=True, exist_ok=True)
SR = 24000
rng = np.random.default_rng(245)
TAU = 2*np.pi

def write(name, samples):
    data = np.int16(np.clip(samples, -.98, .98)*32767)
    with wave.open(str(OUT/(name+".wav")), "wb") as wav:
        wav.setparams((data.shape[1] if data.ndim==2 else 1, 2, SR, 0, "NONE", ""))
        wav.writeframes(data.astype("<i2").tobytes())

def instrument(voice, midi, length):
    t=np.arange(max(8,round(length*SR)))/SR
    f=440*2**((midi-69)/12)
    phase=TAU*f*t
    if voice in ("lute","harp"):
        damp=3.5 if voice=="lute" else 2.3
        y=sum(np.sin(phase*n*(1+.00002*n*n)) * np.sin(n*1.07) * np.exp(-t*(damp+n*.35))/n**1.18 for n in range(1,min(13,int(10000/f))))
        attack=.009
    else:
        v=phase+(.10 if voice=='viol' else .044)*np.sin(TAU*(4.6 if voice=='viol' else 5.2)*t)*np.minimum(t*3,1)
        coeffs={"pipe":[1,.13,.24,.035,.06],"viol":[.84,.38,.21,.16,.10,.08],"horn":[.80,.52,.30,.16,.07],"bass":[1,.38,.12,.09]}[voice]
        y=sum(a*np.sin(n*v+.06*n) for n,a in enumerate(coeffs,1))
        if voice=='pipe':y+=.042*np.convolve(rng.normal(size=t.size),np.ones(4)/4,'same')
        y*=.84+.16*np.sin(np.minimum(1,t/length)*np.pi)
        attack={'viol':.085,'horn':.065,'pipe':.045,'bass':.055}[voice]
    release=min(length*.32,.14 if voice in ('lute','harp') else .17)
    env=np.minimum(1,t/attack)*np.minimum(1,(length-t)/max(.001,release))
    return y*env

def drum(kind):
    t=np.arange(int(SR*(.52 if kind=='low' else .21)))/SR
    noise=rng.normal(size=t.size)
    if kind=='low':
        y=np.sin(TAU*(65*t+4*(1-np.exp(-t*17))))*np.exp(-t*9)+noise*.16*np.exp(-t*50)
    elif kind=='skin':
        y=.48*np.sin(TAU*175*t)*np.exp(-t*25)+noise*.34*np.exp(-t*28)
    else:
        y=(noise-np.roll(noise,1))*.13*np.exp(-t*48)
    return y*np.minimum(1,t/.004)

# Pitches are scale degrees. Each phrase occupies one measure and includes its own rests.
scores={
 'warehouse':(76,4,62,[0,2,3,5,7,9,10],[0,3,4,0,5,3,6,4,0,2,3,4,5,3,4,0],'pipe',
 [[(0,4,1.4),(1.5,5,.45),(2,7,1.65)],[(0,6,1),(1,5,.8),(2,3,1.8)],[(0,4,.65),(.75,2,.65),(1.5,1,.45),(2,2,1.4)],[(0,0,2.7),(3,2,.6)]]),
 'tavern':(114,3,55,[0,2,4,5,7,9,10],[0,3,0,4,5,3,4,0,2,5,3,4,0,3,4,0],'viol',
 [[(0,7,.65),(.75,6,.24),(1,4,.55),(1.66,2,.27),(2,4,.7)],[(0,5,.84),(1,3,.5),(1.66,1,.26),(2,3,.8)],[(0,2,.45),(.5,4,.45),(1,6,.7),(2,5,.72)],[(0,4,.7),(1,1,.6),(2,0,.85)]]),
 'academy':(66,4,64,[0,2,3,5,7,8,10],[0,5,2,6,3,0,5,4,0,6,3,4],'harp',
 [[(0,7,1.8),(2.5,9,.9)],[(0,8,1.7),(2,5,1),(3.25,4,.5)],[(.5,6,.8),(1.75,7,.8),(3,4,.9)],[(0,2,1.25),(1.75,1,.8),(3,0,.9)]]),
 'battle':(120,4,50,[0,1,3,5,7,8,10],[0,0,1,0,3,1,4,0,5,3,1,4,0,6,4,0],'horn',
 [[(0,0,.52),(.75,0,.25),(1,4,1),(2.5,3,.4),(3,2,.7)],[(0,0,.7),(1,4,.42),(1.5,5,.42),(2,4,1.55)],[(0,1,.58),(.75,3,.26),(1,5,.7),(2,4,.45),(2.75,3,.22),(3,1,.75)],[(0,4,.82),(1.5,1,.44),(2,0,1.6)]])
}
for name,(bpm,meter,root,scale,chords,lead,motifs) in scores.items():
    beat=60/bpm
    out=np.zeros((round(len(chords)*meter*beat*SR),2))
    def note(degree):return root+12*(degree//7)+scale[degree%7]
    def add(pos,sound,amp,pan):
        at=round(pos*beat*SR)%len(out);st=sound[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])*amp
        cut=min(len(st),len(out)-at);out[at:at+cut]+=st[:cut]
        if cut<len(st):out[:len(st)-cut]+=st[cut:]
    def play(at,v,d,dur,volume,pan):
        add(at,instrument(v,note(d),dur*beat),volume,pan)
    for i,chord in enumerate(chords):
        start=i*meter
        play(start,'bass',chord-14,meter*.91,.25,-.12)
        rhythm={'warehouse':[0,.75,1.5,2.5,3.25],'tavern':[0,1,1.5,2,2.5],'academy':[0,.75,1.5,2.25,3.25],'battle':[0,.5,1,1.5,2,2.5,3,3.5]}[name]
        for j,on in enumerate(rhythm):
            play(start+on,'harp' if name=='academy' else 'lute',chord+[-7,-3,-5,0,-3,-5,0,-3][j],1.8 if name=='academy' else 1.02,.17*(-.12*(j%2)+1),-.47)
        for offset,d,dur in motifs[i%4]:
            pitch=d+(2 if 8<=i<12 and name!='battle' else 0)
            if i==len(chords)-1 and offset>=2:pitch=0
            play(start+offset,lead,pitch+(7 if name=='tavern' else 0),dur,.27,.2)
        if i%4 in (1,3):
            play(start+meter*.48,'viol' if name!='battle' else 'horn',chord-3,meter*.46,.105,.58)
        if name in ('tavern','battle'):
            for on in ([0,1.5,2,3.5] if name=='battle' else [0,1,2]):
                k='low' if on==0 or name=='battle' and on==2 else 'skin' if name=='battle' else 'brush'
                add(start+on,drum(k),.45 if name=='battle' else .17,.05)
            if name=='battle' and i%4==3:
                for on in [3,3.25,3.5,3.75]:add(start+on,drum('skin'),.19,.4)
    dry=out.copy()
    for delay,level in [(0.039,.12),(.081,.10),(.135,.075),(.216,.06),(.337,.043),(.49,.026)]:
        out+=np.roll(dry[:,::-1],round(delay*SR),axis=0)*level
    out=np.tanh(out*1.35);out*=.78/max(.01,np.max(abs(out)))
    write(name,out)
    print(name,round(len(out)/SR,2),'s')

# Short original non-verbal formant voices. Each has a distinct register and vowel contour.
for key,duration,p0,p1,form0,form1 in [
 ('merlin',.97,117,84,[470,1110,2480],[610,910,2250]),
 ('leonidas',.71,133,86,[760,1230,2540],[570,940,2420]),
 ('joan',.81,247,182,[390,2120,3100],[840,1480,2830]),
 ('morgan',.92,192,127,[360,1980,2800],[640,1120,2570])]:
    t=np.arange(round(SR*duration))/SR;x=t/duration
    pitch=p0+(p1-p0)*x+19*np.sin(np.pi*x)+2*np.sin(33*t)
    phase=TAU*np.cumsum(pitch)/SR
    voice=np.zeros(len(t))
    for n in range(1,39):
        f=n*pitch;w=np.full(len(t),.06/(n**1.2))
        for a,b,bw,amp in zip(form0,form1,[90,145,190],[1,.65,.32]):
            center=a+(b-a)*np.minimum(1,x*1.8)
            w+=amp*np.exp(-.5*((f-center)/bw)**2)/n**.55
        voice+=w*np.sin(phase*n+.03*n)
    air=rng.normal(size=len(t));voice+=.17*(air-np.roll(air,3))*np.exp(-t*15)
    env=(1-np.exp(-t*28))*np.minimum(1,(duration-t)/.19)*(1-.40*x)
    voice=np.tanh(voice*1.35)*env
    if key=='joan':voice*=1-.60*np.exp(-((x-.31)/.065)**2)
    if key=='morgan':voice+=air*.10*env*np.exp(-x*6)
    write(key,voice*.72/max(.01,np.max(abs(voice))))

# Overland: 32 bars in a lilting three, with a brighter B section and a quiet return.
beat = 60/104
chords = [0,3,0,4,5,3,1,4,0,3,5,2,3,1,4,0,5,3,0,4,5,1,3,4,0,3,0,5,3,1,4,0]
phrases = [
 [(0,2,.72),(.84,3,.23),(1.16,4,.8),(2.3,6,.48)],
 [(0,5,.94),(1.48,3,.35),(2,2,.74)],
 [(.2,4,.7),(1.0,2,.44),(1.65,1,.28),(2,0,.85)],
 [(0,1,1.25),(1.68,3,.26),(2.22,4,.64)],
 [(0,5,.77),(1,4,.52),(1.7,2,.4),(2.4,0,.44)],
 [(0,3,1.38),(1.72,5,.34),(2.34,4,.46)],
 [(.1,1,.78),(1.05,3,.79),(2.05,5,.67)],
 [(0,4,1.63),(2.32,1,.42)]]
scale=[0,2,4,5,7,9,10]
out=np.zeros((round(32*3*beat*SR),2))
for i,degree in enumerate(chords):
    start=3*i
    def pitch(d):return 62+12*(d//7)+scale[d%7]
    def voice(off,ins,d,length,amp,pan):
        add(start+off,instrument(ins,pitch(d),length*beat),amp,pan)
    voice(0,'bass',degree-14,1.32,.23,-.15)
    for off,interval,length,amp in [(0,-7,.74,.21),(1,-3,.39,.18),(1.53,-1,.23,.115),(2,-3,.44,.17),(2.57,0,.28,.11)]:
        voice(off,'lute',degree+interval,length,amp,-.44)
    line=phrases[(i+(2 if 16<=i<24 else 0))%8]
    if i==31:line=[(0,2,.63),(.85,1,.34),(1.38,0,1.31)]
    for off,d,length in line:
        lead='viol' if 16<=i<24 else 'pipe'
        voice(off,lead,d+(2 if 16<=i<24 else 0),length,.23,.20)
    if i%4 in (1,3):voice(.1,'viol' if i<16 or i>=24 else 'pipe',degree-3,1.75,.09,.48)
    add(start,drum('low'),.13,.08)
    add(start+2,drum('brush'),.115,.28)
dry=out.copy()
for delay,amp in [(.043,.10),(.107,.08),(.201,.055),(.322,.03)]:
    out+=np.roll(dry[:,::-1],round(delay*SR),axis=0)*amp
out=np.tanh(out*1.25)
write('map',out*.78/np.max(np.abs(out)))
print('Overland',round(len(out)/SR,2),'seconds, 104 BPM')

