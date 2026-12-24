import * as T from 'three';
import {NOISE,U} from './util.js';
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{constructor(r,Q){this.r=r;this.Q=Q;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));this.q=new T.Mesh(g);this.q.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.q);
 const packed=r.extensions.has('EXT_color_buffer_float');const rt=o=>new T.WebGLRenderTarget(4,4,{type:packed&&!(o&&o.full)?T.UnsignedInt101111Type:T.HalfFloatType,format:packed&&!(o&&o.full)?T.RGBFormat:T.RGBAFormat,depthBuffer:false,generateMipmaps:false,...o});
 this.main=rt({depthBuffer:true,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});this.vol=rt({full:1});this.vol2=rt();this.comp=rt();this.hist=[0,1].map(()=>rt({full:1}));this.n=0;this.fresh=true;this.pv=new T.Matrix4();this.cur=new T.Matrix4();this.bl=Array.from({length:5},()=>rt());this.up=Array.from({length:4},()=>rt());
 const M=(u,f,d={})=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 vU;\n'+f,depthTest:false,depthWrite:false,defines:d});
 const v=()=>({value:null}),G=this.G={iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},P:{value:new T.Matrix4()},cam:{value:new T.Vector3()},res:{value:new T.Vector2()},exp:{value:1},fade:{value:1},grain:{value:1}};
 const POS='uniform highp sampler2D tD;uniform mat4 iP,iV,P;uniform vec3 cam;vec3 vp(vec2 u){float d=texture(tD,u).r;vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}\n';
 this.mVol=M({tD:{value:this.main.depthTexture},...G,...U},NOISE+POS+`uniform mat4 uShM;uniform highp sampler2DShadow uSh;uniform vec3 uSun;uniform float uT,uF;uniform vec2 res;
 void main(){vec3 p=vp(vU);vec2 px=floor(gl_FragCoord.xy);float j=fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715)))+uF*.618034);
  // ambient occlusion
  float ao=0.;float z=-p.z;if(z<400.){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=z<30.?.9:1.7;float a=j*6.283;for(int i=0;i<AO;i++){float t=(float(i)+.5)/float(AO);a+=2.39996;vec3 o=vec3(cos(a)*t,sin(a)*t,0.)*R;vec4 c=P*vec4(p+n*.05+o+n*R*.35,1.);vec2 u=c.xy/c.w*.5+.5;vec3 q=vp(u),d=q-p;float l=length(d);ao+=max(0.,dot(d/max(l,1e-3),n)-.12)*smoothstep(R*2.2,0.,l);}ao=clamp(1.-ao/float(AO)*2.3,0.,1.);}else ao=1.;
  // light shafts, marched through the shadow map
  vec3 w=(iV*vec4(p,1.)).xyz,d=w-cam;float L=min(length(d),130.);d=normalize(d);float s=0.;for(int i=0;i<ST;i++){float t=(float(i)+j)/float(ST);t=t*t*.6+t*.4;vec3 q=cam+d*L*t;vec4 h=uShM*vec4(q,1.);vec3 e=abs(h.xyz-.5);float vis=max(e.x,max(e.y,e.z))<.5?texture(uSh,vec3(h.xy,h.z-.001)):.40;float den=exp(-max(q.y-1.,0.)*.055)*(.55+.9*vn(q.xz*.055+q.y*.05+uT*.05));s+=vis*den*(1.2*t+.4);}
  s*=L/float(ST);float c=dot(d,uSun);float ph=.35+.65*pow(.5+.5*c,2.)+1.6*pow(max(c,0.),6.);gl_FragColor=vec4(s*ph,ao,z,1.);}`,{AO:Q.ao,ST:Q.march});
 this.mBlur=M({t:v(),res:G.res},`uniform sampler2D t;uniform vec2 res;void main(){vec4 c=texture2D(t,vU);vec3 s=vec3(0.);float w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec4 q=texture2D(t,vU+(vec2(i,j)+.5)*res);float k=exp(-abs(q.z-c.z)/(.03*c.z+.15));s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4),1.);}`);
 this.mDown=M({t:v(),res:G.res,k:{value:0}},`uniform sampler2D t;uniform vec2 res;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,vU+(vec2(i&1,i>>1)-.5)*2.*res).rgb,vec3(24.));c*=.25;if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.4,l);}gl_FragColor=vec4(c,1.);}`);
 this.mUp=M({t:v(),b:v(),res:G.res},`uniform sampler2D t,b;uniform vec2 res;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,vU+vec2(i,j)*res).rgb*(2.-abs(float(i)))*(2.-abs(float(j)));gl_FragColor=vec4(c/16.+texture2D(b,vU).rgb,1.);}`);

 // scene + occlusion + air, still linear and at internal resolution
 this.mComp=M({t:v(),tV:v(),tD:{value:this.main.depthTexture},...G,uSun:U.uSun,uT:U.uT},NOISE+POS+`uniform sampler2D t,tV;uniform vec3 uSun;uniform float uT;
 void main(){vec3 c=texture2D(t,vU).rgb,p=vp(vU),w=(iV*vec4(p,1.)).xyz,d=w-cam;float L=length(d);d/=L;vec3 v=texture2D(tV,vU).rgb;float sky=step(3300.,L);
  c*=mix(vec3(1.),mix(vec3(.30,.27,.30),vec3(1.),v.g),1.-sky);
  if(sky<.5){float sd=pow(.5+.5*dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),2.);vec3 fc=mix(vec3(.36,.43,.55),vec3(1.10,.68,.40),sd);float hh=exp(-max(w.y,0.)*.014);float f=1.-exp(-L*(.00042+.00105*hh));
   // mist that drifts between the trees and pools in the low ground
   if(L>34.){vec2 q=w.xz*.013+vec2(uT*.022,-uT*.013);float b=fb(q+.6*vn(q*2.1+uT*.03)),h=w.y-26.*(b-.42);float m=smoothstep(34.,150.,L)*smoothstep(17.,-7.,h)*(.30+.75*smoothstep(.36,.66,b))*.80;
    float m2=smoothstep(170.,420.,L)*smoothstep(44.,4.,w.y-46.*(fb(w.xz*.0055-uT*.006)-.4))*.42;f=1.-(1.-f)*(1.-m)*(1.-m2);}
   c=mix(c,fc*(.80+.25*sd),f);}
  c+=vec3(1.,.70,.40)*v.r*.0070;gl_FragColor=vec4(min(c,vec3(60.)),1.);}`);
 // temporal upscale: jittered low-res frames build a sharp, shimmer-free full-res one
 this.mTaa=M({t:v(),h:v(),tD:{value:this.main.depthTexture},...G,uPV:{value:this.pv},jit:{value:new T.Vector2()},sz:{value:new T.Vector2()},hs:{value:new T.Vector2()},mixA:{value:.1},foc:{value:10},dof:{value:1}},POS+`uniform sampler2D t,h;uniform mat4 uPV;uniform vec2 jit,sz,hs;uniform float mixA,foc,dof;
 vec3 T1(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 T0(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
 vec4 cr(vec2 u){vec2 p=u*hs,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)/hs,b=(c+w2/w)/hs,d=(c+2.)/hs;
  vec4 r=texture2D(h,vec2(b.x,b.y))*w.x*w.y+texture2D(h,vec2(b.x,a.y))*w.x*w0.y+texture2D(h,vec2(b.x,d.y))*w.x*w3.y+texture2D(h,vec2(a.x,b.y))*w0.x*w.y+texture2D(h,vec2(d.x,b.y))*w3.x*w.y;float k=w.x*w.y+w.x*w0.y+w.x*w3.y+w0.x*w.y+w3.x*w.y;return max(r/k,vec4(0.));}
 void main(){vec2 u=vU+jit,q=u*sz,c0=floor(q)+.5;vec3 m=vec3(0.),m2=vec3(0.),s=vec3(0.);float W=0.,wm=0.,dn=1.;vec2 du=u;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 x=c0+vec2(i,j),uu=x/sz;vec3 c=T1(texture2D(t,uu).rgb);vec2 o=x-q;float w=exp(-2.4*dot(o,o));s+=c*w;W+=w;wm=max(wm,w);m+=c;m2+=c*c;if((i+j&1)==0){float d=texture(tD,uu).r;if(d<dn){dn=d;du=uu;}}}
  s/=W;m/=9.;vec3 sd=sqrt(max(m2/9.-m*m,vec3(0.)));
  vec4 p=iP*vec4(vec3(du,dn)*2.-1.,1.);p/=p.w;vec4 wp=iV*vec4(p.xyz,1.);vec4 k=uPV*wp;vec2 pu=k.xy/k.w*.5+.5,vel=(du-jit)-pu,hu=vU-vel;float L=length(p.xyz),co=clamp(abs(1.-foc/max(L,.1))-.22,0.,1.)*dof;
  vec4 H=cr(hu);vec3 hc=T1(H.rgb);float mv=length(vel*sz);float g=mix(1.65,1.05,clamp(mv*.12,0.,1.));vec3 d=hc-m,e=abs(d)/(sd*g+.004);float mx=max(e.x,max(e.y,e.z));if(mx>1.)hc=m+d/mx;
  float a=mix(mixA*.45,mixA*1.25,wm);if(any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.)))||mixA>.99)a=1.;gl_FragColor=vec4(T0(mix(hc,s,a)),mix(H.a,co,max(a,.1)));}`);
 this.mOut=M({t:v(),tB:v(),...G,uT:U.uT},NOISE+`uniform sampler2D t,tB;uniform float uT,expo,fade,grain;
 vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
 void main(){vec2 cc=vU-.5,px=1./vec2(textureSize(t,0));float r2=dot(cc,cc);vec4 h=texture2D(t,vU);vec3 c=h.rgb;vec2 ca=cc*r2*.005;c.r=texture2D(t,vU+ca).r;c.b=texture2D(t,vU-ca).b;
  float co=h.a*.0042;if(co>.0005){vec3 s=c;float a=h21(gl_FragCoord.xy)*6.28,as=px.y/px.x;for(int i=1;i<9;i++){a+=2.39996;s+=texture2D(t,vU+vec2(cos(a),sin(a)*as)*sqrt(float(i)/8.)*co).rgb;}c=s/9.;}
  else{vec3 b=(texture2D(t,vU+vec2(px.x,0.)).rgb+texture2D(t,vU-vec2(px.x,0.)).rgb+texture2D(t,vU+vec2(0.,px.y)).rgb+texture2D(t,vU-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((h.rgb-b)*.55,-.25*h.rgb,.35*h.rgb),vec3(0.));}
  c+=texture2D(tB,vU).rgb*.26;
  c=aces(c*expo);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));float gn=max(0.,c.g-max(c.r,c.b));c+=gn*vec3(.42,-.22,.10);c=mix(c,c*c*(3.-2.*c),.42);l=dot(c,vec3(.3,.59,.11));c+=(1.-l)*(1.-l)*l*vec3(-.05,.015,.07)+l*l*(1.-l)*vec3(.07,.015,-.07);c+=(1.-l)*(1.-l)*vec3(-.004,.006,.010);
  c*=1.-r2*.72;c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018*grain;gl_FragColor=vec4(c*fade,1.);}`);this.mOut.uniforms.expo=G.exp}
 // output size and internal size are separate, so quality can change without touching what is on screen
 size(w,h,s){this.w=w;this.h=h;for(const t of this.hist)t.setSize(w,h);this.fresh=true;[this.bl,this.up].forEach(a=>a.forEach((b,i)=>b.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1))));this.scale(s)}
 scale(s){this.s=s;const w=Math.round(this.w*s),h=Math.round(this.h*s),k=this.Q.volDiv;this.iw=w;this.ih=h;this.main.setSize(w,h);this.comp.setSize(w,h);this.vol.setSize(w/k|0,h/k|0);this.vol2.setSize(w/k|0,h/k|0)}
 pass(m,to,src){this.q.material=m;if(src)this.G.res.value.set(1/src.width,1/src.height);this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
 render(scene,cam,life){const r=this.r,G=this.G,n=this.n++,hal=(i,b)=>{let f=1,q=0;for(;i;i=i/b|0){f/=b;q+=f*(i%b)}return q};
  // sub-pixel camera jitter
  this.cur.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const jx=hal(n%16+1,2)-.5,jy=hal(n%16+1,3)-.5,V=cam.view,x=V.offsetX,y=V.offsetY;cam.setViewOffset(V.fullWidth,V.fullHeight,x+jx*V.fullWidth/this.iw,y+jy*V.fullHeight/this.ih,V.width,V.height);U.uF.value=n%64;
  r.setRenderTarget(this.main);r.render(scene,cam);G.P.value.copy(cam.projectionMatrix);G.iP.value.copy(cam.projectionMatrixInverse);G.iV.value.copy(cam.matrixWorld);G.cam.value.setFromMatrixPosition(cam.matrixWorld);
  this.pass(this.mVol,this.vol);this.mBlur.uniforms.t.value=this.vol.texture;this.pass(this.mBlur,this.vol2,this.vol);
  this.mComp.uniforms.t.value=this.main.texture;this.mComp.uniforms.tV.value=this.vol2.texture;this.pass(this.mComp,this.comp);
  const u=this.mTaa.uniforms,A=this.hist[n&1],B=this.hist[n+1&1];u.t.value=this.comp.texture;u.h.value=A.texture;u.jit.value.set(-jx/this.iw,jy/this.ih);u.sz.value.set(this.iw,this.ih);u.hs.value.set(this.w,this.h);u.mixA.value=this.fresh?1:.1;this.pass(this.mTaa,B);this.fresh=false;this.pv.copy(this.cur);
  let s=B;this.bl.forEach((b,i)=>{this.mDown.uniforms.t.value=s.texture;this.mDown.uniforms.k.value=i?0:1;this.pass(this.mDown,b,s);s=b});for(let i=3;i>=0;i--){this.mUp.uniforms.t.value=s.texture;this.mUp.uniforms.b.value=this.bl[i].texture;this.pass(this.mUp,this.up[i],s);s=this.up[i]}
  const o=this.mOut.uniforms;o.t.value=B.texture;o.tB.value=s.texture;this.pass(this.mOut,null);
  if(life){cam.setViewOffset(V.fullWidth,V.fullHeight,x,y,V.width,V.height);life.un.tD.value=this.main.depthTexture;life.un.uRes.value.set(this.w,this.h);const ac=r.autoClear;r.autoClear=false;r.setRenderTarget(null);r.render(life.scene,cam);r.autoClear=ac}}}
