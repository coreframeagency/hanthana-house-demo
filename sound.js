// Site sound. Nothing plays or downloads until the visitor taps something. One switch silences all of it, and the choice is remembered.
let C,out,lp,amb,room,pan,B={},on={},want={hero:0,room:0,open:1,pan:0},last=-1,steps=[];
const get=()=>{try{return localStorage.getItem('hhs')}catch(e){return null}},put=v=>{try{localStorage.setItem('hhs',v)}catch(e){}};let S=get();   // null: taps and room sound only, 'on': also the hero, 'off': silent
const load=n=>B[n]=B[n]||fetch(`sound/${n}.mp3?v=1`).then(r=>r.arrayBuffer()).then(b=>new Promise((y,n)=>C.decodeAudioData(b,y,n)));
function init(){if(C)return C;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;C=new A({latencyHint:'interactive'});out=C.createGain();const k=C.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=3;out.connect(k);k.connect(C.destination);
 lp=C.createBiquadFilter();lp.type='lowpass';lp.Q.value=.4;lp.frequency.value=16000;amb=C.createGain();amb.gain.value=0;room=C.createGain();room.gain.value=0;pan=C.createStereoPanner?C.createStereoPanner():null;lp.connect(amb);if(pan){amb.connect(pan);pan.connect(out)}else amb.connect(out);room.connect(out);return C}
// loops overlap by a moment, because mp3 adds a sliver of silence at each end
function loop(n,to){if(on[n])return;on[n]=1;load(n).then(b=>{const x=.6,go=t=>{const s=C.createBufferSource(),g=C.createGain();s.buffer=b;s.connect(g);g.connect(to);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+x);g.gain.setValueAtTime(1,t+b.duration-x);g.gain.linearRampToValueAtTime(0,t+b.duration);s.start(t);const nx=t+b.duration-x;s.onended=()=>{s.disconnect();g.disconnect()};const plan=()=>{const d=nx-C.currentTime;d<3?go(Math.max(nx,C.currentTime)):setTimeout(plan,Math.max(200,(d-2)*1000))};plan()};go(C.currentTime+.05)}).catch(()=>{on[n]=0})}
const ease=(p,v,s=.35)=>p.setTargetAtTime(v,C.currentTime,s);
function mix(){if(!C)return;const h=want.room?0:(S==='on'?want.hero:0),q=S==='off'?0:1,o=want.room?want.open:1;ease(amb.gain,q*(want.room?.48+.32*o:h*.6),want.room?.25:.7);ease(lp.frequency,500*Math.pow(32,o),.25);ease(room.gain,q*want.room*(1-o)*.10);if(pan)ease(pan.pan,want.room?want.pan*(1-o*.7):0,.15);
 if(q&&(want.room||h)){loop('forest',lp);if(want.room)loop('room',room)}}
const wake=()=>{if(S==='off')return null;init();if(C&&C.state!=='running')C.resume().catch(()=>{});return C};
export function play(n,v=1){if(!wake())return;load(n).then(b=>{if(S==='off')return;const s=C.createBufferSource(),g=C.createGain();g.gain.value=v;s.buffer=b;s.playbackRate.value=n==='bell'?1:.97+Math.random()*.06;s.connect(g);g.connect(out);s.start()}).catch(()=>{})}
export function step(v=.34){if(!wake())return;load('steps').then(b=>{let i;do i=Math.random()*4|0;while(i===last);last=i;const s=C.createBufferSource(),g=C.createGain();g.gain.value=v;s.buffer=b;s.playbackRate.value=.95+Math.random()*.1;s.connect(g);g.connect(out);s.start(0,i*.5+.02,.46)}).catch(()=>{})}
export function enter(){want.room=1;if(wake()){mix();load('steps')}}
export function leave(){want.room=0;want.open=1;mix()}
export function place(o,p){if(Math.abs(o-want.open)<.004&&Math.abs(p-want.pan)<.01)return;want.open=o;want.pan=p;mix()}
export function hero(v){if(v===want.hero)return;want.hero=v;mix()}
export const muted=()=>S==='off',state=()=>S;
export function set(v){S=v;put(v);if(v==='off'){if(C){ease(amb.gain,0,.12);ease(room.gain,0,.12)}}else{wake();mix()}paint()}
const icon=o=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${o?'<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>':'<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
const btns=[];
export function button(b,inRoom){btns.push([b,inRoom]);b.addEventListener('click',()=>{const o=inRoom?S!=='off':S==='on';set(o?'off':'on')});paint()}
function paint(){for(const[b,r]of btns){const o=r?S!=='off':S==='on';b.innerHTML=icon(o)+(r?'':`<span>${o?'Sound on':'Sound off'}</span>`);b.setAttribute('aria-pressed',o);b.setAttribute('aria-label',o?'Turn sound off':'Turn sound on')}}
const BIG='.pri,.btn,.v3,.rcb,#rq,#qbtn,[data-big],.tabs button,.tabs a,.r3b button,.r3 .dot,.r3 .x,.dx';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,a[href],[role=button],summary');if(!b||b.disabled||b.dataset.quiet!=null)return;b.matches(BIG)?play('tap',.5):play('soft',.32)},true);
document.addEventListener('visibilitychange',()=>{if(!C)return;document.hidden?C.suspend():S!=='off'&&C.resume()});
