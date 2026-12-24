import * as T from 'three';
import {U,rng,lerp,ss,NOISE} from './util.js';
/* Birds and drifting particles. Drawn over the finished frame at full resolution, hidden behind the scene by its depth. */
const XZ=(f,s)=>[f*.62+s*.785,-f*.785+s*.62];
function birdGeo(){const p=[],n=[],k=[],ix=[];const v=(x,y,z,nx,ny,nz,w)=>{p.push(x,y,z);n.push(nx,ny,nz);k.push(w);return p.length/3-1};
 // body: rings along z, beak at +z
 const R=[[-.62,.012],[-.42,.05],[-.2,.10],[.02,.125],[.2,.10],[.34,.055],[.42,.062],[.50,.045],[.56,.014],[.66,.004]];R.forEach(([z,r],i)=>{for(let j=0;j<7;j++){const a=j/6*6.283;v(Math.cos(a)*r,Math.sin(a)*r*.9+(z>.3?.03:0),z,Math.cos(a),Math.sin(a),0,z>.55?2:0);if(i&&j){const c=i*7+j;ix.push(c-8,c-7,c-1,c-1,c-7,c)}}});
 // tail fan
 {const c=v(0,.01,-.42,0,1,0,0);for(let j=0;j<=4;j++){const a=(j/4-.5)*.75;v(Math.sin(a)*.42,.0,-.42-Math.cos(a)*.40,0,1,0,1);if(j)ix.push(c,c+j,c+j+1)}}
 // wings: span x, chord z, cambered and tapered with separate primaries at the tip
 for(const s of[-1,1]){const b=p.length/3,N=10;for(let i=0;i<=N;i++){const u=i/N,x=.06+u*.94,le=.17+.10*Math.sin(u*2.6)-.24*u*u,ch=.36*(1-.55*u*u)*(u>.98?.35:1),fing=u>.62?(i%2?.05:-.02):0;for(let j=0;j<=3;j++){const c=j/3;v(s*x,.045*Math.sin(c*3.14)*(1-u*.6),le-ch*c-(j===3?fing:0),0,1,0,j>1?1:.5)}if(i)for(let j=0;j<3;j++){const q=b+i*4+j;ix.push(q-4,q,q-3,q-3,q,q+1)}}}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('k',new T.Float32BufferAttribute(k,1));g.setIndex(ix);return g}
const KIND=[ // body, wing edge, beak, size (half span, m)
 {c:[.93,.90,.84],e:[.80,.78,.74],b:[.85,.55,.10],s:1.15},   // cattle egret
 {c:[.22,.52,.10],e:[.10,.30,.16],b:[.75,.10,.06],s:.42},   // parakeet
 {c:[.36,.16,.07],e:[.10,.06,.04],b:[.55,.5,.4],s:1.45},    // brahminy kite
 {c:[.07,.08,.12],e:[.04,.045,.06],b:[.05,.05,.05],s:.46}]; // swallow
const DEPTH=`uniform highp sampler2D tD;uniform vec2 uRes;uniform vec2 uNF;
 float behind(float z){float d=texture(tD,gl_FragCoord.xy/uRes).r;float s=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));return smoothstep(-.25,.25,s-z);}`;
