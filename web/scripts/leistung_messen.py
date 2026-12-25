"""A525 (NF-05): Bleibt die Bedienung mit vielen Portalen flüssig? Misst mit 2, 8, 16 und 24 Portalen (je Slot bis 3 im Stapel):
Start, Zeit von Klick bis Bild (Portal wechseln, Suche tippen, Cockpit auf), Kante ziehen (Bilder je Sekunde, längstes Bild).
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/leistung_messen.py [Bremse, z. B. 4 = viermal langsamerer Rechner]"""
import json,http.server,threading,os,sys
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); K='esource.workspace.v8'; BREMSE=float(sys.argv[1]) if len(sys.argv)>1 else 1
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
SETZ="""([k,n])=>{const r=JSON.parse(localStorage.getItem(k));
r.panels=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Thema '+i,tabs:[0,1,2].map(j=>({id:'t'+i+'_'+j,url:'https://s'+i+'-'+j+'.example/'})),activeTab:'t'+i+'_0'}));
r.windows=[];r.layouts={};r.preferred={};delete r.deskLayouts;delete r.setSlots;r.profile={name:'T',greet:false};
r.bookmarks=(r.bookmarks||[]).concat(Array.from({length:600},(_,i)=>({id:'b'+i,title:'Lesezeichen '+i+' Thema '+(i%24),url:'https://b'+i+'.example/',category:null})));
localStorage.setItem(k,JSON.stringify(r))}"""
# Zeit von der Eingabe bis zum nächsten gezeichneten Bild
MESS="""()=>{window.__lat=[];const o=new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)window.__lat.push(Math.round(e.duration))});o.observe({type:'event',durationThreshold:16,buffered:false});
window.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push(Math.round(e.duration))}).observe({type:'longtask'});}"""
RAF="""()=>{window.__f=[];let a=performance.now();window.__run=true;const t=n=>{window.__f.push(n-a);a=n;if(window.__run)requestAnimationFrame(t)};requestAnimationFrame(t)}"""
q=lambda xs,p: sorted(xs)[min(len(xs)-1,int(len(xs)*p))] if xs else 0
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    print('Bremse',BREMSE)
    for n in [2,8,16,24]:
        c=br.new_context(locale='de-DE',viewport={'width':1920,'height':1000}); c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1><p>'+'Text '*400,content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
        p.goto(B); p.wait_for_timeout(2000); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K,n]); p.evaluate("localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))")
        if BREMSE>1: c.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':BREMSE})
        p.goto(B); p.locator('section[data-panel-id]').first.wait_for(); start=p.evaluate('Math.round(performance.now())'); p.wait_for_timeout(3000); p.keyboard.press('Escape'); p.evaluate(MESS)
        ids=p.evaluate("[...document.querySelectorAll('section[data-panel-id]')].filter(e=>e.offsetWidth>0&&getComputedStyle(e).visibility!=='hidden').map(e=>e.dataset.panelId)")
        def lauf(f):
            p.evaluate('window.__lat.length=0'); f(); p.wait_for_timeout(500); return p.evaluate('window.__lat')
        def tabs():
            for i in ids[:6]:
                t=p.locator(f'section[data-panel-id="{i}"] [role=tab]')
                for j in range(min(3,t.count())):
                    if t.nth(j).is_visible():
                        try: t.nth(j).click(timeout=1500)
                        except Exception: pass
                        p.wait_for_timeout(120)
        def suche():
            p.keyboard.press('Control+k'); p.wait_for_timeout(400); p.keyboard.type('thema 1',delay=90); p.wait_for_timeout(300); p.keyboard.press('Escape'); p.keyboard.press('Escape'); p.keyboard.press('Escape')
        lt=lauf(tabs); ls=lauf(suche)
        # Kante ziehen
        k=p.locator('.grip--right, .grip--e, .grip--left'); fps=lang=None
        for i in range(k.count()):
            b=k.nth(i).bounding_box()
            if b and k.nth(i).is_visible() and b['height']>150 and 200<b['x']<1700:
                x,y=b['x']+b['width']/2,b['y']+b['height']*.7; p.mouse.move(x,y); p.mouse.down(); p.evaluate(RAF)
                for s in range(60): p.mouse.move(x+(s if s<30 else 60-s)*5,y); p.wait_for_timeout(8)
                p.mouse.up(); f=p.evaluate('(window.__run=false,window.__f.slice(2))'); fps=round(1000*len(f)/sum(f)); lang=round(max(f)); break
        dom=p.evaluate("document.querySelectorAll('*').length"); fr=len(p.frames)-1
        print(f'{n:>2} Portale ({len(ids)} sichtbar, {fr} Seiten geladen, {dom} Elemente): Start {start} ms · Tab wechseln Mitte {q(lt,.5)} / 95 % {q(lt,.95)} ms · Suche tippen {q(ls,.5)} / {q(ls,.95)} ms · Kante ziehen {fps} Bilder/s, längstes {lang} ms'); c.close()
