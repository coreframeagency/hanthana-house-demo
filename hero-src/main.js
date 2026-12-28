import * as T from 'three';
import {U,SUN,SUNC,SKY,clamp,lerp,ss} from './util.js';
import {atlas} from './foliage.js';
import {property,POOL} from './house.js';
import {land} from './land.js';
import {Post} from './post.js';
import {Life} from './birds.js';
/* camera: starts at the top verandah, pulls back over the pool, then up and out over the forest */
const KEY=[ // pos, look
 [[2.5,8.95,12.7],[3.05,8.45,3]],[[.7,9.3,15.4],[3.7,8.3,4]],[[-5,11,20],[5.6,7.6,5]],[[-14.5,14,26.5],[5.4,6.8,3]],[[-25,17,33],[4.6,7.6,0]],[[-36,20.2,41.5],[4.5,11.6,-6]]];
const P=new T.CatmullRomCurve3(KEY.map(k=>new T.Vector3(...k[0])),false,'centripetal'),L=new T.CatmullRomCurve3(KEY.map(k=>new T.Vector3(...k[1])),false,'centripetal');
const TIERS={film:{ter:300,ao:16,march:36,volDiv:2,shadow:4096,atlas:1024,s0:4.9,s1:6.6,s2:8.6,s3:12.5,r0:84,r1:200,wall:52,under:560,grass:26000,bar:1,tile:1,dpr:1,cube:512},
 hi:{ter:260,msaa:4,ao:12,march:28,volDiv:2,shadow:4096,atlas:512,s0:5.2,s1:7.2,s2:9.5,s3:14,r0:62,r1:175,wall:46,under:420,grass:15000,bar:1,tile:1,dpr:1.75,cube:512},
 mid:{ter:200,msaa:2,ao:6,march:12,volDiv:3,shadow:3072,atlas:512,s0:5.8,s1:8.2,s2:11,s3:16.5,r0:46,r1:140,wall:40,under:300,grass:6000,bar:1,tile:1.12,dpr:1.25,cube:384},
 lo:{ter:150,msaa:2,ao:6,march:9,volDiv:4,shadow:2048,atlas:256,s0:7,s1:10.5,s2:15,s3:23,r0:32,r1:105,wall:26,under:150,grass:2500,bar:1.7,tile:1.35,dpr:1.5,cube:256}};
