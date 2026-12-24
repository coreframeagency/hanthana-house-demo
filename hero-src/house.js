import * as T from 'three';
import {rng,NOISE,U,SKY,fbm,lerp} from './util.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const DY=3.7,F2=7.1,EV=10.35;               // deck / first floor, second floor, eaves
export const POOL={x0:-15.4,x1:-3.9,z0:-11.3,z1:-6.9,y:DY-.07,d:1.35};
const LAMPS=[],WARM='vec3(1.,.56,.22)';
export const lamp=(x,y,z,w=1)=>LAMPS.push(new T.Vector4(x,y,z,w));
/* ---------- procedural surfaces in world space ---------- */
const S={
 plaster:[0xe4dccd,.9,`float n=fb(vW.xz*.7+vW.y*.5),st=fb(vec2((vW.x+vW.z)*3.,vW.y*.35));diffuseColor.rgb*=.93+.10*n;diffuseColor.rgb*=mix(1.,.80,smoothstep(.52,.8,st)*.5);`],
 concrete:[0xa79a88,.88,`float n=fb(vW.xz*1.4+vW.y*2.),m=fb(vec2((vW.x+vW.z)*2.,vW.y*5.));diffuseColor.rgb*=.72+.38*n+.16*(m-.5);`],
 wood:[0x4d3020,.55,`vec3 q=vW*vec3(1.,1.,1.);float g=fb(vec2((q.x+q.z)*9.,q.y*.9));diffuseColor.rgb*=.62+.75*g;roughnessFactor=.42+.3*g;`],
 teak:[0x8a6444,.6,`float g=fb(vec2(vW.x*2.+vW.y*7.,vW.z*11.));diffuseColor.rgb*=.62+.72*g;`],
 deck:[0x9c8169,.62,`vec2 q=vec2(vW.x,vW.z/.145);float row=floor(q.y),o=h21(vec2(row,3.))*2.4,bx=floor((q.x+o)/2.4);float id=h21(vec2(row,bx)),gr=fb(vec2(q.x*1.6+id*20.,q.y*5.));
  float e=smoothstep(0.,.07,fract(q.y))*smoothstep(1.,.93,fract(q.y))*smoothstep(0.,.004,fract((q.x+o)/2.4));float fw=fwidth(q.y);e=mix(e,.86,smoothstep(.12,.42,fw));id=mix(id,.5,smoothstep(.45,1.1,fw));diffuseColor.rgb*=(.70+.28*id+.36*(gr-.4))*mix(.28,1.,e);roughnessFactor=mix(.9,.38+.3*gr,e);`],
 stone:[0xb7a78f,.85,`float n=fb(vW.xz*3.),m=fb(vW.xz*17.+vW.y*9.);diffuseColor.rgb*=.68+.36*n+.22*m;`],
 metal:[0x16171a,.42,``],
 cushion:[0xd9c4a0,.95,`float w=sin(vW.x*520.)*sin(vW.z*520.);diffuseColor.rgb*=.93+.10*fb(vW.xz*3.)+.02*w;`],
 rubble:[0x7f7c74,.85,`vec2 q=vec2(vW.x+vW.z,vW.y)*1.9;q+=.25*fb(q*2.);vec2 v=vor(q);vec2 c=floor(q+.5);float n=fb(q*5.);diffuseColor.rgb*=(.55+.55*h21(c)+.35*(n-.5))*mix(.35,1.,smoothstep(.02,.12,v.x));`],
 brick:[0x77604f,.9,`vec2 q=vec2(vW.x+vW.z,vW.y)/vec2(.24,.085);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float m=mix(smoothstep(0.,.05,f.x)*smoothstep(0.,.14,f.y),.8,smoothstep(.15,.5,fwidth(vW.y)/.085));diffuseColor.rgb=mix(vec3(.36,.32,.27),diffuseColor.rgb*(.6+.6*h21(floor(q))),m);`],
 road:[0x6d655b,.95,`float n=fb(vW.xz*.8),m=h21(floor(vW.xz*42.));diffuseColor.rgb*=.62+.42*n+.10*m;`],
 pave:[0xb9b2a4,.9,`vec2 q=vW.xz/vec2(.42,.21);float s=mix(step(.5,fract((q.x*.5+floor(q.y)*.25)*.35)),.6,smoothstep(.3,1.,fwidth(q.y)));vec2 f=fract(q);diffuseColor.rgb*=mix(.42,1.,s)*mix(.6,1.,smoothstep(0.,.08,f.x)*smoothstep(0.,.12,f.y));`],
 soil:[0x4b3a26,1,`diffuseColor.rgb*=.6+.7*fb(vW.xz*4.);`],
 lawn:[0x5f7a2c,1,`float n=fb(vW.xz*1.3),m=fb(vW.xz*14.);diffuseColor.rgb*=.48+.42*n+.42*m;`],
 pot:[0xb3aa9b,.8,`diffuseColor.rgb*=.66+.5*fb(vec2(atan(vW.x,vW.z)*4.,vW.y*9.));`],
 tile:[0x6a584d,.72,`float n=fb(vW.xz*.55),m=fb(vW.xz*6.);diffuseColor.rgb*=.66+.42*n+.3*m;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.30,.20),smoothstep(.58,.8,fb(vW.xz*1.7+9.))*.45);`],
 ridge:[0x7d5b4a,.8,`diffuseColor.rgb*=.7+.55*fb(vW.xz*5.);`],
 rock:[0x857b6c,.95,`float n=fb(vW.xz*2.+vW.y*3.);diffuseColor.rgb*=.5+.8*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.2,.07),smoothstep(.55,.75,fb(vW.xz*3.))*.6);`],
};
const GR={o:[-19,-1.2,-14],s:.34,n:[150,42,132]};
/* every lamp baked once into a 3D texture: direction in rgb, strength in alpha */
function bake(){const[a,b,c]=GR.n,F=new Float32Array(a*b*c*4),D=new Uint8Array(a*b*c*4),R=5.4;for(const l of LAMPS){const p=[l.x,l.y,l.z].map((v,i)=>(v-GR.o[i])/GR.s-.5),k=Math.ceil(R/GR.s);for(let z=Math.max(0,p[2]-k|0);z<=Math.min(c-1,p[2]+k);z++)for(let y=Math.max(0,p[1]-k|0);y<=Math.min(b-1,p[1]+k);y++)for(let x=Math.max(0,p[0]-k|0);x<=Math.min(a-1,p[0]+k);x++){const X=(p[0]-x)*GR.s,Y=(p[1]-y)*GR.s,Z=(p[2]-z)*GR.s,r=X*X+Y*Y+Z*Z;if(r>29)continue;const w=l.w/(r+.10)*(1-r/30),q=Math.sqrt(r)+1e-3,i=(z*b*a+y*a+x)*4;F[i]+=X/q*w;F[i+1]+=Y/q*w;F[i+2]+=Z/q*w;F[i+3]+=w}}
 for(let i=0;i<F.length;i+=4){const w=F[i+3]||1;for(let j=0;j<3;j++)D[i+j]=127.5+127*F[i+j]/w;D[i+3]=Math.min(255,Math.sqrt(F[i+3]/16)*255)}
 const t=new T.Data3DTexture(D,a,b,c);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
const mats={};
export function mat(k){if(mats[k])return mats[k];const[c,ro,code]=S[k];const m=new T.MeshStandardMaterial({color:c,roughness:ro,metalness:k==='metal'?.5:0,envMapIntensity:.85,side:k==='tile'?T.DoubleSide:T.FrontSide});
 m.customProgramCacheKey=()=>'hh-'+k;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uG:U.uG,uLamp:U.uLamp});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wp=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;
   #endif
   vW=(modelMatrix*wp).xyz;`);
  s.fragmentShader=`uniform mediump sampler3D uG;uniform float uLamp;varying vec3 vW;\n`+NOISE+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{'+code+'}')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 wn=inverseTransformDirection(normal,viewMatrix),L=vec3(0.);vec4 g=textureLod(uG,(vW+wn*.12-vec3(${GR.o.map(v=>v.toFixed(2))}))/(vec3(${GR.n.map(v=>v.toFixed(1))})*${GR.s}),0.);L+=g.a*g.a*16.*max(0.,dot(wn,g.rgb*2.-1.)*.75+.25);
   reflectedLight.directDiffuse+=L*uLamp*${WARM}*diffuseColor.rgb*.75;}`)};
 return mats[k]=m}

