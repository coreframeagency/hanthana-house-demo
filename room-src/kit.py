import bpy,bmesh,math,random,os
from math import sin,cos,pi
from mathutils import Vector,noise
T='/home/claude/rm/tex/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global M,_c;M={};_c=bpy.context.scene.collection
    random.seed(7)
# ---------- materials ----------
def nt(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED');return m,t,b
def N(t,k,**a):
    n=t.nodes.new(k)
    for x,v in a.items():
        if x.startswith('i_'):n.inputs[x[2:].replace('_',' ')].default_value=v
        else:setattr(n,x,v)
    return n
def rgb(c):return tuple(((v/255+.055)/1.055)**2.4 if v/255>.04045 else v/255/12.92 for v in c)+(1,)
def bump(t,b,src,strength,dist=.002):
    u=N(t,'ShaderNodeBump',i_Strength=strength,i_Distance=dist);t.links.new(src,u.inputs['Height']);t.links.new(u.outputs[0],b.inputs['Normal'])
def ramp(t,src,stops):
    r=N(t,'ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for x,(p,c) in zip(e,stops):x.position=p;x.color=c if len(c)==4 else rgb(c)
    t.links.new(src,r.inputs[0]);return r.outputs[0]
def g(v):return (v,v,v,1)
def coord(t,scale=(1,1,1),kind='Object'):
    c=N(t,'ShaderNodeTexCoord');m=N(t,'ShaderNodeMapping');m.inputs['Scale'].default_value=scale;t.links.new(c.outputs[kind],m.inputs[0]);return m.outputs[0]
def geo(t,scale=(1,1,1)):
    c=N(t,'ShaderNodeNewGeometry');m=N(t,'ShaderNodeMapping');m.inputs['Scale'].default_value=scale;t.links.new(c.outputs['Position'],m.inputs[0]);return m.outputs[0]
def mat(k):
    if k not in M:M[k]=MAKE[k]()
    return M[k]
def plain(c,r=.5,metal=0,spec=.5,coat=0):
    def f():
        m,t,b=nt('p');b.inputs['Base Color'].default_value=rgb(c);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal;b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12;return m
    return f
def wood(a,c,r=.32,axis=0,sc=1):
    def f():
        m,t,b=nt('wood');s=[14*sc]*3;s[axis]=1.1*sc
        v=coord(t,tuple(s));o=N(t,'ShaderNodeObjectInfo');ad=N(t,'ShaderNodeVectorMath',operation='ADD');sc_=N(t,'ShaderNodeVectorMath',operation='SCALE');sc_.inputs[3].default_value=37
        t.links.new(o.outputs['Random'],sc_.inputs[0]);t.links.new(v,ad.inputs[0]);t.links.new(sc_.outputs[0],ad.inputs[1])
        n=N(t,'ShaderNodeTexNoise',i_Scale=1.5,i_Detail=8,i_Roughness=.62,i_Distortion=.7);t.links.new(ad.outputs[0],n.inputs['Vector'])
        mid=tuple((x+y)/2 for x,y in zip(a,c))
        t.links.new(ramp(t,n.outputs[0],[(.28,c),(.5,mid),(.72,a)]),b.inputs['Base Color'])
        t.links.new(ramp(t,n.outputs[0],[(.3,g(r+.12)),(.7,g(r-.06))]),b.inputs['Roughness']);b.inputs['Coat Weight'].default_value=.25;b.inputs['Coat Roughness'].default_value=.2
        bump(t,b,n.outputs[0],.12);return m
    return f
def floor():
    m,t,b=nt('floor');v=geo(t)
    a=N(t,'ShaderNodeTexNoise',i_Scale=.9,i_Detail=9,i_Roughness=.62,i_Distortion=.9);c=N(t,'ShaderNodeTexNoise',i_Scale=6,i_Detail=8,i_Roughness=.7,i_Distortion=1.6)
    for n in(a,c):t.links.new(v,n.inputs['Vector'])
    mx=N(t,'ShaderNodeMix',data_type='FLOAT');mx.inputs[0].default_value=.38;t.links.new(a.outputs[0],mx.inputs[2]);t.links.new(c.outputs[0],mx.inputs[3])
    t.links.new(ramp(t,mx.outputs[0],[(.34,(112,110,104)),(.5,(138,136,129)),(.66,(164,161,152))]),b.inputs['Base Color'])
    t.links.new(ramp(t,mx.outputs[0],[(.35,g(.24)),(.5,g(.14)),(.68,g(.3))]),b.inputs['Roughness']);bump(t,b,c.outputs[0],.05);return m
def wall():
    m,t,b=nt('wall');n=N(t,'ShaderNodeTexNoise',i_Scale=2.2,i_Detail=6);f=N(t,'ShaderNodeTexNoise',i_Scale=60,i_Detail=3);v=geo(t);t.links.new(v,n.inputs['Vector']);t.links.new(v,f.inputs['Vector'])
    t.links.new(ramp(t,n.outputs[0],[(.3,(232,230,224)),(.7,(243,241,236))]),b.inputs['Base Color']);b.inputs['Roughness'].default_value=.75;bump(t,b,f.outputs[0],.08);return m
def conc():
    m,t,b=nt('conc');v=geo(t,(1,1,.6));n=N(t,'ShaderNodeTexNoise',i_Scale=5,i_Detail=10,i_Roughness=.7);t.links.new(v,n.inputs['Vector'])
    t.links.new(ramp(t,n.outputs[0],[(.3,(96,98,94)),(.55,(134,135,130)),(.75,(160,160,154))]),b.inputs['Base Color']);b.inputs['Roughness'].default_value=.55;bump(t,b,n.outputs[0],.3,.004);return m
def cloth(c,r=.85,sheen=.3,trans=0,sc=700):
    def f():
        m,t,b=nt('cloth');b.inputs['Base Color'].default_value=rgb(c);b.inputs['Roughness'].default_value=r;b.inputs['Sheen Weight'].default_value=sheen
        if trans:
            o=t.nodes['Material Output'] if 'Material Output' in t.nodes else next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');tr=N(t,'ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=rgb(c);x=N(t,'ShaderNodeMixShader');x.inputs[0].default_value=trans;t.links.new(b.outputs[0],x.inputs[1]);t.links.new(tr.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0])
        return m
    return f
def tex(name,ext='png',r=.85,trans=0,sheen=.25):
    def f():
        m,t,b=nt(name);i=N(t,'ShaderNodeTexImage');i.image=bpy.data.images.load(T+name+'.'+ext);u=N(t,'ShaderNodeTexCoord');t.links.new(u.outputs['UV'],i.inputs[0]);t.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=r;b.inputs['Sheen Weight'].default_value=sheen
        if trans:
            o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');tr=N(t,'ShaderNodeBsdfTranslucent');t.links.new(i.outputs[0],tr.inputs[0]);x=N(t,'ShaderNodeMixShader');x.inputs[0].default_value=trans;t.links.new(b.outputs[0],x.inputs[1]);t.links.new(tr.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0])
        return m
    return f
def net(dens):
    def f():
        m,t,b=nt('net');t.nodes.remove(b);o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
        a=N(t,'ShaderNodeBsdfTransparent');d=N(t,'ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.88,.88,.87,1);l=N(t,'ShaderNodeBsdfTranslucent');l.inputs[0].default_value=(.88,.88,.87,1);x=N(t,'ShaderNodeMixShader');t.links.new(d.outputs[0],x.inputs[1]);t.links.new(l.outputs[0],x.inputs[2])
        w=N(t,'ShaderNodeLayerWeight');w.inputs[0].default_value=.5;p=N(t,'ShaderNodeMath',operation='POWER');p.inputs[1].default_value=2.2;t.links.new(w.outputs['Facing'],p.inputs[0]);q=N(t,'ShaderNodeMath',operation='MULTIPLY_ADD');q.inputs[1].default_value=.42;q.inputs[2].default_value=dens;q.use_clamp=True;t.links.new(p.outputs[0],q.inputs[0])
        y=N(t,'ShaderNodeMixShader');t.links.new(q.outputs[0],y.inputs[0]);t.links.new(a.outputs[0],y.inputs[1]);t.links.new(x.outputs[0],y.inputs[2]);t.links.new(y.outputs[0],o.inputs[0]);return m
    return f
def glass():
    m,t,b=nt('glass');t.nodes.remove(b);o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');a=N(t,'ShaderNodeBsdfTransparent');a.inputs[0].default_value=(.97,.985,.98,1);s=N(t,'ShaderNodeBsdfGlossy');s.inputs['Roughness'].default_value=0
    f=N(t,'ShaderNodeFresnel');f.inputs[0].default_value=1.45;p=N(t,'ShaderNodeLightPath');k=N(t,'ShaderNodeMath',operation='MULTIPLY');t.links.new(f.outputs[0],k.inputs[0]);t.links.new(p.outputs['Is Camera Ray'],k.inputs[1])
    x=N(t,'ShaderNodeMixShader');t.links.new(k.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(s.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);return m
def emit(c,s):
    def f():
        m,t,b=nt('emit');b.inputs['Base Color'].default_value=rgb(c);b.inputs['Emission Color'].default_value=rgb(c);b.inputs['Emission Strength'].default_value=s;return m
    return f
def suede():
    m,t,b=nt('suede');v=geo(t);n=N(t,'ShaderNodeTexNoise',i_Scale=9,i_Detail=9,i_Roughness=.7);t.links.new(v,n.inputs['Vector']);t.links.new(ramp(t,n.outputs[0],[(.3,(78,62,54)),(.52,(100,82,72)),(.72,(122,102,90))]),b.inputs['Base Color']);b.inputs['Roughness'].default_value=.8;b.inputs['Sheen Weight'].default_value=.6;bump(t,b,n.outputs[0],.15);return m
def wicker():
    m,t,b=nt('wicker');b.inputs['Base Color'].default_value=rgb((48,46,48));b.inputs['Roughness'].default_value=.5;v=coord(t,(1,1,1));w=N(t,'ShaderNodeTexBrick',i_Scale=38);t.links.new(v,w.inputs['Vector']);bump(t,b,w.outputs['Fac'],.8,.01);return m
def leafm(c,c2):
    def f():
        m,t,b=nt('leafm');g_=N(t,'ShaderNodeNewGeometry');col=ramp(t,g_.outputs['Random Per Island'],[(.0,c),(.6,c2),(1,tuple(min(255,int(v*1.25)) for v in c2))]);t.links.new(col,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6;b.inputs['Specular IOR Level'].default_value=.18
        o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');tr=N(t,'ShaderNodeBsdfTranslucent');t.links.new(col,tr.inputs[0]);x=N(t,'ShaderNodeMixShader');x.inputs[0].default_value=.4;t.links.new(b.outputs[0],x.inputs[1]);t.links.new(tr.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);return m
    return f
MAKE=dict(walnut=wood((92,48,36),(48,24,18),.3),leafa=leafm((34,58,26),(74,104,44)),leafb=leafm((40,66,30),(96,124,52)),leafc=leafm((28,50,28),(62,92,46)),under=plain((26,38,20),.95),curt=cloth((92,102,118),.85,.2),floor=floor,wall=wall,conc=conc,suede=suede,glass=glass,wicker=wicker,net=net(.16),netd=net(.4),
 bed=wood((104,58,40),(52,26,18),.34),teak=wood((186,104,42),(122,58,20),.28),teakz=wood((186,104,42),(122,58,20),.28,2),dark=wood((84,46,32),(38,20,14),.32),darkz=wood((84,46,32),(38,20,14),.32,2),frame=wood((142,72,42),(84,38,22),.33,2),framex=wood((142,72,42),(84,38,22),.33,0),
 plank2=wood((172,98,48),(112,54,24),.42,1),plank=wood((172,98,48),(112,54,24),.42,0),rafter=wood((96,52,30),(54,28,16),.45,1),
 sheet=cloth((240,240,240),.8,.25),pillow=cloth((243,243,243),.8,.3),cur_blue=cloth((74,84,104),.85,.3,.22),cur_teal=cloth((62,92,98),.85,.3,.22),cur_pat=tex('cur_pat','png',.85,.25),blind=cloth((190,136,62),.6,.1,.35),
 thr_orange=tex('thr_orange'),thr_green=tex('thr_green'),thr_turq=tex('thr_turq'),thr_mag=tex('thr_mag'),cu_red=tex('cu_red'),cu_rust=tex('cu_rust'),cu_blue=tex('cu_blue'),cu_dark=tex('cu_dark'),cu_lat=tex('cu_lat'),cu_sq=tex('cu_sq'),cane=tex('cane','png',.6),cu_teal=cloth((34,132,122)),cu_yel=cloth((232,160,28)),cu_org=cloth((232,98,40)),
 white=plain((236,236,234),.4),black=plain((22,22,24),.42),iron=plain((26,28,30),.45,.6),steel=plain((190,192,196),.2,1),ac=plain((226,228,228),.35),mirror=plain((235,240,240),.02,1),rug=cloth((176,160,136),.95,.2),screen=plain((10,10,12),.12),leaf=cloth((52,92,44),.45,0,.3),water=plain((214,228,230),.08),post=plain((232,232,228),.7),lamp=emit((255,214,160),2.5),lampoff=plain((244,240,232),.4),tray=wood((132,78,44),(86,46,24),.45),paper=plain((210,214,212),.7),picture=plain((58,92,96),.5))
# ---------- geometry ----------
def add(name,me,mt,smooth=False):
    me.materials.append(mat(mt));o=bpy.data.objects.new(name,me);_c.objects.link(o)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
_j=0
def box(x0,x1,y0,y1,z0,z1,mt,bev=.006,seg=2,rot=None):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);c=Vector(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));s=(abs(x1-x0),abs(y1-y0),abs(z1-z0))
    if mt in('frame','framex'):   # crossing frame pieces must never share a face, or the renderer shows black there
        global _j;_j=(_j+1)%11;s=tuple(v-.0006*_j-.0002 for v in s)
    bmesh.ops.scale(b,vec=s,verts=b.verts)
    if bev and min(s)>bev*2.2:bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.5)
    me=bpy.data.meshes.new('b');b.to_mesh(me);b.free();o=add('box',me,mt,bev>.012);o.location=c
    if rot:o.rotation_euler=rot
    return o
def beam(a,b_,w,h,mt,bev=.004):
    a,b_=Vector(a),Vector(b_);d=b_-a;L=d.length;o=box(-L/2,L/2,-w/2,w/2,-h/2,h/2,mt,bev);q=d.to_track_quat('X','Z');o.rotation_mode='QUATERNION';o.rotation_quaternion=q;o.location=(a+b_)/2;return o
def lathe(x,y,z,prof,mt,seg=20,square=False):
    b=bmesh.new();rs=[]
    for r,h in prof:rs.append([b.verts.new((x+r*cos(2*pi*(i+.5)/seg)*(1.414 if square else 1),y+r*sin(2*pi*(i+.5)/seg)*(1.414 if square else 1),z+h)) for i in range(seg)])
    for p,q in zip(rs,rs[1:]):
        for i in range(seg):b.faces.new((p[i],p[(i+1)%seg],q[(i+1)%seg],q[i]))
    b.faces.new(rs[0][::-1]);b.faces.new(rs[-1]);me=bpy.data.meshes.new('l');b.to_mesh(me);b.free();return add('lathe',me,mt,not square)
def surf(f,nu,nv,mt,closed=False,uv=None):
    b=bmesh.new();L=b.loops.layers.uv.new();V=[[b.verts.new(f(i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)]
    for j in range(nv):
        for i in range(nu):
            fa=b.faces.new((V[j][i],V[j][i+1],V[j+1][i+1],V[j+1][i]))
            for l,(p,q) in zip(fa.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))):
                u=(p/nu,q/nv);l[L].uv=uv(*u) if uv else u
    me=bpy.data.meshes.new('s');b.to_mesh(me);b.free();return add('surf',me,mt,True)
def ss(a,b,x):x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)
def pillow(c,w,h,t,mt,rot=(0,0,0),seed=0):
    objs=[]
    for s in(1,-1):
        def f(u,v):
            x,y=u*2-1,v*2-1;e=max(0,(1-abs(x)**2.6)*(1-abs(y)**2.6));k=1-.07*(1-abs(x)**2)*abs(y)**3-.07*(1-abs(y)**2)*abs(x)**3
            n=noise.noise(Vector((x*2.2+seed*3.1,y*2.2,seed*1.7+s)))*.012*e**.5
            return (x*w/2*(1-.07*(1-abs(y)**2.)),y*h/2*(1-.07*(1-abs(x)**2.)),s*(t/2*e**.42+n))
        o=surf(f,30,30,mt);o.location=c;o.rotation_euler=rot;objs.append(o)
    return objs
