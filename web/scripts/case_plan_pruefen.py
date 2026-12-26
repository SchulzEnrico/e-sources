"""A535 (F-290, P2): Plan eines Case im kleinen Bild – Aufteilung wählen, ziehen (Maus und Touch), Tastatur, Rückgängig, Aufrufen.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_plan_pruefen.py [Ordner für Bilder]"""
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
        C=p.locator('.ccard').first; C.locator('.csets__plan').click(); p.wait_for_timeout(400); D=p.locator('.planed'); S=lambda n:D.locator('.planed__slot').nth(n)
        plan=lambda:(p.wait_for_timeout(500),p.evaluate("k=>JSON.parse(localStorage[k]).scenarios[0]",k))[1]
        inh=lambda:D.locator('.planed__slot').evaluate_all("l=>l.map(e=>{const r=e.getBoundingClientRect();return [e.innerText.trim(),Math.round(r.x),Math.round(r.y)]})")
        texts=lambda:[x[0] for x in inh()]; frei='Frei' if de else 'Free'
        ck(f'{nm}: Editor offen, drei gleiche Slots, sonst kein zweites Bild',len(inh())==3 and not C.locator('> .ccard__pic').is_visible(),inh())
        def zieh(von,x,y,halt=''):
            von.scroll_into_view_if_needed(); b=von.bounding_box(); sx,sy=b['x']+b['width']/2,b['y']+b['height']/2; z=D.locator('.planed__pic').bounding_box(); tx,ty=(z['x']+x*z['width'],z['y']+y*z['height']) if x is not None else (lambda t:(t['x']+t['width']-12,t['y']+t['height']-8))(D.locator('.planed__tray').bounding_box())
            if touch:
                s=c.new_cdp_session(p); f=lambda t,X,Y:s.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':X,'y':Y}] if t!='touchEnd' else []}); f('touchStart',sx,sy); [f('touchMove',sx+(tx-sx)*i/6,sy+(ty-sy)*i/6) for i in range(1,7)]; p.wait_for_timeout(120); halt and shot(p,halt); f('touchEnd',tx,ty)
            else: p.mouse.move(sx,sy); p.mouse.down(); p.mouse.move((sx+tx)/2,(sy+ty)/2,steps=4); p.mouse.move(tx,ty,steps=4); p.wait_for_timeout(120); halt and shot(p,halt); p.mouse.up()
            p.wait_for_timeout(250)
        D.locator('[data-tpl=left1]').click(); p.wait_for_timeout(200); t0=texts(); ck(f'{nm}: Aufteilung gewählt und gespeichert',t0==['Jobsuche','Unterlagen','KI & Assistenten'] and D.locator('[data-tpl=left1][aria-pressed=true]').count()==1 and plan()['plan']['tree']['dir']=='row',(t0,))
        shot(p,f'plan_{nm}'); zieh(S(0),0.75,0.75); ck(f'{nm}: Mitte tauscht',texts()==['KI & Assistenten','Unterlagen','Jobsuche'],texts())
        zieh(D.locator('.planed__chip[data-set=d]'),0.03,0.5,f'ziehen_{nm}'); ck(f'{nm}: Rand legt einen Slot an, Collection gehört zum Case',len(inh())==4 and texts()[0]=='Gesundheit' and 'd' in plan()['sets'],texts())
        zieh(S(0),None,None); ck(f'{nm}: in die Ablage gezogen, Slot bleibt frei',texts()[0]==frei and D.locator('.planed__chip[data-set=d]').count()==1,texts())
        ck(f'{nm}: ein Ziehen wählt nichts an und öffnet nichts',D.locator('.planed__slot[aria-pressed=true]').count()==1)
        ln=D.locator('.planed__line').first; a=inh(); b=ln.bounding_box(); y=b['y']+b['height']/3; p.mouse.move(b['x']+b['width']/2,y); p.mouse.down(); p.mouse.move(b['x']+b['width']/2+60,y,steps=4); p.mouse.up(); p.wait_for_timeout(200); ck(f'{nm}: Linie ziehen ändert die Größe',inh()!=a and texts()==[x[0] for x in a])
        u=D.locator('.planed__undo'); n=0
        while u.get_attribute('aria-disabled')!='true' and n<20: u.click(); p.wait_for_timeout(80); n+=1
        x=plan(); ck(f'{nm}: Rückgängig bis zum Anfang, Fokus bleibt am Knopf','plan' not in x and x['sets']==['a','b','c'] and n==5 and 'planed__undo' in p.evaluate(FOC),(x,n,p.evaluate(FOC)))
        # Tastatur
        D.locator('[data-tpl=cols2]').focus(); p.keyboard.press('Enter'); S(1).focus(); p.keyboard.press('Enter'); p.wait_for_timeout(150); D.locator('.planed__add').select_option('d'); p.wait_for_timeout(250); ck(f'{nm}: Stack nur ausdrücklich','+1' in texts()[1] and D.locator('.planed__sets li').count()==2,texts()); ck(f'{nm}: Fokus an der Auswahl','planed__add' in p.evaluate(FOC),p.evaluate(FOC)); shot(p,f'stack_{nm}')
        D.locator('.planed__sets .help__run').click(); p.wait_for_timeout(200); ck(f'{nm}: nach vorn geholt',texts()[1].startswith('Gesundheit'),texts())
        D.locator('.planed__bar button').nth(2).click(); D.locator('.planed__line').first.focus(); p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight'); x=plan()['plan']; ck(f'{nm}: Main Stage und Pfeiltasten an der Linie',abs(x['tree']['sizes'][0]-0.6)<0.01 and x['slots'][x['stage']]==['d','b'],x); ck(f'{nm}: Fokus bleibt an der Linie','planed__line' in p.evaluate(FOC),p.evaluate(FOC))
        D.locator('.planed__bar button').nth(1).click(); p.wait_for_timeout(200); ck(f'{nm}: teilen gibt einen freien Slot',texts().count(frei)==1); D.locator('.planed__bar button').nth(3).click(); p.wait_for_timeout(250); ck(f'{nm}: entfernen, Fokus am Bild',len(inh())==2 and 'planed__slot' in p.evaluate(FOC),p.evaluate(FOC))
        ck(f'{nm}: nichts ragt heraus',p.evaluate("()=>{const c=document.querySelector('.ccard:has(.planed)').getBoundingClientRect();return [...document.querySelectorAll('.planed *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!e.closest('option,optgroup')&&(r.right>c.right+1||r.left<c.left-1)}).map(e=>e.className)}")==[])
        ck(f'{nm}: Texte in der richtigen Sprache',('So geht der Case' if de else 'This is how the case') in D.inner_text())
        p.keyboard.press('Escape'); p.wait_for_timeout(300); ck(f'{nm}: Esc schließt nur den Editor, Fokus am Knopf',D.count()==0 and p.locator('.ccard').count()==1 and 'csets__plan' in p.evaluate(FOC),p.evaluate(FOC))
        # Derselbe Editor im modalen Dialog: der mitlaufende Name liegt darin, sonst verdeckt ihn der Dialog
        vor=plan(); p.locator('.csets__head button').click(); p.wait_for_timeout(500); G=p.locator('dialog.cases'); G.locator('.csets__plan').first.click(); p.wait_for_timeout(400); D=G.locator('.planed'); D.locator('.planed__pic').scroll_into_view_if_needed(); b=D.locator('.planed__slot').first.bounding_box(); z=D.locator('.planed__slot').last.bounding_box(); t0=texts()
        p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); p.mouse.down(); p.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=6); p.wait_for_timeout(120); shot(p,f'dialog_{nm}'); gh=G.locator('.planed__ghost'); q=gh.bounding_box() if gh.count() else None; ck(f'{nm}: im Dialog läuft der Name am Zeiger mit',bool(q) and abs(q['x']-(z['x']+z['width']/2+12))<3,q); p.mouse.up(); p.wait_for_timeout(300); ck(f'{nm}: im Dialog getauscht',texts()!=t0,texts()); D.locator('.planed__undo').click(); p.wait_for_timeout(200); ck(f'{nm}: und zurück',plan()==vor)
        p.keyboard.press('Escape'); p.wait_for_timeout(300); ck(f'{nm}: Esc lässt den Dialog offen',D.count()==0 and G.is_visible()); G.locator('.help__x').first.click(); p.wait_for_timeout(400)
        C.locator('.csets__call').click(); p.wait_for_timeout(2200); g=p.evaluate("()=>[...document.querySelectorAll('.tile:not(.is-back) section[data-panel-id]')].map(x=>Math.round(x.getBoundingClientRect().width))"); ck(f'{nm}: Aufrufen öffnet genau so','win=case-' in p.url and len(g)==2 and 1.3<g[0]/g[1]<1.7,(p.url,g)); shot(p,f'offen_{nm}'); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
