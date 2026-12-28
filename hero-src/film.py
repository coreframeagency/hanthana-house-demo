# usage: film.py W H outdir f0 f1  (30 fps; warm-up before f0 so temporal history is settled)
import sys,base64,os,time
from playwright.sync_api import sync_playwright
W,H,out,f0,f1=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),int(sys.argv[5]);step=int(sys.argv[6]) if len(sys.argv)>6 else 1;hold=int(sys.argv[7]) if len(sys.argv)>7 else 0;pre='h' if hold else ''
os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':W,'height':H});pg.on('pageerror',lambda e:print('ERR',str(e)[:500],flush=True));pg.on('console',lambda m:'ERROR' in m.text and print(m.text[:900],flush=True))
    pg.goto('http://localhost:8123/film.html');pg.wait_for_function('window.READY',timeout=590000);print(pg.evaluate("window.ERR||'ok '+A.ms"),flush=True)
    for f in range(f0,f1,step):
        w=24 if f==f0 or step>1 else 1;t=time.time()
        d=pg.evaluate("([f,w,o])=>{for(let i=w-1;i>=0;i--)A.film(Math.max(0,f-i)/30,o);return A.cv.toDataURL('image/jpeg',.96)}",[f,w,hold])
        open(f'{out}/{pre}{f:05d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
        if f%20==0 or step>1:print(f,round((time.time()-t)/w,2),flush=True)
