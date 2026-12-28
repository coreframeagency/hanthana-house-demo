import * as T from 'three';
import {rng,clamp,lerp,ss,U,NOISE,CLOUD} from './util.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/* ---------- leaf atlas, drawn once ---------- */
export function atlas(S){
 const c=document.createElement('canvas');c.width=S*4;c.height=S*2;const g=c.getContext('2d',{willReadFrequently:true}),r=rng(7);
 const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
 const leaf=(x,y,L,W,a,h=95,s=42,l=34,rib=1)=>{g.save();g.translate(x,y);g.rotate(a);const q=g.createLinearGradient(-W/2,0,W/2,0);q.addColorStop(0,hsl(h,s,l*.82));q.addColorStop(.49,hsl(h,s,l));q.addColorStop(.51,hsl(h-4,s,l*1.18));q.addColorStop(1,hsl(h-6,s,l*1.02));g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-W*.62,-L*.28,-W*.5,-L*.72,0,-L);g.bezierCurveTo(W*.5,-L*.72,W*.62,-L*.28,0,0);g.fill();
  if(rib){g.strokeStyle=hsl(h-15,s,l*1.5);g.globalAlpha=.55;g.lineWidth=Math.max(.6,W*.035);g.beginPath();g.moveTo(0,0);g.lineTo(0,-L*.96);g.stroke()}g.restore()};
 const cell=(i,f)=>{g.save();g.translate((i%4)*S,(i>>2)*S);g.beginPath();g.rect(2,2,S-4,S-4);g.clip();g.scale(S/512,S/512);f();g.restore()};
 const stem=(x0,y0,x1,y1,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
 cell(0,()=>{for(const [bx,ba] of [[-.55,-.75],[.55,.75],[0,0]]){const L=400;stem(256,500,256+Math.sin(ba)*L*.9,500-Math.cos(ba)*L*.9,5,'#5a5030');for(let i=0;i<13;i++){const t=.18+i/13*.8,sd=i%2?1:-1;leaf(256+Math.sin(ba)*L*t,500-Math.cos(ba)*L*t,120-t*30,46,ba+sd*(1.05-t*.55)+r()*.3-.15,88+r()*18,44+r()*10,25+r()*16)}}});
 cell(1,()=>{for(let k=0;k<9;k++){const a=(k-4)*.33+(r()-.5)*.1,L=440;stem(256,498,256+Math.sin(a)*L,498-Math.cos(a)*L,4,'#4c4a2a');for(let i=0;i<20;i++){const t=.16+i/20*.84;for(const sd of[-1,1])leaf(256+Math.sin(a)*L*t,498-Math.cos(a)*L*t,58,19,a+sd*1.15,84+r()*16,42,25+r()*15,0)}}});
 cell(2,()=>{for(let i=0;i<15;i++){const a=i/15*6.283+r()*.2;leaf(256,256,215+r()*30,62,a,92+r()*14,46,24+r()*18)}for(let i=0;i<6;i++)leaf(256,256,130,44,i/6*6.28+.3,84,50,40)});
 cell(3,()=>{const fl=(x,y,R)=>{for(let i=0;i<5;i++){const a=i/5*6.283+.2;g.save();g.translate(x,y);g.rotate(a);const q=g.createRadialGradient(0,0,2,0,0,R);q.addColorStop(0,'#f6b72e');q.addColorStop(.32,'#fbe08a');q.addColorStop(.55,'#fffaf0');q.addColorStop(1,'#fff');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-R*.55,-R*.4,-R*.42,-R*1.02,R*.06,-R);g.bezierCurveTo(R*.5,-R*.95,R*.36,-R*.3,0,0);g.fill();g.strokeStyle='rgba(150,130,90,.35)';g.lineWidth=1.5;g.stroke();g.restore()}};
  fl(170,190,120);fl(345,170,115);fl(255,320,128);fl(120,360,88);fl(400,345,92)});
 cell(4,()=>{for(let p=0;p<3;p++)for(let i=0;i<95;i++){const a=r()*6.283,q=Math.sqrt(r())*215*(p<2?1:.8),x=256+Math.cos(a)*q,y=262+Math.sin(a)*q*.92;leaf(x,y,62+r()*34,26+r()*10,a+1.57+(r()-.5)*2.2,86+r()*22,40+r()*12,(p?22:11)+p*5+r()*13-(y-256)*.022,p>0)}});
 cell(5,()=>{leaf(256,506,498,150,0,88,48,34);for(let i=0;i<8;i++)stem(256+(i-3.5)*10,480,256+(i-3.5)*5,60,1,'rgba(220,235,150,.18)')});
 cell(6,()=>{stem(256,511,256,380,12,'#7c8a3a');leaf(256,430,424,330,0,92,50,31);g.globalAlpha=.3;for(let i=0;i<26;i++){const y=400-i*14;for(const s of[-1,1])stem(256,y,256+s*150,y-52,1.6,i%2?'#d5e08c':'#1d3512')}g.globalAlpha=1});
 cell(7,()=>{stem(256,511,256,14,7,'#a0a052');for(let i=0;i<40;i++){const t=i/40,y=492-t*474,L=240*Math.pow(Math.sin(Math.pow(t*.9+.1,.7)*3.05),.8)+10;for(const s of[-1,1])leaf(256,y,Math.min(L,248)*(.88+r()*.14),12.5,s*(1.28-t*.75)+(r()-.5)*.12,80+r()*16,46,27+r()*15)}});
 const w=c.width,h=c.height,d=g.getImageData(0,0,w,h),a=d.data,o=new Uint8Array(a.length);
 // bleed leaf colour into the empty texels so distant mips do not go black
 const bg=[];for(let k=0;k<8;k++){let R=0,G=0,B=0,n=0;const X=(k%4)*S,Y=(k>>2)*S;for(let y=Y;y<Y+S;y+=3)for(let x=X;x<X+S;x+=3){const i=(y*w+x)*4;if(a[i+3]>200){R+=a[i];G+=a[i+1];B+=a[i+2];n++}}bg.push([R/n,G/n,B/n])}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,k=((y/S)|0)*4+((x/S)|0),v=a[i+3]/255,b=bg[k];o[j]=a[i]*v+b[0]*(1-v);o[j+1]=a[i+1]*v+b[1]*(1-v);o[j+2]=a[i+2]*v+b[2]*(1-v);o[j+3]=a[i+3]}
 const t=new T.DataTexture(o,w,h,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
const cellUV=(k,u,v)=>[((k%4)+.012+u*.976)/4,((1-(k>>2))+.012+v*.976)/2];

/* ---------- translucent foliage material ---------- */
export function leafMat(map,{trans=.9,msaa=true,sway=1}={}){
 const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:msaa?.28:.42,alphaToCoverage:msaa});
 m.customProgramCacheKey=()=>['leaf',!!map,trans,sway,msaa].join();m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSun=U.uSun;s.uniforms.uF=U.uF;
  s.vertexShader='uniform float uT;varying vec3 vW;varying float vCS;\n'+NOISE+CLOUD+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   vec2 ip=instanceMatrix[3].xz;// gusts travel across the canopy as a wave
   float gu=.45+1.25*smoothstep(.35,.8,vn(ip*.024-vec2(uT*.34,uT*.10)));float sw=${sway.toFixed(2)}*.0072*gu*max(position.y,0.);
   transformed.x+=sw*(sin(uT*.8+ip.x*.13+ip.y*.09)+.5*sin(uT*1.9+ip.y*.3));transformed.z+=sw*.7*sin(uT*.7+ip.x*.2);
   transformed.x+=sw*1.1*gu;transformed.y+=.020*gu*sin(uT*2.9+position.x*3.+position.z*2.7+ip.x);transformed.z+=.016*gu*sin(uT*3.7+position.y*3.1+position.x*2.+ip.y);
  #endif`).replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;
  #endif
  vW=(modelMatrix*wp).xyz;vCS=cs(vW.xz);`);
  s.fragmentShader='uniform vec3 uSun;uniform float uF;varying vec3 vW;varying float vCS;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>',map?'vec4 mc=texture2D(map,vMapUv,-1.6);diffuseColor*=mc;':'#include <map_fragment>').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  .replace('#include <alphatest_fragment>',map?`vec2 tx=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+max(0.,lod-1.6)*.17;
   // leaf-scale breakup that survives distance: clumps, gaps and lit tips
   {float dv=length(vW-cameraPosition),k=smoothstep(8.,20.,dv);if(k>0.){float fr=dv<30.?7.:dv<62.?4.6:dv<120.?2.7:1.5;vec2 q=vec2(vW.x+vW.y*.63,vW.z-vW.y*.71);float an=6.283*h21(floor(q*.8)+3.);q=mat2(cos(an),sin(an),-sin(an),cos(an))*q*vec2(1.5,.72)*fr;
     vec2 ip=floor(q),fp=fract(q),id=ip;float a1=9.,b1=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=vec2(h21(ip+g),h21(ip+g+7.7));float d=length(g+o-fp);if(d<a1){b1=a1;a1=d;id=ip+g;}else if(d<b1)b1=d;}
     float e=b1-a1,h=h21(id+.5),md=smoothstep(.55,.0,a1);diffuseColor.a*=mix(1.,smoothstep(.03,.17,e+.10*h)*1.35*step(.10,h),k);diffuseColor.rgb*=mix(1.,(.62+.92*h)*(.84+.44*md),k);}}diffuseColor.a+=(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+uF*.618034)-.5)*.42*smoothstep(0.,.25,diffuseColor.a);
   #include <alphatest_fragment>`:'')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 Vw=normalize(vW-cameraPosition);float back=pow(max(dot(Vw,uSun),0.),3.),wrap=max(0.,.5-.5*dot(inverseTransformDirection(normal,viewMatrix),uSun));
   reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.25,.42)*(back*1.5+wrap*.34)*${trans.toFixed(2)};
   {vec3 wn=inverseTransformDirection(normal,viewMatrix),hv=normalize(uSun-Vw);float gl=pow(max(dot(wn,hv),0.),14.)*smoothstep(.12,.5,vColor.r);reflectedLight.directDiffuse+=directLight.color*vec3(.9,1.,.95)*gl*.022;}
   reflectedLight.directDiffuse*=vCS;reflectedLight.indirectDiffuse*=mix(.8,1.,vCS);`)};
 return m}

/* ---------- space colonization ---------- */
export function colonize({pts,trunk,step=.55,di=5,dk=1.1,max=900,r,jit=.12}){
 const N=trunk.map((p,i)=>({p:p.clone(),q:i-1,r:0,c:0}));
 const A=pts.map(p=>({p,n:0,d:1e9}));let from=0;const v=new T.Vector3();
 while(N.length<max&&A.length){
  for(const a of A)for(let i=from;i<N.length;i++){const d=a.p.distanceToSquared(N[i].p);if(d<a.d){a.d=d;a.n=i}}
  from=N.length;const pull=new Map();
  for(let i=A.length;i--;){const a=A[i];if(a.d<dk*dk){A[i]=A[A.length-1];A.pop();continue}if(a.d>di*di)continue;v.subVectors(a.p,N[a.n].p).normalize();const e=pull.get(a.n);e?e.add(v):pull.set(a.n,v.clone())}
  if(!pull.size)break;
  for(const [i,d] of pull){d.normalize();d.x+=(r()-.5)*jit;d.y+=(r()-.5)*jit;d.z+=(r()-.5)*jit;d.normalize();N.push({p:N[i].p.clone().addScaledVector(d,step),q:i,r:0,c:0});N[i].c++}
 }
 for(let i=N.length;i--;){const n=N[i];if(!n.r)n.r=.022;else n.r=Math.pow(n.r,1/1.9);if(n.q>=0)N[n.q].r+=Math.pow(n.r,1.9)}
 return N}
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
 v(x,y,z,nx,ny,nz,u,v,a,b=a,c=a){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(a,b,c);return this.p.length/3-1}
 out(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();return g}}
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();
function tube(G,a,b,ra,rb,k,ao){Z.subVectors(b,a).normalize();X.set(Math.abs(Z.y)>.9?1:0,Math.abs(Z.y)>.9?0:1,0).cross(Z).normalize();Y.crossVectors(Z,X);const s=G.p.length/3;
 for(let i=0;i<=k;i++){const t=i/k*6.283,c=Math.cos(t),d=Math.sin(t),nx=X.x*c+Y.x*d,ny=X.y*c+Y.y*d,nz=X.z*c+Y.z*d;G.v(a.x+nx*ra,a.y+ny*ra,a.z+nz*ra,nx,ny,nz,i/k,0,ao);G.v(b.x+nx*rb,b.y+ny*rb,b.z+nz*rb,nx,ny,nz,i/k,1,ao)}
 for(let i=0;i<k;i++){const q=s+i*2;G.i.push(q,q+2,q+1,q+1,q+2,q+3)}}
function card(G,p,right,up,size,k,n,ao,tint=[1,1,1]){const uv=[[0,0],[1,0],[1,1],[0,1]],s=G.p.length/3;for(const[u,v]of uv){const [a,b]=cellUV(k,u,v);G.v(p.x+right.x*(u-.5)*size+up.x*(v-.15)*size,p.y+right.y*(u-.5)*size+up.y*(v-.15)*size,p.z+right.z*(u-.5)*size+up.z*(v-.15)*size,n.x,n.y,n.z,a,b,ao*tint[0],ao*tint[1],ao*tint[2])}G.i.push(s,s+1,s+2,s,s+2,s+3)}
const inBall=(r,R)=>{for(;;){const p=new T.Vector3(r()*2-1,r()*2-1,r()*2-1);if(p.lengthSq()<=1)return p.multiplyScalar(R)}};

export function tree(kind,seed,lod){
 const r=rng(seed),W=new Geo,L=new Geo;let H,blobs=[],trunk=[],o;
 if(kind==='rain'){H=17+r()*5;const n=6+(r()*3|0);for(let i=0;i<n;i++){const a=i/n*6.283+r()*.6,d=i?2.6+r()*4.4:0;blobs.push([new T.Vector3(Math.cos(a)*d,H-1-r()*4.4-(d*.12),Math.sin(a)*d),new T.Vector3(2.6+r()*1.3,.55,2.6+r()*1.3)])}
  const h=H*.42,lx=(r()-.5)*1.6,lz=(r()-.5)*1.6;for(let y=0;y<=h;y+=.9){const t=y/h;trunk.push(new T.Vector3(lx*t*t,y,lz*t*t))}o={di:14,dk:1.25,step:.75,max:lod?170:560,n:lod?90:330}}
 else if(kind==='plum'){H=2.5;for(let i=0;i<6;i++){const a=i/6*6.283;blobs.push([new T.Vector3(Math.cos(a)*.62,1.75+r()*.35,Math.sin(a)*.62),new T.Vector3(.62,.42,.62)])}blobs.push([new T.Vector3(0,2.25,0),new T.Vector3(.7,.4,.7)]);for(let y=0;y<=.95;y+=.16)trunk.push(new T.Vector3(Math.sin(y*2.4)*.07,y,Math.cos(y*2)*.05));o={di:3,dk:.24,step:.13,max:520,n:230}}
 else{H=kind==='tall'?17+r()*4:9+r()*4;const n=8+(r()*4|0),cy=H*(kind==='tall'?.72:.6),R=kind==='tall'?2.7:3.3;for(let i=0;i<n;i++){const a=i*2.399,e=1-i/n*1.75,q=Math.sqrt(Math.max(0,1-e*e))*R*.8;blobs.push([new T.Vector3(Math.cos(a)*q,cy+e*H*.3,Math.sin(a)*q),new T.Vector3(1.5+r()*.7,1.25+r()*.6,1.5+r()*.7)])}
  const h=H*(kind==='tall'?.42:.26);for(let y=0;y<=h;y+=.7)trunk.push(new T.Vector3(Math.sin(y*.5+seed)*.16,y,Math.cos(y*.4+seed)*.16));o={di:9,dk:.95,step:.6,max:lod?200:640,n:lod?110:430}}
 const pts=[];for(let i=0;i<o.n;i++){const b=blobs[i%blobs.length];pts.push(inBall(r,1).multiply(b[1]).add(b[0]))}
 const N=colonize({pts,trunk,r,...o});const scale=kind==='plum'?.17:1;
 const c=new T.Vector3();for(const b of blobs)c.add(b[0]);c.multiplyScalar(1/blobs.length);let mr=0;for(const b of blobs)mr=Math.max(mr,b[0].distanceTo(c)+b[1].x);
 const thr=lod?.06:.0;
 for(const n of N){if(n.q<0)continue;const q=N[n.q];if(n.r<thr)continue;const f=(p,x)=>x*scale*(1+.5*Math.exp(-p.p.y*1.3/scale));tube(W,q.p,n.p,f(q,Math.min(q.r,n.r*1.35)),f(n,n.r),lod?3:n.r>.12?7:4,.55+.45*ss(0,H*.5,n.p.y))}
 const tips=N.filter((n,i)=>i>=trunk.length&&n.r<(kind==='plum'?.04:.07));
 const nrm=new T.Vector3(),rt=new T.Vector3(),up=new T.Vector3();
 const put=(p,sz,k,flat,tint)=>{nrm.subVectors(p,c);const e=clamp(nrm.length()/mr);nrm.normalize();const ao=clamp(.24+.76*Math.pow(e,1.25))*lerp(.55,1,ss(-.55,.5,(p.y-c.y)/(H*.35)));
  const a=r()*6.283;if(flat){up.set(Math.cos(a),(r()-.35)*.55,Math.sin(a)).normalize();rt.crossVectors(up,Y.set((r()-.5)*.6,1,(r()-.5)*.6)).normalize();nrm.multiplyScalar(.45);nrm.y+=.85}else{up.set(nrm.x+(r()-.5)*1.5,nrm.y+(r()-.3)*1.4,nrm.z+(r()-.5)*1.5).normalize();rt.set(r()-.5,r()-.5,r()-.5).cross(up).normalize();nrm.y+=.28}
  nrm.normalize();card(L,p,rt,up,sz,k,nrm,kind==='rain'?lerp(.5,1,ao):ao,tint)};
 if(kind==='rain'){const m=2;for(const n of tips)for(let j=0;j<m;j++)if(!lod||r()<.95)put(n.p.clone().add(inBall(r,.45)),lod?1.75:1.35,1,r()<.72)}
 else if(kind==='plum'){for(const n of tips.filter(n=>!n.c)){put(n.p,.5,2,r()<.6);if(r()<.6)put(n.p.clone().add(inBall(r,.1)),.44,2,true);if(r()<.5)put(n.p.clone().add(new T.Vector3((r()-.5)*.1,.1,(r()-.5)*.1)),.27,3,true,[1.5,1.5,1.45])}}
 else{const m=lod?1:3;for(const n of tips)for(let j=0;j<m;j++)put(n.p.clone().add(inBall(r,.55)),lod?2.3:1.25,lod?4:(r()<.55?0:4),false);if(!lod)for(const b of blobs)for(let i=0;i<14;i++){const d=inBall(r,1).normalize().multiply(b[1]);put(d.add(b[0]),1.35,4,false)}}
 return{wood:W.out(),leaf:L.out(),H}}
/* one light crown for the far forest */
export function farTree(seed,flat){const r=rng(seed),L=new Geo,c=new T.Vector3(0,flat?9:6,0),n=new T.Vector3(),u=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<(flat?9:12);i++){const a=i*2.399,e=1-i/12*1.3,s=Math.sqrt(Math.max(.1,1-e*e));const p=flat?new T.Vector3(Math.cos(a)*(i?3.2:0),10+r()*2.4,Math.sin(a)*(i?3.2:0)):new T.Vector3(Math.cos(a)*s*2.6,6+e*3.4,Math.sin(a)*s*2.6);
  n.subVectors(p,c).normalize();u.set(n.x+(r()-.5),n.y+.4,n.z+(r()-.5)).normalize();if(flat)u.set(Math.cos(a),.15,Math.sin(a));q.set(r()-.5,flat?1:r()-.5,r()-.5).cross(u).normalize();n.y+=.4;n.normalize();card(L,p,q,u,flat?6:5,flat?1:4,n,lerp(.42,1,ss(-3,3.5,p.y-c.y)))}
 if(flat)tube(L,new T.Vector3(0,0,0),new T.Vector3(0,10,0),.22,.12,3,.6);return L.out()}
/* bent leaf strips: shrubs, heliconia, palms */
function strip(G,k,base,yaw,len,wid,lift,droop,seg,ao0,ao1,tint=[1,1,1],fold=0){const ca=Math.cos(yaw),sa=Math.sin(yaw);let x=0,y=0,a=lift;const s=G.p.length/3,m=fold?3:2;
 for(let i=0;i<=seg;i++){const t=i/seg,ao=lerp(ao0,ao1,t),ny=Math.cos(a),nx=-Math.sin(a);for(let j=0;j<m;j++){const w=j/(m-1)-.5,dy=fold?-Math.abs(w)*fold*wid:0;const[u,v]=cellUV(k,j/(m-1),t);G.v(base.x+ca*x-sa*w*wid,base.y+y+dy,base.z+sa*x+ca*w*wid,ca*nx,ny*.9+.1,sa*nx,u,v,ao*tint[0],ao*tint[1],ao*tint[2])}
  x+=Math.cos(a)*len/seg;y+=Math.sin(a)*len/seg;a-=droop/seg}
 for(let i=0;i<seg;i++)for(let j=0;j<m-1;j++){const q=s+i*m+j;G.i.push(q,q+1,q+m,q+1,q+m+1,q+m)}}
export function shrub(seed,n=18){const r=rng(seed),G=new Geo;for(let i=0;i<n;i++){const t=i/n;strip(G,5,{x:0,y:.04,z:0},i*2.399,.62+r()*.3,.13,1.35-t*1.0,1.5+r()*.5,4,.35,1.05)}return G.out()}
export function helic(seed){const r=rng(seed),G=new Geo;for(let i=0;i<8;i++)strip(G,6,{x:(r()-.5)*.3,y:0,z:(r()-.5)*.3},i*2.399+r()*.4,1.7+r()*.8,.46,1.42-r()*.35,1.0+r()*.5,6,.3,1.1);return G.out()}
export function palm(seed,h,fr=24){const r=rng(seed),W=new Geo,G=new Geo;let p=new T.Vector3();const lean=.5+r();for(let i=0;i<9;i++){const q=new T.Vector3(lean*Math.pow((i+1)/9,2),h*(i+1)/9,0);tube(W,p,q,.17*(1-i*.05)+(i?0:.07),.16*(1-i*.05),7,.8);p=q}
 for(let i=0;i<fr;i++){const t=i/fr;strip(G,7,p,i*2.399,h>4?2.9+r()*.6:1.7,h>4?1.35:.8,1.3-t*1.75,1.35+r()*.5,9,.5,1.05,[1,1,1],.55)}return{wood:W.out(),leaf:G.out(),H:h+2}}
export function tuft(seed){const r=rng(seed),G=new Geo;for(let i=0;i<6;i++){const a=r()*6.283,x=(r()-.5)*.16,z=(r()-.5)*.16,h=.07+r()*.06,d=.05*r(),w=.007,s=G.p.length/3,c=Math.cos(a),q=Math.sin(a);G.v(x-q*w,0,z+c*w,0,1,0,0,0,.45);G.v(x+q*w,0,z-c*w,0,1,0,0,0,.45);G.v(x+c*d,h,z+q*d,0,1,0,0,0,1.15);G.i.push(s,s+1,s+2)}return G.out()}
export{mergeGeometries};