const fence=async gl=>{const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(let i=0;i<900;i++){const r=gl.clientWaitSync(s,0,0);if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED||r===gl.WAIT_FAILED)break;await new Promise(r=>setTimeout(r,30))}gl.deleteSync(s)};
const tick=()=>new Promise(r=>setTimeout(r,0));
export async function start(host,opt={}){
 const cv=document.createElement('canvas');const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});if(!gl)return null;
 const ex=gl.getExtension('WEBGL_debug_renderer_info'),gpu=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'',mob=matchMedia('(pointer:coarse)').matches||innerWidth<760;
 if(/swiftshader|llvmpipe|basic render/i.test(gpu)&&!opt.force)return null;if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
 const tier=opt.tier||(mob?'lo':/nvidia|geforce|radeon (rx|pro)|apple m|arc/i.test(gpu)?'hi':'mid'),Q=TIERS[tier];
 const R=new T.WebGLRenderer({canvas:cv,context:gl,antialias:false});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.3,6000);
 const sky=new T.Mesh(new T.SphereGeometry(4200,48,24),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.999999;}',fragmentShader:SKY+'varying vec3 vD;void main(){gl_FragColor=vec4(sky(normalize(vD)),1.);}'}));sky.frustumCulled=false;sky.renderOrder=8;scene.add(sky);
 {const s=new T.Scene();s.add(sky);const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,0,1,5000).texture;scene.environmentIntensity=.62;scene.add(sky);pm.dispose()}
 const sun=new T.DirectionalLight(SUNC,5.4);sun.position.copy(SUN).multiplyScalar(160).add(new T.Vector3(0,4,2));sun.target.position.set(0,4,2);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-58;sc.right=58;sc.top=52;sc.bottom=-46;sc.near=40;sc.far=300;sun.shadow.mapSize.setScalar(Q.shadow);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=2.4;scene.add(sun,sun.target);
 scene.add(new T.HemisphereLight(0xa3b6d6,0x7a6a44,1.75));
 const res={atlas:atlas(Q.atlas)};res.atlas.anisotropy=mob?2:8;await tick();
 const H=property(scene,Q);await tick();
 const path=[];for(let i=0;i<=40;i++){const a=P.getPoint(i/40),b=L.getPoint(i/40);path.push({x:a.x,y:a.y,z:a.z,tx:b.x,ty:Math.min(b.y,1),tz:b.z})}
 const info=await land(scene,Q,path,H.plants,res);await tick();
 // lamp halos
 {const n=H.glow.length,g=new T.InstancedBufferGeometry();g.index=null;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));g.setAttribute('g',new T.InstancedBufferAttribute(new Float32Array(H.glow.flat()),4));g.instanceCount=n;const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 g;varying vec2 v;void main(){v=position.xy;vec4 p=viewMatrix*vec4(g.xyz,1.);p.xyz+=normalize(-p.xyz)*.12;p.xy+=position.xy*g.w*.62;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;uniform float uLamp;void main(){float r=length(v);float a=exp(-r*r*7.)*.30+smoothstep(.13,.05,r)*5.;gl_FragColor=vec4(vec3(1.,.58,.24)*a*uLamp*(1.-smoothstep(.8,1.,r)),1.);}'}));m.frustumCulled=false;scene.add(m)}
 const life=new Life(tier==='lo');const EASE=k=>k*k*k*(k*(6*k-15)+10)*.62+(1-Math.pow(1-k,3))*k*k*.38;
 U.uShM.value=sun.shadow.matrix;const dummy=new T.DepthTexture(1,1);dummy.compareFunction=T.LessEqualCompare;U.uSh.value=dummy;
 const post=new Post(R,Q);if(opt.film)post.G.grain.value=0;
 // shadow map once, reflection probe once: nothing here moves enough to need more
 const blank=new T.CubeTexture();U.uCube.value=blank;cam.updateMatrixWorld();R.setRenderTarget(post.main);try{await R.compileAsync(scene,cam)}catch(e){}R.setRenderTarget(null);await tick();
 H.pool.visible=false;R.shadowMap.needsUpdate=true;const crt=new T.WebGLCubeRenderTarget(Q.cube,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.2,6000,crt);cc.position.set((POOL.x0+POOL.x1)/2,POOL.y+1,(POOL.z0+POOL.z1)/2);
 cc.update(R,scene);U.uCube.value=crt.texture;U.uSh.value=sun.shadow.map.depthTexture;H.pool.visible=true;await fence(gl);
 let w=0,h=0,is=opt.film?1:.7,dpr=Math.min(devicePixelRatio||1,Q.dpr);
 const size=()=>{const W=host.clientWidth,Hh=host.clientHeight;if(!W)return;w=W;h=Hh;R.setPixelRatio(dpr);R.setSize(W,Hh,false);post.size(Math.floor(W*dpr),Math.floor(Hh*dpr),is);cam.aspect=W/Hh};
 // even speed along the curve: distance travelled, not control points
 const at=e=>P.getUtoTmapping(clamp(e));P.arcLengthDivisions=600;P.updateArcLengths();
 const pose=(t,time,mx=0,my=0,sy=0)=>{const a=cam.aspect,nar=a<.9;P.getPoint(t,cam.position);const l=L.getPoint(t);
  const o=ss(.86,1,t),PD=opt.loop||90,AM=opt.loop?.4:1,ph=(time-21)/PD*6.28318;cam.position.x+=Math.sin(ph)*3.5*AM*o+mx*(.5+2.4*t);cam.position.z+=(Math.cos(ph)-1)*1.6*AM*o;cam.position.y+=Math.sin(ph*2)*.7*AM*o+Math.sin(opt.loop?ph*3:time*.6)*.03-my*(.25+1.2*t)+sy*9;
  if(nar)cam.position.addScaledVector(new T.Vector3().subVectors(cam.position,l).normalize(),.1+12*t);
  cam.lookAt(l);cam.rotateZ(Math.sin(opt.loop?ph*2:time*.23)*.0035);cam.fov=nar?lerp(46,57,t):lerp(50,41.5,ss(0,.7,t))*(a<1.3?1.15:1);
  // leave room for the headline: subject sits right on wide screens, high on phones
  if(nar)cam.setViewOffset(w,h,w*lerp(0,.27,ss(.25,1,t)),h*lerp(.17,.11,t),w,h);else cam.setViewOffset(w,h,-w*lerp(.17,.10,t),h*.02,w,h);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()};
 const draw=(t,time,...m)=>{U.uT.value=time;U.uLamp.value=lerp(1.35,1.3,t);post.G.exp.value=lerp(1.08,1.26,ss(0,.5,t));post.mTaa.uniforms.foc.value=cam.position.distanceTo(L.getPoint(t))*lerp(.8,1,t);post.mTaa.uniforms.dof.value=lerp(1,.16,t);R.info.reset();pose(t,time,...m);life.update(time);post.render(scene,cam,life)};
 host.append(cv);size();draw(0,0);await fence(gl);draw(0,0);await fence(gl);
 const api={film:(el,hold)=>{const k=clamp(el/21);draw(k<1&&!hold?at(EASE(k)):1,el)},gpu,tier,draw,size,cv,R,info,scene,cam,tiles:H.tiles,calls:()=>({...R.info.render})};
 if(opt.manual)return api;
 let run=false;const DUR=opt.dur||21,still=matchMedia('(prefers-reduced-motion:reduce)').matches,px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 // choose the quality before anything is shown, then leave it alone during the flight
 const quit=()=>{run=false;R.dispose();R.forceContextLoss();cv.remove();return null};const cost=async s=>{post.scale(s);draw(1,0);draw(1,0);fin();await tick();const a=performance.now();for(let i=0;i<4;i++)draw(1,.02*i);fin();const m=(performance.now()-a)/4;await tick();return m};
 let step=16.6;if(!still){const a=await cost(.5);if(a>26)return quit();const b=await cost(.8),k=Math.max(.5,(b-a)/(.64-.25)),c=Math.max(0,a-.25*k),fit=ms=>Math.sqrt(Math.max(0,(ms-c)/k));let s=fit(12.4);if(s<.56){step=33.3;s=fit(25)}is=clamp(Math.round(s*50)/50,.5,mob?.85:1);api.cost=[a,b];post.scale(is);post.fresh=true}
 api.step=step;api.scale=is;draw(still?1:0,0);await fence(gl);
 run=false;let vis=true,el=0,last=0,due=0,sd=0,mx=0,my=0,sy=0,tx=0,ty=0,acc=[],raf=0,slow=0,far=0,dead=false;
 const loop=now=>{if(!run){raf=0;return}raf=requestAnimationFrame(loop);
  // hold an even cadence: a steady 30 looks smoother than a wandering 45
  if(now<due-3)return;due=Math.max(due+step,now+step*.5);
  let raw=now-last;last=now;if(raw>250)raw=step;sd=sd?sd+(raw-sd)*.12:step;const dt=sd/1000;el+=dt+(raw-sd)/1000*.12;api.ms=raw;
  const k=clamp(el/DUR),e=EASE(k),t=k<1?at(e):1,q=1-Math.exp(-dt*2.2);mx+=(tx-mx)*q;my+=(ty-my)*q;sy+=(clamp(scrollY/h)-sy)*(1-Math.exp(-dt*7));draw(t,el,mx,my,sy);if(t>.4&&!far){far=1;host.classList.add('far')}
  if(raw<250)acc.push(raw);if(acc.length>=60){const s=acc.sort((a,b)=>a-b)[30];acc=[];if(step<20&&s>22){step=33.3;api.step=step}else if(s>44){if(is>.52){is=Math.max(.5,is*.8);post.scale(is);api.scale=is}else if(s>90&&++slow>2){run=false;dead=true;host.classList.remove('on3d')}}}};
 const go=()=>{const on=!dead&&vis&&!document.hidden&&host.offsetParent!==null;if(on&&!run){run=true;last=performance.now();due=0;sd=0;acc=[];raf=raf||requestAnimationFrame(loop)}else if(!on)run=false};
 new ResizeObserver(()=>{if(host.clientWidth&&(host.clientWidth!==w||Math.abs(host.clientHeight-h)>90)){size();if(still)draw(1,0)}go()}).observe(host);
 if(still){host.classList.add('far')}else{new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;go()}).observe(host);document.addEventListener('visibilitychange',go);if(!mob)addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true})}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;dead=true;host.classList.remove('on3d')});
 api.replay=()=>{el=0;far=0;go()};return api}