def drape(p0,p1,z0,z1,mt,folds=9,amp=.045,nrm=(0,1),tie=None,n=None,seed=0,puddle=0,ruf=0):
    """hanging cloth from p0 to p1 (xy). tie=(side,z,width): gathered to one side at height z like a held-back drape."""
    p0,p1=Vector(p0),Vector(p1);L=(p1-p0).length;nx=Vector(nrm);n=n or max(24,int(folds*10))
    def f(u,v):
        z=z1+(z0-z1)*v;a=amp*(.35+.65*ss(0,.25,v));uu=u
        if tie:
            side,tz,tw=tie;tv=(z1-tz)/(z1-z0);k=ss(0,1,min(1,v/tv))**.8 if v<tv else 1-.35*ss(tv,1,v);wd=1+(tw/L-1)*k
            uu=u*wd if side==0 else 1-(1-u)*wd;a=amp*(1+.7*k)*(1-.5*math.exp(-((v-tv)/.05)**2))
        ph=u*folds*2*pi+seed;ph+=1.9*noise.noise(Vector((u*3.1,seed,v*.5)))*2;a*=.55+.9*abs(noise.noise(Vector((u*4.3+9,seed,v*.8))));p=p0.lerp(p1,uu)+nx*(a*sin(ph+.5*sin(v*3+seed))+a*.35*sin(ph*2.3+seed*2)*ss(.1,.9,v))
        if ruf:p+=nx*ruf*sin(ph*2.6+1)*v
        if puddle and v>.93:p+=nx*puddle*(v-.93)/.07
        return (p.x,p.y,z+(.012*sin(ph*1.3) if v>.98 else 0))
    return surf(f,n,28 if tie else 18,mt,uv=lambda u,v:(u*2,1-v))
