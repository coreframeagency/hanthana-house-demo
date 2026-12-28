import * as T from 'three';
import {rng,NOISE,U,SKY,fbm,lerp} from './util.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const DY=3.7,F2=7.1,EV=10.35;               // deck / first floor, second floor, eaves
export const DP=2.35,UP=3.15;                    // lower pool terrace, upper terrace (measured off the aerial)
export const POOL={x0:-9,x1:-1.3,z0:-8.1,z1:-3.7,y:DP-.07,d:1.35};
const LAMPS=[],WARM='vec3(1.,.56,.22)';
export const lamp=(x,y,z,w=1)=>LAMPS.push(new T.Vector4(x,y,z,w));
/* ---------- procedural surfaces in world space ---------- */
const S={
 plaster:[0xe4dccd,.9,`float n=fb(vW.xz*.7+vW.y*.5),st=fb(vec2((vW.x+vW.z)*3.,vW.y*.35));diffuseColor.rgb*=.93+.10*n;diffuseColor.rgb*=mix(1.,.80,smoothstep(.52,.8,st)*.5);`],
 concrete:[0x8d877d,.88,`float n=fb(vW.xz*1.4+vW.y*2.),m=fb(vec2((vW.x+vW.z)*2.,vW.y*5.));diffuseColor.rgb*=.72+.38*n+.16*(m-.5);`],
 wood:[0x50342a,.5,`vec3 q=vW*vec3(1.,1.,1.);float g=fb(vec2((q.x+q.z)*9.,q.y*.9));diffuseColor.rgb*=.62+.75*g;roughnessFactor=.42+.3*g;`],
 teak:[0x8a6444,.6,`float g=fb(vec2(vW.x*2.+vW.y*7.,vW.z*11.));diffuseColor.rgb*=.62+.72*g;`],
 deck:[0x9c8169,.62,`vec2 q=vec2(vW.x,vW.z/.145);float row=floor(q.y),o=h21(vec2(row,3.))*2.4,bx=floor((q.x+o)/2.4);float id=h21(vec2(row,bx)),gr=fb(vec2(q.x*1.6+id*20.,q.y*5.));
  float e=smoothstep(0.,.07,fract(q.y))*smoothstep(1.,.93,fract(q.y))*smoothstep(0.,.004,fract((q.x+o)/2.4));float fw=fwidth(q.y);e=mix(e,.86,smoothstep(.12,.42,fw));id=mix(id,.5,smoothstep(.45,1.1,fw));diffuseColor.rgb*=(.70+.28*id+.36*(gr-.4))*mix(.28,1.,e);roughnessFactor=mix(.9,.38+.3*gr,e);`],
 terrace:[0xcfccc4,.5,`vec2 q=vW.xz/vec2(1.2,.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=smoothstep(.5,.488,f.x)*smoothstep(.5,.476,f.y),id=h21(floor(q)),n=fb(vW.xz*2.2);j=mix(j,.93,smoothstep(.02,.09,fwidth(vW.x)));diffuseColor.rgb*=(.80+.07*id+.2*n)*mix(.62,1.,j);roughnessFactor=.34+.3*n;`],
 paver:[0x8d9180,.9,`vec2 q=vW.xz/.115;q=mat2(.7071,.7071,-.7071,.7071)*q;vec2 f=abs(fract(q)-.5);float fw=smoothstep(.12,.5,fwidth(q.x)),j=mix(smoothstep(.5,.40,max(f.x,f.y)),.8,fw),id=mix(h21(floor(q)),.5,fw),n=fb(vW.xz*.7),m=fb(vW.xz*4.);diffuseColor.rgb*=(.56+.34*id+.34*n)*mix(.45,1.,j);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.20,.08),smoothstep(.5,.75,m)*.35);`],
 sheetroof:[0x3b3e41,.5,`diffuseColor.rgb*=(.7+.4*fb(vW.xz*2.))*mix(.6,1.,smoothstep(0.,.12,abs(fract(vW.x/.25)-.5)));`],
 stone:[0xb7a78f,.85,`float n=fb(vW.xz*3.),m=fb(vW.xz*17.+vW.y*9.);diffuseColor.rgb*=.68+.36*n+.22*m;`],
 metal:[0x16171a,.42,``],
 cushion:[0xd9c4a0,.95,`float w=sin(vW.x*520.)*sin(vW.z*520.);diffuseColor.rgb*=.93+.10*fb(vW.xz*3.)+.02*w;`],
 rubble:[0x7f7c74,.85,`vec2 q=vec2(vW.x+vW.z,vW.y)*1.9;q+=.25*fb(q*2.);vec2 v=vor(q);vec2 c=floor(q+.5);float n=fb(q*5.);diffuseColor.rgb*=(.55+.55*h21(c)+.35*(n-.5))*mix(.35,1.,smoothstep(.02,.12,v.x));`],
 brick:[0x6f6257,.9,`vec2 q=vec2(vW.x+vW.z,vW.y)/vec2(.24,.085);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float m=mix(smoothstep(0.,.05,f.x)*smoothstep(0.,.14,f.y),.8,smoothstep(.15,.5,fwidth(vW.y)/.085));diffuseColor.rgb=mix(vec3(.36,.32,.27),diffuseColor.rgb*(.6+.6*h21(floor(q))),m);`],
 road:[0x6d655b,.95,`float n=fb(vW.xz*.8),m=h21(floor(vW.xz*42.));diffuseColor.rgb*=.62+.42*n+.10*m;`],
 pave:[0xb9b2a4,.9,`vec2 q=vW.xz/vec2(.42,.21);float s=mix(step(.5,fract((q.x*.5+floor(q.y)*.25)*.35)),.6,smoothstep(.3,1.,fwidth(q.y)));vec2 f=fract(q);diffuseColor.rgb*=mix(.42,1.,s)*mix(.6,1.,smoothstep(0.,.08,f.x)*smoothstep(0.,.12,f.y));`],
 soil:[0x4b3a26,1,`diffuseColor.rgb*=.6+.7*fb(vW.xz*4.);`],
 lawn:[0x5f7a2c,1,`float n=fb(vW.xz*1.3),m=fb(vW.xz*14.);diffuseColor.rgb*=.48+.42*n+.42*m;`],
 pot:[0xb3aa9b,.8,`diffuseColor.rgb*=.66+.5*fb(vec2(atan(vW.x,vW.z)*4.,vW.y*9.));`],
 tile:[0x5f514b,.5,`float n=fb(vW.xz*.55),m=fb(vW.xz*6.);diffuseColor.rgb*=.66+.36*n+.26*m;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.13,.09),smoothstep(.6,.85,fb(vW.xz*1.7+9.))*.35);roughnessFactor=.36+.4*m;`],
 polish:[0x9b9184,.3,`float n=fb(vW.xz*.9),m=fb(vW.xz*5.);diffuseColor.rgb*=.62+.42*n+.16*m;roughnessFactor=.10+.34*smoothstep(.3,.7,n);vec2 j=abs(fract(vW.xz/2.6)-.5);diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.006,.5-max(j.x,j.y)));`],
 bloom:[0xd8431f,.7,``],
 lily:[0xf4f1e4,.6,``],
 tank:[0x111214,.45,``],
 steel:[0xd9dcdd,.28,``],
 ridge:[0x8a7068,.8,`diffuseColor.rgb*=.7+.55*fb(vW.xz*5.);`],
 rock:[0x857b6c,.95,`float n=fb(vW.xz*2.+vW.y*3.);diffuseColor.rgb*=.5+.8*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.2,.07),smoothstep(.55,.75,fb(vW.xz*3.))*.6);`],
};
const GR={o:[-19,-1.2,-14],s:.34,n:[150,42,132]};
/* every lamp baked once into a 3D texture: direction in rgb, strength in alpha */
function bake(){const[a,b,c]=GR.n,F=new Float32Array(a*b*c*4),D=new Uint8Array(a*b*c*4),R=5.4;for(const l of LAMPS){const p=[l.x,l.y,l.z].map((v,i)=>(v-GR.o[i])/GR.s-.5),k=Math.ceil(R/GR.s);for(let z=Math.max(0,p[2]-k|0);z<=Math.min(c-1,p[2]+k);z++)for(let y=Math.max(0,p[1]-k|0);y<=Math.min(b-1,p[1]+k);y++)for(let x=Math.max(0,p[0]-k|0);x<=Math.min(a-1,p[0]+k);x++){const X=(p[0]-x)*GR.s,Y=(p[1]-y)*GR.s,Z=(p[2]-z)*GR.s,r=X*X+Y*Y+Z*Z;if(r>29)continue;const w=l.w/(r+.10)*(1-r/30),q=Math.sqrt(r)+1e-3,i=(z*b*a+y*a+x)*4;F[i]+=X/q*w;F[i+1]+=Y/q*w;F[i+2]+=Z/q*w;F[i+3]+=w}}
 for(let i=0;i<F.length;i+=4){const w=F[i+3]||1;for(let j=0;j<3;j++)D[i+j]=127.5+127*F[i+j]/w;D[i+3]=Math.min(255,Math.sqrt(F[i+3]/16)*255)}
 const t=new T.Data3DTexture(D,a,b,c);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
const BUMP={plaster:'.004*fb(vW.xy*9.+vW.z*9.)',concrete:'.010*fb(vec2(vW.x+vW.z,vW.y)*8.)',rubble:'.05*smoothstep(.0,.22,v.x)+.02*n',brick:'.012*m',stone:'.02*m',deck:'.008*e',wood:'.004*g',teak:'.004*g',rock:'.09*n',pot:'.006*fb(vW.xy*14.)'};
const mats={};
export function mat(k){if(mats[k])return mats[k];const[c,ro,code]=S[k];const m=new T.MeshStandardMaterial({color:c,roughness:ro,metalness:k==='metal'?.5:0,envMapIntensity:.85,side:k==='tile'?T.DoubleSide:T.FrontSide});
 m.customProgramCacheKey=()=>'hh-'+k;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uG:U.uG,uLamp:U.uLamp});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wp=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;
   #endif
   vW=(modelMatrix*wp).xyz;`);
  s.fragmentShader=`uniform mediump sampler3D uG;uniform float uLamp;varying vec3 vW;\n`+NOISE+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float bh=0.;'+code+(BUMP[k]?'bh='+BUMP[k]+';vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gB=sign(dt)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(dt)*normal-gB*smoothstep(34.,8.,length(vViewPosition)));':'')+'}')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 wn=inverseTransformDirection(normal,viewMatrix),L=vec3(0.);vec4 g=textureLod(uG,(vW+wn*.12-vec3(${GR.o.map(v=>v.toFixed(2))}))/(vec3(${GR.n.map(v=>v.toFixed(1))})*${GR.s}),0.);L+=g.a*g.a*16.*max(0.,dot(wn,g.rgb*2.-1.)*.75+.25);
   reflectedLight.directDiffuse+=L*uLamp*${WARM}*diffuseColor.rgb*.75;}`)};
 return mats[k]=m}

