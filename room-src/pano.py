import sys,os,math,time,struct
sys.path.insert(0,'/home/claude/rm')
import bpy,go
from mathutils import Vector
JOBS=[(n,k) for n in ('peak','peakfamily','foresttriple','forestdouble','foresttwin') for k in (0,1,2)]
F=dict(f=(0,0),r=(90,0),b=(180,0),l=(270,0),u=(0,90),d=(0,-90));OUT=os.environ.get('OUT','/home/claude/rm/pano')+'/';os.makedirs(OUT,exist_ok=True)
SPP=int(sys.argv[1]) if len(sys.argv)>1 else 26;SIDE=int(sys.argv[2]) if len(sys.argv)>2 else 1152
only=sys.argv[3] if len(sys.argv)>3 else None
last=None
for name,k in JOBS:
    if only and only!=name+str(k):continue
    if os.path.exists(f'{OUT}{name}{k}.ok'):continue
    if last!=name:r=go.build(name);s=go.setup(SPP);last=name
    go.look(k);t=time.time();loc=Vector(r['cams'][k]);dg=bpy.context.evaluated_depsgraph_get();D=[]
    for f,(y,p) in F.items():
        o=go.cam(loc,y,p,2*math.degrees(math.atan(1.08)));n=int(1.08*(640 if (f=='b' and k==0) else 896 if f in 'ud' else SIDE));s.render.resolution_x=s.render.resolution_y=n;s.render.image_settings.file_format='PNG';s.render.filepath=f'{OUT}{name}{k}_{f}.png';os.path.exists(s.render.filepath) or bpy.ops.render.render(write_still=True)
    open(f'{OUT}{name}{k}.ok','w').write('1');print(name,k,round(time.time()-t),flush=True)
