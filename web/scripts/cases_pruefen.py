"""A533 (F-290, F-292): Plan am Case, Aufrufen als eigener Desk, Vom Desk übernehmen, Case schließen, Portal aus dem Dock an den alten Platz.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/cases_pruefen.py [Ordner für Bilder]"""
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
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/',f'https://{x}1.example/'],'tidy':True} for x,n in (('a','Jobsuche'),('b','Unterlagen'),('c','Mail'))]
SEED=dict(portalSets=SETS,spheres=[{'id':'sp','name':'Privat'}],scenarios=[{'id':'k','name':'Bewerbung','space':'sp','color':'#66afe1','sets':['a','b']},{'id':'l','name':'Leer','space':'sp'}])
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
        ws=json.loads(p.evaluate('k=>localStorage[k]',key)); ws.update(panels=panels,layouts={},preferred={},**SEED); ws.pop('closed',None)
        ws.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(key),json.dumps(json.dumps(ws))))
        p2=c.new_page(); p.close(); p2.goto(B); p2.wait_for_timeout(1500); said.append(p2.evaluate("()=>document.body.innerText")); p2.wait_for_timeout(700); said.append(p2.evaluate("()=>document.body.innerText"))
        p2.keyboard.press('Escape'); p2.wait_for_timeout(300); p2.locator('header .tb-mode[role=slider], header .tb-mode [role=slider]').first.focus(); p2.keyboard.press('Home'); p2.wait_for_timeout(1300); return p2
    fronts=lambda p:p.eval_on_selector_all('.tile:not(.is-back) section[data-panel-id]','l=>l.map(x=>x.dataset.panelId)')
    docked=lambda p:p.eval_on_selector_all('.portdock__name','l=>l.map(x=>x.textContent)')
    col={'a':'Jobsuche','b':'Unterlagen','c':'Mail'}
    P=[{**pan(x,2),'name':col[x],'set':x} for x in 'abc']; M='.overview__mode[role=slider], .overview__mode [role=slider]'
    box=lambda p:p.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.tile:not(.is-back) section[data-panel-id]')].map(x=>{const r=x.getBoundingClientRect();const n=x.querySelector('.panel__name,.panel-name,[class*=name]');return [x.dataset.panelId,[r.x,r.y,r.width,r.height].map(Math.round)]}))")
    ws=lambda p:p.evaluate("()=>{const k=Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}});return JSON.parse(localStorage[k])}")
    def cockpit(p):
        p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); p.locator(M).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900)
        for _ in range(9):
            if p.locator('.csets__box').count(): return
            p.locator(M).first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
    for theme in ('dark','light'):
        p=start({'width':1700,'height':950},P,theme); vor=box(p); ck(f'{theme}: drei Slots',len(vor)==3,vor)
        cockpit(p); c=p.locator('.csets[data-case=k]'); ck('Case zeigt „Ohne Plan“','Ohne Plan' in c.inner_text(),c.inner_text()); ck('Leerer Case ohne „Aufrufen“',p.locator('.csets[data-case=l] .csets__call').count()==0)
        c.locator('.csets__take').click(); p.wait_for_timeout(500); t=c.inner_text(); ck('Vom Desk übernommen, Meldung am Case','Plan: 3 Slots' in t and 'übernommen' in t,t); ck('Fokus auf „Rückgängig“',p.evaluate("()=>document.activeElement.textContent").strip()=='Rückgängig'); shot(p,f'plan_{theme}')
        p.keyboard.press('Enter'); p.wait_for_timeout(400); ck('Rückgängig nimmt den Plan zurück','Ohne Plan' in c.inner_text()); c.locator('.csets__take').click(); p.wait_for_timeout(400)
        c.locator('.csets__call').click(); p.wait_for_timeout(700); txt=p.evaluate("()=>document.body.innerText"); p.wait_for_timeout(1200); now=box(p)
        ck('Case ist offen, eigener Desk','win=case-k' in p.url and 'Bewerbung' in p.locator('.brand').inner_text(),p.url); ck('Meldung nach dem Wechsel','Case „Bewerbung“ ist offen: 3 Collections, 6 Seiten' in txt,txt[:300])
        ck('gleiche Aufteilung, eigene Portale',sorted(now.values())==sorted(vor.values()) and not set(now)&set(vor),(vor,now)); shot(p,f'case_{theme}')
        p.locator('button.tb-switchdesk').first.click(); p.wait_for_timeout(500); menu=p.locator('.menu__list').last.inner_text(); ck('Umschalter: Gruppe „Cases“','Cases' in menu and 'Bewerbung' in menu,menu); shot(p,f'umschalter_{theme}')
        # A534 (P16): Rad „Case“ statt „Alle Projekte“
        p.keyboard.press('Escape'); p.wait_for_timeout(300); W=p.locator('.tb-casewheel[role=slider]'); ck('Rad steht auf dem Case','Bewerbung' in W.get_attribute('aria-valuetext') and p.locator('.dpj__chip').count()==0,W.get_attribute('aria-valuetext')); platz=W.bounding_box()
        W.focus(); p.keyboard.press('ArrowUp'); p.wait_for_timeout(1800); ck('Rad: freier Desk unverändert','win=' not in p.url and box(p)==vor,(p.url,box(p))); W=p.locator('.tb-casewheel[role=slider]'); ck('Fokus bleibt am Rad',p.evaluate("()=>document.activeElement.classList.contains('tb-casewheel')"),p.evaluate("()=>document.activeElement.outerHTML.slice(0,120)")); ck('Rad steht auf „Freier Desk“','Freier Desk' in W.get_attribute('aria-valuetext')); ck('Rad verspringt nicht',W.bounding_box()==platz,(platz,W.bounding_box())); shot(p,f'rad_frei_{theme}')
        b=W.bounding_box(); p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); p.mouse.wheel(0,100); p.wait_for_timeout(1900); ck('Mausrad: wieder im Case, so wie verlassen','win=case-k' in p.url and box(p)==now,(p.url,box(p))); shot(p,f'rad_case_{theme}'); p.mouse.move(700,500)
        p.keyboard.press('Alt+KeyK'); p.wait_for_timeout(1500); ck('Freier Desk unverändert','win=' not in p.url and box(p)==vor,(p.url,box(p)))
        cockpit(p); c=p.locator('.csets[data-case=k]'); ck('Knopf heißt jetzt „Zum Case“','Zum Case' in c.locator('.csets__call').inner_text()); c.locator('.csets__call').click(); p.wait_for_timeout(1800); ck('derselbe Desk wie vorher',set(box(p))==set(now),(now,box(p)))
        p.reload(); p.wait_for_timeout(2500); ck('nach dem Neuladen noch da',set(box(p))==set(now) and 'win=case-k' in p.url,(p.url,box(p)))
        p.get_by_role('button',name='Case schließen').first.click(); p.wait_for_timeout(1800); w=ws(p); ck('kein Case offen, kein Rad',p.locator('.tb-casewheel').count()==0); ck('geschlossen: freier Desk, keine fremden Portale','win=' not in p.url and box(p)==vor and len(w['panels'])==3 and not w['windows'],(p.url,len(w['panels']),w['windows'])); ck('Plan ist noch da',bool(next(x for x in w['scenarios'] if x['id']=='k').get('plan')))
        # Dock: ein Portal weg und genau dorthin zurück
        first=list(vor)[0]; p.locator(f'[data-panel-id={first}]').get_by_role('button',name='Portal-Optionen').click(); p.wait_for_timeout(300); p.get_by_role('menuitem',name='Ins Dock').click(); p.wait_for_timeout(600); ck('im Dock',len(docked(p))==1); p.locator('.portdock__go').first.click(); p.wait_for_timeout(800); ck('zurück an den alten Platz',box(p)==vor,(vor,box(p)))
        p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
