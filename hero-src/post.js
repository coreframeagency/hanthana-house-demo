import * as T from 'three';
import {NOISE,U} from './util.js';
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{constructor(r,Q){this.r=r;this.Q=Q;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));this.q=new T.Mesh(g);this.q.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.q);
 const packed=r.extensions.has('EXT_color_buffer_float');const rt=o=>new T.WebGLRenderTarget(4,4,{type:packed&&!(o&&o.full)?T.UnsignedInt101111Type:T.HalfFloatType,format:packed&&!(o&&o.full)?T.RGBFormat:T.RGBAFormat,depthBuffer:false,generateMipmaps:false,...o});
 this.main=rt({depthBuffer:true,samples:Q.msaa,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});this.vol=rt({full:1});this.vol2=rt();this.bl=Array.from({length:5},()=>rt());this.up=Array.from({length:4},()=>rt());
 const M=(u,f,d={})=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 vU;\n'+f,depthTest:false,depthWrite:false,defines:d});
 const v=()=>({value:null}),G=this.G={iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},P:{value:new T.Matrix4()},cam:{value:new T.Vector3()},res:{value:new T.Vector2()},exp:{value:1},fade:{value:1}};
 const POS='uniform highp sampler2D tD;uniform mat4 iP,iV,P;uniform vec3 cam;vec3 vp(vec2 u){float d=texture(tD,u).r;vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}\n';
 this.mVol=M({tD:{value:this.main.depthTexture},...G,...U},NOISE+POS+`uniform mat4 uShM;uniform highp sampler2DShadow uSh;uniform vec3 uSun;uniform float uT;uniform vec2 res;
 void main(){vec3 p=vp(vU);vec2 px=floor(gl_FragCoord.xy);float j=fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715))));
  // ambient occlusion
  float ao=0.;float z=-p.z;if(z<400.){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=z<30.?.9:1.7;float a=j*6.283;for(int i=0;i<AO;i++){float t=(float(i)+.5)/float(AO);a+=2.39996;vec3 o=vec3(cos(a)*t,sin(a)*t,0.)*R;vec4 c=P*vec4(p+n*.05+o+n*R*.35,1.);vec2 u=c.xy/c.w*.5+.5;vec3 q=vp(u),d=q-p;float l=length(d);ao+=max(0.,dot(d/max(l,1e-3),n)-.12)*smoothstep(R*2.2,0.,l);}ao=clamp(1.-ao/float(AO)*2.3,0.,1.);}else ao=1.;
  // light shafts, marched through the shadow map
  vec3 w=(iV*vec4(p,1.)).xyz,d=w-cam;float L=min(length(d),130.);d=normalize(d);float s=0.;for(int i=0;i<ST;i++){float t=(float(i)+j)/float(ST);t=t*t*.6+t*.4;vec3 q=cam+d*L*t;vec4 h=uShM*vec4(q,1.);vec3 e=abs(h.xyz-.5);float vis=max(e.x,max(e.y,e.z))<.5?texture(uSh,vec3(h.xy,h.z-.001)):.40;float den=exp(-max(q.y-1.,0.)*.055)*(.55+.9*vn(q.xz*.055+q.y*.05+uT*.05));s+=vis*den*(1.2*t+.4);}
  s*=L/float(ST);float c=dot(d,uSun);float ph=.35+.65*pow(.5+.5*c,2.)+1.6*pow(max(c,0.),6.);gl_FragColor=vec4(s*ph,ao,z,1.);}`,{AO:Q.ao,ST:Q.march});
 this.mBlur=M({t:v(),res:G.res},`uniform sampler2D t;uniform vec2 res;void main(){vec4 c=texture2D(t,vU);vec3 s=vec3(0.);float w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec4 q=texture2D(t,vU+(vec2(i,j)+.5)*res);float k=exp(-abs(q.z-c.z)/(.03*c.z+.15));s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4),1.);}`);
 this.mDown=M({t:v(),res:G.res,k:{value:0}},`uniform sampler2D t;uniform vec2 res;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,vU+(vec2(i&1,i>>1)-.5)*2.*res).rgb,vec3(24.));c*=.25;if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.4,l);}gl_FragColor=vec4(c,1.);}`);
 this.mUp=M({t:v(),b:v(),res:G.res},`uniform sampler2D t,b;uniform vec2 res;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,vU+vec2(i,j)*res).rgb*(2.-abs(float(i)))*(2.-abs(float(j)));gl_FragColor=vec4(c/16.+texture2D(b,vU).rgb,1.);}`);
 this.mOut=M({t:v(),tV:v(),tB:v(),foc:{value:10},dof:{value:1},tD:{value:this.main.depthTexture},...G,uSun:U.uSun,uT:U.uT},NOISE+POS+`uniform sampler2D t,tV,tB;uniform vec3 uSun;uniform float uT,exp0,fade,foc,dof;uniform vec2 res;
 vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
 void main(){vec2 cc=vU-.5;float r2=dot(cc,cc);vec3 c=texture2D(t,vU).rgb;vec2 ca=cc*r2*.006;c.r=texture2D(t,vU+ca).r;c.b=texture2D(t,vU-ca).b;
  vec3 p=vp(vU),w=(iV*vec4(p,1.)).xyz,d=w-cam;float L=length(d);d/=L;float co=clamp(abs(1.-foc/max(L,.1))-.22,0.,1.)*dof*.0042;if(co>.0004){vec3 s=c;float a=h21(gl_FragCoord.xy)*6.28,as=res.y>0.?dot(vec2(textureSize(t,0)),vec2(1.,0.))/float(textureSize(t,0).y):1.;for(int i=1;i<9;i++){a+=2.39996;s+=texture2D(t,vU+vec2(cos(a),sin(a)*as)*sqrt(float(i)/8.)*co).rgb;}c=s/9.;}
  vec3 v=texture2D(tV,vU).rgb;float sky=step(3300.,L),s=max(dot(d,uSun),0.);
  c*=mix(vec3(1.),mix(vec3(.30,.27,.30),vec3(1.),v.g),1.-sky);
  // aerial perspective with mist settling in the low ground
  vec3 fc=mix(vec3(.36,.43,.55),vec3(1.10,.68,.40),pow(.5+.5*dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),2.));float hh=exp(-max(w.y,0.)*.014);float f=1.-exp(-L*(.00042+.00105*hh));
  float mist=smoothstep(60.,260.,L)*smoothstep(26.,-8.,w.y+14.*(fb(w.xz*.011+uT*.01)-.5))*.55;f=1.-(1.-f)*(1.-mist);c=mix(c,fc*.86,f*(1.-sky));
  c+=vec3(1.,.70,.40)*v.r*.0070;c+=texture2D(tB,vU).rgb*.26;
  c=aces(c*exp0);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);float gn=max(0.,c.g-max(c.r,c.b));c+=gn*vec3(.42,-.22,.10);c=mix(c,c*c*(3.-2.*c),.42);l=dot(c,vec3(.3,.59,.11));c+=(1.-l)*(1.-l)*l*vec3(-.05,.015,.07)+l*l*(1.-l)*vec3(.07,.015,-.07);c+=(1.-l)*(1.-l)*vec3(-.004,.006,.010);
  c*=1.-r2*.80;c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;gl_FragColor=vec4(c*fade,1.);}`.replace(/exp0/g,'expo'));this.mOut.uniforms.expo=G.exp}
 size(w,h){this.w=w;this.h=h;this.main.setSize(w,h);const k=this.Q.volDiv;this.vol.setSize(w/k|0,h/k|0);this.vol2.setSize(w/k|0,h/k|0);this.bl.forEach((b,i)=>b.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)));this.up.forEach((b,i)=>b.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)))}
 pass(m,to,src){this.q.material=m;if(src)this.G.res.value.set(1/src.width,1/src.height);this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
 render(scene,cam){const r=this.r,G=this.G;r.setRenderTarget(this.main);r.render(scene,cam);G.P.value.copy(cam.projectionMatrix);G.iP.value.copy(cam.projectionMatrixInverse);G.iV.value.copy(cam.matrixWorld);G.cam.value.setFromMatrixPosition(cam.matrixWorld);
  this.pass(this.mVol,this.vol);this.mBlur.uniforms.t.value=this.vol.texture;this.pass(this.mBlur,this.vol2,this.vol);
  let s=this.main;this.bl.forEach((b,i)=>{this.mDown.uniforms.t.value=s.texture;this.mDown.uniforms.k.value=i?0:1;this.pass(this.mDown,b,s);s=b});for(let i=3;i>=0;i--){this.mUp.uniforms.t.value=s.texture;this.mUp.uniforms.b.value=this.bl[i].texture;this.pass(this.mUp,this.up[i],s);s=this.up[i]}
  const u=this.mOut.uniforms;u.t.value=this.main.texture;u.tV.value=this.vol2.texture;u.tB.value=s.texture;this.pass(this.mOut,null)}}