# ---------- room parts ----------
def wallx(y,x0,x1,z1,holes,th=.22,mt='wall',top=None):
    """wall along x at y (room side y), holes=[(x0,x1,z0,z1)]"""
    xs=sorted({x0,x1,*[h[0] for h in holes],*[h[1] for h in holes]})
    for a,b in zip(xs,xs[1:]):
        h=[k for k in holes if k[0]<=a and k[1]>=b]
        if not h:box(a,b,y,y+th,0,z1,mt,0)
        else:
            _,_,zz0,zz1=h[0]
            if zz0>0:box(a,b,y,y+th,0,zz0,mt,0)
            box(a,b,y,y+th,zz1,z1,mt,0)
def door_unit(x0,x1,y,z1,leaves=2,panel=False,open_=0,z0=0):
    """timber glazed doors with a top light. y = inside face of wall"""
    f=.075;d0,d1=y+.03,y+.15;tz=z1-.42
    box(x0,x0+f,d0,d1,z0,z1,'frame');box(x1-f,x1,d0,d1,z0,z1,'frame');box(x0,x1,d0,d1,z1-f,z1,'framex');box(x0,x1,d0,d1,tz,tz+f*.9,'framex')
    w=(x1-x0-2*f)/leaves
    for i in range(leaves):
        a=x0+f+i*w;b=a+w
        if i:box(a-.02,a+.02,d0,d1,tz,z1,'frame')
        box(a,b,y+.085,y+.09,tz+.05,z1-f,'glass',0)
        s=.085;P=[];e0,e1=y+.055,y+.1
        P+=[box(a-.004,a+s,e0,e1,z0+.002,tz+.01,'frame'),box(b-s,b+.004,e0,e1,z0+.002,tz+.01,'frame'),box(a+s,b-s,e0,e1,tz-s,tz+.01,'framex'),box(a+s,b-s,e0,e1,z0+.002,z0+.16,'framex'),box(a+s,b-s,e0,e1,.86,.95,'framex')]
        P.append(box(a+s,b-s,y+.074,y+.079,.95,tz-s,'glass',0))
        if panel:P.append(box(a+s,b-s,y+.068,y+.088,.16,.86,'frame',.004))
        else:P.append(box(a+s,b-s,y+.074,y+.079,.16,.86,'glass',0))
        P.append(box(b-s+.03,b-s+.05,y+.02,y+.056,.98,1.2,'steel',.006))
        if open_ and i==leaves-1:
            for o in P:
                h=Vector((b,y+.1,0));o.rotation_euler=(0,0,-open_);c=o.location-h;o.location=h+Vector((c.x*cos(-open_)-c.y*sin(-open_),c.x*sin(-open_)+c.y*cos(-open_),c.z))
