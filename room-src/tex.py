# small fabric patterns and the view outside, all from scratch or from the client's own photos
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
rng=np.random.default_rng(4)
def weave(a,k=9):
    n=rng.normal(0,k,a.shape[:2]);return Image.fromarray(np.clip(a+n[...,None],0,255).astype('uint8'))
def stripes(name,cols):
    a=np.zeros((256,512,3),float);x=0;tot=sum(w for _,w in cols)
    for c,w in cols:
        e=x+w/tot*512;a[:,int(x):int(e)+1]=c;x=e
    weave(a,6).save(f'tex/{name}.png')
stripes('thr_orange',[((225,118,24),9),((190,42,26),3),((238,150,36),8),((120,150,160),1.2),((232,128,28),7),((196,40,30),4)])
stripes('thr_green',[((236,140,22),8),((243,188,42),5),((240,164,30),4),((178,196,40),9),((240,196,48),2)])
stripes('thr_turq',[((226,84,26),4),((240,146,28),11),((104,196,178),1.6),((240,146,28),6),((214,70,30),3)])
stripes('thr_mag',[((150,26,52),6),((226,96,30),1.4),((122,30,92),5),((206,44,40),3),((150,26,52),5)])
def cushion(name,bg,fg,ac):
    m=Image.new('RGB',(512,512),bg);d=ImageDraw.Draw(m)
    for r,c in ((236,fg),(222,bg),(200,ac),(186,bg)):d.rectangle((256-r,256-r,256+r,256+r),fill=c)
    for r,c in ((170,fg),(140,bg),(116,ac),(84,bg),(56,fg),(28,bg)):d.polygon([(256,256-r),(256+r,256),(256,256+r),(256-r,256)],fill=c)
    for sx in(-1,1):
        for sy in(-1,1):
            for r,c in((44,fg),(26,bg),(12,ac)):
                x,y=256+sx*132,256+sy*132;d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],fill=c)
    weave(np.asarray(m,float),9).save(f'tex/{name}.png')
cushion('cu_red',(150,34,44),(232,214,204),(196,84,84));cushion('cu_rust',(150,70,40),(226,196,160),(60,44,40));cushion('cu_blue',(230,228,222),(38,48,84),(92,106,140));cushion('cu_dark',(70,62,58),(206,196,180),(120,104,90))
# hill-country curtain: pale cloth, dark woven bands
a=np.zeros((1024,512,3),float)+(206,200,188)
for y0,y1,s in((40,64,8),(76,96,16),(300,330,8),(342,356,4),(700,760,16),(772,800,8),(812,850,16),(862,884,8)):
    for y in range(y0,y1):
        k=((np.arange(512)//s+(y-y0)//s)%2)==0;a[y,k]=(52,54,66)
weave(a,6).save('tex/cur_pat.png')
D='/home/claude/hh/d2/'
def view(out,src,crop=None,blur=0,gain=1.08):
    m=Image.open(D+src).convert('RGB')
    if crop:w,h=m.size;m=m.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))
    m=m.resize((2600,int(2600*m.size[1]/m.size[0])),Image.LANCZOS)
    if blur:m=m.filter(ImageFilter.GaussianBlur(blur))
    b=Image.new('RGB',(5200,m.size[1]));b.paste(m,(0,0));b.paste(m.transpose(Image.FLIP_LEFT_RIGHT),(2600,0));b.save(f'tex/{out}.jpg',quality=92);print(out,b.size)
view('v_hill','DSC09585.webp');view('v_hill2','DSC09558.webp');view('v_trees','DSC09820.webp',(0,.42,.8,1),1.2)
