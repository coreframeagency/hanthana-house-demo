import sys,time,math
sys.path.insert(0,'/home/claude/rm')
import bpy,kit,rooms
from mathutils import Vector
def setup(spp):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.09;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_prefilter='FAST'
    c.max_bounces=7;c.diffuse_bounces=4;c.glossy_bounces=3;c.transmission_bounces=4;c.transparent_max_bounces=20;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False;c.blur_glossy=1;c.use_light_tree=True
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=EXP;s.render.threads_mode='AUTO';s.render.use_persistent_data=True;return s
EXP=.3
def build(name):
    kit.reset();r=rooms.ROOMS[name]();kit.sun(SUN[name][0],SUN[name][1],SUN[name][2]);return r
SUN=dict(peaktwo=(.5,.55,32),deluxe=(-.35,.55,36),superior6=(.4,.45,42),superior8=(.45,.55,40),peak=(.5,.6,30),peakfamily=(-.4,.58,36),foresttriple=(.45,.6,42),forestdouble=(.4,.45,42),foresttwin=(.5,.58,42))
def look(k):
    out=k==2;bpy.context.scene.view_settings.exposure=-.72 if out else EXP;kit.BD.inputs[1].default_value=2.25 if out else 1.35
def cam(loc,yaw,pitch=0,fov=78,pano=False):
    d=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',d);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(math.pi/2+math.radians(pitch),0,-math.radians(yaw));d.clip_start=.03;d.clip_end=300
    if pano:d.type='PANO';d.panorama_type='EQUIRECTANGULAR'
    else:d.angle=math.radians(fov)
    bpy.context.scene.camera=o;return o
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    name=a[0];k=int(a[1]);w=int(a[2]);spp=int(a[3]);t=time.time();r=build(name);s=setup(spp);print('built',round(time.time()-t,1),len(bpy.data.objects))
    look(k);cam(r['cams'][k],r['yaw'][k],-6);s.render.resolution_x=w;s.render.resolution_y=int(w*.66);s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=90;s.render.filepath=f'/tmp/rt_{name}_{k}.jpg';bpy.ops.render.render(write_still=True);print('done',round(time.time()-t,1))
