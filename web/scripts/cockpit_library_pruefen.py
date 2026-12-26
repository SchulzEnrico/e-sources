"""A531 (F-220, F-215): feste Reihenfolge der Räder in Cockpit und Kopfleiste, auch wenn andere Ansichten viel öfter gewählt wurden.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/cockpit_library_pruefen.py [Ordner für Bilder]"""
import http.server,threading,os,sys,time,json
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
tag=int(time.time()//86400); uses=json.dumps({'cockpit':{'notes':[tag]*9,'tasks':[tag]*8,'layouts':[tag]*7,'named':[tag]*6,'portals':[tag]*3}})
WANT=['sources','portals','named','notes','tasks','decisions','persons','layouts','feedback']; HEAD=['desk','notes','tasks','projects']
at=lambda p,sel:p.locator(sel).first.get_attribute('data-at')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    c=br.new_context(locale='de-DE',viewport={'width':1600,'height':900}); c.on('weberror',lambda e:err.append(str(e.error)))
    c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
    p.add_init_script("localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.wheelUse.v1',%s)"%json.dumps(uses)); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(300)
    T='header .tb-mode[role=slider], header .tb-mode [role=slider]'; C='.overview__mode[role=slider], .overview__mode [role=slider]'
    p.locator(T).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900); got=[at(p,T)]
    for _ in HEAD[1:]: p.keyboard.press('ArrowDown'); p.wait_for_timeout(900); got.append(at(p,T))
    ck('Kopfleiste: Sources, Notes & Docs, Tasks, Projects',got==HEAD,got); OUT and p.screenshot(path=f'{OUT}/rad_kopf.png')
    p.locator('.focus-meter').first.click(); p.wait_for_timeout(900)
    ck('Cockpit öffnet mit „Portale“',at(p,C)=='portals',at(p,C))
    b=p.locator(C).first.bounding_box(); p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); p.wait_for_timeout(400)
    p.mouse.wheel(0,-100); p.wait_for_timeout(1000); ck('Mausrad: ein Ruck hoch, Library',at(p,C)=='sources',at(p,C)); got=[at(p,C)]; OUT and p.screenshot(path=f'{OUT}/rad_cockpit.png')
    for _ in WANT[1:]:
        p.mouse.wheel(0,100); p.wait_for_timeout(1000); got.append(at(p,C))
    ck('Cockpit: feste Reihenfolge trotz Nutzung',got==WANT,got)
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