def skirting(W,D,gaps=()):
    h=.1;t=.012
    box(0,t,0,D,0,h,'conc',0);box(W-t,W,0,D,0,h,'conc',0);box(0,W,0,t,0,h,'conc',0)
    xs=[0]+[v for a,b in sorted(gaps) for v in(a,b)]+[W]
    for a,b in zip(xs[::2],xs[1::2]):box(a,b,D-t,D,0,h,'conc',0)
def curtain(x0,x1,D,z,mt,side,seed=0,tied=True):
    drape((x0,D-.14),(x1,D-.14),.03,z,mt,folds=max(4,int((x1-x0)*11)),amp=.035,nrm=(0,1),tie=(side,1.0,.2) if tied else None,seed=seed)
def rod(x0,x1,D,z):
    beam((x0,D-.14,z),(x1,D-.14,z),.03,.03,'darkz',.012)
    for x in(x0,x1):lathe(x,D-.14,z-.035,[(.012,0),(.035,.02),(.035,.05),(.012,.07)],'dark',12)
def bed(yc,w,cu,thr,netting=True,L=2.06,x0=.05,H=2.12,cu2=None,open_side=-1):
    y0,y1=yc-w/2,yc+w/2;p=.085
    for x in(x0+p/2,x0+L-p/2):
        for y in(y0+p/2,y1-p/2):lathe(x,y,0,[(.034,0),(.042,.06),(.046,.3),(.046,.95),(.036,1.02),(.05,1.06),(.033,1.12),(.028,1.7),(.026,H)],'darkz' if 0 else 'bed',4,True)
    # head, foot, rails
    for x,h in((x0+p/2,1.12),(x0+L-p/2,.92)):
        box(x-.02,x+.02,y0+p,y1-p,h-.12,h,'bed');box(x-.02,x+.02,y0+p,y1-p,.2,.42,'bed');n=int((w-.2)/.13)
        for i in range(n):
            y=y0+p+(i+.5)*(w-2*p)/n;box(x-.011,x+.011,y-.028,y+.028,.42,h-.12,'bed',.003)
    for y in(y0+p/2,y1-p/2):box(x0+p,x0+L-p,y-.018,y+.018,.2,.44,'bed')
    # canopy
    for y in(y0+p/2,y1-p/2):box(x0,x0+L,y-.022,y+.022,H-.02,H+.04,'bed')
    for i in range(6):
        x=x0+.03+(L-.06)*i/5;box(x-.018,x+.018,y0,y1,H,H+.035,'bed')
    # mattress and tucked sheet
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(L-.2,w-.13,.27),verts=b.verts);bmesh.ops.bevel(b,geom=b.edges[:],offset=.055,segments=5,affect='EDGES',profile=.55);bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4])
    bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>.3],cuts=28,use_grid_fill=True)
    for v in b.verts:v.co.z+=.007*noise.noise(Vector((v.co.x*3,v.co.y*3+yc,0)))+.003*noise.noise(Vector((v.co.x*11,v.co.y*4+yc,2)))
    me=bpy.data.meshes.new('m');b.to_mesh(me);b.free();o=add('mat',me,'sheet',True);o.location=(x0+L/2,yc,.51);top=.65
    # throw across the foot
    hw=(w-.13)/2+.008
    def th(u,v):
        s=(v*2-1)*(hw+.3);x=x0+L-.72+u*.5+.01*sin(v*9);a=abs(s);sg=1 if s>0 else -1;r=.05
        if a<hw-r:q=(x,yc+s,top+.012+.004*sin(u*14+v*5))
        elif a<hw-r+r*pi/2:t=(a-hw+r)/r;q=(x,yc+sg*(hw-r+r*sin(t)),top+.012-r+r*cos(t))
        else:q=(x,yc+sg*(hw+.004*sin(u*17)),top+.012-r-(a-hw+r-r*pi/2))
        return q
    surf(th,20,70,thr,uv=lambda u,v:(u,v*3))
    # pillows then cushions
    k=2 if w>1.3 else 1
    for i in range(k):
        y=yc+(i-(k-1)/2)*w*.44
        pillow((x0+.27,y,top+.2),.46,w*.42 if k>1 else .7,.2,'pillow',(0,-1.02,.03*(i-.5)),i+yc)
        pillow((x0+.42,y+.01,top+.17),.44,w*.4 if k>1 else .66,.18,'pillow',(0,-.86,-.04*(i-.5)),i+3+yc)
        pillow((x0+.62,y-.02+.05*i,top+.18),.4,.4,.15,cu if i==0 else (cu2 or cu),(0,-.92,.2*(i-.5)+(.785 if cu.startswith('cu_y') else 0)),i+5+yc)
    if netting:
        o0,o1=y0-.02,y1+.02;xa,xb=x0-.01,x0+L+.02;Z=H+.055
        surf(lambda u,v:(xa+(xb-xa)*u,o0+(o1-o0)*v,Z-.015*sin(u*5*pi)**2*sin(v*pi)),20,16,'netd')
        for a,b_,nn in(((xa,o0),(xb,o0),(0,-1)),((xa,o1),(xb,o1),(0,1)),((xb,o0),(xb,o1),(1,0))):   # gathered valance
            drape(a,b_,Z-.24,Z,'netd',folds=int(11*(w if nn[0] else L)),amp=.012,nrm=nn,ruf=.014,seed=yc)
        # foot: full fall; sides: parted and held to the posts
        drape((xb,o0),(xb,o1),.1,Z-.01,'net',folds=int(w*6),amp=.04,nrm=(1,0),seed=yc*2,puddle=.05)
        for s,(yy,nn) in enumerate(((o0,(0,-1)),(o1,(0,1)))):
            m=(xa+xb)/2
            drape((xa,yy),(m,yy),.12,Z-.01,'net',folds=6,amp=.034,nrm=nn,tie=(0,.86,.2),seed=s+yc,puddle=.04)
            drape((m,yy),(xb,yy),.12,Z-.01,'net',folds=6,amp=.034,nrm=nn,tie=(1,.86,.22),seed=s+2+yc,puddle=.04)
