# every sound is made here from scratch: no samples, no licences
import numpy as np,subprocess
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;R=np.random.default_rng(11);T=lambda d:np.arange(int(d*SR))/SR
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def pink(n):X=np.fft.rfft(R.normal(size=n));f=np.maximum(np.fft.rfftfreq(n,1/SR),20);y=np.fft.irfft(X/np.sqrt(f),n);return y/np.abs(y).max()
def slow(n,per,lo,hi):
    k=int(n/SR/per)+4;p=R.uniform(lo,hi,k);x=np.linspace(0,k-1.001,n);i=x.astype(int);f=x-i;f=f*f*(3-2*f);return p[i]*(1-f)+p[i+1]*f
def loop(x,fade):   # the tail melts into the head, so it repeats without a seam
    n=int(fade*SR);w=np.sqrt(np.linspace(0,1,n));w=w if x.ndim==1 else w[:,None];y=x[:-n].copy();y[:n]=y[:n]*w+x[-n:]*w[::-1];return y
def note(f0,f1,d,vib=0,vr=28,h=(1,.18,.06),at=.02,curve=1.0):
    t=T(d);u=t/d;f=f0+(f1-f0)*u**curve+vib*np.sin(2*np.pi*vr*t);ph=2*np.pi*np.cumsum(f)/SR;e=np.minimum(1,t/at)*np.minimum(1,(d-t)/(d*.35));return sum(a*np.sin((i+1)*ph) for i,a in enumerate(h))*e**1.4
L=48;N=L*SR;mix=np.zeros((N,2));wet=np.zeros((N,2))
def put(s,t,pan,g,dist):   # further away = duller, quieter, more air around it
    s=lp(s,max(1800,11000*(1-dist)),1);i=int(t*SR);s=s[:N-i];a=(pan+1)*np.pi/4;st=np.stack([s*np.cos(a),s*np.sin(a)],1)*g
    mix[i:i+len(s)]+=st*(1-dist*.75);wet[i:i+len(s)]+=st*(.25+dist*.9)
def bulbul(b):
    fs=[(2100,2500,.13),(2650,2250,.12),(2300,2900,.16),(2550,2050,.2)];o=[];
    for a,c,d in fs[:R.integers(3,5)]:o+=[note(a*b,c*b,d,30,24),np.zeros(int(R.uniform(.03,.07)*SR))]
    return np.concatenate(o)
def barbet():
    o=[]
    for _ in range(R.integers(4,7)):o+=[note(900,1010,.07,h=(1,.3,.05)),np.zeros(int(.03*SR)),note(1030,1130,.2,14,30,(1,.32,.06)),np.zeros(int(.26*SR))]
    return np.concatenate(o)
def koel():
    o=[]
    for i in range(4):o+=[note(880*1.045**i,1000*1.045**i,.16,h=(1,.2)),note(1020*1.045**i,1420*1.045**i,.42,h=(1,.2),curve=.6),np.zeros(int(.5*SR))]
    return np.concatenate(o)
def flower():
    o=[]
    for _ in range(R.integers(5,11)):o+=[note(5200+R.uniform(-300,400),4300,.05,h=(1,.08)),np.zeros(int(R.uniform(.05,.12)*SR))]
    return np.concatenate(o)
def magpie():
    o=[];f=R.uniform(2300,3000)
    for _ in range(R.integers(4,8)):
        g=f*R.choice([.84,.94,1,1.12,1.26]);o+=[note(g,g*R.uniform(.9,1.14),R.uniform(.09,.22),R.uniform(0,60),R.uniform(18,34)),np.zeros(int(R.uniform(.02,.06)*SR))]
    return np.concatenate(o)
for t in(2.2,13.5,26,38.5):put(barbet(),t,-.6,.085,.75)
for t in(8,31):put(koel(),t,.75,.06,.85)
for t in np.cumsum(R.uniform(2.6,5.5,14)):
    if t<44:put(bulbul(R.uniform(.92,1.12)),t,R.uniform(-.8,.8),R.uniform(.05,.10),R.uniform(.25,.7))