/* ---------- a kit of instanced parts ---------- */
const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),soft=new RoundedBoxGeometry(1,1,1,3,.16),ball=new T.IcosahedronGeometry(.5,2),potG=new T.LatheGeometry([[0,-.5],[.3,-.5],[.44,-.3],[.5,.05],[.47,.38],[.42,.5],[.38,.5],[.40,.36],[0,.34]].map(p=>new T.Vector2(...p)),20);
const E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),W=new T.Vector3(),C=new T.Color();
export class Kit{constructor(){this.b=new Map()}
 put(k,g,x,y,z,a,b,c,o={}){const id=k+g.uuid;if(!this.b.has(id))this.b.set(id,{k,g,m:[],c:[]});const e=this.b.get(id);E.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');e.m.push(new T.Matrix4().compose(V.set(x,y,z),Q.setFromEuler(E),W.set(a,b,c)));e.c.push(o.c??1);return this}
 box(k,x,y,z,a,b,c,o){return this.put(k,box,x,y,z,a,b,c,o)}
 cyl(k,x,y,z,d,h,o){return this.put(k,cyl,x,y,z,d,h,d,o)}
 soft(k,x,y,z,a,b,c,o){return this.put(k,soft,x,y,z,a,b,c,o)}
 build(scene){for(const e of this.b.values()){const m=new T.InstancedMesh(e.g,mat(e.k),e.m.length);e.m.forEach((q,i)=>{m.setMatrixAt(i,q);const c=e.c[i];m.setColorAt(i,(typeof c==='number'&&c<50)?C.setScalar(c):C.set(c))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-3;scene.add(m)}}}
export const potGeo=potG,ballGeo=ball;

/* ---------- glass: reflections over a ray-traced room behind the pane ---------- */
export function glassMat(solar){return new T.ShaderMaterial({uniforms:{...U},defines:solar?{SOLAR:1}:{},vertexShader:`varying vec3 vW,vN;void main(){vec4 p=modelMatrix*
 #ifdef USE_INSTANCING
  instanceMatrix*
 #endif
 vec4(position,1.);vW=p.xyz;vN=normalize(mat3(modelMatrix)*
 #ifdef USE_INSTANCING
  mat3(instanceMatrix)*
 #endif
 normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:SKY+`uniform samplerCube uCube;uniform float uLamp;varying vec3 vW,vN;
 void main(){vec3 V=normalize(vW-cameraPosition),N=normalize(vN);if(dot(N,V)>0.)N=-N;vec3 n=normalize(N+.012*vec3(vn(vW.zy*1.7)-.5,vn(vW.xz*1.3)-.5,vn(vW.xy*1.9)-.5));
 vec3 R=reflect(V,n);float F=.045+.955*pow(1.-max(dot(-V,n),0.),5.);vec3 ref=textureCube(uCube,R).rgb,c;
 #ifdef SOLAR
  vec2 q=vec2(vW.z,length(vW.xy))*vec2(16.,3.);float g=smoothstep(.0,.14,abs(fract(q.x)-.5));c=mix(vec3(.008,.014,.035),vec3(.05,.07,.11),1.-g)+sky(R)*(F*.9+.10)+vec3(1.,.7,.4)*pow(max(dot(R,uSun),0.),260.)*3.;
 #else
  bool X=abs(N.x)>abs(N.z);vec3 p=X?vec3(vW.z,vW.y,0.):vec3(vW.x,vW.y,0.);vec3 d=X?vec3(V.z,V.y,abs(V.x)):vec3(V.x,V.y,abs(V.z));
  float fl=p.y<3.6?.05:(p.y<7.?3.75:7.15);vec3 lo=vec3(floor(p.x/4.)*4.,fl,0.),hi=lo+vec3(4.,3.05,4.4);vec3 t3=(mix(lo,hi,step(0.,d))-p)/d;float t=min(t3.x,min(t3.y,t3.z));vec3 h=p+d*t;
  vec3 a=vec3(.80,.68,.52);if(t==t3.y)a=d.y<0.?vec3(.30,.25,.20):vec3(.42,.24,.13);else if(t==t3.z){a*=.8;if(h.y-fl<1.05&&abs(fract(p.x/4.)-.5+(h.x-p.x)/4.)<.34)a=mix(vec3(.9,.86,.78),vec3(.85,.35,.06),step(.55,h.y-fl)*step(h.y-fl,.75));}
  vec3 lp=vec3(lo.x+2.,fl+2.3,3.9);float r=dot(h-lp,h-lp);c=a*(.05+.95/(1.+r*1.1))*vec3(1.,.60,.29)*uLamp*1.5;
  float cu=abs(fract(vW.x*.5+vW.z*.5)-.5);c=mix(c,vec3(.45,.36,.27)*.35*uLamp*(.8+.2*sin((vW.x+vW.z)*42.)),smoothstep(.41,.43,cu));
  c=c*(1.-F)+ref*(F+.15)+vec3(1.,.66,.36)*pow(max(dot(R,uSun),0.),420.)*6.;
 #endif
 gl_FragColor=vec4(c,1.);}`})}

/* ---------- pool: refraction to a tiled floor, absorption, caustics, reflection ---------- */
export function poolMat(){const P=POOL;return new T.ShaderMaterial({uniforms:{...U},vertexShader:`varying vec3 vW;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:SKY+`uniform samplerCube uCube;uniform mat4 uShM;uniform highp sampler2DShadow uSh;uniform float uLamp;varying vec3 vW;
 float sh(vec3 p){vec4 q=uShM*vec4(p,1.);float s=0.;for(int i=0;i<4;i++)s+=texture(uSh,vec3(q.xy+(vec2(i&1,i>>1)-.5)*.0011,q.z-.0009));return s*.25;}
 float ca(vec2 u){float t=uT*.55+23.;vec2 p=mod(u*2.2,6.28318)-250.,i=p;float c=1.;for(int n=0;n<5;n++){float a=t*(1.-3.5/float(n+1));i=p+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(p.x/(sin(i.x+a)/.005),p.y/(cos(i.y+a)/.005)));}c/=5.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
 vec2 rip(vec2 p){float t=uT;vec2 g=vec2(0.);for(int i=0;i<6;i++){float f=1.3+float(i)*1.15,a=float(i)*2.4+.3;vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(p,d)*f*2.1+t*(1.+f*.42)+3.*vn(p*.6+float(i)))/(1.+f*.5);}return g*.016;}
 void main(){vec3 V=normalize(vW-cameraPosition);vec2 g=rip(vW.xz);vec3 N=normalize(vec3(g.x,1.,g.y));vec3 r=refract(V,N,.752),lo=vec3(${P.x0},${(P.y-P.d).toFixed(2)},${P.z0}),hi=vec3(${P.x1},${P.y.toFixed(2)},${P.z1});
 vec3 t3=(mix(lo,hi,step(0.,r))-vW)/r;float t=min(t3.x,min(t3.y,t3.z));vec3 q=vW+r*t;vec2 uv=t==t3.y?q.xz:(t==t3.x?q.zy:q.xy);
 vec2 tl=uv/.16;float id=h21(floor(tl)),gr=mix(smoothstep(0.,.09,fract(tl.x))*smoothstep(0.,.09,fract(tl.y)),.85,smoothstep(.15,.5,fwidth(vW.x)/.16));id=mix(id,.5,smoothstep(.4,1.,fwidth(vW.x)/.16));vec3 c=mix(vec3(.05,.21,.20),vec3(.11,.33,.31),id)*mix(.6,1.,gr);
 float s=sh(vW),dep=${P.y.toFixed(2)}-q.y;vec3 li=vec3(.34,.46,.52)+vec3(1.,.74,.48)*s*(.75+2.6*ca(q.xz+q.y*.4));
 for(int i=0;i<4;i++){vec3 d=vec3(${P.x0+1.2}+float(i)*3.05,${(P.y-.55).toFixed(2)},${P.z0+.05})-q;li+=vec3(1.,.72,.36)*uLamp*.7/(dot(d,d)+.3);}
 c*=li;float path=t+dep;c=c*exp(-path*vec3(.46,.10,.13))+vec3(.012,.085,.08)*(1.-exp(-path*.5))*(.6+.8*s);
 vec3 R=reflect(V,N);R.y=abs(R.y);vec3 hr=(vec3(sign(R.x)*42.,60.,sign(R.z)*42.)-vW)/R;float ht=min(hr.x,min(hr.y,hr.z));vec3 Rp=vW+R*ht-vec3(${(P.x0+P.x1)/2},${(P.y+1).toFixed(2)},${(P.z0+P.z1)/2});
 float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);vec3 ref=min(textureCube(uCube,Rp).rgb,vec3(3.));c=mix(c,ref,clamp(F*1.15+.03,0.,1.));
 c+=vec3(1.,.68,.38)*pow(max(dot(normalize(R),uSun),0.),700.)*22.*s;
 vec2 e=min(vW.xz-lo.xz,hi.xz-vW.xz);c*=mix(.62,1.,smoothstep(0.,.10,min(e.x,e.y)));gl_FragColor=vec4(c,1.);}`})}

/* ---------- the property, from a shape grammar ---------- */
export function property(scene,Qx){
 const K=new Kit,r=rng(11),glass=[],plants=[],glow=[],pots=[];
 const light=(x,y,z,w,s=1)=>{lamp(x,y,z,w);glow.push([x,y,z,s])},star=(x,y,z,s=.6)=>glow.push([x,y,z,s]);
 // facade frame: u along the wall, w out of it
 const frame=(axis,at)=>({b:(k,u,y,w,su,sy,sw,o)=>axis==='x'?K.box(k,at-w,y,u,sw,sy,su,o):K.box(k,u,y,at+w,su,sy,sw,o),g:(u,y,w,su,sy)=>glass.push(axis==='x'?[at-w,y,u,.02,sy,su]:[u,y,at+w,su,sy,.02]),p:(u,w)=>axis==='x'?[at-w,u]:[u,at+w],axis});
 const opening=(f,u0,u1,y,h,w0,w1,s0,s1,wd=0)=>{const T=.22,b=(a,b,c,d)=>b>a&&d>c&&f.b('plaster',(a+b)/2,y+(c+d)/2,wd-T/2,b-a,d-c,T);b(u0,w0,0,h);b(w1,u1,0,h);b(w0,w1,0,s0);b(w0,w1,s1,h);
  const W=w1-w0,H=s1-s0,c=(w0+w1)/2,m=y+(s0+s1)/2;f.b('wood',c,y+s1,wd-.03,W+.16,.1,.2);f.b('wood',c,y+s0,wd-.03,W+.16,.08,.22);f.b('wood',w0,m,wd-.03,.1,H,.2);f.b('wood',w1,m,wd-.03,.1,H,.2);return{W,H,c,m}};
 const R={
  wall:(f,a,b,y,h)=>f.b('plaster',(a+b)/2,y+h/2,-.11,b-a,h,.22),
  win:(f,a,b,y,h,wd=0)=>{const c=(a+b)/2,W=Math.min(1.1,b-a-.6);const o=opening(f,a,b,y,h,c-W/2,c+W/2,1.0,2.2,wd);f.g(c,o.m,wd-.1,W,1.2);f.b('wood',c,o.m,wd-.06,.06,1.2,.07);f.b('wood',c,o.m+.22,wd-.06,W,.05,.07)},
  doors:(f,a,b,y,h,wd=0,n=4)=>{const g=Math.min(b-a-.5,n*.92),c=(a+b)/2,o=opening(f,a,b,y,h,c-g/2,c+g/2,.02,2.82,wd),pw=g/n;f.g(c,y+1.42,wd-.1,g,2.75);f.b('wood',c,y+2.2,wd-.05,g,.11,.12);
   for(let i=0;i<n;i++){const u=c-g/2+pw*(i+.5);for(const s of[-1,1])f.b('wood',u+s*(pw/2-.05),y+1.12,wd-.06,.09,2.1,.08);f.b('wood',u,y+.42,wd-.06,pw-.1,.74,.06);f.b('wood',u,y+.42,wd-.025,pw-.34,.46,.03,{c:1.25});f.b('wood',u,y+1.45,wd-.06,pw,.06,.07);f.b('wood',u,y+2.5,wd-.06,.05,.6,.07)}},
  deep:(f,a,b,y,h,o={})=>{const D=o.d||2.5;(o.n||3)&&R.doors(f,a+.1,b-.1,y,h,-D,o.n||3);f.b('plaster',a,y+h/2,-D/2,.22,h,D,{c:.85});f.b('plaster',b,y+h/2,-D/2,.22,h,D,{c:.85});f.b('plaster',(a+b)/2,y+h-.06,-D/2,b-a,.1,D,{c:.7});
   for(let i=0,n=Math.max(2,Math.round((b-a)/1.0));i<n;i++){const u=lerp(a+.5,b-.5,i/(n-1));if(r()<(o.pl??.7)){const[x,z]=f.p(u,-.32);pots.push([x,y+.2,z,.36,.4]);plants.push([x,y+.36,z,.55+r()*.35,r()*6,r()<.18?1:0])}}
   const[x,z]=f.p((a+b)/2,-D+.5);lamp(x,y+2.4,z,1.5);star(x,y+2.35,z,.7);
   if(o.seat){for(const u of[lerp(a,b,.3),lerp(a,b,.72)]){const[x,z]=f.p(u,-1.35);chair(x,y,z,f.axis==='x'?-Math.PI/2:0)}const[tx,tz]=f.p(lerp(a,b,.51),-1.2);K.box('wood',tx,y+.42,tz,.62,.05,.62).box('wood',tx,y+.2,tz,.07,.4,.07)}},
 };
 const chair=(x,y,z,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),b=(k,u,v,w,a,h,d,rx=0)=>K.box(k,x+u*c+w*s,y+v,z-u*s+w*c,a,h,d,{ry,rx});for(const q of[-.3,.3]){b('wood',q,.3,.3,.06,.6,.06);b('wood',q,.4,-.3,.06,.8,.06,-.15);b('wood',q,.62,.0,.07,.04,.74)}for(let i=0;i<6;i++)b('wood',0,.36,-.28+i*.11,.56,.025,.085);for(let i=0;i<6;i++)b('wood',0,.5+i*.095,-.32-i*.024,.56,.07,.02,-.24);K.soft('cushion',x-.17*s,y+.55,z-.17*c,.36,.34,.13,{ry,rx:-.3,c:0xc98f3a})};
 const split=(f,y,h,bays,u)=>{for(const[t,w,o]of bays){R[t](f,u,u+w,y,h,...(t==='deep'?[o]:[]));u+=w}};
 const WF=frame('x',3.5),SF=frame('z',12);
 // floors and balconies
 const slab=(y,o=1.9)=>{K.box('plaster',11.25,y-.15,2,15.5,.3,20);K.box('plaster',3.5-o/2,y-.14,2+o/2,o,.24,20+o);K.box('plaster',11.25,y-.14,12+o/2,15.5,.24,o);K.box('plaster',3.5-o+.02,y+.06,2+o/2,.16,.16,20+o);K.box('plaster',11.25-o/2,y+.06,12+o-.02,15.5+o,.16,.16);
  K.box('stone',10.3,y+.012,2.9,17,.02,21.6,{c:.78});};
 slab(DY);slab(F2);K.box('stone',11,.02,2.6,18,.06,23,{c:.8});
 const rail=(x0,z0,x1,z1,y,post='plaster')=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2.5)),al=Math.abs(x1-x0)>Math.abs(z1-z0);for(let i=0;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t);if(post==='plaster'){K.box('plaster',x,y+.55,z,.24,1.1,.24);K.box('plaster',x,y+1.13,z,.3,.07,.3)}else K.box('metal',x,y+.55,z,.08,1.1,.08)}
  for(const h of[.16,.98])K.box('metal',(x0+x1)/2,y+h,(z0+z1)/2,al?L:.045,.045,al?.045:L);const m=Math.floor(L/(.125*Qx.bar));for(let i=1;i<m;i++){const t=i/m;K.box('metal',lerp(x0,x1,t),y+.57,lerp(z0,z1,t),.018,.82,.018)}};
 for(const y of[DY,F2]){rail(1.72,y===DY?.3:-8,1.72,13.78,y);rail(1.72,13.78,19,13.78,y)}
 // west face, one grammar per storey
 split(WF,F2,3.2,[['wall',1.4],['win',2.6],['wall',1.2],['doors',4.8],['deep',5.4,{n:4,seat:1,pl:.35}],['deep',4.6,{n:3,seat:1,pl:.6}]],-8);
 split(WF,DY,3.25,[['wall',1.4],['win',2.6],['wall',2.4],['deep',5.0,{n:3,pl:.5}],['deep',4.4,{n:3,pl:1}],['deep',4.2,{n:3,pl:1}]],-8);
 split(WF,.05,3.4,[['wall',5],['win',3],['wall',1.4],['deep',5.4,{n:3,pl:.5}],['win',2.4],['wall',2.8]],-8);
 split(SF,F2,3.2,[['deep',5.2,{n:4,seat:1,pl:.4}],['doors',5.0],['win',2.6],['wall',2.7]],3.5);
 split(SF,DY,3.25,[['deep',5.2,{n:3,pl:.9}],['doors',5.0],['doors',5.3]],3.5);
 split(SF,.05,3.4,[['win',3],['doors',4.6],['win',3],['wall',4.9]],3.5);
 K.box('plaster',19,5.2,2,.25,10.4,20);K.box('plaster',11.2,5.2,-8,15.5,10.4,.25);K.box('plaster',11.3,EV-.16,2,15.6,.12,20.2,{c:.8});
 for(const z of[-6.6,.4,1.4,6.2,11.6])if(z!==1.4){light(3.2,F2+2.15,z,1.15,.75);K.box('metal',3.33,F2+2.15,z,.14,.3,.12)}for(const z of[-1.9]){light(3.2,DY+2.2,z,1.1,.7);K.box('metal',3.33,DY+2.2,z,.14,.3,.12)}
 K.soft('plaster',3.1,F2-.75,-4.4,.36,.6,.9,{c:.9});K.cyl('metal',3.28,5,-1.2,.09,7);
 for(const[x,z]of[[1.72,2.8],[1.72,8.2],[1.72,13.78],[7,13.78],[12.5,13.78],[18.8,13.78]]){K.box('concrete',x,1.85,z,.34,3.7,.34);K.box('plaster',x,F2-1.7,z,.26,3.4,.26);K.box('wood',x,F2+1.6,z,.17,3.2,.17)}

 // hip roofs in individually placed tiles
 const tileG=(()=>{const g=new T.BufferGeometry(),p=[],ix=[],n=5;for(let j=0;j<2;j++)for(let i=0;i<=n;i++){const t=i/n;p.push((t-.5)*1.12,.055*Math.sin(t*6.283-.5)+(j?0:.05),(j-.5)*1.12)}for(let i=0;i<=n;i++){const t=i/n;p.push((t-.5)*1.12,.055*Math.sin(t*6.283-.5)-.02,-.56)}for(let i=0;i<n;i++)ix.push(i,i+n+1,i+1,i+1,i+n+1,i+n+2,i,i+1,i+2*n+2,i+1,i+2*n+3,i+2*n+2);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g})();
 const tm=[],tc=[];const hip=(cx,cz,hw,hl,y,rise,tw=.30*Qx.tile,tl=.36*Qx.tile)=>{const ridge=Math.max(0,hl-hw),A=[[-hw,-hl],[hw,-hl],[hw,hl],[-hw,hl]],top=[[0,-ridge],[0,ridge]];
  const under=new T.BufferGeometry(),P=[...A.map(a=>[cx+a[0],y-.05,cz+a[1]]),...top.map(a=>[cx,y+rise-.06,cz+a[1]])].flat();under.setAttribute('position',new T.Float32BufferAttribute(P,3));under.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0,0,1,2,0,2,3]);under.computeVertexNormals();const um=new T.Mesh(under,new T.MeshStandardMaterial({color:0x4a3222,roughness:.8,side:T.DoubleSide,flatShading:true}));um.castShadow=um.receiveShadow=true;scene.add(um);
  const S=Math.hypot(hw,rise),rows=Math.ceil(S/tl);
  for(const[ux,uz,vx,vz,half,out]of[[0,1,1,0,hl,hw],[0,-1,-1,0,hl,hw],[-1,0,0,1,hw,hl],[1,0,0,-1,hw,hl]]){const up=new T.Vector3(vx*hw/S,rise/S,vz*hw/S),al=new T.Vector3(ux,0,uz),nn=new T.Vector3().crossVectors(up,al).normalize();if(nn.y<0){al.negate();nn.negate()}
   for(let j=0;j<rows;j++){const s=(j+.4)*tl,f=s/S;if(f>1)break;const w=half-f*hw,n=Math.floor(2*w/tw);for(let i=0;i<=n;i++){const a=(i-n/2)*tw;const p=new T.Vector3(cx-vx*out,y,cz-vz*out).addScaledVector(up,s).addScaledVector(al,a).addScaledVector(nn,.03+r()*.012);tm.push(new T.Matrix4().makeBasis(al.clone().multiplyScalar(tw),nn,up.clone().multiplyScalar(tl)).setPosition(p));tc.push(.78+r()*.4)}}}
  const cap=(a,b)=>{const d=new T.Vector3().subVectors(b,a),L=d.length(),n=Math.round(L/.36),ry=Math.atan2(d.x,d.z),rx=-Math.asin(d.y/L);for(let i=0;i<n;i++){const p=a.clone().addScaledVector(d,(i+.5)/n);K.put('ridge',cyl,p.x,p.y+.07,p.z,.25,.38,.2,{ry,rx:rx+Math.PI/2,c:.85+r()*.3})}K.box('plaster',(a.x+b.x)/2,(a.y+b.y)/2+.01,(a.z+b.z)/2,.34,.12,L,{ry,rx})};
  const v=a=>new T.Vector3(cx+a[0],y+.04,cz+a[1]),t0=new T.Vector3(cx,y+rise+.03,cz-ridge),t1=new T.Vector3(cx,y+rise+.03,cz+ridge);cap(v(A[0]),t0);cap(v(A[1]),t0);cap(v(A[2]),t1);cap(v(A[3]),t1);if(ridge>.2)cap(t0,t1);
  for(const[x,z,a,c]of[[cx-hw,cz,.14,2*hl+.1],[cx+hw,cz,.14,2*hl+.1],[cx,cz-hl,2*hw+.1,.14],[cx,cz+hl,2*hw+.1,.14]])K.box('ridge',x,y-.06,z,a,.16,c,{c:.55})};
 hip(11,2.4,10,12.4,EV,4.5);hip(9.6,-4.6,4.0,3.4,EV+4.15,1.7);
 for(const x of[6.6,9.6,12.6])for(const z of[-7,-2.2]){K.box('plaster',x,EV+2.4,z,.32,3.6,.32)}K.box('plaster',9.6,EV+3.95,-4.6,7,.24,5.6);K.box('plaster',11.8,EV+2.9,-4.6,2,1.9,4.6,{c:.8});
 // solar heater on the west slope
 const sl=Math.atan2(4.5,10);const solar=[];for(const z of[-2.0,-.75]){const x=5.0,y=EV+(x-1)*.45+.22;solar.push([x,y,z,2.2,.07,1.15,sl]);K.box('metal',x,y-.05,z,2.26,.05,1.2,{rz:sl})}{const x=6.35,y=EV+(x-1)*.45+.52;K.put('metal',cyl,x,y,-1.35,.56,2.7,.56,{rx:Math.PI/2,c:12});}

 // pool deck
 const D=(x0,x1,z0,z1)=>{K.box('concrete',(x0+x1)/2,DY-.33,(z0+z1)/2,x1-x0,.6,z1-z0);K.box('deck',(x0+x1)/2,DY-.02,(z0+z1)/2,x1-x0-.02,.04,z1-z0-.02)};
 const P=POOL;D(-16,1.55,P.z1+.3,0);D(P.x1+.3,1.55,-12,P.z1+.3);for(const[x,z,a,b]of[[-.0,P.z1+.16,0,1],[0,P.z0-.18,0,1]])K.box('stone',(P.x0+P.x1)/2,DY-.06,z,P.x1-P.x0+.9,.2,.36,{c:1.05});K.box('stone',P.x0-.18,DY-.06,(P.z0+P.z1)/2,.36,.2,P.z1-P.z0+.7,{c:1.05});K.box('stone',P.x1+.16,DY-.06,(P.z0+P.z1)/2,.32,.2,P.z1-P.z0+.7,{c:1.05});
 K.box('concrete',(P.x0+P.x1)/2,DY-1.75,P.z0-.25,P.x1-P.x0+1,3.1,.25);K.box('concrete',P.x0-.35,DY-1.75,(P.z0+P.z1)/2,.3,3.1,P.z1-P.z0+1);K.box('concrete',(P.x0+P.x1)/2,DY-1.75,(P.z0+P.z1)/2,P.x1-P.x0+.6,.25,P.z1-P.z0+.6);
 K.box('concrete',-7.2,DY-.36,.04,17.6,.66,.24,{c:1.12});K.box('concrete',-16,DY-.36,-3.3,.24,.66,6.8,{c:1.12});
 for(const x of[-15.5,-11.3,-7.1,-2.9,.9])for(const z of[-.45,-6.2,-11.6]){K.box('concrete',x,-1,z,.55,8.8,.55);if(z>-1)light(x+.05,.35,z+.62,1.0,.55)}
 K.box('stone',-7.5,.0,-6,18,.14,12.4,{c:.62});for(const z of[-10,-5])lamp(-7,2.6,z,2.2);K.box('plaster',-5,1.7,-11.8,20,3.4,.2,{c:.7});
 const lounge=(x,z,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(u,w)=>[x+u*c+w*s,z-u*s+w*c],b=(k,u,y,w,a,h,d,o={})=>{const[X,Z]=at(u,w);K[k==='cushion'?'soft':'box'](k,X,DY+y,Z,a,h,d,{ry,...o})};
  for(const q of[-.36,.36]){b('teak',q,.27,.0,.07,.09,2.05);for(const w of[-.85,.85])b('teak',q,.13,w,.08,.26,.08)}for(let i=0;i<9;i++)b('teak',0,.32,-.1+i*.13,.72,.03,.1);b('cushion',0,.41,.36,.74,.15,1.34);b('cushion',0,.70,-.62,.74,.15,.92,{rx:.78});b('teak',0,.62,-.66,.7,.04,.9,{rx:.78});b('cushion',0,.53,.72,.34,.1,.24,{c:1.7})};
 for(const x of[-13,-10.2,-7.4,-4.6])lounge(x,-3.9+(x*.7%1)*.2,.1);for(const x of[-11.6,-6]){K.box('teak',x,DY+.36,-4.2,.5,.05,.5);for(const a of[-.2,.2])for(const b of[-.2,.2])K.box('teak',x+a,DY+.18,-4.2+b,.05,.36,.05)}
 for(const[x,z]of[[-15.2,-.9],[-.2,-.7],[1.0,-6.2]]){K.box('metal',x,DY+.04,z,.24,.05,.24);K.box('metal',x,DY+.42,z,.26,.05,.26);for(const a of[-.1,.1])for(const b of[-.1,.1])K.box('metal',x+a,DY+.22,z+b,.02,.4,.02);light(x,DY+.22,z,.8,.8)}
 for(const[x,z]of[[-14.2,-1.6],[-1.9,-1.9]])K.put('pot',potG,x,DY+.42,z,1.15,.86,1.15);
 // cabana
 for(const x of[-3.1,-.2])for(const z of[-11.5,-8.4])K.box('teak',x,DY+1.3,z,.16,2.6,.16,{c:.8});K.box('teak',-1.65,DY+2.62,-9.95,3.5,.14,3.7,{c:.75});for(let i=0;i<13;i++)K.box('teak',-3.25+i*.267,DY+2.76,-9.95,.17,.06,3.9);for(let i=0;i<22;i++)K.box('teak',-3.05+i*.134,DY+1.3,-11.55,.06,2.5,.04,{c:.7});for(let i=0;i<16;i++)K.box('teak',-.18,DY+1.3,-11.4+i*.13,.04,2.5,.06,{c:.7});
 K.box('teak',-1.6,DY+.2,-10.3,2.3,.26,1.8);K.soft('cushion',-1.6,DY+.44,-10.3,2.2,.24,1.75);for(const[x,z]of[[-2.2,-10.95],[-1.55,-11],[-.9,-10.9]])K.soft('cushion',x,DY+.72,z,.55,.44,.18,{rx:-.3,c:x<-2?0xd8b27a:1.15});light(-.9,DY+1.9,-9.0,2.6,1.3);K.cyl('teak',-.9,DY+1.95,-9.0,.18,.3);K.cyl('metal',-.9,DY+2.35,-9.0,.02,.5);

 // garden
 K.box('soil',-7.2,-.02,7.8,17.8,.12,15.4);const lawnG=new T.CircleGeometry(1,48);{const m=new T.Mesh(lawnG,mat('lawn'));m.rotation.x=-Math.PI/2;m.scale.set(6.6,5.9,1);m.position.set(-6.9,.07,7.4);m.receiveShadow=true;scene.add(m)}
 const path=new T.CatmullRomCurve3([[-3.4,14.4],[-3.6,11.5],[-2.6,8.6],[-1.5,5.8],[-1.7,3],[-.6,.8],[1.4,-.4]].map(p=>new T.Vector3(p[0],.1,p[1])));for(let i=0;i<21;i++){const p=path.getPointAt(i/20.5),t=path.getTangentAt(i/20.5);K.soft('stone',p.x,.1,p.z,1.15+r()*.2,.1,.56,{ry:Math.atan2(t.x,t.z)+(r()-.5)*.14,c:.9+r()*.25});if(i%4===1){const s=i%8===1?1:-1;light(p.x+t.z*.95*s,.3,p.z-t.x*.95*s,.55,.6)}}
 for(const[x,z,s]of[[-10.6,9.8,1.1],[-9.3,10.6,.9],[-11.6,10.8,.75],[-8.6,9.5,.55]])K.put('rock',ball,x,.2*s,z,1.3*s,.95*s,1.05*s,{ry:x*3});for(const[x,z]of[[-13.8,3],[-11.2,8.2],[-8.4,11.9],[-13.2,11.6],[-5.2,1.4],[-9.6,1.3],[.9,5.6],[.7,9.6]])light(x,.32,z,.6,.55);
 // walls, gate, pillar
 K.box('brick',-16.1,.2,7.8,.26,3.2,15.6);K.box('plaster',-16.1,1.84,7.8,.36,.12,15.7);for(const z of[.6,5.6,10.6,15.5]){K.box('plaster',-16.1,.4,z,.42,3.4,.42);K.box('plaster',-16.1,2.14,z,.54,.1,.54)}
 K.box('brick',-11.7,.5,15.5,8.6,2.4,.26);K.box('plaster',-11.7,1.74,15.5,8.7,.12,.36);K.box('stone',8.8,.55,15.5,20,1.6,.32,{c:1.15});K.box('plaster',8.8,1.39,15.5,20.1,.1,.42);
 for(const x of[-7.3,-1.4]){K.box('plaster',x,1.15,15.5,.8,2.6,.8);K.box('plaster',x,2.5,15.5,1,.12,1);K.box('metal',x,2.6,15.5,.34,.05,.34);K.box('metal',x,3.12,15.5,.36,.06,.36);for(const a of[-.14,.14])for(const b of[-.14,.14])K.box('metal',x+a,2.86,15.5+b,.025,.5,.025);light(x,2.86,15.5,1.5,1.3)}
 for(let i=0;i<14;i++)K.box('wood',-6.7+i*.365,.95,15.5,.33,1.75,.07,{c:.6+r()*.12});for(const y of[.35,1.55])K.box('wood',-4.35,y,15.56,5.1,.12,.08,{c:.5});
 {const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#15130f';g.fillRect(0,0,256,128);g.fillStyle='#ead9b4';g.textAlign='center';g.font='30px Marcellus,Georgia,serif';g.fillText('HANTHANA',128,60);g.fillText('HOUSE',128,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(.72,.38),new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.5,roughness:.5}));m.position.set(-1.4,1.5,15.92);scene.add(m)}
 // lane, then the Family Wing across it
 K.box('road',4,-.03,19.4,72,.1,5.6);K.box('stone',4,.0,16.5,72,.16,.24,{c:.8});K.box('pave',18,.02,23.6,26,.1,3);
 {const f={b:(k,u,y,w,su,sy,sw,o)=>K.box(k,u,y,26-w,su,sy,sw,o),g:(u,y,w,a,b)=>glass.push([u,y,26-w,a,b,.02]),p:(u,w)=>[u,26-w],axis:'z'},wst={b:(k,u,y,w,su,sy,sw,o)=>K.box(k,8-w,y,u,sw,sy,su,o),g:(u,y,w,a,b)=>glass.push([8-w,y,u,.02,b,a]),p:(u,w)=>[8-w,u],axis:'x'};
  K.box('rubble',18,1.65,31,20,3.3,10);for(const y of[3.5,6.9,10.2])K.box('plaster',18,y-.14,30.6,21.6,.28,12.4);K.box('plaster',18,8.6,32,20,3.2,8);
  split(f,3.5,3.25,[['doors',4],['doors',4],['doors',4],['wall',8]],8);split(wst,3.5,3.25,[['win',3],['doors',4],['win',3]],26);K.box('plaster',18,5.1,31.2,19.7,3.2,9.4);K.box('wood',14,1.45,25.95,8,2.8,.12);glass.push([14,1.6,25.88,7.6,2.3,.02]);
  for(const y of[3.5,6.9,10.2]){rail(7.4,24.6,28.6,24.6,y);rail(7.4,24.6,7.4,36.6,y)}for(const u of[10,14,18]){light(u,5.7,25.7,1.0,.7)}
  for(let i=0;i<4;i++){const x=9.5+i*3.2;pots.push([x,.3,24.6,.5,.6]);plants.push([x,.55,24.6,1.2,i,0])}}
 for(const p of pots)K.put('pot',potG,p[0],p[1],p[2],p[3],p[4],p[3],{c:1.25});
 K.box('concrete',2,-2.2,2,40,4.1,28,{c:.6});
 U.uG.value=bake();K.build(scene);
 {const m=new T.InstancedMesh(tileG,mat('tile'),tm.length);tm.forEach((q,i)=>{m.setMatrixAt(i,q);m.setColorAt(i,C.setScalar(tc[i]))});m.castShadow=false;m.receiveShadow=true;m.renderOrder=-4;m.frustumCulled=false;scene.add(m)}
 const inst=(a,mt)=>{const m=new T.InstancedMesh(box,mt,a.length);a.forEach((g,i)=>{E.set(0,0,g[6]||0);m.setMatrixAt(i,new T.Matrix4().compose(V.set(g[0],g[1],g[2]),Q.setFromEuler(E),W.set(g[3],g[4],g[5])))});m.frustumCulled=false;scene.add(m);return m};
 inst(glass,glassMat());inst(solar,glassMat(true));
 const pool=new T.Mesh(new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0).rotateX(-Math.PI/2),poolMat());pool.position.set((P.x0+P.x1)/2,P.y,(P.z0+P.z1)/2);scene.add(pool);
 return{pool,plants,glow,path,tiles:tm.length}}
