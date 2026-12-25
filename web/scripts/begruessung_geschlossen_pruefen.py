"""A527 (F-193): „Zuletzt geschlossen“ in der Begrüßung – anzeigen, zurückholen, ganze Liste, Tastatur, schmal, englisch.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/begruessung_geschlossen_pruefen.py [Ordner für Bilder]"""
import http.server,json,threading,os,sys,time
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; K='esource.workspace.v8'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SETZ="""([k,n])=>{const r=JSON.parse(localStorage.getItem(k));r.profile={name:'T',greet:true};
 r.closed=Array.from({length:n},(_,i)=>({id:'c'+i,kind:'portal',win:'',at:Date.now()-60000*(i*7+3),panel:{id:'zu'+i,name:'Weg '+i,tabs:[{id:'t'+i,url:'https://weg'+i+'.example/'}],activeTab:'t'+i}}));
 localStorage.setItem(k,JSON.stringify(r));for(const x of Object.keys(localStorage))if(/greet/.test(x))localStorage.removeItem(x)}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def neu(n,w=1440,h=1000,lang='de-DE',**o):
        c=br.new_context(locale=lang,viewport={'width':w,'height':h},**o); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
        p.goto(B); p.wait_for_timeout(2000); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K,n]); p.goto(B)
        p.wait_for_selector('.greeting'); p.locator('.greeting__actions button[aria-controls], .greeting__actions button[aria-expanded]').first.click(); p.wait_for_selector('.greeting__recent'); p.wait_for_timeout(400); return p
    stand=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))
    bild=lambda p,n: OUT and p.screenshot(path=f'{OUT}/{n}.png')
    W='.greeting__well--wide'
    p=neu(6); bild(p,'offen'); it=p.locator(W+' .greeting__item'); ck('vier Einträge',it.count()==4,it.count()); t=p.locator(W).inner_text()
    ck('Überschrift, Zeit und Rest','weg 0' in t.lower() and 'vor 3 min' in t.lower() and '+ 2 weitere' in t.lower() and 'zuletzt geschlossen' in t.lower(),t)
    b=p.locator(W).bounding_box(); g=p.locator('.greeting').bounding_box(); ck('Feld liegt in der Begrüßung',b['x']>=g['x'] and b['x']+b['width']<=g['x']+g['width'] and g['y']+g['height']<=1000,(b,g))
    it.nth(1).focus(); p.keyboard.press('Enter'); p.wait_for_timeout(900); s=stand(p)
    ck('Enter holt das zweite zurück',any(x['name']=='Weg 1' for x in s['panels']) and all(c['id']!='c1' for c in s['closed']),[x['name'] for x in s['panels']]); ck('Begrüßung ist zu',p.locator('.greeting').count()==0); p.context.close()
    p=neu(6); p.locator('.greeting__all').click(); p.wait_for_timeout(500); ck('„+ 2 weitere“ öffnet die ganze Liste',p.locator('dialog.closed .help__item').count()==6,p.locator('dialog.closed .help__item').count()); p.context.close()
    p=neu(0); ck('ohne Geschlossenes kein Feld',p.locator(W).count()==0); p.context.close()
    p=neu(3,390,844,'en-GB',color_scheme='light',has_touch=True,is_mobile=True); p.locator(W).scroll_into_view_if_needed(); bild(p,'schmal'); t=p.locator(W).inner_text(); ck('englisch','recently closed' in t.lower() and 'Click brings it back' in t,t)
    r=[x.bounding_box() for x in p.locator(W+' .greeting__item').all()]; ck('schmal untereinander und im Bild',len({round(x['x']) for x in r})==1 and all(x['x']>=0 and x['x']+x['width']<=390 for x in r),r); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
