from PIL import Image,ImageDraw
import numpy as np
rng=np.random.default_rng(9)
def weave(m,k,n):a=np.asarray(m,float);Image.fromarray(np.clip(a+rng.normal(0,k,a.shape[:2])[...,None],0,255).astype('uint8')).save(f'tex/{n}.png')
# red lattice cushion (room 5)
m=Image.new('RGB',(512,512),(168,44,66));d=ImageDraw.Draw(m)
for i in range(-8,18):
    for s in(1,-1):
        x=i*64;p=[(x,0),(x+512,512)] if s>0 else [(x+512,0),(x,512)];d.line(p,fill=(238,222,222),width=11)
for i in range(9):
    for j in range(9):
        for o in(0,32):x,y=i*64+o,j*64+o;d.ellipse((x-7,y-7,x+7,y+7),fill=(238,222,222)) if o==0 else d.rectangle((x-5,y-5,x+5,y+5),fill=(120,26,46))
weave(m,8,'cu_lat')
# square blue and white cushion (room 6)
m=Image.new('RGB',(512,512),(78,92,140));d=ImageDraw.Draw(m)
for r,c in((232,(226,228,234)),(214,(78,92,140)),(168,(226,228,234)),(154,(78,92,140)),(118,(226,228,234))):d.rectangle((256-r,256-r,256+r,256+r),fill=c)
for r,c in((104,(78,92,140)),(78,(226,228,234)),(52,(78,92,140)),(26,(226,228,234))):d.polygon([(256,256-r),(256+r,256),(256,256+r),(256-r,256)],fill=c)
for i in range(14):
    for a in(38,474):x=56+i*31;d.rectangle((x-6,a-6,x+6,a+6),fill=(226,228,234));d.rectangle((a-6,x-6,a+6,x+6),fill=(226,228,234))
weave(m,7,'cu_sq')
# cream cane weave
m=Image.new('RGB',(512,512),(196,160,112));d=ImageDraw.Draw(m)
for i in range(0,512,32):
    for j in range(0,512,32):d.ellipse((i+8,j+8,i+24,j+24),fill=(92,62,40))
weave(m,6,'cane')
