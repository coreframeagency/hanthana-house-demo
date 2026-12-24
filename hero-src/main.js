import * as T from 'three';
import {U,SUN,SUNC,SKY,clamp,lerp,ss} from './util.js';
import {atlas} from './foliage.js';
import {property,POOL} from './house.js';
import {land} from './land.js';
import {Post} from './post.js';
/* camera: starts at the top verandah, pulls back over the pool, then up and out over the forest */
const KEY=[ // pos, look
 [[2.5,8.95,12.7],[3.05,8.45,3]],[[.7,9.3,15.4],[3.7,8.3,4]],[[-5,11,20],[5.6,7.6,5]],[[-14.5,14,26.5],[5.4,6.8,3]],[[-25,17,33],[4.6,7.6,0]],[[-36.5,20,42],[4,9.6,-5]]];
const P=new T.CatmullRomCurve3(KEY.map(k=>new T.Vector3(...k[0])),false,'centripetal'),L=new T.CatmullRomCurve3(KEY.map(k=>new T.Vector3(...k[1])),false,'centripetal');
const TIERS={hi:{ter:260,msaa:4,ao:12,march:28,volDiv:2,shadow:4096,atlas:512,s0:5.2,s1:7.2,s2:9.5,s3:14,r0:62,r1:175,wall:46,under:420,grass:15000,bar:1,tile:1,dpr:1.75,cube:512},
 mid:{ter:200,msaa:2,ao:6,march:12,volDiv:3,shadow:3072,atlas:512,s0:5.8,s1:8.2,s2:11,s3:16.5,r0:46,r1:140,wall:40,under:300,grass:6000,bar:1,tile:1.12,dpr:1.1,cube:384},
 lo:{ter:150,msaa:2,ao:6,march:9,volDiv:4,shadow:2048,atlas:256,s0:7,s1:10.5,s2:15,s3:23,r0:32,r1:105,wall:26,under:150,grass:2500,bar:1.7,tile:1.35,dpr:1.25,cube:256}};
