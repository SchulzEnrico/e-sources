"""A537 (F-290, P4): Stammplatz einer Collection – Aufteilung und Platz wählen (Maus, Touch, Tastatur), Rückgängig, Aufrufen.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/stammplatz_pruefen.py [Ordner für Bilder]"""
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
N={'a':'Jobsuche','b':'Unterlagen','c':'KI & Assistenten','d':'Gesundheit'}
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/'],'tidy':True} for x,n in N.items()]
PAN=[{'id':'a','name':N['a'],'set':'a','tabs':[{'id':'a0','url':'https://a0.example/'}],'activeTab':'a0'}]
FOC="()=>document.activeElement.outerHTML.slice(0,160)"
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang,touch in (('dark',(1500,1000),'de-DE',False),('light',(1500,1000),'de-DE',False),('dark',(900,1000),'en-GB',False),('dark',(1180,820),'de-DE',True)):
        nm=f'{theme}_{view[0]}'+('_touch' if touch else ''); de=lang[:2]=='de'; c=br.new_context(locale=lang,viewport={'width':view[0],'height':view[1]},has_touch=touch); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=PAN,layouts={},preferred={},portalSets=SETS,spheres=[],scenarios=[{'id':'c1','name':'Bewerbung','space':'','sets':['a','b','c']}]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(1300)
        M='.overview__mode[role=slider], .overview__mode [role=slider]'; p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); p.locator(M).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900)
        for _ in range(9):
            if p.locator('.csets__box').count(): break
            p.locator(M).first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
        K=p.locator('.sset__card[data-set=b]'); K.scroll_into_view_if_needed(); K.locator('.sset__home').click(); p.wait_for_timeout(400); D=K.locator('.homeplace.planed')
        home=lambda:(p.wait_for_timeout(500),p.evaluate("k=>JSON.parse(localStorage[k]).portalSets.find(s=>s.id==='b').home||null",k))[1]
        ck(f'{nm}: Feld offen, noch kein Stammplatz',D.count()==1 and home() is None and D.locator('[aria-pressed=true].planed__slot').count()==0 and D.locator('.homeplace__off').get_attribute('aria-disabled')=='true')
        ck(f'{nm}: Fokus im Feld','planed__tpl' in p.evaluate(FOC),p.evaluate(FOC))
        D.locator('[data-tpl=left1]').click(); p.wait_for_timeout(200); ck(f'{nm}: Aufteilung allein speichert nichts',home() is None and D.locator('.planed__slot').count()==3)
        D.locator('.planed__slot').nth(1).click(); h=home(); w=(' rechts oben' if de else ' top right'); ck(f'{nm}: Platz gewählt und gespeichert',h and h['slot']=='s2' and K.locator('.homeplace__at').inner_text().strip().endswith(w),(h,K.inner_text()[:200]))
        shot(p,f'stamm_{nm}')
        D.locator('.planed__slot').nth(2).focus(); p.keyboard.press('Enter'); ck(f'{nm}: mit der Tastatur, Fokus bleibt am Platz',home()['slot']=='s3' and 'data-homeslot' in p.evaluate(FOC),p.evaluate(FOC))
        ln=D.locator('.planed__line').first; ln.focus(); p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight'); h=home(); ck(f'{nm}: Pfeiltasten an der Linie',abs(h['tree']['sizes'][0]-0.6)<0.01 and 'separator' in p.evaluate(FOC),h)
        ln.scroll_into_view_if_needed(); b=ln.bounding_box(); y=b['y']+b['height']/3; x0=b['x']+b['width']/2; p.mouse.move(x0,y); p.mouse.down(); p.mouse.move(x0-60,y,steps=4); p.mouse.up(); ck(f'{nm}: Linie ziehen',home()['tree']['sizes'][0]<0.58,home())
        D.locator('[data-tpl=grid4]').click(); h=home(); ck(f'{nm}: andere Aufteilung, der Platz bleibt unten rechts',h['slot']=='s4',h)
        ck(f'{nm}: nichts ragt heraus',p.evaluate("()=>{const c=document.querySelector('.sset__card:has(.planed)').getBoundingClientRect();return [...document.querySelectorAll('.homeplace *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left<c.left-1||r.right>c.right+1)}).length===0&&document.documentElement.scrollWidth<=innerWidth}"))
        u=D.locator('.planed__undo'); n=0
        while u.get_attribute('aria-disabled')!='true' and n<20: u.click(); p.wait_for_timeout(80); n+=1
        ck(f'{nm}: Rückgängig bis zum Anfang, Fokus bleibt am Knopf',home() is None and n==6 and 'planed__undo' in p.evaluate(FOC),(home(),n,p.evaluate(FOC)))
        D.locator('[data-tpl=cols2]').click(); D.locator('.planed__slot').nth(0).click(); ck(f'{nm}: links gewählt',home()['slot']=='s1')
        ck(f'{nm}: Texte in der richtigen Sprache',('Hier geht die Collection' if de else 'This is where the collection') in D.inner_text())
        p.keyboard.press('Escape'); p.wait_for_timeout(300); ck(f'{nm}: Esc schließt nur das Feld, Fokus am Knopf',D.count()==0 and K.count()==1 and 'sset__home' in p.evaluate(FOC),p.evaluate(FOC)); shot(p,f'karte_{nm}')
        K.locator('.sset__go').click(); p.wait_for_timeout(1500)
        box=lambda n:p.locator(f'section[data-panel-id]:has-text("{n}")').first.bounding_box(); r=box('Unterlagen'); o=box('Jobsuche'); shot(p,f'desk_{nm}')
        ck(f'{nm}: Aufrufen legt sie links an, Jobsuche rückt nach rechts',r and o and r['x']<o['x'] and abs(r['width']-o['width'])<30,(r,o))
        c.close()
    ck('keine Fehler auf der Seite',not err,err[:3]); br.close()
print('FERTIG,',bad,'Fehler'); sys.exit(bad>0)