def nightstand(x,y,mt='dark'):
    box(x,x+.42,y-.22,y+.22,.5,.53,mt);box(x,x+.4,y-.21,y-.19,.06,.5,mt);box(x,x+.4,y+.19,y+.21,.06,.5,mt);box(x,x+.4,y-.2,y+.2,.06,.09,mt);box(x,x+.4,y-.19,y+.19,.3,.32,mt);box(x+.385,x+.405,y-.18,y+.18,.33,.49,mt);box(x,x+.01,y-.2,y+.2,.06,.5,mt,0);lathe(x+.41,y,.405,[(.012,0),(.012,.012)],'steel',10)
def sconce(y,z=1.32,on=False,x=0):
    box(x,x+.02,y-.04,y+.04,z-.05,z+.05,'black',.004);box(x+.03,x+.12,y-.045,y+.045,z-.02,z+.1,'lamp' if on else 'lampoff',.02,3)
def fan(x,y,z,ceil):
    lathe(x,y,z,[(.02,-.07),(.09,-.06),(.11,0),(.09,.06),(.02,.08),(.014,.1),(.014,ceil-z-.07),(.055,ceil-z-.05),(.055,ceil-z-.001)],'white',24)
    for k in range(3):
        a=2.1*k+.4;o=box(.1,.66,-.06,.06,-.004,.004,'white',.003);o.location=(x+cos(a)*.38,y+sin(a)*.38,z);o.rotation_euler=(.18,0,a)
def ceil_light(x,y,z):box(x-.12,x+.12,y-.12,y+.12,z-.05,z-.001,'black',.004);box(x-.1,x+.1,y-.1,y+.1,z-.054,z-.05,'lampoff',0)
def acunit(y,z,x=0):
    box(x,x+.2,y-.42,y+.42,z,z+.27,'ac',.035,4);box(x+.05,x+.202,y-.38,y+.38,z+.02,z+.05,'black',.004);box(x+.196,x+.203,y-.4,y+.4,z+.1,z+.105,'black',0)
def plates(x,y,z,n=3,face=-1):
    for i in range(n):box(x,x+face*.012,y+i*.09,y+i*.09+.082,z,z+.075,'black',.003)
def desk(W,y0,y1,mt='teak',dep=.52):
    x0=W-dep;box(x0,W,y0,y1,.74,.79,mt,.006);box(x0+.02,W,y0,y0+.04,.05,.74,mt);box(x0+.02,W,y1-.04,y1,.05,.74,mt);m=y0+(y1-y0)*.62
    box(x0+.03,W,m,m+.03,.05,.74,mt);box(x0+.03,W,y1-.62,y1-.59,.05,.74,mt);box(x0+.02,W,y0,m,.12,.16,mt)
    for i in range(13):
        o=box(x0+.02,x0+.045,m+.06,y1-.65,.14+i*.043,.17+i*.043,mt,.003);o.rotation_euler=(0,.5,0)
def mirror(W,y0,y1,z0,z1,mt='teak'):
    t=.07;box(W-.03,W-.001,y0,y1,z0,z0+t,mt);box(W-.03,W-.001,y0,y1,z1-t,z1,mt);box(W-.03,W-.001,y0,y0+t,z0+t,z1-t,mt);box(W-.03,W-.001,y1-t,y1,z0+t,z1-t,mt);box(W-.016,W-.012,y0+t,y1-t,z0+t,z1-t,'mirror',0)
def traykit(x,y,z):
    box(x-.13,x+.13,y-.24,y+.24,z,z+.012,'tray',.002)
    for a,b in((-.13,-.118),(.118,.13)):box(x+a,x+b,y-.24,y+.24,z,z+.06,'tray',.002)
    for a,b in((-.24,-.228),(.228,.24)):box(x-.13,x+.13,y+a,y+b,z,z+.075,'tray',.002)
    for k in(-.13,-.02):lathe(x+.03,y+k,z+.012,[(.036,0),(.037,.02),(.037,.17),(.014,.215),(.014,.24)],'water',18);lathe(x+.03,y+k,z+.252,[(.016,0),(.016,.025)],'black',12)
    for k in(.08,.15):
        for j in(-.05,.04):lathe(x+j,y+k,z+.012,[(.026,0),(.03,.08)],'water',16)
