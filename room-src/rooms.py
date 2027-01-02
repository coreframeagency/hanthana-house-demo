from kit import *
import kit
def shell(W,D,H,doors,col,panel=False,view='pano',roof=True,slope=0,sidewin=None,opens=2.75,vz=(-9.2,31.75),uoff=0,hip=False,chairs='dark'):
    """doors=[(x0,x1,leaves)]"""
    box(-.3,W+.3,-.3,D+.22,-.1,0,'floor',0);top=H+slope*D+.3 if slope else H
    wallx(D,-.22,W+.22,max(top,H+.3),[(a,b,0,2.52) for a,b,_ in doors]);box(-.22,W+.22,-.22,0,0,top,'wall',0);box(W,W+.22,0,D,0,top,'wall',0)
    # head wall, with its high side window if the room has one
    if sidewin:
        a,b,z0,z1=sidewin;box(-.22,0,0,a,0,top,'wall',0);box(-.22,0,b,D,0,top,'wall',0);box(-.22,0,a,b,0,z0,'wall',0);box(-.22,0,a,b,z1,top,'wall',0)
        f=.07
        for p in((a,a+f,z0,z1),(b-f,b,z0,z1)):box(-.16,-.04,*p,'frame')
        for p in((a,b,z0,z0+f),(a,b,z1-f,z1)):box(-.16,-.02,*p,'framex')
        box(-.1,-.095,a+f,b-f,z0+f,z1-f,'glass',0);light(a,b,z0,z1,-.4,60,along='y')
        zb=z0+(z1-z0)*.55
        for i in range(int((z1-zb)/.022)):box(-.03,-.005,a+.03,b-.03,z1-.02-i*.022,z1-.004-i*.022,'blind',0,rot=(0,.5,0))
        kit.M.pop('bd',None)
    else:box(-.22,0,0,D,0,top,'wall',0)
    if slope and hip:   # roof rises from the window wall and from the head wall, meeting on a timber hip
        Z=lambda x,y:H+.1+slope*max(0,min(D-y+.2,x+.2));st=.156
        for i in range(int((D+.4)/st)):
            y=D+.2-(i+.5)*st;xa=D-y
            if xa<W+.2:o=box(xa-.06,W+.25,y-.08,y+.08,0,.02,'plank',.003);o.location=((xa-.06+W+.25)/2,y,H+.1+slope*(D-y+.2));o.rotation_euler=(-math.atan(slope),0,0)
        for i in range(int((W+.4)/st)):
            x=-.2+(i+.5)*st;yb=D-x
            if yb>-.2:o=box(x-.08,x+.08,-.25,yb+.06,0,.02,'plank2',.003);o.location=(x,(-.25+yb+.06)/2,H+.1+slope*(x+.2));o.rotation_euler=(0,-math.atan(slope),0)
        m=min(W,D)+.1;beam((-.1,D+.1,Z(-.1,D+.1)-.09),(m,D-m,Z(m,D-m)-.09),.075,.13,'rafter')
        for i in range(1,int((W+D)/.62)):
            x=i*.62
            if x<W+.1:beam((x,D+.15,Z(x,D+.15)-.07),(x,max(-.2,D-x),Z(x,max(-.2,D-x))-.07),.05,.1,'rafter')
            y=D-i*.62
            if y>-.1:beam((-.15,y,Z(-.15,y)-.07),(min(W+.2,D-y),y,Z(min(W+.2,D-y),y)-.07),.05,.1,'rafter')
        box(-.3,W+.3,-.3,D+.3,top+.4,top+.5,'wall',0)
    elif slope:
        L=D+.5;n=int(L/.16)
        for i in range(n):
            y=D+.2-i*.16;z=H+(D-y)*slope;y2=y-.156;box(-.25,W+.25,(y+y2)/2-.078,(y+y2)/2+.078,0,.02,'plank',.003).location=(W/2,(y+y2)/2,z+.078*slope+.1)
            _c=bpy.context.scene.collection.objects[-1];_c.rotation_euler=(-math.atan(slope),0,0)
        for i in range(int(W/.62)+1):x=.2+i*.62;beam((x,D+.2,H-.2*slope+.03),(x,-.2,H+(D+.2)*slope+.03),.05,.1,'rafter')
        box(-.3,W+.3,-.3,D+.3,top+.4,top+.5,'wall',0)
    else:box(-.3,W+.3,-.3,D+.22,H,H+.15,'wall',0)
    skirting(W,D,[(a,b) for a,b,_ in doors])
    for k,(a,b,n) in enumerate(doors):door_unit(a,b,D,2.5,n,panel,opens if k==0 else 0);light(a-.2,b+.2,.1,2.5,D+.34,95)
    rod(doors[0][0]-.38,min(W-.05,doors[-1][1]+.38),D,2.62)
    for k,(a,b,_) in enumerate(doors):
        w=.42;curtain(max(.03,a-.3),a+w-.3+.12,D,2.6,col,0,k*2.);curtain(b-.12-.12,min(W-.04,b+.3),D,2.6,col,1,k*2.+1)
    balcony(W,D,roof=roof,z=H);backdrop(view,W,D,vz[0],vz[1],uoff=uoff);world()
    a,b,n=doors[0];lw=(b-a-.15)/n;global OX;OX=b-.075-lw/2
    if chairs=='wicker':wickerchair(OX-2.0,D+.95,-pi/2);wickerchair(OX-3.3,D+.95,-pi/2)
    else:armchair(OX-2.0,D+.95,-pi/2+.12,'dark');armchair(OX-3.3,D+.95,-pi/2-.12,'dark')
    rtable(OX-2.65,D+1.1)
    # the house front carries on either side, with a privacy wall at each end
    box(-3.1,-.22,D,D+.22,0,H+.3,'wall',0);box(W+.22,W+3.1,D,D+.22,0,H+.3,'wall',0)
    for x in(-3.1,W+3.0):box(x,x+.12,D+.22,D+1.95,-.02,H+.12,'wall',.004)
    for x in(-1.7,W+1.2):door_unit(x,x+1.0,D+.09,2.5,1,panel);box(x,x+1.0,D+.2,D+.215,0,2.5,'curt',0)
    canopy(W,D)
