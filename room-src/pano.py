import sys,os,math,time,struct
sys.path.insert(0,'/home/claude/rm')
import bpy,go
from mathutils import Vector
JOBS=[('peak',0),('peak',2),('peakfamily',0),('peakfamily',2),('foresttriple',0),('foresttriple',2),('forestdouble',0),('forestdouble',2),('foresttwin',0),('foresttwin',2)]
F=dict(f=(0,0),r=(90,0),b=(180,0),l=(270,0),u=(0,90),d=(0,-90));OUT=os.environ.get('OUT','/home/claude/rm/pano')+'/';os.makedirs(OUT,exist_ok=True)
SPP=int(sys.argv[1]) if len(sys.argv)>1 else 26;SIDE=int(sys.argv[2]) if len(sys.argv)>2 else 1152
only=sys.argv[3] if len(sys.argv)>3 else None
last=None
for name,k in JOBS:
    if only and only!=name+str(k):continue
    if os.path.exists(f'{OUT}{name}{k}.bin'):continue
    if last!=name:r=go.build(name);s=go.setup(SPP);last=name
    t=time.time();loc=Vector(r['cams'][k]);dg=bpy.context.evaluated_depsgraph_get();D=[]
    for f,(y,p) in F.items():
        o=go.cam(loc,y,p,90);n=SIDE if f in 'frl' or (f=='b' and k==2) else SIDE//2;s.render.resolution_x=s.render.resolution_y=n;s.render.image_settings.file_format='PNG';s.render.filepath=f'{OUT}{name}{k}_{f}.png';os.path.exists(s.render.filepath) or bpy.ops.render.render(write_still=True)
        bpy.context.view_layer.update();m=o.matrix_world.to_3x3()
        for j in range(65):
            for i in range(65):
                d=(m@Vector((i/32-1,1-j/32,-1))).normalized();q=loc.copy();tot=0
                for _ in range(24):
                    h,p2,nr,idx,ob,_m=s.ray_cast(dg,q,d)
                    if not h:tot=40;break
                    tot+=(p2-q).length+.002;q=p2+d*.002
                    if ob.data.materials and ob.data.materials[0].name.split('.')[0] in('net','glass'):continue
                    break
                D.append(max(.2,min(40,tot)))
    open(f'{OUT}{name}{k}.bin','wb').write(struct.pack(f'<{len(D)}H',*[int(65535*.2/x) for x in D]));print(name,k,round(time.time()-t),flush=True)
