import * as T from 'three';
import {rng,clamp,lerp,ss,fbm,vn,NOISE,CLOUD,U} from './util.js';
import {mat as hmat} from './house.js';
import {tree,farTree,leafMat,palm,shrub,helic,tuft} from './foliage.js';
// f runs away from the end of the flight, s runs across it
const FS=(x,z)=>[x*.62-z*.785,x*.785+z*.62];
const XZ=(f,s)=>[f*.62+s*.785,-f*.785+s*.62];
export const HILL=[250,-62];
// the lane: along the south front, then bending past the forecourt and away downhill
export const LANE=new T.CatmullRomCurve3([[46,21.5],[30,20],[17,19],[7.5,17.9],[1,15.9],[-5.5,12.5],[-12,9.2],[-20,6.6],[-31,4.6],[-46,4]].map(p=>new T.Vector3(p[0],0,p[1])));
const LP=LANE.getPoints(120);const laneZ=x=>{let b=LP[0];for(const p of LP)if(Math.abs(p.x-x)<Math.abs(b.x-x))b=p;return b.z};export const laneD=(x,z)=>{let m=1e9;for(const p of LP){const d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d}return Math.sqrt(m)};
export function height(x,z){const dx=Math.max(-17.5-x,x-31,0),dz=Math.max(-13-z,z-22,0),d=Math.hypot(dx,dz),[f,s]=FS(x,z);
 let h=(fbm(x*.016+3,z*.016+8)-.47)*26*ss(20,110,d)+(fbm(x*.07,z*.07)-.5)*2.6;
 h+=13*ss(16,75,f)*(1-ss(90,150,f))-7*ss(95,190,f)*(1-ss(230,420,f))-.20*Math.max(0,-f-24)-.05*Math.max(0,-s-20)*(1-ss(80,200,f));
 const q=Math.hypot(f-HILL[0],(s-HILL[1])*.8);h+=62*Math.pow(ss(150,0,q),1.25);
 // the Hanthana range with its rock face
 const rs=s+f*.10,pr=ss(-330,-120,rs)*(.70+.16*ss(-150,-95,rs)-.13*ss(-60,20,rs)+.30*ss(30,150,rs))*(1-.35*ss(620,1100,rs)),n=fbm(rs*.012,2.2,5)-.5,cr=fbm(rs*.05,7.1,3)-.5;
 const e=f+n*70+cr*34;h+=pr*(88*ss(430,800,e)+(78+n*30+cr*12)*ss(842,872,e));h+=(fbm(x*.006,z*.006)-.5)*70*ss(380,900,f);
 h+=ss(1300,2200,f)*(20+105*fbm(s*.0022+4,1.3,4));
 return h*ss(0,20,d)-.35-3.6*ss(0,9,Math.max(-17-x,0))*(1-ss(0,20,d))}