for t in np.cumsum(R.uniform(3.5,7.5,9)):
    if t<44:put(magpie(),t,R.uniform(-.9,.9),R.uniform(.035,.075),R.uniform(.35,.8))
for t in np.cumsum(R.uniform(4,8,8)):
    if t<45:put(flower(),t,R.uniform(-.9,.9),R.uniform(.018,.035),R.uniform(.1,.5))
ir=T(1.7);ir=np.stack([bp(R.normal(size=len(ir)),350,5200,1)*np.exp(-ir*4.2) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
W=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)
gust=slow(N,3.4,.15,1)**1.6;wind=np.stack([lp(pink(N),520)*(.35+.65*gust) for _ in(0,1)],1);leaves=np.stack([bp(pink(N),1900,7600,1)*gust*slow(N,.23,.55,1) for _ in(0,1)],1)
t=T(L);cr=np.zeros((N,2))
for f,rt,p,g in((4650,17,.3,1),(5200,21.5,-.5,.7),(6100,13,.8,.45)):
    s=np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*5*t))*np.clip(np.sin(2*np.pi*rt*t),0,1)**2*slow(N,5,.25,1);a=(p+1)*np.pi/4;cr+=np.stack([s*np.cos(a),s*np.sin(a)],1)*g
F=mix*.9+W*.75+wind/np.abs(wind).max()*.05+leaves/np.abs(leaves).max()*.055+cr*.0042
F=loop(hp(F.T,70).T,4)
def save(n,x,peak,br):
    x=x/np.abs(x).max()*peak;wavfile.write(n+'.wav',SR,(x*32767).astype('int16'));subprocess.run(['ffmpeg','-loglevel','error','-y','-i',n+'.wav','-c:a','libmp3lame','-b:a',br,f'/home/claude/hh/site/sound/{n}.mp3'],check=True);print(n,round(len(x)/SR,2),'s rms dB',round(20*np.log10(np.sqrt((x**2).mean())),1))
save('forest',F,.8,'112k')
# room tone with a slow ceiling fan
n=13*SR;t=T(13);fan=lp(pink(n),340)*(.6+.4*np.sin(2*np.pi*2.0*t)**2)+bp(pink(n),500,1500,1)*.12*(np.clip(np.sin(2*np.pi*2*t),0,1)**3);save('room',loop(np.stack([fan,np.roll(fan,60)],1),1),.5,'64k')
def damp(fs,d):t=T(d);return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in fs)
# teak tap, softer tap, small brass bell, and four footsteps on polished cement
t=T(.16);tick=bp(R.normal(size=len(t)),2200,7000)*np.exp(-t*900)*.35;save('tap',damp([(640,.8,62),(1180,.55,85),(2140,.28,130),(3350,.12,190)],.16)+tick,.75,'96k')
t=T(.11);save('soft',damp([(820,.7,95),(1510,.4,130),(2700,.15,200)],.11)+bp(R.normal(size=len(t)),2500,7000)*np.exp(-t*1200)*.2,.5,'96k')
b=damp([(1046,.6,2.6),(1049,.3,2.6),(2093*1.003,.32,3.8),(2830,.22,5),(4190,.10,8)],1.9);b2=damp([(1568,.5,2.8),(1571,.25,2.8),(3140,.22,4.5),(4250,.12,7)],1.7);B=np.zeros(int(2.3*SR));B[:len(b)]+=b;i=int(.16*SR);B[i:i+len(b2)]+=b2*.8;B[:60]*=np.linspace(0,1,60);B[-4000:]*=np.linspace(1,0,4000);save('bell',B,.6,'96k')
S=[]
for i in range(4):
    x=np.zeros(int(.5*SR));t=T(.3);p=R.uniform(.92,1.1);heel=damp([(78*p,1,38),(142*p,.55,52),(310*p,.16,90)],.3)*np.minimum(1,t/.004);sc=bp(R.normal(size=len(t)),700,3600,1)*np.exp(-((t-.035)/.03)**2)*.10;x[:len(t)]+=heel+sc;toe=damp([(120*p,.35,60),(260*p,.12,90)],.2);j=int(.085*SR);x[j:j+len(toe)]+=toe;S.append(x)
save('steps',np.concatenate(S),.7,'96k')
