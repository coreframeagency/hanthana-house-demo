# quick first view: one small strip with all six faces; and depth packed small (byte planes, differences, gzip)
import cv2,numpy as np,gzip,glob,os
O='/home/claude/hh/site/rooms3d/';a=b=0
for f in sorted(glob.glob(O+'*.bin')):
    n=f[:-4];s=np.hstack([cv2.resize(cv2.imread(f'{n}_{k}.webp'),(384,384),interpolation=cv2.INTER_AREA) for k in 'frblud']);cv2.imwrite(n+'_s.webp',s,[cv2.IMWRITE_WEBP_QUALITY,68]);a+=os.path.getsize(n+'_s.webp')
    d=np.fromfile(f,'<u2').reshape(6,129,129);d=(d+4)//8     # 13 bits is finer than a millimetre-scale walk needs
    e=np.diff(d.astype(np.int32),axis=2,prepend=0).astype(np.int32)&0xffff;p=np.concatenate([(e&255).astype('u1').ravel(),(e>>8).astype('u1').ravel()]).tobytes();z=gzip.compress(p,9,mtime=0);open(n+'.dz','wb').write(z);b+=len(z)
    q=np.frombuffer(gzip.decompress(z),'u1');h=q.size//2;r=(np.cumsum((q[:h].astype(np.int64)|(q[h:].astype(np.int64)<<8)).reshape(6,129,129),axis=2)&0xffff);assert (r==d).all()
print('strip avg KB',a//15//1024,'depth avg KB',b//15//1024)
