# one global grade for every face so the cube edges always match
import sys,os,glob,shutil,subprocess
from PIL import Image,ImageEnhance,ImageFilter
import numpy as np
S,O=sys.argv[1],'/home/claude/hh/site/rooms3d/';os.makedirs(O,exist_ok=True)
x=np.linspace(0,1,256);c=np.clip(x*1.03,0,1);c=c+.075*np.sin((c-.5)*2*np.pi)*-0.5*-1*0
def lut(g):y=np.clip(x**(1/1.01)*g,0,1);y=np.where(y<.5,y-.06*np.sin(2*np.pi*y)*.6,y+.06*np.sin(2*np.pi*(1-y))*.6);return (np.clip(y,0,1)*255).round().astype('uint8')
L=np.concatenate([lut(1.012),lut(1.0),lut(.982)]).tolist()
for b in sorted(glob.glob(S+'/*.bin')):
    n=os.path.basename(b)[:-4];shutil.copy(f'/home/claude/rm/depth/{n}.bin',O+n+'.bin');t=0
    for f in 'frblud':
        m=Image.open(f'{S}/{n}_{f}.png').convert('RGB').point(L);m=ImageEnhance.Color(m).enhance(1.05).filter(ImageFilter.UnsharpMask(1.1,70,1));m.save(f'{O}{n}_{f}.webp',quality=88,method=6);t+=os.path.getsize(f'{O}{n}_{f}.webp')
    print(n,t//1024,'KB')