def kettle(x,y,z):lathe(x,y,z,[(.075,0),(.078,.02),(.074,.03),(.07,.12),(.056,.19),(.05,.2),(.012,.215),(.014,.235)],'steel',28);box(x-.012,x+.012,y+.07,y+.12,z+.04,z+.2,'black',.008);lathe(x,y,z-.004,[(.085,0),(.085,.02)],'black',28)
def vase(x,y,z):
    lathe(x,y,z,[(.04,0),(.055,.05),(.045,.13),(.03,.17)],'white',20)
    for i in range(11):
        a=i*2.4;h=.18+.12*random.random();w=.022
        surf(lambda u,v,a=a,h=h:(x+cos(a)*(v*v*.16)+(-sin(a))*(u-.5)*w*2*sin(pi*min(1,v*.93+.07)),y+sin(a)*(v*v*.16)+cos(a)*(u-.5)*w*2*sin(pi*min(1,v*.93+.07)),z+.15+h*v-.1*v**3),3,10,'leaf')
def wardrobe(W,y0,y1,h=2.05,dep=.56,mt='teakz'):
    x0=W-dep;box(x0,W,y0,y1,.08,h,mt,.004);box(x0-.03,W,y0-.03,y1+.03,h,h+.06,mt,.012);box(x0-.015,W,y0-.015,y1+.015,0,.09,mt,.006);m=(y0+y1)/2
    for a,b in((y0+.02,m-.004),(m+.004,y1-.02)):
        s=.08;box(x0-.022,x0,a,a+s,.12,h-.03,mt,.004);box(x0-.022,x0,b-s,b,.12,h-.03,mt,.004)
        for z0,z1 in((.12,.22),(.98,1.08),(h-.13,h-.03)):box(x0-.022,x0,a+s,b-s,z0,z1,mt,.004)
        for z0,z1 in((.25,.95),(1.11,h-.16)):box(x0-.014,x0,a+s+.025,b-s-.025,z0,z1,mt,.01)
    for y in(m-.05,m+.05):lathe(x0-.05,y,1.03,[(.004,0),(.016,.01),(.016,.026),(.004,.036)],'teak',12)
def pdoor(x,y0,y1,face,h=2.08,mt='darkz'):
    """closed panelled room door on an x-wall; face = +1 looks to +x"""
    f=.07
    def b(a0,a1,z0,z1,d):box(x,x+face*d,a0,a1,z0,z1,mt,.004)
    b(y0-f,y0,0,h+f,.05);b(y1,y1+f,0,h+f,.05);b(y0,y1,h,h+f,.05);b(y0,y1,.005,h,.018);s=.11
    b(y0,y0+s,.005,h,.032);b(y1-s,y1,.005,h,.032)
    for z0,z1 in((.005,.2),(.92,1.06),(h-.12,h)):b(y0+s,y1-s,z0,z1,.032)
    for z0,z1 in((.24,.88),(1.1,h-.16)):b(y0+s+.03,y1-s-.03,z0,z1,.028)
    box(x+face*.03,x+face*.08,y1-.09,y1-.06,.96,.99,'steel',.006);box(x+face*.07,x+face*.085,y1-.2,y1-.06,.965,.985,'steel',.006)
def picture(x,y0,y1,z0,z1,face):
    box(x,x+face*.03,y0,y1,z0,z1,'black',.004);box(x+face*.03,x+face*.032,y0+.03,y1-.03,z0+.03,z1-.03,'paper',0);box(x+face*.032,x+face*.034,y0+.09,y1-.09,z0+.09,z1-.09,'picture',0)
def armchair(cx,cy,rot,mt='dark'):
    P=[];A=lambda *a,**k:P.append(box(*a,**k))
    w=.29
    for s in(-1,1):
        P.append(lathe(-.27+0,s*w,0,[(.02,0),(.026,.08),(.02,.12),(.03,.2),(.028,.36),(.02,.4),(.026,.48),(.022,.62)],mt,12))
        P.append(beam((.3,s*w,0),(.24,s*w,.4),.045,.045,mt));P.append(beam((.24,s*w,.4),(.42,s*w,1.02),.045,.035,mt))
        P.append(beam((-.34,s*w,.635),(.3,s*w,.6),.075,.028,mt,.01));A(-.27,.26,s*w-.018,s*w+.018,.33,.4,mt)
    for i in range(7):x=-.27+i*.085;A(x,x+.068,-w,w,.4-.012*i*.6,.422-.012*i*.6,mt,.004)
    for i in range(6):t=(i+.7)/6.4;P.append(box(.24+.18*t-.01,.24+.18*t+.01,-w,w,.4+.62*t-.032,.4+.62*t+.032,mt,.004,rot=(0,.28,0)))
    A(.405,.44,-w-.03,w+.03,.99,1.07,mt,.01)
    c,s=cos(rot),sin(rot)
    for o in P:
        me=o.data
        from mathutils import Matrix
        o.matrix_world=Matrix.Translation((cx,cy,0))@Matrix.Rotation(rot,4,'Z')@(o.matrix_basis.copy())
def sofa(x0,y0,y1,ch=1.5):
    """L sofa, back on the x0 wall, chaise at the y0 end"""
    d=.9;box(x0,x0+d,y0,y1,.06,.4,'suede',.03,4);box(x0+d-.05,x0+ch,y0+.2,y0+.98,.06,.4,'suede',.03,4);box(x0,x0+ch*.62,y0-.01,y0+.2,.05,.6,'suede',.04,4);box(x0,x0+d+.02,y1-.2,y1+.01,.05,.6,'suede',.04,4);box(x0-.01,x0+.2,y0+.01,y1-.01,.07,.72,'suede',.04,4)
    a=y0+.2;L=(y1-.2-a);n=3
    def cush(cx,cy,cz,sx,sy,sz,r=(0,0,0)):
        b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=12,use_grid_fill=True)
        for v in b.verts:
            x,y,z=[c*2 for c in v.co];q=(abs(x)**6+abs(y)**6+abs(z)**6)**(1/6) or 1;k=1/q if q>1 else 1;x*=k;y*=k;z*=k
            e=(1-x*x*.35)*(1-y*y*.35)*(1-z*z*.2);v.co=(x*sx/2*(.94+.08*e),y*sy/2*(.95+.06*e),z*sz/2*(.9+.16*e)+.004*noise.noise(Vector((x*2+cy,y*2,z))))
        me=bpy.data.meshes.new('c');b.to_mesh(me);b.free();o=add('cush',me,'suede',True);o.location=(cx,cy,cz);o.rotation_euler=r
    cush(x0+ch/2+.08,a+.39,.46,ch-.26,.8,.2)
    cush(x0+.56,a+.78+(L-.78)/2,.46,.72,L-.79,.2)
    for i in range(n):cush(x0+.32,a+(i+.5)*L/n,.72,.24,L/n-.02,.46,(0,-.2,0))