def peak():
    W,D,H=4.7,7.4,2.95
    shell(W,D,H,[(1.0,3.5,3)],'cur_blue',sidewin=(.55,1.5,1.05,2.5))
    box(-.1,W+.1,2.9,3.25,H-.32,H+.02,'conc',.006)
    sofa(.05,.35,2.75);rug(1.15,2.6,1.35,3.1);ctable(1.95,2.05)
    bed(5.0,1.85,'cu_rust','thr_green');nightstand(.03,3.72);sconce(3.75,on=True);sconce(6.25);acunit(3.95,2.35)
    desk(W,4.3,6.7,'dark');mirror(W,5.3,6.35,1.08,1.72,'dark');traykit(W-.26,4.95,.79);kettle(W-.24,5.55,.79);vase(W-.2,6.2,.79);plates(W-.001,5.02,1.2);picture(W,2.9,3.6,1.55,2.05,-1)
    pdoor(W,.35,1.25,-1);armchair(W-.93,5.75,pi,'dark');fan(2.7,5.0,2.62,H);ceil_light(1.7,1.6,H);ceil_light(3.2,6.3,H)
    return dict(cams=[(3.75,.75,1.5),(2.95,6.55,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-28,-150,-38])
def family():
    W,D,H=5.0,7.8,2.95
    shell(W,D,H,[(.8,2.5,2),(3.15,4.25,1)],'cur_blue')
    box(-.1,W+.1,2.35,2.62,H-.25,H+.02,'wall',.004)
    sofa(.05,.25,2.35,1.45);bed(3.6,1.8,'cu_red','thr_orange');bed(6.0,1.8,'cu_red','thr_orange');nightstand(.03,4.8);sconce(3.15,on=True);sconce(5.6);acunit(4.8,2.35)
    desk(W,4.0,6.4,'teak');mirror(W,5.2,6.3,1.05,1.65);kettle(W-.25,5.0,.79);traykit(W-.26,4.4,.79);plates(W-.001,5.0,1.2);wardrobe(W,2.75,3.9);pdoor(W,1.5,2.4,-1);box(4.05,4.35,.35,.65,0,H,'conc',.008)
    armchair(W-.93,5.7,pi,'teak');fan(3.0,4.8,2.6,H);ceil_light(3.6,3.3,H);ceil_light(3.6,6.3,H)
    return dict(cams=[(2.75,.8,1.5),(2.95,6.95,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-14,-158,-38])
def triple():
    W,D,H=4.9,6.6,2.95
    shell(W,D,H,[(.75,2.45,2),(3.0,4.1,1)],'cur_teal',view='pano')
    bed(2.3,1.8,'cu_yel','thr_turq',False,cu2='cu_org');bed(4.75,1.25,'cu_yel','thr_turq',False);nightstand(.03,3.65);sconce(1.9,on=True);sconce(4.3);acunit(3.4,2.4)
    box(0,.02,4.55,5.05,1.95,2.5,'framex',.004)
    for i in range(22):box(.015,.035,4.58,5.02,1.98+i*.023,1.994+i*.023,'blind',0)
    armchair(W-.9,5.45,pi,'dark');wardrobe(W,3.0,4.3);desk(W,4.7,6.1,'teak',.48);mirror(W,5.0,5.8,1.05,1.65);kettle(W-.24,5.1,.79);traykit(W-.25,5.6,.79);pdoor(W,.6,1.5,-1);fan(2.6,3.5,2.6,H);ceil_light(3.5,2.2,H);ceil_light(3.5,5.2,H)
    return dict(cams=[(3.4,.75,1.5),(2.8,5.8,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-28,-150,-38])
def double():
    W,D,H=4.7,5.2,2.95
    shell(W,D,H,[(.9,2.5,2),(3.05,4.1,1)],'cur_pat',True,'pano',False,.34)
    bed(2.75,1.85,'cu_blue','thr_orange');nightstand(.03,1.45);nightstand(.03,4.05);sconce(1.5);sconce(4.0);plates(.001,1.2,1.2,3,1)
    wtable(W-.32,4.05);kettle(W-.3,4.25,.755);traykit(W-.32,3.85,.755);mirror(W,3.4,4.3,1.12,1.95,'dark');armchair(W-.95,4.05,pi,'dark');tv(W,1.75,1.75);pdoor(W,.35,1.2,-1);wardrobe_y(1.0,2.3)
    fan(2.6,2.6,2.85,2.95+.34*2.6);lathe(3.3,3.9,2.35,[(.045,0),(.05,.02),(.05,.2),(.03,.22),(.004,.23),(.004,.95)],'lampoff',18)
    return dict(cams=[(3.75,.75,1.5),(2.8,4.45,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-36,-142,-38])
def wardrobe_y(x0,x1,h=2.0):   # wardrobe on the entry wall
    box(x0,x1,0,.55,.08,h,'darkz',.004);box(x0-.03,x1+.03,0,.58,h,h+.06,'dark',.012);m=(x0+x1)/2
    for a,b in((x0+.02,m-.004),(m+.004,x1-.02)):
        s=.08;box(a,a+s,.55,.572,.12,h-.03,'darkz',.004);box(b-s,b,.55,.572,.12,h-.03,'darkz',.004)
        for z0,z1 in((.12,.22),(.98,1.08),(h-.13,h-.03)):box(a+s,b-s,.55,.572,z0,z1,'dark',.004)
        for z0,z1 in((.25,.95),(1.11,h-.16)):box(a+s+.025,b-s-.025,.55,.564,z0,z1,'darkz',.01)
def twin():
    W,D,H=5.0,6.2,2.95
    shell(W,D,H,[(.75,2.35,2),(3.0,4.1,1)],'cur_pat',True,'pano',True)
    bed(2.1,1.45,'cu_dark','thr_mag');bed(4.4,1.45,'cu_dark','thr_mag');nightstand(.03,3.25);nightstand(.03,1.0);sconce(1.05,on=True);sconce(3.25);plates(.001,.75,1.2,2,1)
    wardrobe(W,1.6,3.1,2.0,.5);wtable(W-.32,5.0);kettle(W-.3,5.2,.755);traykit(W-.32,4.8,.755);mirror(W,4.5,5.3,1.12,1.95,'dark');armchair(W-.95,5.0,pi,'dark');pdoor(W,.4,1.25,-1);acunit(3.25,2.4);fan(2.8,3.25,2.6,H);ceil_light(3.6,2.0,H);ceil_light(3.6,4.8,H)
    return dict(cams=[(3.8,.75,1.5),(2.8,5.4,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-28,-150,-38])
def peak2():   # room 2: the second bedroom of The Peak
    W,D,H=4.7,5.3,2.95
    shell(W,D,H,[(1.7,3.9,3)],'cur_blue',chairs='wicker')
    box(-.1,W+.1,.0,.34,H-.36,H+.02,'conc',.006);box(2.74,3.1,.02,.355,0,H-.005,'conc',.008)
    bed(1.55,1.85,'cu_rust','thr_green');nightstand(.03,2.82,'walnut');sconce(2.78,on=True);sconce(.42,on=True);plates(.001,2.95,1.12,2,1);vent(0,2.6,2.3);pdoor(0,3.45,4.35,1)
    desk(W,1.35,3.75,'walnut',.55);traykit(W-.28,1.75,.79);kettle(W-.25,2.3,.79);mirror_y(0,3.35,4.45,1.1,1.72,'dark');stool(2.75,.95);fan(2.5,2.7,2.6,H);ceil_light(3.5,4.3,H);ceil_light(3.5,1.5,H)
    return dict(cams=[(3.72,.95,1.5),(3.35,4.5,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-34,-134,-38])
def deluxe():   # room 5
    W,D,H=4.9,5.9,2.95
    shell(W,D,H,[(3.0,4.35,2),(.5,1.35,1)],'cur_blue',True,chairs='wicker',opens=2.75)
    box(1.6,1.95,D-.16,D,0,H,'wall',.004)
    bed(1.95,1.85,'cu_lat','thr_orange');nightstand(.03,3.2,'walnut');nightstand(.03,.72,'walnut');sconce(3.18,on=True);sconce(.7,on=True);vent(0,3.25,2.12);plates(.001,3.1,1.5,2,1);pdoor(0,3.7,4.6,1);acunit(4.2,2.42)
    wardrobe_d(1.62,2.72,D-.2);box(3.45,3.75,0,.28,0,H,'wall',.004)
    wtable_(W-.55,.5);traykit_y(W-.62,.45,.755);kettle(W-.28,.42,.755);mirror_y(0,W-1.0,W-.3,1.1,1.8,'dark');dchair(W-.6,1.25,pi/2+.15,'teak',True);picture(W,1.9,2.35,1.6,1.95,-1)
    fan(2.6,2.6,2.6,H);ceil_light(3.5,3.6,H);ceil_light(1.5,4.7,H)
    return dict(cams=[(3.85,1.95,1.5),(3.05,5.0,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-40,-132,-38])
def wardrobe_d(x0,x1,D,h=2.05,dep=.56,mt='darkz'):   # wardrobe standing against the window wall, facing the room
    y=D-dep;box(x0,x1,y,D,.08,h,mt,.004);box(x0-.03,x1+.03,y-.03,D,h,h+.06,mt,.012);box(x0-.015,x1+.015,y-.015,D,0,.09,mt,.006);m=(x0+x1)/2
    for a,b in((x0+.02,m-.004),(m+.004,x1-.02)):
        s=.08;box(a,a+s,y-.022,y,.12,h-.03,mt,.004);box(b-s,b,y-.022,y,.12,h-.03,mt,.004)
        for z0,z1 in((.12,.22),(.98,1.08),(h-.13,h-.03)):box(a+s,b-s,y-.022,y,z0,z1,mt,.004)
        for z0,z1 in((.25,.95),(1.11,h-.16)):box(a+s+.025,b-s-.025,y-.014,y,z0,z1,mt,.01)
    for x in(m-.05,m+.05):box(x-.014,x+.014,y-.05,y-.02,1.03,1.06,'teak',.012)
def wtable_(x,y):
    box(x-.42,x+.42,y-.28,y+.28,.72,.755,'teak',.006);box(x-.38,x+.38,y-.24,y+.24,.65,.72,'teak',.003)
    for a in(-.38,.38):
        for b in(-.24,.24):box(x+a-.022,x+a+.022,y+b-.022,y+b+.022,0,.72,'teak',.004)
def traykit_y(x,y,z):traykit(x,y,z)
def superior6():   # room 6: timber roof with a hip, blue and white cushions
    W,D,H=4.8,5.4,2.9
    shell(W,D,H,[(.95,2.5,2),(3.1,4.2,1)],'cur_pat',True,'pano',False,.34,hip=True)
    bed(2.8,1.85,'cu_sq','thr_orange');nightstand(.03,1.5);nightstand(.03,4.1);sconce(1.5,on=True);sconce(4.05,on=True);plates(.001,1.3,1.12,3,1);wardrobe_y(.9,2.1)
    wtable(W-.32,4.2);kettle(W-.3,4.42,.755);traykit(W-.32,4.02,.755);mirror(W,3.75,4.6,1.12,1.9,'teak');dchair(W-.95,4.25,pi);armchair(W-.55,2.95,.1,'dark');tv(W,2.75,1.75);pdoor(W,.35,1.2,-1);desk2(W,1.35,2.1)
    fan(2.7,2.7,3.0,H+.1+.34*2.9);lathe(3.2,4.25,2.25,[(.045,0),(.05,.02),(.05,.2),(.03,.22),(.004,.23),(.004,.95)],'lamp',18)
    return dict(cams=[(3.55,.95,1.5),(2.95,4.65,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-34,-140,-38])
def desk2(W,y0,y1):box(W-.5,W,y0,y1,.7,.735,'teak',.006);[box(W-.47+a,W-.43+a,b,b+.04,0,.7,'teak',.004) for a in(0,.4) for b in(y0+.03,y1-.07)]
def superior8():   # room 8: ground floor of the Heritage Wing, flat ceiling, cane rocking chair
    W,D,H=4.7,5.6,2.95
    shell(W,D,H,[(.9,2.5,2),(3.05,4.1,1)],'cur_pat',True,'pano',True)
    bed(2.75,1.75,'cu_red','thr_orange');nightstand(.03,1.5);sconce(1.5,on=True);sconce(4.0,on=True);plates(.001,1.25,1.12,2,1);acunit(2.1,2.4);wardrobe_y(.75,1.9,2.1)
    wtable(W-.32,4.35);kettle(W-.3,4.58,.755);traykit(W-.32,4.15,.755);mirror(W,3.85,4.7,1.12,1.95,'teak');dchair(W-.95,4.4,pi);rocker(W-.72,2.75,.35);tv(W,3.0,1.85);pdoor(W,.4,1.25,-1)
    fan(2.6,2.9,2.6,H);ceil_light(3.3,3.9,H);ceil_light(3.3,1.7,H)
    return dict(cams=[(3.45,.9,1.5),(2.9,4.85,1.5),(OX-.05,D+.66,1.52)],W=W,D=D,yaw=[-30,-140,-38])
ROOMS=dict(peaktwo=peak2,deluxe=deluxe,superior6=superior6,superior8=superior8,peak=peak,peakfamily=family,foresttriple=triple,forestdouble=double,foresttwin=twin)
