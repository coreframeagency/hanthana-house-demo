import * as T from 'three';
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const H=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(H(i,j),H(i+1,j),u),lerp(H(i,j+1),H(i+1,j+1),u),v)};
export const fbm=(x,y,o=4)=>{let a=.5,s=0;for(;o--;){s+=a*vn(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s};
export const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=vec2(h21(n+g),h21(n+g+7.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(b-a,h21(floor(p+.5)));}
`;
// cloud shadows sliding over the forest, kept off the house
export const CLOUD=`
float cs(vec2 p){float n=vn(p*.0105+vec2(uT*.021,uT*.012))*.66+vn(p*.031-vec2(uT*.018,-uT*.03))*.34;return mix(1.,mix(.42,1.2,smoothstep(.34,.60,n)),smoothstep(26.,60.,length(p-vec2(0.,4.))));}
`;
export const SUN=new T.Vector3(-.90,.335,.30).normalize();
export const SUNC=new T.Color(1,.62,.32);
// shared by every shader
export const U={uT:{value:0},uF:{value:0},uSun:{value:SUN},uLamp:{value:1},uG:{value:null},uCube:{value:null},uShM:{value:new T.Matrix4()},uSh:{value:null}};
export const SKY=NOISE+`
uniform vec3 uSun;uniform float uT;
vec3 sky(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSun),0.);
 vec3 c=mix(vec3(1.0,.70,.46),vec3(.37,.52,.78),smoothstep(0.,.22,y));c=mix(c,vec3(.13,.22,.42),smoothstep(.15,.85,y));
 c+=vec3(1.,.55,.25)*(pow(s,5.)*.35+pow(s,40.)*.8+pow(s,900.)*14.);
 if(d.y>.015){vec2 p=d.xz/(d.y+.12);p.x*=.7;float w=uT*.004;
  float a=fb(p*1.1+w),b=fb(p*vec2(9.,13.)+a*3.+w),e=smoothstep(.32,.62,a);
  float cl=e*smoothstep(.34,.62,b)*.85+smoothstep(.55,.85,fb(p*vec2(.8,2.6)+4.))*.75;
  cl*=smoothstep(.015,.16,d.y);
  c=mix(c,mix(vec3(.62,.56,.58)+.3*b,vec3(1.7,.98,.52),pow(s,1.5)),clamp(cl,0.,.92));}
 return c*.95;}`;
