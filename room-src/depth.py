import sys,os,struct,time
sys.path.insert(0,'/home/claude/rm')
import bpy,go,kit
from jobs import JOBS
from mathutils import Vector
F=dict(f=(0,0),r=(90,0),b=(180,0),l=(270,0),u=(0,90),d=(0,-90));O='/home/claude/rm/depth2/';os.makedirs(O,exist_ok=True);last=None;import json;CAMS=json.load(open('/home/claude/rm/cams.json'));G=129;H=(G-1)/2
for name,k in JOBS:
    if last!=name:r=go.build(name);s=bpy.context.scene;last=name
    t=time.time();loc=Vector(r['cams'][k]);CAMS[name]=dict(cams=[[round(v,3) for v in c] for c in r['cams']],yaw=r['yaw']);D=[]
    if os.path.exists(f'{O}{name}{k}.bin'):continue
    for f,(y,p) in F.items():
        o=go.cam(loc,y,p,90);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();m=o.matrix_world.to_3x3()
        for j in range(G):
            for i in range(G):
                d=(m@Vector((i/H-1,1-j/H,-1))).normalized();q=loc.copy();tot=0
                for _ in range(16):
                    h,p2,nr,idx,ob,_m=s.ray_cast(dg,q,d)
                    if not h:tot=40;break
                    tot+=(p2-q).length+.002;q=p2+d*.002
                    mt=ob.data.materials[0] if ob.data.materials else None
                    if mt and (mt.name.split('.')[0] in('net','glass') or (k==2 and mt==kit.M.get('iron'))):continue
                    if k==2 and mt and mt.name.startswith('leafm'):tot=min(40,8/max(.05,-d.z))
                    break
                D.append(max(.2,min(40,tot)))
    open(f'{O}{name}{k}.bin','wb').write(struct.pack(f'<{len(D)}H',*[int(65535*.2/x) for x in D]));print(name,k,round(time.time()-t,1),flush=True)

import json;json.dump(CAMS,open('/home/claude/rm/cams.json','w'))