def ctable(x,y):
    box(x-.27,x+.27,y-.45,y+.45,.4,.44,'dark',.008);box(x-.2,x+.2,y-.38,y+.38,.441,.446,'glass',0)
    for a in(-.23,.23):
        for b in(-.4,.4):box(x+a-.03,x+a+.03,y+b-.03,y+b+.03,0,.4,'dark',.005)
def rug(x0,x1,y0,y1):box(x0,x1,y0,y1,0,.012,'rug',.004)
def tv(W,y,z):box(W-.1,W-.06,y-.42,y+.42,z,z+.5,'screen',.006,rot=(0,0,.12))
def wtable(x,y):
    box(x-.3,x+.3,y-.4,y+.4,.72,.755,'dark',.006);box(x-.26,x+.26,y-.36,y+.36,.65,.72,'dark',.003)
    for a in(-.26,.26):
        for b in(-.36,.36):box(x+a-.022,x+a+.022,y+b-.022,y+b+.022,0,.72,'dark',.004)
def wickerchair(x,y,rot=0):
    def f(u,v):
        a=pi*.15+u*pi*1.7+rot;h=.34+.42*v*(.55+.45*cos((u-.5)*pi*1.2)**2);r=.3+.05*v;return (x+cos(a)*r,y+sin(a)*r,h if v>0 else .02)
    surf(f,40,8,'wicker');lathe(x,y,.02,[(.28,0),(.29,.33),(.27,.38)],'wicker',28)
def balcony(W,D,dep=1.75,roof=True,z=2.95):
    a=D+.22;box(-3,W+3,a,a+dep,-.16,-.02,'conc',0);e=a+dep-.1
    for i in range(6):
        x=-2.4+i*2.0;box(x-.1,x+.1,e-.1,e+.1,-.1,1.02,'post',.012);lathe(x,e,1.02,[(.1,0),(.02,.07)],'post',4,True)
    box(-3,W+3,e-.02,e+.02,.94,.98,'iron',.004);box(-3,W+3,e-.012,e+.012,.1,.125,'iron',.002)
    for i in range(int((W+6)/.115)):x=-3+i*.115;box(x-.006,x+.006,e-.006,e+.006,.12,.94,'iron',0)
    if roof:box(-3,W+3,a,a+dep*.95,z+.05,z+.2,'wall',0)
    else:
        for i in range(12):x=-2.8+i*.9;beam((x,a,z+.02),(x,a+dep+.5,z-.55),.06,.12,'rafter')
        o=beam((W/2,a,z+.1),(W/2,a+dep+.5,z-.47),W+6,.02,'plank')
def backdrop(img,W,D,z0,h,arc=3.05,R=34,gain=1.7,uoff=0):
    m,t,b=nt('bd');t.nodes.remove(b);o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');i=N(t,'ShaderNodeTexImage');i.image=bpy.data.images.load(T+img+'.jpg');i.extension='EXTEND';u=N(t,'ShaderNodeTexCoord');t.links.new(u.outputs['UV'],i.inputs[0]);e=N(t,'ShaderNodeEmission');e.inputs[1].default_value=gain;t.links.new(i.outputs[0],e.inputs[0]);t.links.new(e.outputs[0],o.inputs[0]);m.cycles.emission_sampling='NONE';M['bd']=m;global BD;BD=e
    ob=surf(lambda u,v:(W/2+R*sin((u-.5)*arc),D-6+R*cos((u-.5)*arc),z0+h*v),60,2,'bd',uv=lambda u,v:(u+uoff,v));ob.visible_shadow=False;ob.visible_diffuse=False;return ob
def rtable(x,y):
    lathe(x,y,0,[(.02,0),(.17,.0),(.17,.02),(.03,.04),(.025,.46),(.25,.47),(.26,.485),(.26,.5),(.02,.505)],'dark',32)
    for q in(-.09,.1):lathe(x+q,y+q*.4,.505,[(.055,0),(.06,.008),(.02,.01)],'pillow',20);lathe(x+q,y+q*.4,.513,[(.022,0),(.034,.02),(.038,.06),(.035,.06),(.03,.02),(.0,.012)],'pillow',20)
def canopy(W,D):
    '''tree tops just below the balcony, so looking down shows garden and not the edge of the photo'''
    rnd=random.Random(3);src=[]
    for s in range(5):
        b=bmesh.new();blobs=[(rnd.uniform(-1.5,1.5),rnd.uniform(-1.5,1.5),rnd.uniform(-.5,.9),rnd.uniform(.8,1.35)) for _ in range(9)]
        for i in range(5200):
            cx,cy,cz,R=blobs[i%9];a=rnd.uniform(0,2*pi);u=rnd.uniform(-.55,1);h=(1-u*u)**.5;q=R*rnd.uniform(.72,1.05);p=Vector((cx+cos(a)*h*q,cy+sin(a)*h*q,cz+u*q*.8));n=Vector((cos(a)*h,sin(a)*h,u+.5)).normalized();n=(n+Vector((rnd.gauss(0,.45),rnd.gauss(0,.45),rnd.gauss(0,.45)))).normalized()
            t=n.cross(Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1)))).normalized();w=n.cross(t);l=rnd.uniform(.07,.13);e=l*.34
            v=[b.verts.new(p-t*l),b.verts.new(p+w*e-t*l*.1-n*.008),b.verts.new(p+t*l-n*.02),b.verts.new(p-w*e-t*l*.1-n*.008)];b.faces.new(v)
        me=bpy.data.meshes.new('can');b.to_mesh(me);b.free();me.materials.append(mat(('leafa','leafb','leafc')[s%3]));src.append(me)
    y0=D+3.6;x=-26
    for i in range(230):
        d=rnd.random()**.75*24;a=rnd.uniform(-1.42,1.42);px=W/2+sin(a)*(3+d);py=y0+cos(a)*d
        if py<y0:continue
        o=bpy.data.objects.new('can',src[rnd.randrange(5)]);_c.objects.link(o);r_=math.hypot(px-W/2,py-D);o.location=(px,py,-6.3-.12*r_+rnd.uniform(-1.2,1.0));o.rotation_euler=(rnd.uniform(-.2,.2),rnd.uniform(-.2,.2),rnd.uniform(0,6.28));o.scale=[rnd.uniform(.95,1.75)]*3
    box(-34,W+34,D+1.9,D+34,-9.6,-9.4,'under',0)
