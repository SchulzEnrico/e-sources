"""A532 (F-292, F-291): Grenzen für Stacks und Tabs, Portale im Dock, Library mit eingesenkten Kategorien, Ordnen durch Ziehen, Löschen rot.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/grenzen_pruefen.py [Ordner für Bilder]"""
import http.server,threading,os,sys,json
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
KEY=os.environ.get('ESKEY','esource.workspace')
def pan(i,n): return {'id':i,'name':i.upper(),'tabs':[{'id':f'{i}{k}','url':f'https://{i}{k}.example/'} for k in range(n)],'activeTab':f'{i}0'}
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    said=[]
    def start(view,panels,theme='dark',**kw):
        c=br.new_context(locale='de-DE',viewport=view,**kw); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000)
        p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        key=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        ws=json.loads(p.evaluate('k=>localStorage[k]',key)); ws.update(panels=panels,layouts={},preferred={}); ws.pop('closed',None)
        ws.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(key),json.dumps(json.dumps(ws))))
        p2=c.new_page(); p.close(); p2.goto(B); p2.wait_for_timeout(1500); said.append(p2.evaluate("()=>document.body.innerText")); p2.wait_for_timeout(700); said.append(p2.evaluate("()=>document.body.innerText"))
        p2.keyboard.press('Escape'); p2.wait_for_timeout(300); p2.locator('header .tb-mode[role=slider], header .tb-mode [role=slider]').first.focus(); p2.keyboard.press('Home'); p2.wait_for_timeout(1300); return p2
    fronts=lambda p:p.eval_on_selector_all('.tile:not(.is-back) section[data-panel-id]','l=>l.map(x=>x.dataset.panelId)')
    docked=lambda p:p.eval_on_selector_all('.portdock__name','l=>l.map(x=>x.textContent)')
    p=start({'width':1700,'height':950},[pan('a',9),pan('b',1),pan('c',1),pan('d',1),pan('e',2),pan('f',1)])
    ck('Start: was über der Grenze lag, ist geschlossen und gemeldet',any('Neue Grenzen: 2 Tabs' in x for x in said),said[0][:200])
    ck('Portal A hat sieben Tabs',p.locator('[data-panel-id=a] .tabs [role=tab]').count()==7)
    ck('Vier Slots, zwei Portale im Dock',len(fronts(p))==4 and docked(p)==['E','F'],(fronts(p),docked(p))); shot(p,'dock_dunkel')
    p.locator('.portdock__go').first.click(); p.wait_for_timeout(700); ck('Klick im Dock: Portal kommt nach vorn, anderes geht hinein','e' in fronts(p) and len(docked(p))==2 and 'E' not in docked(p),(fronts(p),docked(p)))
    p.locator('.portdock__go').first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(200); ck('Pfeile im Dock',p.evaluate("()=>document.activeElement.querySelector('.portdock__name')?.textContent")==docked(p)[1])
    if 'a' not in fronts(p): p.locator('.portdock__go',has_text='A').click(); p.wait_for_timeout(600)
    p.locator('[data-panel-id=a] .tabs__add').click(); p.wait_for_timeout(700); ck('Achter Tab: neues Portal im selben Stack',p.locator('[data-panel-id="a~2"]').count()==1 and 'a~2' in fronts(p),fronts(p)); shot(p,'achter_tab')
    p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); ck('Cockpit zeigt das Dock',p.locator('.radar__dock').count()==1); p.locator('.radar__dock').first.click(); p.wait_for_timeout(300); shot(p,'cockpit_dock')
    C='.overview__mode[role=slider], .overview__mode [role=slider]'; b=p.locator(C).first.bounding_box(); p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); p.wait_for_timeout(300); p.mouse.wheel(0,-100); p.wait_for_timeout(1100)
    cats=lambda:p.eval_on_selector_all('.srcc__group','l=>l.map(x=>x.dataset.cat)'); c0=cats(); shot(p,'library')
    p.locator('.srcc__goto').select_option(label=p.locator('.srcc__goto option').last.text_content()); p.wait_for_timeout(700); ck('Auswahlfeld „Zur Kategorie …“ springt hin, keine Wolke aus Namen',p.evaluate("()=>document.activeElement.closest('[data-cat]')?.dataset.cat")==c0[-1] and p.locator('.srcc__jump:not(.srcc__newcat)').count()==0); p.locator('.srcc__cat').first.scroll_into_view_if_needed()
    pick=p.locator('.srcc__group .bm-catpick').first; g=p.locator('.srcc__group').first.bounding_box(); k=pick.locator('input').bounding_box(); ck('„Alle wählen“ rechts',k['x']+k['width']>g['x']+g['width']-24,(k,g))
    h=p.locator('.srcc__cat').nth(0); h.drag_to(p.locator('.srcc__group').nth(2),target_position={'x':g['width']-20,'y':20}); p.wait_for_timeout(500); c1=cats(); ck('Kategorie gezogen',c1[:3]==[c0[1],c0[2],c0[0]],(c0[:4],c1[:4])); shot(p,'library_gezogen')
    p.locator('.srcc__catgrip').nth(2).focus(); p.keyboard.press('ArrowLeft'); p.wait_for_timeout(400); c2=cats(); ck('Kategorie per Pfeil, Fokus bleibt am Griff',c2[:3]==[c0[1],c0[0],c0[2]] and p.evaluate("()=>document.activeElement.closest('[data-cat]')?.dataset.cat")==c0[0],c2[:4])
    p.locator('.srcc__row .bm-pick').first.click(); p.wait_for_timeout(600); p.locator('.srcact .srcact__btn').last.click(); p.wait_for_timeout(400); shot(p,'menue')
    col=p.evaluate("()=>{const b=[...document.querySelectorAll('.menu__list button')].find(x=>/Löschen/.test(x.textContent));return b&&getComputedStyle(b).color}"); ck('Löschen im Menü ist rot',col=='rgb(255, 90, 77)',col)
    p.context.close(); p=start({'width':1500,'height':850},[pan(x,1) for x in 'abcdef'],'light'); shot(p,'dock_hell'); p.locator('.focus-meter').first.click(); p.wait_for_timeout(800); b=p.locator(C).first.bounding_box(); p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); p.wait_for_timeout(300); p.mouse.wheel(0,-100); p.wait_for_timeout(1100); shot(p,'library_hell')
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
