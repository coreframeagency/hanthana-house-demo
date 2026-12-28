/* COREFRAME Watch: one file, no dependencies. Usage: <script defer src="watch.js" data-project="PROJECT-ID"></script>
   Sections: any <section id="..">, or anything with data-watch="Label". Clicks: data-watch-click="Label"; WhatsApp, phone, email and PDF links count by themselves.
   From code: window.cfWatch && cfWatch('Opened quotation'). Your own devices: open the site once with ?notrack. */
(function(){
  var me=document.currentScript,P=me&&me.dataset.project,U=(me&&me.dataset.server||'https://coreframe-watch.onrender.com')+'/v',L;if(!P)return;
  try{L=localStorage;L.getItem('x')}catch(e){L={getItem:function(){return null},setItem:function(){},removeItem:function(){}}}
  var q=new URLSearchParams(location.search);
  if(q.has('notrack'))L.setItem('cfw_off','1');if(q.has('track'))L.removeItem('cfw_off');
  if(L.getItem('cfw_off')||navigator.webdriver)return;
  var id=function(){return (Date.now().toString(36)+Math.random().toString(36).slice(2,12))},dev=L.getItem('cfw_dev');
  if(!dev){dev=id();L.setItem('cfw_dev',dev)}
  var vn=(+L.getItem('cfw_n')||0)+1;L.setItem('cfw_n',vn);
  var r=q.get('r')||L.getItem('cfw_r')||'';if(q.get('r'))L.setItem('cfw_r',r);
  var D={p:P,vid:id(),dev:dev,vn:vn,r:r,secs:0,scroll:0,st:{},clicks:[],ref:document.referrer,w:innerWidth,sz:screen.width+'x'+screen.height,lang:navigator.language,
    tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||''),nt:(navigator.connection||{}).effectiveType||''};
  var sent='',act=Date.now(),busy=0;
  function body(){return JSON.stringify(D)}
  function send(){var b=body();if(b===sent||busy)return;busy=1;L.setItem('cfw_q',b);
    fetch(U,{method:'POST',body:b,keepalive:true}).then(function(x){if(x.ok){sent=b;L.removeItem('cfw_q')}}).catch(function(){}).then(function(){busy=0})}
  function bye(){var b=body();if(b!==sent){L.setItem('cfw_q',b);if(navigator.sendBeacon(U,b))sent=b}}
  var old=L.getItem('cfw_q');if(old)fetch(U,{method:'POST',body:old,keepalive:true}).catch(function(){});
  function label(e){return (e.dataset.watch||e.id.replace(/[-_]+/g,' ')).slice(0,40)}
  function tick(){if(document.hidden||Date.now()-act>60000)return;D.secs++;
    var h=document.documentElement,m=innerHeight*.45,best=null;D.scroll=Math.max(D.scroll,Math.min(100,Math.round(100*(scrollY+innerHeight)/h.scrollHeight)));
    document.querySelectorAll('section[id],[data-watch]').forEach(function(e){var b=e.getBoundingClientRect();if(b.height&&b.top<=m&&b.bottom>m)best=e});
    if(best){var k=label(best);if(k&&(D.st[k]||Object.keys(D.st).length<40))D.st[k]=(D.st[k]||0)+1}}
  function hit(k){k=String(k).slice(0,60);if(D.clicks.indexOf(k)<0&&D.clicks.length<25){D.clicks.push(k);setTimeout(send,300)}}
  window.cfWatch=hit;
  ['scroll','pointerdown','pointermove','keydown','touchstart'].forEach(function(e){addEventListener(e,function(){act=Date.now()},{passive:true})});
  addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-watch-click],a[href]');if(!a)return;var h=a.href||'';
    var k=a.dataset.watchClick||(/wa\.me|whatsapp/.test(h)?'WhatsApp':/^tel:/.test(h)?'Phone':/^mailto:/.test(h)?'Email':/\.pdf(\?|$)/.test(h)?'Opened a PDF':'');if(k)hit(k)},true);
  addEventListener('beforeprint',function(){hit('Printed or saved the page')});
  addEventListener('copy',function(){hit('Copied text')});
  addEventListener('pagehide',bye);document.addEventListener('visibilitychange',function(){if(document.hidden)bye()});
  setInterval(tick,1000);setTimeout(send,1500);setInterval(send,20000);
})();
