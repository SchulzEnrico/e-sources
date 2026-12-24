"""A489: Portal-Kopf bei jeder Breite – es verschwindet nur, was nicht passt; Blättern und Library bleiben zuletzt stehen;
nichts ragt hinaus, nichts flackert; das Menü „☰“ zeigt weiter alles; der Stern springt beim Drücken nicht weg.
Aufruf in web/: npx vite build && python3 scripts/portalkopf_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=['a','b'].map((i,n)=>({...r.panels[0],id:i,name:n?'Bewerbung':'Jobsuche',tabs:[{id:i+'0',url:'https://www.stepstone.de/de'}],activeTab:i+'0',win:undefined,areaName:undefined}));
 r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.pads=[];r.padDesks={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
LOOK="""()=>{const e=document.querySelector('main section[data-panel-id] .win__bar'),b=e.getBoundingClientRect();
 const vis=x=>x&&x.getClientRects().length>0&&getComputedStyle(x).visibility!=='hidden';
 const kids=[...e.children].filter(vis).filter(x=>!x.classList.contains('sr-only')).map(x=>[x.getBoundingClientRect(),x.className]);
 const over=kids.filter(([r])=>r.right>b.right+1||r.left<b.left-1).map(x=>x[1]);
 const s=[...kids].sort((x,y)=>x[0].left-y[0].left); const lap=[];for(let i=1;i<s.length;i++)if(s[i][0].left<s[i-1][0].right-1.5)lap.push(s[i-1][1]+' / '+s[i][1]);
 return {w:Math.round(b.width),tight:e.classList.contains('is-ovf-tight'),nav:vis(e.querySelector('.win__nav button')),coll:vis(e.querySelector('.win__coll')),opt:vis(e.querySelector('.win__options')),view:vis(e.querySelector('.win__max')),knob:(e.querySelector('.ovf__knob')||{}).innerText||'',addr:Math.round(e.querySelector('.win__address').getBoundingClientRect().width),over,lap,h:Math.round(b.height)}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'])
    c=b.new_context(viewport={'width':1728,'height':900},locale='de-DE'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
    p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
    p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(900); p.evaluate(SEED); p.reload(); p.wait_for_selector('main section[data-panel-id] .win__bar'); p.wait_for_timeout(1500)
    for vw in [2560,2200,1920,1728,1600,1440,1300,1200,1100,1000,900]:
        p.set_viewport_size({'width':vw,'height':900}); p.mouse.move(5,880); p.wait_for_timeout(700)
        s=p.evaluate(LOOK); more=[(p.wait_for_timeout(60),p.evaluate(LOOK))[1] for _ in range(6)]
        print('   ',{k:v for k,v in s.items() if v not in ([],'')})
        ck(f'{s["w"]} px: nichts ragt hinaus oder überlappt',not s['over'] and not s['lap'],(s['over'],s['lap']))
        ck(f'{s["w"]} px: steht still',all(m==s for m in more),more[-1])
        if s['w']>=530: ck(f'{s["w"]} px: Blättern und Library ohne Menü',s['nav'] and s['coll'])
        if s['w']>=700: ck(f'{s["w"]} px: auch Ansicht und Optionen',s['view'] and s['opt'])
        e=p.locator('main section[data-panel-id] .win__bar').first; e.screenshot(path=f'{OUT}kopf_{s["w"]}.png')
        st=e.locator('.win__star:not(.win__key)'); r=st.bounding_box(); p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2); p.mouse.down(); p.wait_for_timeout(80); r2=st.bounding_box(); p.mouse.up(); p.wait_for_timeout(250)
        ck(f'{s["w"]} px: Stern bleibt unter der Maus',abs(r2['x']-r['x'])<1,(r['x'],r2['x'])); p.keyboard.press('Escape'); p.wait_for_timeout(250)
        if s['tight']:
            k=e.locator('.ovf__knob'); k.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(500)
            n=p.evaluate("()=>[...document.querySelectorAll('.win__bar.is-ovf-open > *')].filter(x=>!x.matches('.sr-only,[hidden]')&&!x.getClientRects().length).map(x=>x.className)")
            ck(f'{s["w"]} px: ☰ zeigt alles',p.locator('.win__bar.is-ovf-open').count()==1 and not n,n); p.keyboard.press('Escape'); p.wait_for_timeout(300)
    # A492 (Enrico 24.12. 10:36): bei keiner Breite rutscht ein Knopf in eine zweite Zeile
    um=[]
    for vw in range(2560,880,-12):
        p.set_viewport_size({'width':vw,'height':900}); p.wait_for_timeout(130)
        q=p.evaluate("""()=>{const e=document.querySelector('main section[data-panel-id] .win__bar'),b=e.getBoundingClientRect();const k=[...e.children].filter(x=>x.getClientRects().length&&!x.matches('.sr-only')).map(x=>x.getBoundingClientRect());const m=k.map(r=>r.top+r.height/2);return [Math.round(b.width),Math.max(...m)-Math.min(...m),Math.max(...k.map(r=>r.right))-b.right,Math.round(e.querySelector('.win__address').getBoundingClientRect().width)]}""")
        if q[1]>8 or q[2]>1 or q[3]<110: um.append(q)
    ck('alle Breiten in 12-px-Schritten: eine Zeile, Adresszeile benutzbar',not um,um)
    ck('keine Fehler',not err,err)
    b.close()
print('FEHLER: '+str(bad) if bad else 'alles ok'); sys.exit(1 if bad else 0)
