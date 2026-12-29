import cv2,numpy as np
V='/home/claude/rm/views/'
H=2400
def load(n,crop=(0,0,1,1)):
    m=cv2.imread(V+n+'.webp').astype(np.float32);h,w=m.shape[:2];m=m[int(crop[1]*h):int(crop[3]*h),int(crop[0]*w):int(crop[2]*w)];return m
# every photo is scaled so its skyline height lands on the same row
def fit(m,hz,row=1500,scale=1.0):
    k=scale*H/m.shape[0];m=cv2.resize(m,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC);y=int(hz*m.shape[0]);t=row-y
    if t>=0:m=cv2.copyMakeBorder(m,t,0,0,0,cv2.BORDER_REFLECT_101)
    else:m=m[-t:]
    if m.shape[0]<H:m=cv2.copyMakeBorder(m,0,H-m.shape[0],0,0,cv2.BORDER_REFLECT_101)
    return m[:H]
C=fit(load('DSC09585'),.66);L=fit(load('DSC09804',(.36,0,1,1)),.72,scale=1.0);R=fit(load('DSC09820'),.70)
def lab(m):return cv2.cvtColor(np.clip(m,0,255).astype('uint8'),cv2.COLOR_BGR2LAB).astype(np.float32)
def skymask(m,lim=1700,L=158):
    x=lab(cv2.GaussianBlur(m,(0,0),1.2));k=((x[...,0]>L)&(x[...,2]<139)).astype('uint8');k[lim:]=0;k[:500]=1
    n,lb=cv2.connectedComponents(k);k=(lb==lb[2,2]).astype('uint8');k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));return k
def land(a,k,ref,rk):
    x=lab(a);y=lab(ref)
    for c in range(3):
        p=x[...,c][k==0];q=y[...,c][rk==0];x[...,c]=(x[...,c]-p.mean())*min(1.15,max(.75,q.std()/p.std()))+p.mean()*.25+q.mean()*.75
    return cv2.cvtColor(np.clip(x,0,255).astype('uint8'),cv2.COLOR_LAB2BGR).astype(np.float32)
KC,KL,KR=skymask(C),skymask(L),skymask(R)
x=lab(L);b=((x[...,2]<131)&(x[...,0]>95)).astype('uint8');b[1290:]=0;f=((x[...,2]<131)&(x[...,0]>140)).astype('uint8');f[:1200]=0;f[1620:]=0;b|=f;KL|=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((9,9),np.uint8));KL[:900]=1
nz=cv2.resize(np.random.default_rng(2).random((6,150)).astype(np.float32),(C.shape[1],H),interpolation=cv2.INTER_CUBIC)+.6*cv2.resize(np.random.default_rng(5).random((90,420)).astype(np.float32),(C.shape[1],H),interpolation=cv2.INTER_CUBIC)
g_=(np.arange(C.shape[1])/C.shape[1]-.80)/.15;KC[(np.arange(H)[:,None]<1010+470*np.clip(g_,0,1)[None,:]**1.1+46*(nz-.8))&(g_[None,:]>0)]=1
# keep the white stupa on the ridge
RY=lambda f:1500-.70*H+f*H
rw=R.shape[1];q=np.array([(.4735,.622),(.4745,.583),(.482,.563),(.493,.552),(.4985,.535),(.5005,.507),(.5025,.535),(.508,.552),(.519,.563),(.5265,.583),(.5275,.622)]);cv2.fillPoly(KR,[np.array([[u*rw,RY(v)] for u,v in q],np.int32)],0)
L=land(L,KL,C,KC);R=land(R,KR,C,KC)
# fill each sky with the land tone at its edge, so trees keep clean outlines when the new sky goes in
def solid(k):
    return cv2.GaussianBlur(cv2.erode(k,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.3)
KC,KL,KR=[np.repeat(solid(k)[...,None]*255,3,2) for k in(KC,KL,KR)]
def blend(a,b,ov):
    w=a.shape[1]+b.shape[1]-ov;A=np.zeros((H,w,3),np.float32);B=A.copy();A[:,:a.shape[1]]=a;A[:,a.shape[1]:]=a[:,-1:];B[:,w-b.shape[1]:]=b;B[:,:w-b.shape[1]]=b[:,:1]
    M=np.zeros((H,w),np.float32);M[:,:a.shape[1]-ov//2]=1;n=6;g=[M];la=[A];lb=[B]
    for i in range(n):g.append(cv2.pyrDown(g[-1]));la.append(cv2.pyrDown(la[-1]));lb.append(cv2.pyrDown(lb[-1]))
    out=la[-1]*g[-1][...,None]+lb[-1]*(1-g[-1][...,None])
    for i in range(n-1,-1,-1):
        sz=(la[i].shape[1],la[i].shape[0]);da=la[i]-cv2.pyrUp(la[i+1],dstsize=sz);db=lb[i]-cv2.pyrUp(lb[i+1],dstsize=sz);out=cv2.pyrUp(out,dstsize=sz)+da*g[i][...,None]+db*(1-g[i][...,None])
    return out
P=np.clip(blend(blend(L,C,520),R,520),0,255);K=np.clip(blend(blend(KL,KC,520),KR,520),0,255)/255
SK=load('DSC09816',(.12,0,1,.38));SK=cv2.GaussianBlur(cv2.resize(SK,(P.shape[1],1850),interpolation=cv2.INTER_CUBIC),(0,0),2.2);SK=np.vstack([SK,np.repeat(SK[-1:],H-1850,0)])
t=np.clip((np.arange(H)-700)/800,0,1)[:,None,None];SK=SK*(1-t*.75)+np.array([236,232,226],np.float32)*t*.75
P=(np.clip(P/255,0,1)**.88*1.04).clip(0,1)*255*(1-K)+np.clip((SK-205)*1.35+188,0,235)*K
q=lab(P);z=(q[1150:1700,:,2]<121)&(K[1150:1700,:,0]<.5);q[1150:1700,:,1][z]=q[1150:1700,:,1][z]*.3+128*.7;q[1150:1700,:,2][z]=q[1150:1700,:,2][z]*.25+124*.75;q[1150:1700,:,0][z]*=.93;P=cv2.cvtColor(np.clip(q,0,255).astype('uint8'),cv2.COLOR_LAB2BGR)
c=L.shape[1]-520+C.shape[1]/2;w=P.shape[1];half=int(min(c,w-c));P=P[:,int(c)-half:int(c)+half]
# brighter, natural morning light
x=np.linspace(0,1,256);l=(np.clip(x**.97,0,1)*255).astype('uint8');P=cv2.LUT(P.astype('uint8'),l)
top=cv2.resize(P[:700],(P.shape[1],1500),interpolation=cv2.INTER_CUBIC)[:1500][::-1];top=cv2.GaussianBlur(top,(0,0),9);P=np.vstack([top,P]);print(P.shape);cv2.imwrite('/home/claude/rm/tex/pano.jpg',P,[cv2.IMWRITE_JPEG_QUALITY,93]);cv2.imwrite('/tmp/pn.jpg',cv2.resize(P,(1600,int(1600*P.shape[0]/P.shape[1]))))
