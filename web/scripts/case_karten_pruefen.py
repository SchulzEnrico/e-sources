"""A534 (F-290, P9): Cases & Spaces als Karten im Cockpit – aus dem Nichts anlegen, Collections anhaken, Bild, herausnehmen, löschen mit Rückgängig.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_karten_pruefen.py [Ordner für Bilder]"""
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
def pan(i,n,name): return {'id':i,'name':name,'set':i,'tabs':[{'id':f'{i}{k}','url':f'https://{i}{k}.example/'} for k in range(n)],'activeTab':f'{i}0'}
N={'a':'Jobsuche','b':'Unterlagen','c':'KI & Assistenten','d':'Gesundheit'}
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/'],'tidy':True} for x,n in N.items()]
FOC="()=>document.activeElement.outerHTML.slice(0,200)"
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang in (('dark',{'width':1500,'height':1000},'de-DE'),('light',{'width':1500,'height':1000},'de-DE'),('dark',{'width':900,'height':900},'en-GB')):
        de=lang[:2]=='de'; nm=f"{theme}_{view['width']}"; c=br.new_context(locale=lang,viewport=view); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[pan('a',1,N['a']),pan('b',1,N['b']),pan('c',1,N['c'])],layouts={},preferred={},portalSets=SETS,spheres=[],scenarios=[]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(1300)
        ck(f'{nm}: ohne offenen Case kein Rad und kein „Alle Projekte“',p.locator('.tb-casewheel,.dpj__chip').count()==0)
        M='.overview__mode[role=slider], .overview__mode [role=slider]'; p.locator('.focus-meter').first.click(); p.wait_for_timeout(900)
        p.locator(M).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900)
        for _ in range(9):
            if p.locator('.csets__box').count(): break
            p.locator(M).first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
        F=p.locator('.ccard__new'); shot(p,f'leer_{nm}')
        F.locator('button[type=submit]').click(); p.wait_for_timeout(200); ck('Name fehlt: sagt es am Ort',F.locator('[role=alert]').count()==1); ck('kein Space nötig, keiner gezeigt',F.locator('input').count()==1 and F.locator('select').count()==0)
        F.locator('input').first.fill('Bewerbung'); p.keyboard.press('Enter'); p.wait_for_timeout(500); C=p.locator('.ccard').first
        ck('Case angelegt, Haken offen und im Fokus',C.locator('.csets__pick input').count()==4 and 'checkbox' in p.evaluate(FOC),p.evaluate(FOC))
        for x in ('Jobsuche','Unterlagen','Gesundheit'): C.locator('.csets__pick label',has_text=x).click(); p.wait_for_timeout(150)
        ck('Collections stehen am Case und im Bild',C.locator('.csets__chips li').count()==3 and C.locator('.ccard__slot').count()==3); shot(p,f'gleich_{nm}')
        C.locator('.csets__assign').first.click(); C.locator('.csets__take').click(); p.wait_for_timeout(500); t=C.locator('.ccard__pic').inner_text(); ck('Plan vom Desk im Bild','Jobsuche' in t and C.locator('.is-even').count()==0,t); ck('nicht im Plan steht darunter','Gesundheit' in C.locator('.sset__at').inner_text())
        C.locator('.csets__chips .sset__x').last.click(); p.wait_for_timeout(400); n=C.locator('.csets__chips li').count(); C.locator('.csets__note button').click(); p.wait_for_timeout(300); ck('✕ nimmt heraus, Rückgängig bringt zurück',C.locator('.csets__chips li').count()==n+1,(n,C.locator('.csets__chips li').count()))
        F.locator('input').first.fill('Alltag'); F.locator('button[type=submit]').click(); p.wait_for_timeout(400); ck('zweiter Case, weiter ohne Spaces',p.locator('.ccard').count()==2 and p.locator('.ccard__space').count()==0 and p.locator('.cspace__btn').count()==0); D=p.locator('.ccard').nth(1); D.locator('.csets__assign').first.click(); shot(p,f'karten_{nm}')
        ck('nichts ragt aus den Karten',p.evaluate("()=>[...document.querySelectorAll('.ccard')].every(c=>{const R=c.getBoundingClientRect();return [...c.querySelectorAll('button,span,select,li')].every(e=>e.closest('.sr-only')||e.getBoundingClientRect().right<=R.right+1)})"))
        D.locator('button[aria-label*=Alltag]').filter(has=p.locator('svg')).last.click(); p.wait_for_timeout(200); D.locator('.cases__ask button').first.click(); p.wait_for_timeout(400); ck('gelöscht, Fokus auf Rückgängig',p.locator('.ccard').count()==1 and ('Rückgängig' if de else 'Undo') in p.evaluate("()=>document.activeElement.textContent"),p.evaluate(FOC)); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('Case ist wieder da',p.locator('.ccard').count()==2)
        # Erst jetzt ein Space: im Dialog anlegen, an der Karte zuordnen, wieder löschen, die Cases bleiben
        p.locator('.csets__head button').click(); p.wait_for_timeout(500); G=p.locator('dialog.cases'); shot(p,f'dialog_{nm}'); ck('Dialog heißt „Cases & Spaces“, neuer Case steht zuerst',('Cases & Spaces' if de else 'Cases & spaces') in G.locator('h2').inner_text() and G.locator('.cases__body section').first.locator('.cases__add').count()==1)
        G.locator('.cases__space--new input').fill('Privat'); p.keyboard.press('Enter'); p.wait_for_timeout(500); G.locator('.help__x').first.click(); p.wait_for_timeout(500)
        p.locator('.ccard').first.locator('.cspace__btn').click(); p.wait_for_timeout(200); p.locator('.cspace__pick label',has_text='Privat').click(); p.wait_for_timeout(400); ck('Case dem Space zugeordnet, Fokus bleibt am Haken',p.locator('.ccard__space').count()==2 and p.locator('.ccard__space').last.locator('.ccard').count()==1 and 'checkbox' in p.evaluate(FOC),p.evaluate(FOC)); shot(p,f'spaces_{nm}')
        p.locator('.csets__head button').click(); p.wait_for_timeout(500); G.locator('section[data-space] > .cases__row button[data-del]').first.click(); G.locator('.cases__ask button').first.click(); p.wait_for_timeout(400); G.locator('.help__x').first.click(); p.wait_for_timeout(500); ck('Space gelöscht, beide Cases bleiben',p.locator('.ccard').count()==2 and p.locator('.ccard__space').count()==0)
        p.locator('.ccard',has_text='Bewerbung').first.locator('.csets__call').click(); p.wait_for_timeout(2000); ck('Aufrufen öffnet den Case, das Rad steht da','win=case-' in p.url and p.locator('.tb-casewheel').count()==1,p.url); shot(p,f'rad_{nm}')
        # Projekt-Filter jetzt im Project Desk, auf dem freien Desk
        p.locator('.tb-casewheel').focus(); p.keyboard.press('Home'); p.wait_for_timeout(1900); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('End'); p.wait_for_timeout(1800); b=p.locator('.pj__only').first; b.scroll_into_view_if_needed(); b.click(); p.wait_for_timeout(500); shot(p,f'projekt_{nm}')
        ck('„Nur dieses Projekt zeigen“ setzt den Filter, Knopf „Nur …“ steht oben',p.locator('.dpj.is-bound .dpj__chip').count()==1 and p.locator('.pj__only').first.inner_text().strip()==('Wieder alle Projekte zeigen' if de else 'Show all projects again'),p.locator('.pj__only').first.inner_text())
        p.locator('.pj__only').first.click(); p.wait_for_timeout(400); ck('und hebt ihn wieder auf',p.locator('.dpj__chip').count()==0); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
