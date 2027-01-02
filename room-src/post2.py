# blend the overlapping renders into six seamless cube faces, grade once, save
import sys,os,glob,shutil,cv2,numpy as np
S='/home/claude/rm/done2/';O='/home/claude/hh/site/rooms3d/'
F=dict(f=([1,0,0],[0,0,1],[0,1,0]),r=([0,-1,0],[0,0,1],[1,0,0]),b=([-1,0,0],[0,0,1],[0,-1,0]),l=([0,1,0],[0,0,1],[-1,0,0]),u=([1,0,0],[0,-1,0],[0,0,1]),d=([1,0,0],[0,1,0],[0,0,-1]));K=1.08
x=np.linspace(0,1,256)
def lut(g):y=np.clip(x**(1/1.01)*g,0,1);y=np.where(y<.5,y-.036*np.sin(2*np.pi*y),y+.036*np.sin(2*np.pi*(1-y)));return (np.clip(y,0,1)*255).round().astype('uint8')
LUT=np.stack([lut(.988),lut(1.0),lut(1.008)],1)[None]
for ok in sorted(glob.glob(S+'*.ok')):
    n=os.path.basename(ok)[:-3]
    if os.path.exists(O+n+'.v2') and '-f' not in sys.argv:continue
    I={k:cv2.imread(f'{S}{n}_{k}.png').astype(np.float32) for k in F};t=0
    if n.endswith('2'):   # above the photo of the hills the plain sky shows through; carry the photo's own sky colour up
        top=np.array((212,212,211),np.float32)
        for q in I:
            if q=='d':continue
            m=(np.abs(I[q]-np.array((192,188,185),np.float32)).max(2)<4).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));m=cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1.5)[...,None];I[q]=I[q]*(1-m)+top*m
    for k,(R,U,W) in F.items():
        N=1024   # power of two: older phones refuse anything else
        g=(np.arange(N)+.5)/N*2-1;u,v=np.meshgrid(g,-g);R,U,W=map(np.array,(R,U,W));d=u[...,None]*R+v[...,None]*U+W;out=np.zeros((N,N,3),np.float32);ws=np.zeros((N,N,1),np.float32)
        for q,(r,up,w) in F.items():
            z=d@np.array(w);m=z>.2;zz=np.where(m,z,1);a=(d@np.array(r))/zz;b=(d@np.array(up))/zz;e=np.minimum(K-np.abs(a),K-np.abs(b))/(2*(K-1));e=np.where(m,np.clip(e,0,1),0).astype(np.float32);e=e*e*(3-2*e)
            if e.max()<=0:continue
            s=I[q].shape[0];im=cv2.remap(I[q],((a/K+1)/2*s-.5).astype(np.float32),((1-b/K)/2*s-.5).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);out+=im*e[...,None];ws+=e[...,None]
        o=np.clip(out/ws,0,255).astype('uint8');o=cv2.LUT(o,LUT.astype('uint8'));bl=cv2.GaussianBlur(o,(0,0),1.1);o=cv2.addWeighted(o,1.65,bl,-.65,0)
        h=cv2.cvtColor(o,cv2.COLOR_BGR2HSV).astype(np.float32);h[...,1]*=1.12 if n.endswith('2') else 1.05;o=cv2.cvtColor(np.clip(h,0,255).astype('uint8'),cv2.COLOR_HSV2BGR)
        p=f'{O}{n}_{k}.webp';cv2.imwrite(p,o,[cv2.IMWRITE_WEBP_QUALITY,88]);t+=os.path.getsize(p)
    shutil.copy(f'/home/claude/rm/depth2/{n}.bin',O+n+'.bin');open(O+n+'.v2','w').close();print(n,t//1024,'KB')
