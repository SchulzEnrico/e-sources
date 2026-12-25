"""A522 (F-290): Ein geschlossener Tab geht beim nächsten Aufruf eines benannten Portals nicht wieder mit auf, alte Listen werden aufgeräumt.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/geschlossene_tabs_pruefen.py"""
import json,http.server,threading,os
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); K='esource.workspace.v8'; bad=0
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SETZ="""k=>{const r=JSON.parse(localStorage.getItem(k));const t=(i,h)=>({id:i,url:'https://'+h+'.example/'});r.panels=[{id:'p1',name:'Jobsuche',set:'s1',tabs:[t('t1','eins'),t('t2','zwei')],activeTab:'t1'}];r.windows=[];r.layouts={};r.preferred={};delete r.deskLayouts;
r.portalSets=[{id:'s1',name:'Jobsuche',sources:[],seen:['https://uralt.example/','https://eins.example/','https://zwei.example/']}];localStorage.setItem(k,JSON.stringify(r))}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    c=br.new_context(locale='de-DE',viewport={'width':1440,'height':900}); c.on('weberror',lambda e:err.append(str(e.error)))
    c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
    def warte(): p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1500)
    ws=lambda: json.loads(p.evaluate(f"localStorage.getItem('{K}')")); seen=lambda:[u.split('/')[2].split('.')[0] for u in ws()['portalSets'][0].get('seen',[])]
    p.goto(B); warte(); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,K); p.evaluate("localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))"); p.goto(B); warte(); p.keyboard.press('Escape')
    p.locator('[role=tab]').filter(has_text='zwei').first.hover(); p.locator('[role=tab]').filter(has_text='zwei').locator('.tab__close').click(); p.wait_for_timeout(1200)
    ck('Uralte Seite ist weg, geschlossener Tab nicht mehr gemerkt',seen()==['eins'],seen())
    p.get_by_role('button',name='Wiederherstellen').first.click(); p.wait_for_timeout(1000); ck('Wiederherstellen merkt die Seite wieder',sorted(seen())==['eins','zwei'],seen())
    ck('keine Fehler',not err,err); br.close()
print('FERTIG' if not bad else f'{bad} FEHLER'); raise SystemExit(bool(bad))