const tick=()=>new Promise(r=>setTimeout(r,0));
export async function land(scene,Q,camPath,plants,R){
 const N=Q.ter,g=new T.PlaneGeometry(2,2,N,N).rotateX(-Math.PI/2),p=g.attributes.position;const wp=v=>Math.sign(v)*(Math.abs(v)*90+Math.pow(Math.abs(v),3.6)*2900);
 for(let i=0;i<p.count;i++){const f=wp(p.getX(i))+300*Math.abs(p.getX(i)),s=wp(p.getZ(i));const[x,z]=XZ(f,s);p.setXYZ(i,x,height(x,z),z)}g.index.array.reverse&&0;g.computeVertexNormals();
 {const n=g.attributes.normal;let up=0;for(let i=0;i<n.count;i+=97)up+=n.getY(i);if(up<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}g.computeVertexNormals()}}
 const m=new T.MeshLambertMaterial({color:0xffffff});m.customProgramCacheKey=()=>'land';m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vW;uniform float uT;\n'+NOISE+CLOUD+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=cs(vW.xz);').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 p=vW.xz;float f=p.x*.62-p.y*.785,s=p.x*.785+p.y*.62,n=fb(p*.05),n2=fb(p*.6),n3=fb(p*.012+3.);
  vec3 c=mix(vec3(.030,.050,.014),vec3(.075,.105,.026),n2);
  // unbroken canopy in the distance
  float far=smoothstep(330.,520.,f);if(far>0.){float b=smoothstep(0.,.75,vor(p*.11).x);c=mix(c,mix(vec3(.018,.036,.012),vec3(.085,.125,.034),b*.7+.3*fb(p*.3))*(.6+.8*n3),far);}
  float hd=length(vec2(f-${HILL[0].toFixed(1)},(s-(${HILL[1].toFixed(1)}))*.8));float gr=smoothstep(112.,74.,hd+26.*(n-.5));if(gr>0.)c=mix(c,mix(vec3(.13,.19,.035),vec3(.36,.38,.09),smoothstep(.25,.75,fb(p*.13)))*(.55+.5*n2+.45*fb(p*1.9)),gr);
  // tea rows
  float tea=smoothstep(70.,110.,f)*(1.-smoothstep(300.,360.,f))*(1.-gr);if(tea>0.){tea*=smoothstep(.52,.58,fb(p*.011+11.));float row=sin(vW.y*4.2+n*9.+f*.5);c=mix(c,mix(vec3(.035,.055,.016),vec3(.16,.23,.05),smoothstep(-.35,.5,row))*(.7+.5*n2),tea);}
  // rock face
  float cl=smoothstep(.80,.58,wn.y)*smoothstep(500.,700.,f);if(cl>0.){float st=fb(vec2(s*.12,vW.y*.02)),sb=fb(vec2(s*.02,vW.y*.14));vec3 rk=mix(vec3(.15,.125,.10),vec3(.50,.41,.32),st*.7+sb*.4);rk=mix(rk,vec3(.05,.07,.025),smoothstep(.55,.68,fb(vec2(s*.05,vW.y*.09)+3.)));c=mix(c,rk,cl);}
  diffuseColor.rgb=c;}`)};
 const M=new T.Mesh(g,m);M.receiveShadow=true;M.renderOrder=4;scene.add(M);
 /* vegetation */
 const leaf=leafMat(R.atlas,{msaa:false}),leafFar=leafMat(R.atlas,{msaa:false,sway:.35,trans:1.1});
 const wood=new T.MeshLambertMaterial({color:0x675c4e,vertexColors:true}),woodD=new T.MeshLambertMaterial({color:0x5b4a38,vertexColors:true});
 const C=new T.Color(),mt=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),V=new T.Vector3(),W=new T.Vector3(),r=rng(5);
 // drop anything the flight never looks at
 const seen=e=>{if(Math.hypot(e[0],e[2])<58)return true;for(const c of camPath){const ax=c.tx-c.x,az=c.tz-c.z,x=e[0]-c.x,z=e[2]-c.z,d=Math.hypot(x,z);if(d<14||Math.acos(clamp((ax*x+az*z)/(d*Math.hypot(ax,az)),-1,1))<1.03+11/d)return true}return false};
 const eye=[-46,44],inst=(geo,mat,a,{cast=true,recv=true,tint=true,cull=false}={})=>{a=a.filter(seen);if(!a.length)return;a.sort((p,q)=>Math.hypot(p[0]-eye[0],p[2]-eye[1])-Math.hypot(q[0]-eye[0],q[2]-eye[1]));const k=new T.InstancedMesh(geo,mat,a.length);a.forEach((e,i)=>{q.setFromAxisAngle(up,e[4]);k.setMatrixAt(i,mt.compose(V.set(e[0],e[1],e[2]),q,W.set(e[3],e[3]*(e[6]||1),e[3])));if(tint)k.setColorAt(i,C.setHSL(e[5][0],e[5][1],e[5][2]))});k.castShadow=cast;k.receiveShadow=recv;k.frustumCulled=cull;scene.add(k);return k};
 const hue=()=>{const k=r();return k<.05?[.055+r()*.035,.30+r()*.18,.60+r()*.12]:k<.13?[.155+r()*.03,.34+r()*.14,.74+r()*.12]:[.15+r()*.085,.10+r()*.24,.60+r()*.30]};
 const blocked=(x,z,y,rad)=>{for(const c of camPath){const d=Math.hypot(c.x-x,c.z-z);if(d<rad&&c.y<y+2.5)return true;
   // keep the line of sight from the camera to the house clear
   const ax=c.tx-c.x,az=c.tz-c.z,L=Math.hypot(ax,az),t=clamp(((x-c.x)*ax+(z-c.z)*az)/(L*L));if(t<1&&t>.05){const px=c.x+ax*t,pz=c.z+az*t,e=Math.hypot(px-x,pz-z),yy=lerp(c.y,c.ty,t);if(e<rad+3+t*17&&yy<y+1.5)return true}
   if(c.y>15)for(const[gx,gz,gw]of[[15,14,9],[-9,13,13],[-14,4,9],[-4,18,12]]){const ax=gx-c.x,az=gz-c.z,L=Math.hypot(ax,az),t=clamp(((x-c.x)*ax+(z-c.z)*az)/(L*L));if(t<1&&t>.05&&Math.hypot(c.x+ax*t-x,c.z+az*t-z)<rad+t*gw&&lerp(c.y,3,t)<y+1)return true}}return false};
 const near={rain:[[],[]],broad:[[],[],[]],tall:[[],[]]},mid={rain:[[],[]],broad:[[],[]]},far=[[],[],[]];
 const try1=(x,z)=>{const[f,s]=FS(x,z),pad=(x>-18.5&&x<21.5&&z>-14&&z<22.6)||laneD(x,z)<4.4;if(pad)return;
  const d=Math.hypot(x-2,z-2),y=height(x,z),hd=Math.hypot(f-HILL[0],(s-HILL[1])*.8);const bare=hd<92;if(bare&&r()>(hd<30?.16:.07))return;
  const tea=ss(.5,.58,fbm(x*.011+11,z*.011+11));if(f>80&&f<320&&tea>.5&&r()>.16)return;if(f>830&&f<900)return;
  const kind=(tea>.5&&f>70)||r()<.24?'rain':(r()<.3?'tall':'broad'),sc=(.78+r()*.5)*(bare?.5:1),H=(kind==='rain'?20:kind==='tall'?19:12)*sc;if(d<160&&blocked(x,z,y+H,kind==='rain'?8.5:5.5)){for(let i=0;i<3;i++){const X=x+(r()-.5)*5,Z=z+(r()-.5)*5,s2=.2+r()*.17;if((X>-21&&X<24&&Z>-15&&Z<24)||laneD(X,Z)<4.6)continue;mid.broad[r()<.5?0:1].push([X,height(X,Z)-1.1,Z,s2*1.3,r()*6.283,hue(),.8])}return}
  const e=[x,y-.3,z,sc,r()*6.283,hue(),.9+r()*.25];if(kind==='rain'){e[5][0]=.17+r()*.04;e[5][2]*=1.05}
  if(d<Q.r0){const A=near[kind];A[r()*A.length|0].push(e)}else if(d<Q.r1){const A=mid[kind==='rain'?'rain':'broad'];A[r()*A.length|0].push(e)}else far[kind==='rain'?2:r()<.5?0:1].push(e)};
 const ring=(a,b,st)=>{for(let x=-b;x<b;x+=st)for(let z=-b;z<b;z+=st){const X=x+(r()-.5)*st*.95,Z=z+(r()-.5)*st*.95,d=Math.hypot(X,Z);if(d<a||d>=b)continue;const[f,s]=FS(X,Z);if(f<-150||(d>120&&Math.abs(s)>f*.8+130))continue;try1(X,Z)}};
 ring(0,70,Q.s0);ring(70,190,Q.s1);ring(190,520,Q.s2);ring(520,840,Q.s3);
 for(let i=0;i<Q.wall*.6;i++){const x=-34+r()*76,z=-25-r()*26;near.rain[r()*near.rain.length|0].push([x,height(x,z)-.5,z,.8+r()*.4,r()*6.28,[.17+r()*.03,.16,.62+r()*.2],1.12])}
 // tall dense wall right behind the pool, as in the reference
 for(let i=0;i<Q.wall;i++){const x=-22+r()*46,z=-15.5-r()*11,k=r()<.45?'tall':'broad';near[k][r()*near[k].length|0].push([x,height(x,z)-.5,z,.85+r()*.35,r()*6.28,hue(),1])}
 for(const[k,ar]of Object.entries(near))for(let i=0;i<ar.length;i++){const a=ar[i];await tick();const t=tree(k,21+i*7,0);inst(t.wood,k==='broad'?woodD:wood,a,{tint:false});inst(t.leaf,leaf,a)}
 for(const[k,ar]of Object.entries(mid))for(let i=0;i<ar.length;i++){const a=ar[i];await tick();const t=tree(k,51+i*7,1);inst(t.wood,wood,a,{tint:false});inst(t.leaf,leaf,a)}
 far.forEach((a,i)=>{const k=inst(farTree(3+i,i===2),leafFar,a,{cast:false});if(k)k.renderOrder=3});
 // palms
 {const a=palm(4,7.2),b=palm(9,3.2,14),A=[],B=[];for(const[x,z,s]of[[-8.4,-12.2,1.1],[-4.6,-13.4,1.12],[-15.4,-8.4,1.1],[-20.5,-3,.9],[23,-3,1.1],[2.2,-12.4,.85],[-23,-16,1.2],[25,9,1]])A.push([x,height(x,z)-.4,z,s,r()*6,[.22,.4,.82],1]);for(const[x,z,s]of[[-13.4,-6.4,.9],[-15.6,-5,1.1],[-12.8,-10.4,1],[-17,-1.2,1],[4.2,14.7,.6]])B.push([x,0,z,s,r()*6,[.2,.45,.9],1]);
  for(const[t,l]of[[a,A],[b,B]]){inst(t.wood,wood,l,{tint:false});inst(t.leaf,leaf,l)}}
 // frangipani: two in pots, one in the bed
 {const a=tree('plum',3,0),b=tree('plum',8,0),h=[.24,.12,.98],w=new T.MeshLambertMaterial({color:0xa09282,vertexColors:true});for(const[t,l]of[[a,[[-9,3.05,.4,1.0,.4,h,1]]],[b,[[-2.4,3.85,.4,.95,2.2,h,1],[-7.2,.05,9.8,1.2,4,h,1]]]]){inst(t.wood,w,l,{tint:false});inst(t.leaf,leaf,l)}}
 // understorey, beds and hedges
 {const s1=shrub(2),s2=shrub(6,13),hl=helic(3),A=[],B=[],D=[],H=[];const g=()=>[.2+r()*.08,.35+r()*.2,.72+r()*.25],put=(x,z,s,red,y=0)=>(red?D:r()<.5?A:B).push([x,y,z,s,r()*6,red?[.96,.55,.55]:g(),1]);
  const gold=()=>[.135+r()*.03,.75+r()*.15,.98],clear=(x,z,m=2.3)=>laneD(x,z)>m;
  // bed between the forecourt and the lane
  for(let i=0;i<90;i++){const t=r(),x=lerp(-7.2,1.2,t)+r()*.4,z=lerp(9.3,12.5,t)+.25+r()*.9;if(clear(x,z,2))put(x,z,.75+r()*.6,r()<.12)}
  // clipped golden hedge on the far side of the lane, as on site
  for(let i=0;i<150;i++){const t=.28+r()*.38,p=LANE.getPointAt(t),q=LANE.getTangentAt(t),w=-(2.45+r()*.8),x=p.x-q.z*w,z=p.z+q.x*w;(r()<.5?A:B).push([x,height(x,z)+.2,z,.85+r()*.55,r()*6,gold(),1.1])}
  for(let i=0;i<60;i++)put(3.4+r()*15.4,15.95+r()*.5,.7+r()*.5,r()<.05);for(let i=0;i<15;i++)H.push([3.4+i*1.0,.1,14.55+r()*.35,.95+r()*.3,r()*6,[.22+r()*.03,.4,.86],1]);
  for(let i=0;i<30;i++)put(-9.4+r()*.4,1.8+r()*5.6,.6+r()*.4,r()<.15);for(let i=0;i<26;i++)put(-9+r()*10,1.45+r()*.3,.5+r()*.35,r()<.1);
  // garden slope beyond the pool
  for(let i=0;i<230;i++){const x=-18.5+r()*8.2,z=-13+r()*20;if(!clear(x,z,2.6)||(x>-10.6&&z>-9.6))continue;(r()<.32?H:r()<.5?A:B).push([x,height(x,z)-.05,z,.9+r()*1.1,r()*6,[.22+r()*.06,.32+r()*.1,.6+r()*.25],1])}
  for(let i=0;i<150;i++){const x=-11+r()*15,z=-13+r()*4.4;if(x>-3.6&&x<-.8&&z>-10.4)continue;(r()<.4?H:r()<.5?A:B).push([x,-.2,z,1.2+r()*1.2,r()*6,[.23+r()*.05,.34,.55+r()*.25],1])}
  for(let i=0;i<120;i++){const x=-18+r()*22,z=13+r()*9.6;if(!clear(x,z,2.8)||laneD(x,z)<2.8||z<laneZ(x))continue;(r()<.2?H:r()<.5?A:B).push([x,.0,z,.55+r()*.7,r()*6,g(),1])}
  for(let i=0;i<Q.under;i++){const a=r()*6.283,d=17+Math.sqrt(r())*45,x=Math.cos(a)*d-2,z=Math.sin(a)*d+2;if((x>-18&&x<21&&z>-13&&z<23)||laneD(x,z)<2.9)continue;(r()<.3?H:r()<.5?A:B).push([x,height(x,z)-.1,z,1.2+r()*1.7,r()*6,[.23+r()*.06,.3,.5+r()*.25],1])}
  for(const p of plants)(p[5]?D:r()<.55?A:B).push([p[0],p[1],p[2],p[3],p[4],p[5]?[.96,.5,.6]:g(),1]);
  inst(s1,leaf,A);inst(s2,leaf,B);inst(s1,leaf,D);inst(hl,leaf,H)}
 // rough grass verge, the lane itself and its kerb
 {const A=[];for(let i=0;i<Q.grass;i++){const x=-18+r()*24,z=10.5+r()*12;if(laneD(x,z)<1.95||z<laneZ(x))continue;A.push([x,.0,z,1.1+r()*1.4,r()*6,[.19+r()*.06,.4+r()*.2,.30+r()*.16],1])}
  const lm=leafMat(null,{msaa:false,trans:.7});lm.alphaTest=0;lm.alphaToCoverage=false;inst(tuft(1),lm,A,{cast:false});
  const n=160,rib=(a,b,y,k)=>{const P=[],I=[];for(let i=0;i<=n;i++){const p=LANE.getPointAt(i/n),q=LANE.getTangentAt(i/n);for(const w of[a,b]){const x=p.x-q.z*w,z=p.z+q.x*w;P.push(x,Math.max(height(p.x,p.z)+.38,-9)+y,z)}if(i<n)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(9)<0){g.setIndex(I.reverse());g.computeVertexNormals()}const m=new T.Mesh(g,hmat(k));m.receiveShadow=true;m.renderOrder=1;scene.add(m)};
  rib(-1.75,1.75,.03,'road');rib(-2.0,-1.75,.06,'stone');rib(1.75,2.0,.06,'stone')}
 return{counts:[...Object.values(near).flat(),...Object.values(mid).flat(),...far].map(a=>a.length)}}