def light(x0,x1,z0,z1,y,power,col=(.97,.975,1),along='x'):
    l=bpy.data.lights.new('sky','AREA');l.shape='RECTANGLE';l.size=abs(x1-x0);l.size_y=z1-z0;l.energy=power*abs(x1-x0)*(z1-z0);l.color=col;l.spread=math.radians(165);o=bpy.data.objects.new('sky',l);_c.objects.link(o)
    if along=='x':o.location=((x0+x1)/2,y,(z0+z1)/2);o.rotation_euler=(-pi/2+.18,0,0)
    else:o.location=(y,(x0+x1)/2,(z0+z1)/2);o.rotation_euler=(0,-pi/2+.18,0)
    o.visible_camera=False;return o
def sun(az,el,strength,ang=1.2,col=(1,.93,.82)):
    l=bpy.data.lights.new('sun','SUN');l.energy=strength;l.angle=math.radians(ang);l.color=col;o=bpy.data.objects.new('sun',l);_c.objects.link(o);d=Vector((cos(el)*sin(az),-cos(el)*cos(az),-sin(el)));o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('-Z','Y')
def world(c=(.86,.9,1),s=1.1):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=s

from mathutils import Matrix
def mirror_y(y,x0,x1,z0,z1,mt='dark'):   # mirror on a wall that faces +y
    t=.07;a,b=y+.001,y+.03
    for p in((x0,x1,z0,z0+t),(x0,x1,z1-t,z1)):box(p[0],p[1],a,b,p[2],p[3],mt)
    for p in((x0,x0+t),(x1-t,x1)):box(*p,a,b,z0+t,z1-t,mt)
    box(x0+t,x1-t,y+.012,y+.016,z0+t,z1-t,'mirror',0)
def stool(x,y):
    box(x-.24,x+.24,y-.2,y+.2,.38,.42,'teak',.008);box(x-.2,x+.2,y-.16,y+.16,.3,.38,'teak',.004)
    for a in(-.19,.19):
        for b in(-.15,.15):box(x+a-.02,x+a+.02,y+b-.02,y+b+.02,0,.38,'teak',.004)
def place(P,cx,cy,rot):
    for o in P:o.matrix_world=Matrix.Translation((cx,cy,0))@Matrix.Rotation(rot,4,'Z')@(o.matrix_basis.copy())
def dchair(cx,cy,rot,mt='dark',arms=False):   # plain ladder-back dining chair, faces -x at rot 0
    P=[];w=.21
    for s in(-1,1):
        P.append(beam((-.2,s*w,0),(-.2,s*w,.44 if not arms else .66),.036,.036,mt));P.append(beam((.2,s*w,0),(.19,s*w,.45),.036,.036,mt));P.append(beam((.19,s*w,.44),(.27,s*w,.95),.036,.032,mt));P.append(box(-.2,.2,s*w-.012,s*w+.012,.36,.42,mt))
        if arms:P.append(beam((-.24,s*w,.66),(.24,s*w,.66),.055,.026,mt,.008))
    P.append(box(-.23,.22,-w-.02,w+.02,.43,.46,mt,.008))
    for i in range(5):t=.16+i*.19;P.append(box(.19+.08*t-.009,.19+.08*t+.009,-w,w,.45+.5*t-.025,.45+.5*t+.03,mt,.004,rot=(0,.155,0)))
    place(P,cx,cy,rot)
def rocker(cx,cy,rot,mt='dark'):   # old cane rocking chair
    P=[];w=.27
    for s in(-1,1):
        pts=[(-.52+i*.13,s*w,.02+.34*((-.52+i*.13)/1.05)**2) for i in range(9)]
        for a,b_ in zip(pts,pts[1:]):P.append(beam(a,b_,.04,.045,mt,.008))
        P.append(lathe(-.26,s*w,.03,[(.022,0),(.028,.1),(.02,.14),(.03,.22),(.024,.36),(.03,.44),(.02,.6)],mt,12));P.append(beam((.24,s*w,.05),(.22,s*w,.42),.045,.045,mt));P.append(beam((.2,s*w,.38),(.5,s*w,1.12),.045,.04,mt));P.append(beam((-.36,s*w,.645),(.32,s*w,.62),.07,.03,mt,.01));P.append(box(-.28,.24,s*w-.018,s*w+.018,.35,.42,mt))
    for x in(-.28,.24):P.append(box(x-.02,x+.02,-w,w,.35,.42,mt))
    P.append(surf(lambda u,v:(-.27+.5*u,(-w+.02)+(2*w-.04)*v,.415-.02*sin(pi*u)*sin(pi*v)),8,8,'cane',uv=lambda u,v:(u*2,v*2)))
    P.append(surf(lambda u,v:(.225+.275*u+.02*sin(pi*v),(-w+.03)+(2*w-.06)*v,.45+.63*u),8,8,'cane',uv=lambda u,v:(u*2.4,v*2)))
    for t in(.06,.55,1.0):P.append(box(.2+.3*t-.014,.2+.3*t+.014,-w,w,.4+.72*t-.03,.4+.72*t+.03,mt,.008,rot=(0,.385,0)))
    place(P,cx,cy,rot)
def vent(x,y,z):   # dark louvred vent high on the head wall
    box(x,x+.02,y-.17,y+.17,z,z+.2,'black',.004)
    for i in range(6):box(x+.02,x+.028,y-.15,y+.15,z+.025+i*.028,z+.038+i*.028,'iron',0)