export class Life{constructor(low){const r=rng(77),B=this.B=[];this.low=low;
  const add=(k,f)=>B.push({k,f,ph:r()*6.28,r:[r(),r(),r(),r()],y:0,x0:null});
  for(let i=0;i<(low?9:15);i++)add(0,i);for(let i=0;i<(low?5:9);i++)add(1,i);for(let i=0;i<(low?3:5);i++)add(2,i);for(let i=0;i<(low?6:12);i++)add(3,i);
  const n=B.length,g=birdGeo();this.a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.c=new T.InstancedBufferAttribute(new Float32Array(n*3),3);for(const q of[this.a,this.b,this.c])q.setUsage(T.DynamicDrawUsage);const C=new Float32Array(n*3),E=new Float32Array(n*3),K=new Float32Array(n*3);B.forEach((b,i)=>{C.set(KIND[b.k].c.map(v=>v*(.88+b.r[3]*.24)),i*3);E.set(KIND[b.k].e,i*3);K.set(KIND[b.k].b,i*3)});
  g.setAttribute('iP',this.a);g.setAttribute('iR',this.b);g.setAttribute('iF',this.c);g.setAttribute('iC',new T.InstancedBufferAttribute(C,3));g.setAttribute('iE',new T.InstancedBufferAttribute(E,3));g.setAttribute('iK',new T.InstancedBufferAttribute(K,3));g.instanceCount=n;
  const un=this.un={...U,tD:{value:null},uRes:{value:new T.Vector2()},uNF:{value:new T.Vector2(.3,6000)}};
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:un,side:T.DoubleSide,transparent:true,vertexShader:`attribute vec4 iP,iR;attribute vec3 iF,iC,iE,iK;attribute float k;varying vec3 vC,vN,vW;varying float vZ,vT;
   void main(){vec3 p=position,n=normal;float s=abs(p.x),sg=sign(p.x);
    // two-joint wing: the hand lags the arm, folds on the upstroke
    if(s>.055){float a=iF.y+iF.x*sin(iR.w),b=iF.x*.85*sin(iR.w-1.05)-iF.y*.6;float q=min(s,.46),o=max(s-.46,0.);float fold=1.-.22*max(0.,cos(iR.w))*step(.2,iF.x);p.x=sg*(cos(a)*q+cos(a+b)*o*fold);p.y+=sin(a)*q+sin(a+b)*o;float t=s<.46?a:a+b;n=vec3(-sg*sin(t),cos(t),0.);p.z-=o*.18*(1.-fold)*3.;}
    p.y-=iF.x*.07*sin(iR.w);p*=iP.w;
    float cb=cos(iR.z),sb=sin(iR.z);p.xy=mat2(cb,sb,-sb,cb)*p.xy;n.xy=mat2(cb,sb,-sb,cb)*n.xy;
    float cp=cos(iR.y),sp=sin(iR.y);p.yz=vec2(p.y*cp+p.z*sp,-p.y*sp+p.z*cp);n.yz=vec2(n.y*cp+n.z*sp,-n.y*sp+n.z*cp);
    float cy=cos(iR.x),sy=sin(iR.x);p.xz=vec2(p.x*cy+p.z*sy,-p.x*sy+p.z*cy);n.xz=vec2(n.x*cy+n.z*sy,-n.x*sy+n.z*cy);
    vC=k>1.5?iK:mix(iC,iE,smoothstep(.4,1.,k)*.8);vT=smoothstep(.1,.9,s);vN=n;vW=p+iP.xyz;vec4 v=viewMatrix*vec4(vW,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`,
   fragmentShader:DEPTH+`uniform vec3 uSun;varying vec3 vC,vN,vW;varying float vZ,vT;
   void main(){float a=behind(vZ);if(a<.02)discard;vec3 V=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,V)>0.)n=-n;float d=max(dot(n,uSun),0.),t=max(-dot(n,uSun),0.),rim=pow(1.-abs(dot(n,V)),3.);
    vec3 c=vC*(vec3(.30,.35,.44)*(.6+.4*n.y)+vec3(1.25,.82,.50)*(d+t*.45*vT)+vec3(1.,.6,.3)*rim*.35);
    vec3 f=mix(vec3(.42,.46,.53),vec3(.92,.70,.52),pow(.5+.5*dot(V,uSun),2.));c=mix(c,f*.8,1.-exp(-vZ*.0021));gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),a);}`}));m.frustumCulled=false;
  // particles: x kind (0 pollen, 1 falling leaf, 2 firefly)
  const N=low?70:170,q=new T.InstancedBufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));q.setIndex([0,1,2,0,2,3]);const s=new Float32Array(N*4);for(let i=0;i<N;i++){const k=i%10<5?0:i%10<7?1:2;s.set([r(),r(),r(),k+r()*.98],i*4)}q.setAttribute('g',new T.InstancedBufferAttribute(s,4));q.instanceCount=N;
  const pm=new T.Mesh(q,new T.ShaderMaterial({uniforms:un,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 g;uniform float uT;varying vec2 v;varying vec4 vC;varying float vZ,vK;
   void main(){float k=floor(g.w),f=fract(g.w);v=position.xy;vK=k;vec3 c;vec2 q=position.xy;float s,A=1.;vec4 e;
    if(k>1.5){vec2 a=vec2(-6.9,7.4)+(g.xy-.5)*vec2(18.,15.);c=vec3(a.x+sin(uT*.31+f*20.)*1.5,.5+g.z*2.4+sin(uT*.5+f*30.)*.4,a.y+cos(uT*.27+f*17.)*1.4);A=pow(max(0.,sin(uT*(.7+f*.8)+f*40.)),5.);s=.13;vC=vec4(.95,.95,.32,0.);}
    else{vec3 B=k<.5?vec3(26.,14.,26.):vec3(44.,22.,44.);vec3 o=g.xyz*B+vec3(uT*(.35+f*.3)+sin(uT*.6+f*9.)*.6,k<.5?sin(uT*.3+f*12.)*.7:-uT*(.55+f*.4),uT*.22+cos(uT*.5+f*7.)*.6);c=cameraPosition+mod(o-cameraPosition+B*.5,B)-B*.5;s=k<.5?.012+f*.014:.055+f*.04;vec3 r=abs(c-cameraPosition)/(B*.5);A=smoothstep(1.,.75,max(r.x,max(r.y,r.z)));vC=k<.5?vec4(1.,.78,.48,0.):vec4(mix(vec3(.42,.36,.08),vec3(.50,.20,.06),f),1.);
     if(k>.5){float t=uT*(1.6+f*2.)+f*30.;q.x*=.55;q=mat2(cos(t),sin(t),-sin(t),cos(t))*q;q.y*=.35+.65*abs(cos(t*.7));}}
    e=viewMatrix*vec4(c,1.);vZ=-e.z;A*=smoothstep(.8,2.2,vZ);e.xy+=q*s;gl_Position=projectionMatrix*e;vC.rgb*=A;vC.a*=A;}`,
   fragmentShader:DEPTH+`varying vec2 v;varying vec4 vC;varying float vZ,vK;void main(){float r=length(v),a=vK<.5?smoothstep(1.,0.,r)*.55:vK<1.5?step(abs(v.x),sqrt(max(0.,1.-v.y*v.y))*.9):exp(-r*r*5.)*.5+smoothstep(.22,.08,r);a*=behind(vZ);gl_FragColor=vC*a;}`}));pm.frustumCulled=false;pm.renderOrder=2;
  this.scene=new T.Scene();this.scene.add(m,pm)}
 at(b,t){const f=b.f,[r0,r1,r2]=b.r;let x,y,z;
  if(b.k===0){// a loose V crossing the valley behind the house, a new line each pass
   const per=30,off=t+17,c=Math.floor(off/per),u=off-c*per,dir=c%2?-1:1,F=c%2?84:44,side=f%2?1:-1,row=Math.ceil(f/2);const s=dir*(-125+u*9.2-row*(2.3+r0*.5)),ff=F+side*row*(1.9+r1*.5)+3*Math.sin(u*.25+c);[x,z]=XZ(ff,s);y=(c%2?39:30.5)+Math.sin(u*.33+c)*1.6+(r2-.5)*1.5+Math.sin(t*.9+b.ph)*.35}
  else if(b.k===1){// parakeets burst out of the trees, over the pool and past the camera
   const per=27,off=t+23.2-f*.13,c=Math.floor(off/per),u=(off-c*per)/6.2,K=[[24,15,-30],[4,18,-15],[-13,12.5,-1],[-30,15,9],[-60,27,8],[-90,34,0]];const q=u*5,i=Math.min(4,Math.max(0,Math.floor(q))),w=q-i,g=j=>K[Math.min(5,Math.max(0,j))],cr=a=>{const A=g(i-1)[a],B=g(i)[a],C=g(i+1)[a],D=g(i+2)[a];return .5*(2*B+(C-A)*w+(2*A-5*B+4*C-D)*w*w+(3*B-A-3*C+D)*w*w*w)};if(u>1)return[0,-200,0];x=cr(0)+(r0-.5)*5+Math.sin(t*2.3+b.ph)*.5;y=cr(1)+(r1-.5)*3+Math.sin(t*3.1+b.ph)*.4;z=cr(2)+(r2-.5)*5}
  else if(b.k===2){// kites riding the thermal over the ridge
   const w=.20+r0*.05,a=t*w*(f%2?1:-1)+f*1.9,R=11+r1*13,[cx,cz]=XZ(66+f*9,14+f*13+Math.sin(t*.05+f)*8);x=cx+Math.cos(a)*R;z=cz+Math.sin(a)*R;y=34+f*2.4+Math.sin(t*.17+b.ph)*2.4}
  else{// swallows hunting above the roof and garden
   const w=.62+r0*.22,a=t*w+b.ph;x=-4+Math.sin(a)*(13+r1*9)+Math.sin(a*2.3+f)*3.5;z=6+Math.cos(a*.83+f)*(12+r2*8)+Math.sin(a*1.9)*3;y=18.4+r1*4.5+Math.sin(a*1.7+f)*2.2}
  return[x,y,z]}
 update(t){this.B.forEach((b,i)=>{const p=this.at(b,t),q=this.at(b,t+.12),o=this.at(b,t-.12),k=KIND[b.k];const vx=q[0]-p[0],vy=q[1]-p[1],vz=q[2]-p[2],h=Math.hypot(vx,vz)||1e-3,yaw=Math.atan2(vx,vz);let turn=yaw-Math.atan2(p[0]-o[0],p[2]-o[2]);turn=Math.atan2(Math.sin(turn),Math.cos(turn));
   const glide=b.k===2?.93:b.k===3?ss(-.1,.5,Math.sin(t*1.3+b.ph*3)):b.k===0?.75*ss(.75,.95,Math.sin(t*.42+b.ph)):0,rate=[11,27,8,24][b.k];b.p=(b.p??b.ph)+rate*(this.lt===undefined?0:Math.min(.1,Math.max(0,t-this.lt)))*(1-.8*glide);
   this.a.setXYZW(i,p[0],p[1],p[2],k.s);this.b.setXYZW(i,yaw,Math.max(-.5,Math.min(.5,Math.atan2(vy,h))),Math.max(-.95,Math.min(.95,-turn*(b.k===2?9:5))),b.p);this.c.setXYZ(i,(1-glide)*[.62,.75,.45,.7][b.k]+.03,lerp(.08,.17,glide),0)});this.lt=t;this.a.needsUpdate=this.b.needsUpdate=this.c.needsUpdate=true}}