/* ---------- a kit of instanced parts ---------- */
const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),soft=new RoundedBoxGeometry(1,1,1,3,.16),ball=new T.IcosahedronGeometry(.5,2),potG=new T.LatheGeometry([[0,-.5],[.3,-.5],[.44,-.3],[.5,.05],[.47,.38],[.42,.5],[.38,.5],[.40,.36],[0,.34]].map(p=>new T.Vector2(...p)),20);
const E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),W=new T.Vector3(),C=new T.Color();
const capG=new T.CylinderGeometry(.42,.7071,1,4).rotateY(Math.PI/4);export class Kit{constructor(){this.b=new Map()}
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
  vec2 q=vec2(vW.z,length(vW.xy))*vec2(16.,3.);float g=smoothstep(.0,.14,abs(fract(q.x)-.5));c=mix(vec3(.05,.085,.085),vec3(.24,.26,.26),1.-g)+sky(R)*(F*.9+.10)+vec3(1.,.7,.4)*pow(max(dot(R,uSun),0.),260.)*3.;
 #else
  bool X=abs(N.x)>abs(N.z);vec3 p=X?vec3(vW.z,vW.y,0.):vec3(vW.x,vW.y,0.);vec3 d=X?vec3(V.z,V.y,abs(V.x)):vec3(V.x,V.y,abs(V.z));
  float fl=p.y<3.6?.05:(p.y<7.?3.75:7.15);vec3 lo=vec3(floor(p.x/4.)*4.,fl,0.),hi=lo+vec3(4.,3.05,4.4);vec3 t3=(mix(lo,hi,step(0.,d))-p)/d;float t=min(t3.x,min(t3.y,t3.z));vec3 h=p+d*t;
  vec3 a=vec3(.80,.68,.52);if(t==t3.y)a=d.y<0.?vec3(.30,.25,.20):vec3(.42,.24,.13);else if(t==t3.z){a*=.8;if(h.y-fl<1.05&&abs(fract(p.x/4.)-.5+(h.x-p.x)/4.)<.34)a=mix(vec3(.9,.86,.78),vec3(.85,.35,.06),step(.55,h.y-fl)*step(h.y-fl,.75));}
  vec3 lp=vec3(lo.x+2.,fl+2.3,3.9);float r=dot(h-lp,h-lp);c=a*(.05+.95/(1.+r*1.1))*vec3(1.,.60,.29)*uLamp*1.5;
  float cu=abs(fract(vW.x*.5+vW.z*.5)-.5);c=mix(c,vec3(.45,.36,.27)*.35*uLamp*(.8+.2*sin((vW.x+vW.z)*42.)),smoothstep(.41,.43,cu));
  c=c*(1.-F)+ref*(F+.20)+vec3(1.,.66,.36)*pow(max(dot(R,uSun),0.),420.)*6.;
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
 for(int i=0;i<4;i++){vec3 d=vec3(${(P.x0+.8).toFixed(1)}+float(i)*2.05,${(P.y-.55).toFixed(2)},${P.z0+.05})-q;li+=vec3(1.,.72,.36)*uLamp*.7/(dot(d,d)+.3);}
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
 const slab=(y,o=1.9)=>{K.box('plaster',11.25,y-.15,5,15.5,.3,14);K.box('plaster',3.5-o/2,y-.14,5+o/2,o,.24,14+o);K.box('plaster',11.25,y-.14,12+o/2,15.5,.24,o);K.box('plaster',3.5-o+.02,y+.06,5+o/2,.16,.16,14+o);K.box('plaster',11.25-o/2,y+.06,12+o-.02,15.5+o,.16,.16);
  K.box('polish',10.3,y+.012,5.9,17,.02,15.6);};
 slab(DY);slab(F2);K.box('stone',11,.02,5.6,18,.06,17,{c:.8});
 const rail=(x0,z0,x1,z1,y,post='plaster')=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2.5)),al=Math.abs(x1-x0)>Math.abs(z1-z0);for(let i=0;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t);if(post==='plaster'){K.box('plaster',x,y+.55,z,.24,1.1,.24);K.put('plaster',capG,x,y+1.15,z,.24,.11,.24)}else K.box('metal',x,y+.55,z,.08,1.1,.08)}
  for(const h of[.16,.98])K.box('metal',(x0+x1)/2,y+h,(z0+z1)/2,al?L:.045,.045,al?.045:L);const m=Math.floor(L/(.125*Qx.bar));for(let i=1;i<m;i++){const t=i/m;K.box('metal',lerp(x0,x1,t),y+.57,lerp(z0,z1,t),.018,.82,.018)}};
 for(const y of[DY,F2]){rail(1.72,y===DY?1.35:-2,1.72,13.78,y);rail(1.72,13.78,19,13.78,y)}
 // west face, one grammar per storey
 split(WF,F2,3.2,[['wall',.9],['win',1.9],['wall',.6],['doors',3],['wall',1]],-2);
 split(WF,DY,3.25,[['wall',.5],['win',1.9],['wall',.8],['deep',3.6,{n:3,pl:.5}],['wall',.6]],-2);
 split(WF,.05,3.4,[['wall',1.6],['win',2.4],['wall',.6],['deep',4.6,{n:3,pl:.5}],['win',2.4],['wall',2.4]],-2);
 split(SF,F2,3.2,[['doors',4],['win',2.4],['wall',3.1]],9.5);
 split(SF,DY,3.25,[['doors',5],['wall',4.5]],9.5);
 split(SF,.05,3.4,[['win',3],['doors',4.6],['win',3],['wall',4.9]],3.5);
 K.box('plaster',19,5.2,5,.25,10.4,14);K.box('plaster',11.2,5.2,-2,15.5,10.4,.25);K.box('plaster',11.3,EV-.16,5,15.6,.12,14.2,{c:.8});
 for(const z of[-1.6,1.15,4.7]){light(3.2,F2+2.15,z,1.15,.75);K.box('metal',3.33,F2+2.15,z,.14,.3,.12)}for(const z of[.8]){light(3.2,DY+2.2,z,1.1,.7);K.box('metal',3.33,DY+2.2,z,.14,.3,.12)}
 K.soft('plaster',3.1,F2-.75,.8,.36,.6,.9,{c:.9});K.cyl('metal',3.28,5,-1.7,.09,7);
 for(const[x,z]of[[1.72,2.8],[1.72,8.2],[1.72,13.78],[7,13.78],[12.5,13.78],[18.8,13.78]]){K.box('concrete',x,1.85,z,.34,3.7,.34);K.box('concrete',x,F2-1.7,z,.34,3.4,.34);}

 // hip roofs in individually placed tiles
 const tileG=(()=>{const g=new T.BufferGeometry(),p=[],ix=[],n=5;for(let j=0;j<2;j++)for(let i=0;i<=n;i++){const t=i/n;p.push((t-.5)*1.12,.055*Math.sin(t*6.283-.5)+(j?0:.05),(j-.5)*1.12)}for(let i=0;i<=n;i++){const t=i/n;p.push((t-.5)*1.12,.055*Math.sin(t*6.283-.5)-.02,-.56)}for(let i=0;i<n;i++)ix.push(i,i+n+1,i+1,i+1,i+n+1,i+n+2,i,i+1,i+2*n+2,i+1,i+2*n+3,i+2*n+2);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g})();
 for(const[y,n]of[[F2,3.2],[DY,3.25]]){const iw=frame('x',9.5),is=frame('z',5.4),up=y===F2;split(is,y,n,[['doors',3],['doors',3]],3.5);split(iw,y,n,[['doors',3.3],[up?'doors':'wall',3.3]],5.4);
  for(const[x,z]of[[3.75,11.75],[3.75,8.4],[7.4,11.75]]){K.box('concrete',x,y+n/2,z,.42,n,.42);if(!up)K.box('rubble',x,y+.75,z,.62,1.5,.62)}
  if(!up){K.box('rubble',9.42,y+n/2,8.75,.34,n,1);K.box('rubble',9.42,y+n/2,5.8,.34,n,.8)}
  lamp(6.4,y+2.5,8.6,2.6);star(6.4,y+2.55,8.6,.7);K.cyl('metal',6.4,y+2.9,8.6,.025,.6);for(let a=0;a<6;a++){const c=Math.cos(a*1.047),q=Math.sin(a*1.047);K.box('metal',6.4+c*.2,y+2.52,8.6+q*.2,.4,.02,.02,{ry:-a*1.047});star(6.4+c*.4,y+2.6,8.6+q*.4,.22)}}
 chair(5.2,F2,7.0,.25);chair(7.6,F2,7.1,-.3);chair(8.4,F2,9.6,-1.5);K.box('wood',6.4,F2+.42,8.5,1.3,.06,.75);K.box('wood',6.4,F2+.2,8.5,1.1,.05,.55);for(const a of[-.55,.55])for(const b of[-.3,.3])K.box('wood',6.4+a,F2+.21,8.5+b,.07,.42,.07);pots.push([6.4,F2+.54,8.5,.18,.2]);plants.push([6.4,F2+.62,8.5,.42,1,0]);
 for(const[x,z]of[[2.7,-.6],[2.75,1.1],[2.75,4.8]])chair(x,F2,z,-Math.PI/2);
 // sign wall at the end of the south verandah
 K.box('plaster',17.6,F2+1.55,13.72,2.7,3.1,.16);
 // peace lilies along the entrance verandah
 for(let i=0;i<15;i++){const s=i<8,x=s?2.25+i*.62:2.2,z=s?13.2:12.5-(i-8)*.72;if(!s&&z<8)continue;pots.push([x,DY+.24,z,.42,.5]);plants.push([x,DY+.44,z,.95+r()*.25,r()*6,0]);for(let k=0;k<4;k++){const a=r()*6.28,q=.1+r()*.22,h=.95+r()*.35;K.put('lily',ball,x+Math.cos(a)*q,DY+h,z+Math.sin(a)*q,.085,.2,.035,{ry:a,rx:.25});K.cyl('lawn',x+Math.cos(a)*q*.8,DY+h-.3,z+Math.sin(a)*q*.8,.012,.5)}}
 const tm=[],tc=[];const hip=(cx,cz,hw,hl,y,rise,sw=0,tw=.30*Qx.tile,tl=.36*Qx.tile)=>{const m=a=>sw?[a[1],a[0]]:a;const ridge=Math.max(0,hl-hw),A=[[-hw,-hl],[hw,-hl],[hw,hl],[-hw,hl]].map(m),top=[[0,-ridge],[0,ridge]].map(m);
  const under=new T.BufferGeometry(),P=[...A.map(a=>[cx+a[0],y-.05,cz+a[1]]),...top.map(a=>[cx+a[0],y+rise-.06,cz+a[1]])].flat();under.setAttribute('position',new T.Float32BufferAttribute(P,3));under.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0,0,1,2,0,2,3]);under.computeVertexNormals();const um=new T.Mesh(under,new T.MeshStandardMaterial({color:0x4a3222,roughness:.8,side:T.DoubleSide,flatShading:true}));um.castShadow=um.receiveShadow=true;scene.add(um);
  const S=Math.hypot(hw,rise),rows=Math.ceil(S/tl);
  for(const[ux,uz,vx,vz,half,out]of[[0,1,1,0,hl,hw],[0,-1,-1,0,hl,hw],[-1,0,0,1,hw,hl],[1,0,0,-1,hw,hl]].map(e=>[...m([e[0],e[1]]),...m([e[2],e[3]]),e[4],e[5]])){const up=new T.Vector3(vx*hw/S,rise/S,vz*hw/S),al=new T.Vector3(ux,0,uz),nn=new T.Vector3().crossVectors(up,al).normalize();if(nn.y<0){al.negate();nn.negate()}
   for(let j=0;j<rows;j++){const s=(j+.4)*tl,f=s/S;if(f>1)break;const w=half-f*hw,n=Math.floor(2*w/tw);for(let i=0;i<=n;i++){const a=(i-n/2)*tw;const p=new T.Vector3(cx-vx*out,y,cz-vz*out).addScaledVector(up,s).addScaledVector(al,a).addScaledVector(nn,.03+r()*.012);tm.push(new T.Matrix4().makeBasis(al.clone().multiplyScalar(tw),nn,up.clone().multiplyScalar(tl)).setPosition(p));tc.push(.78+r()*.4)}}}
  const cap=(a,b)=>{const d=new T.Vector3().subVectors(b,a),L=d.length(),n=Math.round(L/.36),ry=Math.atan2(d.x,d.z),rx=-Math.asin(d.y/L);for(let i=0;i<n;i++){const p=a.clone().addScaledVector(d,(i+.5)/n);K.put('ridge',cyl,p.x,p.y+.07,p.z,.25,.38,.2,{ry,rx:rx+Math.PI/2,c:.85+r()*.3})}K.box('ridge',(a.x+b.x)/2,(a.y+b.y)/2+.03,(a.z+b.z)/2,.42,.10,L,{ry,rx})};
  const v=a=>new T.Vector3(cx+a[0],y+.04,cz+a[1]),t0=new T.Vector3(cx+top[0][0],y+rise+.03,cz+top[0][1]),t1=new T.Vector3(cx+top[1][0],y+rise+.03,cz+top[1][1]);cap(v(A[0]),t0);cap(v(A[1]),t0);cap(v(A[2]),t1);cap(v(A[3]),t1);if(ridge>.2)cap(t0,t1);
  for(const[x,z,a,c]of((X,Z)=>[[cx-X,cz,.14,2*Z+.1],[cx+X,cz,.14,2*Z+.1],[cx,cz-Z,2*X+.1,.14],[cx,cz+Z,2*X+.1,.14]])(...m([hw,hl]))){K.box('wood',x,y-.08,z,a*.99,.2,c*.995,{c:1.1});K.put('ridge',cyl,x+(a<1?Math.sign(x-cx)*.1:0),y-.02,z+(a<1?0:Math.sign(z-cz)*.1),.17,Math.max(a,c),.17,{...(a<1?{rx:Math.PI/2}:{rz:Math.PI/2}),c:.62})}};
 const gable=(cx,a,g)=>{const zf=15.45,S=Math.hypot(a,g),tw=.30*Qx.tile,tl=.36*Qx.tile;for(const s of[-1,1]){const up=new T.Vector3(-s*a/S,g/S,0),al=new T.Vector3(0,0,-s),nn=new T.Vector3().crossVectors(up,al).normalize();if(nn.y<0){nn.negate();al.negate()}for(let j=0;(j+.4)*tl<S;j++){const q=(j+.4)*tl,h=q/S*g,zb=14.8-h/.45-.5;for(let z=zf;z>zb;z-=tw){tm.push(new T.Matrix4().makeBasis(al.clone().multiplyScalar(tw),nn,up.clone().multiplyScalar(tl)).setPosition(cx+s*a*(1-q/S)+nn.x*.05,EV+.05+h+nn.y*.05,z));tc.push(.8+r()*.35)}}
   const ang=Math.atan2(g,a);K.box('wood',cx+s*a/2,EV+g/2-.06,zf+.1,S+.1,.26,.07,{rz:-s*ang,c:1.05});K.box('ridge',cx+s*a/2,EV+g/2+.12,zf+.08,S+.1,.07,.2,{rz:-s*ang,c:.7});K.box('wood',cx+s*a/2,EV+g/2-.1,14.4,S,.05,2.2,{rz:-s*ang,c:.6})}
  for(let i=0;i<9;i++){const w=2*a*(1-(i+.5)/9)-.3;K.box('wood',cx,EV+g*(i+.5)/9-.05,14.35,w,g/9-.012,.06,{c:.7+r()*.2})}K.box('wood',cx,EV-.02,14.9,2*a,.16,.12,{c:.7});K.box('ridge',cx,EV+g+.09,(zf+14.8-g/.45)/2,.36,.12,zf-14.8+g/.45+.1)};
 hip(11.4,5,9.8,10.4,EV,4.45,1);gable(7,3.9,1.9);gable(17.4,3.1,1.5);
 for(let z=-4.5;z<14.6;z+=.62){K.box('wood',2.3,EV-.14,z,2.5,.13,.08,{c:.55})}for(let x=1.4;x<20.6;x+=.62)K.box('wood',x,EV-.14,13.4,.08,.13,2.6,{c:.55});K.box('wood',2.3,EV-.07,5,2.55,.03,19.4,{c:.8});K.box('wood',11,EV-.07,13.4,19.8,.03,2.6,{c:.8});for(const z of[-1.8,1.05,4.8])K.box('wood',2.75,EV-.75,z,1.75,.1,.1,{rz:-.75,c:.6});
 for(const[x,z]of[[3.42,12.06],[1.55,-3.8],[12.2,12.2]]){K.cyl('ridge',x,EV-1.7,z,.1,3.2,{c:.55})}
 {let q=0;const run=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.62);for(let i=0;i<=n;i++){const t=i/n;star(lerp(x0,x1,t),EV-.36-.17*Math.sin(((i%5)/5)*Math.PI),lerp(z0,z1,t),.20)}};run(1.35,-3.9,1.35,14.4);run(1.35,14.4,20,14.4)}
 for(const[x,z,h]of[[9.6,1.6,1.5],[11.8,.4,1.7],[12.4,2.8,1.4]]){K.cyl('tank',x,EV+2.75+h/2,z,1.25,h);K.cyl('tank',x,EV+2.8+h,z,.5,.12)}
 {const g=new T.ConeGeometry(1.7,1.1,4).rotateY(Math.PI/4),m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb9c4c4,roughness:.12,metalness:.2,flatShading:true}));m.position.set(16.6,EV+3.7,1.4);scene.add(m);K.box('plaster',16.6,EV+2.7,1.4,2.3,1.1,2.3)}
 hip(10.6,1.7,3.5,4.3,EV+4.15,1.55);
 for(const x of[8,13.2])for(const z of[-1.6,1.7,5]){K.box('plaster',x,EV+2.4,z,.3,3.6,.3)}K.box('plaster',10.6,EV+3.95,1.7,5.6,.24,7);K.box('plaster',12.3,EV+2.9,1.7,1.8,1.9,5.6,{c:.8});
 // solar heater on the west slope
 const sl=Math.atan2(4.5,10);const solar=[];for(const z of[1.35,2.6]){const x=5.0,y=EV+(x-1)*.45+.22;solar.push([x,y,z,2.2,.07,1.15,sl]);K.box('metal',x,y-.05,z,2.26,.05,1.2,{rz:sl})}{const x=6.35,y=EV+(x-1)*.45+.52;K.put('steel',cyl,x,y,1.97,.56,2.3,.56,{rx:Math.PI/2});for(const z of[.72,3.22])K.put('steel',cyl,x,y,z,.6,.2,.6,{rx:Math.PI/2,c:.5});}

 // pool terrace: two levels of pale tile, stepped down from the verandah, black rails, as in the aerial
 const P=POOL,D=(x0,x1,z0,z1,y,k='terrace')=>{K.box('concrete',(x0+x1)/2,y-.2,(z0+z1)/2,x1-x0,.32,z1-z0,{c:1.1});K.box(k,(x0+x1)/2,y-.02,(z0+z1)/2,x1-x0,.04,z1-z0)};
 D(-9.7,-3,P.z1+.02,1.2,DP);D(-3,1.55,P.z1+.02,-2.3,DP);D(P.x1+.02,1.55,-8.6,P.z1+.02,DP);D(P.x0-.7,P.x0-.02,P.z0-.45,P.z1+.02,DP,'concrete');D(P.x0,P.x1,P.z0-.45,P.z0-.02,DP,'concrete');D(-3.2,-1.1,-10,P.z0-.45,DP);D(-3,1.55,-2.3,1.2,UP);
 K.box('plaster',-3.02,(UP+DP)/2-.1,-.55,.12,UP-DP,3.5);K.box('plaster',-.8,(UP+DP)/2-.1,-2.32,4.6,UP-DP,.12);
 for(let i=0;i<4;i++)K.box('terrace',-1.9,UP-.16*(i+1)-.08,-2.5-i*.3,1.5,.16,.32,{c:.95});            // steps to the pool
 for(let i=0;i<3;i++)K.box('terrace',1.25-i*.3,DY-.18*(i+1)-.04,.4,.32,.18,1.5,{c:.95});                 // steps from the verandah
 for(const[x,z,a,c]of[[-4.1,1.12,11.2,.22],[-9.62,-3.4,.22,9.2]])K.box('plaster',x,(DP-.3)/2-.5,z,a,DP+.9,c,{c:.95});K.box('plaster',-4.6,(DP-.3)/2-.5,-8.5,10.2,DP+.9,.2,{c:.85});
 K.box('plaster',-.75,(UP-.3)/2-.5,1.1,4.5,UP+.7,.2,{c:.95});K.box('concrete',(P.x0+P.x1)/2,DP-1.75,(P.z0+P.z1)/2,P.x1-P.x0+.6,.25,P.z1-P.z0+.6);
 for(let i=0;i<4;i++)K.box('terrace',P.x1-.7,DP-.3-i*.22,P.z1-.2-i*.34,1.2,.06,.34,{c:.7});
 rail(-3,1.05,-.35,1.05,UP,'metal');rail(1.05,1.05,1.5,1.05,UP,'metal');rail(-3,1,-3,-2.2,UP,'metal');rail(-9.5,1,-3,1,DP,'metal');rail(-9.5,1,-9.5,-8.4,DP,'metal');rail(-3.1,-9.9,-1.2,-9.9,DP,'metal');rail(-9.5,-8.4,-3.2,-8.4,DP,'metal');
 for(const x of[-7.6,-4.4])light(x,.55,1.35,.8,.5);for(const z of[-6,-1.5])light(-9.95,.55,z,.8,.5);
 // lean-to and flat-roofed store behind the house
 K.box('sheetroof',1.3,5.7,-5.6,3.9,.07,3.2,{rz:.05});for(const z of[-7,-4.2])K.box('metal',-.5,4,z,.09,3.4,.09);
 K.box('plaster',9,2.9,-4.4,11.6,6,4.4,{c:.9});K.box('concrete',9,5.95,-4.4,11.9,.16,4.7,{c:1.35});
 const lounge=(x,z,ry,y=DP)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(u,w)=>[x+u*c+w*s,z-u*s+w*c],b=(k,u,v,w,a,h,d,o={})=>{const[X,Z]=at(u,w);K[k==='cushion'?'soft':'box'](k,X,y+v,Z,a,h,d,{ry,...o})};
  for(const q of[-.36,.36]){b('teak',q,.27,.0,.07,.09,2.05);for(const w of[-.85,.85])b('teak',q,.13,w,.08,.26,.08)}for(let i=0;i<9;i++)b('teak',0,.32,-.1+i*.13,.72,.03,.1);b('cushion',0,.41,.36,.74,.15,1.34);b('cushion',0,.70,-.62,.74,.15,.92,{rx:.78});b('teak',0,.62,-.66,.7,.04,.9,{rx:.78});b('cushion',0,.53,.72,.34,.1,.24,{c:1.7})};
 for(const x of[-8.2,-6.4,-4.6])lounge(x,-1.35,Math.PI+.1);K.box('teak',-7.3,DP+.36,-1.1,.5,.05,.5);for(const a of[-.2,.2])for(const b of[-.2,.2])K.box('teak',-7.3+a,DP+.18,-1.1+b,.05,.36,.05);
 {const x=-.9,z=-.7;K.cyl('teak',x,UP+.72,z,1.05,.05);K.cyl('metal',x,UP+.36,z,.08,.7);K.cyl('metal',x,UP+.02,z,.5,.04);chair(x-1,UP,z,Math.PI/2);chair(x+1,UP,z,-Math.PI/2)}
 for(const[x,z,y]of[[-9.1,-3.1,DP],[-3.4,.6,DP],[1.1,.65,UP]]){K.box('metal',x,y+.04,z,.24,.05,.24);K.box('metal',x,y+.42,z,.26,.05,.26);for(const a of[-.1,.1])for(const b of[-.1,.1])K.box('metal',x+a,y+.22,z+b,.02,.4,.02);light(x,y+.22,z,.8,.8)}
 for(const[x,z,y]of[[-9,.4,DP],[-2.4,.4,UP]])K.put('pot',potG,x,y+.4,z,1.05,.8,1.05);
 // paved forecourt with a planted edge to the lane
 {const sh=new T.Shape();[[-9.8,1.2],[1.6,1.2],[1.6,12.2],[-2.2,11.6],[-9.8,7.6]].forEach((p,i)=>i?sh.lineTo(p[0],-p[1]):sh.moveTo(p[0],-p[1]));const m=new T.Mesh(new T.ShapeGeometry(sh).rotateX(-Math.PI/2),mat('paver'));m.position.y=.06;m.receiveShadow=true;scene.add(m)}
 // outside stair: starts on the paving, lands flush on the upper terrace, solid below, rail on the open side
 {const n=18,r=(UP-.06)/n,g=.29,x0=-.35,x1=1.05,z1=1.2+n*g;for(let i=0;i<n;i++){const h=r*(i+1),z=z1-(i+.5)*g;K.box('concrete',(x0+x1)/2,.06+h/2-.02,z,x1-x0,h-.04,g,{c:1.05});K.box('terrace',(x0+x1)/2,.06+h-.02,z+.012,x1-x0+.06,.04,g+.03)}
  const a=Math.atan2(UP-.06,n*g),L=Math.hypot(UP-.06,n*g);for(const x of[x0,x1]){for(const h of[.5,.95])K.box('metal',x,.06+(UP-.06)/2+h,1.2+n*g/2,.045,.045,L,{rx:a});for(let i=0;i<=6;i++){const t=i/6;K.box('metal',x,.06+(UP-.06)*(1-t)+.47,1.2+n*g*t,.05,.95,.05)}}}
 K.box('rubble',-9.95,.35,4.4,.34,1.5,6.6);K.box('concrete',-9.95,1.13,4.4,.42,.08,6.7,{c:1.2});
 for(const[x,z]of[[-9.95,7.9]]){K.box('plaster',x,1.0,z,.7,2.3,.7);K.box('plaster',x,2.2,z,.86,.1,.86);K.box('metal',x,2.3,z,.32,.05,.32);K.box('metal',x,2.78,z,.34,.06,.34);for(const a of[-.13,.13])for(const b of[-.13,.13])K.box('metal',x+a,2.54,z+b,.025,.46,.025);light(x,2.54,z,1.4,1.2)}
 {const n=9;for(let i=0;i<n;i++){const t=i/(n-1),x=lerp(-6.2,1.3,t),z=lerp(9.0,12.2,t);K.box('metal',x,.55,z,.07,1,.07)}for(const h of[.35,.95])K.box('metal',-2.45,h,10.6,8.15,.05,.05,{ry:-Math.atan2(3.2,7.5)})}
 for(const[x,z]of[[-8.9,2.1],[-4.2,1.6],[-.4,11.2],[-5,8.9]])light(x,.3,z,.6,.55);
 // house wall and name along the lane
 K.box('stone',10.9,.55,15.5,15.8,1.6,.32,{c:1.15});K.box('plaster',10.9,1.39,15.5,15.9,.1,.42);
 {const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#15130f';g.fillRect(0,0,256,128);g.fillStyle='#ead9b4';g.textAlign='center';g.font='30px Marcellus,Georgia,serif';g.fillText('HANTHANA',128,60);g.fillText('HOUSE',128,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(.6,.34),new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.5,roughness:.5}));m.position.set(-9.95,1.4,8.27);scene.add(m);const k=m.clone();k.scale.setScalar(2);k.position.set(17.6,F2+1.9,13.83);scene.add(k);light(17.6,F2+2.75,14.1,.9,.3)}

 for(const p of pots)K.put('pot',potG,p[0],p[1],p[2],p[3],p[4],p[3],{c:1.25});
 K.box('concrete',2,-2.2,2,40,4.1,28,{c:.6});
 U.uG.value=bake();K.build(scene);
 {const m=new T.InstancedMesh(tileG,mat('tile'),tm.length);tm.forEach((q,i)=>{m.setMatrixAt(i,q);m.setColorAt(i,C.setScalar(tc[i]))});m.castShadow=false;m.receiveShadow=true;m.renderOrder=-4;m.frustumCulled=false;scene.add(m)}
 const inst=(a,mt)=>{const m=new T.InstancedMesh(box,mt,a.length);a.forEach((g,i)=>{E.set(0,0,g[6]||0);m.setMatrixAt(i,new T.Matrix4().compose(V.set(g[0],g[1],g[2]),Q.setFromEuler(E),W.set(g[3],g[4],g[5])))});m.frustumCulled=false;scene.add(m);return m};
 inst(glass,glassMat());inst(solar,glassMat(true));
 const pool=new T.Mesh(new T.PlaneGeometry(P.x1-P.x0,P.z1-P.z0).rotateX(-Math.PI/2),poolMat());pool.position.set((P.x0+P.x1)/2,P.y,(P.z0+P.z1)/2);scene.add(pool);
 return{pool,plants,glow,tiles:tm.length}}