const fence=async gl=>{const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(let i=0;i<900;i++){const r=gl.clientWaitSync(s,0,0);if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED||r===gl.WAIT_FAILED)break;await new Promise(r=>setTimeout(r,30))}gl.deleteSync(s)};
const tick=()=>new Promise(r=>setTimeout(r,0));
export async function start(host,opt={}){
 const cv=document.createElement('canvas');const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});if(!gl)return null;
 const ex=gl.getExtension('WEBGL_debug_renderer_info'),gpu=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'',mob=matchMedia('(pointer:coarse)').matches||innerWidth<760;
 if(/swiftshader|llvmpipe|basic render/i.test(gpu)&&!opt.force)return null;if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
 const tier=opt.tier||(mob?'lo':/nvidia|geforce|radeon (rx|pro)|apple m|arc/i.test(gpu)?'hi':'mid'),Q=TIERS[tier];
 const R=new T.WebGLRenderer({canvas:cv,context:gl,antialias:false});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.3,6000);
 const sky=new T.Mesh(new T.SphereGeometry(4200,48,24),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.999999;}',fragmentShader:SKY+'varying vec3 vD;void main(){gl_FragColor=vec4(sky(normalize(vD)),1.);}'}));sky.frustumCulled=false;sky.renderOrder=8;scene.add(sky);
 {const s=new T.Scene();s.add(sky);const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,0,1,5000).texture;scene.environmentIntensity=.62;scene.add(sky);pm.dispose()}
 const sun=new T.DirectionalLight(SUNC,5.4);sun.position.copy(SUN).multiplyScalar(160).add(new T.Vector3(0,4,2));sun.target.position.set(0,4,2);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-58;sc.right=58;sc.top=52;sc.bottom=-46;sc.near=40;sc.far=300;sun.shadow.mapSize.setScalar(Q.shadow);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=2.4;scene.add(sun,sun.target);
 scene.add(new T.HemisphereLight(0x8ea6cf,0x6a5638,1.25));
 const res={atlas:atlas(Q.atlas)};res.atlas.anisotropy=mob?2:8;await tick();
 const H=property(scene,Q);await tick();
 const path=[];for(let i=0;i<=40;i++){const a=P.getPoint(i/40),b=L.getPoint(i/40);path.push({x:a.x,y:a.y,z:a.z,tx:b.x,ty:Math.min(b.y,1),tz:b.z})}
 const info=await land(scene,Q,path,H.plants,res);await tick();
 // lamp halos
 {const n=H.glow.length,g=new T.InstancedBufferGeometry();g.index=null;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));g.setAttribute('g',new T.InstancedBufferAttribute(new Float32Array(H.glow.flat()),4));g.instanceCount=n;const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 g;varying vec2 v;void main(){v=position.xy;vec4 p=viewMatrix*vec4(g.xyz,1.);p.xyz+=normalize(-p.xyz)*.12;p.xy+=position.xy*g.w*.62;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;uniform float uLamp;void main(){float r=length(v);float a=exp(-r*r*7.)*.30+smoothstep(.13,.05,r)*5.;gl_FragColor=vec4(vec3(1.,.58,.24)*a*uLamp*(1.-smoothstep(.8,1.,r)),1.);}'}));m.frustumCulled=false;scene.add(m)}
 // birds
 const birds=(()=>{const n=9,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.3,0,0,.3,1,0,.05,0,0,-.3,0,0,.3,-1,0,.05],3));const a=[];for(let i=0;i<n;i++)a.push(i%2?i*2.1:-i*2.1,Math.sin(i*7)*2,i*2.6,i*1.7);g.setAttribute('g',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=n;const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:'attribute vec4 g;uniform float uT;void main(){vec3 p=position*vec3(1.1,1.,1.3);p.y+=abs(position.x)*sin(uT*5.5+g.w)*.7;p+=g.xyz+vec3(0.,sin(uT*.6+g.w),0.);p=vec3(p.z,p.y,-p.x);p+=vec3(-60.+uT*4.2,58.,-150.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.05,.05,.06,1.);}'}));m.frustumCulled=false;scene.add(m);return m})();
 U.uShM.value=sun.shadow.matrix;const dummy=new T.DepthTexture(1,1);dummy.compareFunction=T.LessEqualCompare;U.uSh.value=dummy;
 const post=new Post(R,Q);
 // shadow map once, reflection probe once: nothing here moves enough to need more
 const blank=new T.CubeTexture();U.uCube.value=blank;cam.updateMatrixWorld();R.setRenderTarget(post.main);try{await R.compileAsync(scene,cam)}catch(e){}R.setRenderTarget(null);await tick();
 H.pool.visible=false;R.shadowMap.needsUpdate=true;const crt=new T.WebGLCubeRenderTarget(Q.cube,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.2,6000,crt);cc.position.set((POOL.x0+POOL.x1)/2,POOL.y+1,(POOL.z0+POOL.z1)/2);
 cc.update(R,scene);U.uCube.value=crt.texture;U.uSh.value=sun.shadow.map.depthTexture;H.pool.visible=true;await fence(gl);
 let w=0,h=0,dpr=Math.min(devicePixelRatio||1,Q.dpr);
 const size=()=>{const W=host.clientWidth,Hh=host.clientHeight;if(!W)return;w=W;h=Hh;R.setPixelRatio(dpr);R.setSize(W,Hh,false);post.size(Math.round(W*dpr),Math.round(Hh*dpr));cam.aspect=W/Hh};
 const pose=(t,time,mx=0,my=0,sy=0)=>{const a=cam.aspect,nar=a<.9;P.getPoint(t,cam.position);const l=L.getPoint(t);
  const o=ss(.86,1,t);cam.position.x+=Math.sin(time*.07)*5*o+mx*(.5+2.4*t);cam.position.z+=(Math.cos(time*.07)-1)*4*o;cam.position.y+=Math.sin(time*.11)*1.1*o+Math.sin(time*.6)*.03-my*(.25+1.2*t)+sy*9;
  if(nar)cam.position.addScaledVector(new T.Vector3().subVectors(cam.position,l).normalize(),.1+12*t);
  cam.lookAt(l);cam.rotateZ(Math.sin(time*.23)*.0035);cam.fov=nar?lerp(46,57,t):lerp(50,40,ss(0,.6,t))*(a<1.3?1.15:1);
  // leave room for the headline: subject sits right on wide screens, high on phones
  if(nar)cam.setViewOffset(w,h,w*lerp(0,.27,ss(.25,1,t)),h*lerp(.17,.11,t),w,h);else cam.setViewOffset(w,h,-w*lerp(.17,.10,t),h*.02,w,h);cam.updateMatrixWorld()};
 const draw=(t,time,...m)=>{U.uT.value=time;U.uLamp.value=lerp(1.35,1.3,t);post.G.exp.value=lerp(1.02,1.2,ss(0,.5,t));post.mOut.uniforms.foc.value=cam.position.distanceTo(L.getPoint(t))*lerp(.8,1,t);post.mOut.uniforms.dof.value=lerp(1,.45,t);R.info.reset();pose(t,time,...m);post.render(scene,cam)};
 host.append(cv);size();draw(0,0);await fence(gl);draw(0,0);await fence(gl);
 const api={gpu,tier,draw,size,cv,R,info,scene,cam,tiles:H.tiles,calls:()=>({...R.info.render})};
 if(opt.manual)return api;
 const DUR=opt.dur||17,still=matchMedia('(prefers-reduced-motion:reduce)').matches;let run=false,vis=true,T0=0,el=0,last=0,mx=0,my=0,tx=0,ty=0,acc=[],raf=0,slow=0,far=0,landed=0,dead=false;
 const loop=now=>{raf=0;if(!run)return;const raw=(now-last)/1000||.016,dt=Math.min(.05,raw);last=now;el+=dt;const k=clamp(el/DUR),e=k<1?lerp(k*k*(3-2*k),k*k*k*(k*(6*k-15)+10),.45):1;mx+=(tx-mx)*.03;my+=(ty-my)*.03;if(e===1&&!landed){landed=1;const d=Math.min(devicePixelRatio||1,Q.dpr,mob?1.1:1);if(d>dpr){dpr=d;size();acc=[]}}draw(e,el,mx,my,clamp(scrollY/h));if(e>.4&&!far){far=1;host.classList.add('far')}
  if(raw<.3)acc.push(raw);api.ms=raw*1000;if(acc.length>=50){const s=acc.slice().sort((a,b)=>a-b)[25];acc=[];if(e<1&&s>.040&&dpr>.81){dpr=Math.max(.8,dpr*.86);size()}else if(s>.085&&dpr<=.81&&++slow>2){run=false;vis=false;dead=true;host.classList.remove('on3d');return}}
  raf=requestAnimationFrame(loop)};
 const go=()=>{const on=!dead&&vis&&!document.hidden&&host.offsetParent!==null;if(on&&!run){run=true;last=performance.now();raf=raf||requestAnimationFrame(loop)}else if(!on)run=false};
 new ResizeObserver(()=>{if(host.clientWidth&&(host.clientWidth!==w||Math.abs(host.clientHeight-h)>90)){size();if(still)draw(1,0)}go()}).observe(host);
 if(still){draw(1,0);host.classList.add('far')}else{new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;go()}).observe(host);document.addEventListener('visibilitychange',go);if(!mob)addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true})}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;vis=false;host.classList.remove('on3d')});
 api.replay=()=>{el=0;go()};return api}
