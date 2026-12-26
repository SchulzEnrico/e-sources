"""A536 (F-290, P11): Pads mit eigenem Platz – im Plan anlegen, tauschen, schweben lassen; auf dem Desk Griffe, Ziehen, Tastatur, Menü.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_pads_pruefen.py [Ordner für Bilder]"""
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
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]; plan=lambda:state()['scenarios'][0].get('plan')
        texts=lambda:[t.strip() for t in D.locator('.planed__slot').all_inner_texts()]; frei='Frei' if de else 'Free'; neu='Notizen Bewerbung' if de else 'Notes Bewerbung'; todo='To-do Bewerbung'
        D.locator('[data-tpl=left1]').click(); p.wait_for_timeout(200); S(2).click(); D.locator('.planed__sets .sset__x').click(); p.wait_for_timeout(250); ck(f'{nm}: Platz 3 ist frei',texts()[2]==frei,texts())
        D.locator('.planed__addpad').focus(); D.locator('.planed__addpad').select_option('new:block'); p.wait_for_timeout(300); x=plan(); ck(f'{nm}: Pad liegt auf dem Platz, Sheet heißt nach dem Case',texts()[2]==neu and x['pads'][0].get('slot') and S(2).get_attribute('class').count('is-pad'),(texts(),x)); ck(f'{nm}: Fokus an der Auswahl','planed__add' in p.evaluate(FOC),p.evaluate(FOC))
        D.locator('.planed__add').select_option('new:todo'); p.wait_for_timeout(300); ck(f'{nm}: zweiter Reiter im Pad',D.locator('.planed__sets li').count()==2 and '+1' in texts()[2],texts()); shot(p,f'editor_{nm}')
        def zieh(von,x,y):
            von.scroll_into_view_if_needed(); b=von.bounding_box(); sx,sy=b['x']+b['width']/2,b['y']+b['height']/2; z=D.locator('.planed__pic').bounding_box(); tx,ty=(z['x']+x*z['width'],z['y']+y*z['height']) if x is not None else (lambda t:(t['x']+t['width']-6,t['y']+t['height']-5))(D.locator('.planed__tray').bounding_box())
            if touch:
                s=c.new_cdp_session(p); f=lambda t,X,Y:s.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':X,'y':Y}] if t!='touchEnd' else []}); f('touchStart',sx,sy); [f('touchMove',sx+(tx-sx)*i/6,sy+(ty-sy)*i/6) for i in range(1,7)]; f('touchEnd',tx,ty)
            else: p.mouse.move(sx,sy); p.mouse.down(); p.mouse.move((sx+tx)/2,(sy+ty)/2,steps=4); p.mouse.move(tx,ty,steps=4); p.mouse.up()
            p.wait_for_timeout(300)
        zieh(S(2),0.25,0.5); ck(f'{nm}: Pad und Slot tauschen',texts()[0].startswith(neu) and texts()[2]=='Jobsuche',texts())
        zieh(S(0),None,None); ck(f'{nm}: in die Ablage gezogen schwebt das Pad',texts()[0]==frei and D.locator('.planed__chip.is-pad').count()==1 and D.locator('.planed__pad').count()==1 and 'slot' not in plan()['pads'][0],texts()); shot(p,f'schwebt_{nm}')
        D.locator('.planed__chip.is-pad').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck(f'{nm}: mit Enter wieder auf den freien Platz',texts()[0].startswith(neu) and D.locator('.planed__chip.is-pad').count()==0,texts())
        ck(f'{nm}: nichts ragt heraus',p.evaluate("()=>{const c=document.querySelector('.ccard:has(.planed)').getBoundingClientRect();return [...document.querySelectorAll('.planed *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!e.closest('option,optgroup')&&(r.right>c.right+1||r.left<c.left-1)}).map(e=>e.className)}")==[])
        n0=len(state()['noteViews']); u=D.locator('.planed__undo'); n=0
        while u.get_attribute('aria-disabled')!='true' and n<20: u.click(); p.wait_for_timeout(80); n+=1
        x=state(); ck(f'{nm}: Rückgängig bis zum Anfang, leere neue Sheets sind weg','plan' not in x['scenarios'][0] and len(x.get('noteViews',[]))==n0-2,(n,n0,len(x.get('noteViews',[]))))
        D.locator('[data-tpl=cols2]').click(); p.wait_for_timeout(150); S(1).click(); D.locator('.planed__sets .sset__x').click(); p.wait_for_timeout(200); D.locator('.planed__addpad').select_option('new:block'); p.wait_for_timeout(300); p.keyboard.press('Escape'); p.wait_for_timeout(300); ck(f'{nm}: Karte zeigt das Pad',C.locator('.ccard__pad.is-fixed').count()==1); shot(p,f'karte_{nm}')
        C.locator('.csets__call').click(); p.wait_for_timeout(2200)
        P=p.locator('.padlayer .pad'); L=p.locator('.tile:not(.is-back):not(.padtile)').first; box=lambda e:{k:round(v) for k,v in e.bounding_box().items()}; a,b=box(L),box(P)
        ck(f'{nm}: Slot und Pad nebeneinander, gleich hoch, nichts überlappt',P.count()==1 and a['x']+a['width']<=b['x'] and abs(a['height']-b['height'])<=2 and abs(a['width']-b['width'])<=3,(a,b)); shot(p,f'desk_{nm}')
        g=p.locator('.tile .grip--right').first; r=g.bounding_box(); X,Y=r['x']+r['width']/2,r['y']+r['height']*0.3; p.mouse.move(X,Y); p.mouse.down(); p.mouse.move(X+120,Y,steps=5); p.mouse.up(); p.wait_for_timeout(300); a2,b2=box(L),box(P)
        ck(f'{nm}: ein Zug an der Kante ändert beide',a2['width']-a['width'] in range(100,140) and b['width']-b2['width'] in range(100,140),(a2,b2))
        p.mouse.move(5,400); ck(f'{nm}: der Anfasser ragt über das Pad',p.evaluate("()=>{const g=document.querySelector('.tile .grip--right'),r=g.getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width-1,r.y+r.height/2);return e===g}"))
        P.locator('.pad__tab.is-on').first.focus(); p.keyboard.press('Alt+Shift+ArrowLeft'); p.wait_for_timeout(300); a3=box(L); ck(f'{nm}: Alt+Umschalt+Pfeil verschiebt die Grenze',a3['width']<a2['width'],(a2,a3))
        p.keyboard.press('Alt+ArrowLeft'); p.wait_for_timeout(400); ck(f'{nm}: Alt+Pfeil tauscht mit dem Slot',box(P)['x']<box(L)['x'],(box(P),box(L)))
        h=P.locator('.pad__hold'); r=h.bounding_box(); z=L.bounding_box(); p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2); p.mouse.down(); p.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8); p.wait_for_timeout(150); shot(p,f'ziehen_{nm}'); p.mouse.up(); p.wait_for_timeout(400); ck(f'{nm}: am Kopf ziehen tauscht zurück',box(P)['x']>box(L)['x'],(box(P),box(L)))
        def menue(t):
            P.locator('.pad__head .menu > button, .pad__head [aria-haspopup=menu]').last.click(); p.wait_for_timeout(300); p.get_by_role('menuitemcheckbox',name=t).first.click(); p.wait_for_timeout(500)
        if view[0]<1400: c.close(); continue # schmal steckt das Menü hinter dem Überlauf, geprüft in den breiten Fenstern
        fx='Fester Platz' if de else 'Fixed place'; v=box(L)['width']; menue(fx); ck(f'{nm}: schwebt, der Slot füllt den Desk',box(L)['width']>v*1.4 and P.count()==1,(v,box(L))); shot(p,f'frei_{nm}'); menue(fx); a,b=box(L),box(P); ck(f'{nm}: wieder fest, nichts überlappt',a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or a['y']+a['height']<=b['y'],(a,b))
        P.locator('.pad__x, .pad__head button').first.click(); p.wait_for_timeout(500); ck(f'{nm}: Pad geschlossen, der Slot füllt die Lücke',P.count()==0 and box(L)['width']>view[0]*0.8,box(L)); q=p.locator('.padgone button').first
        if q.count(): q.click(); p.wait_for_timeout(500); ck(f'{nm}: Rückgängig bringt es an seinen Platz',P.count()==1 and box(L)['width']<view[0]*0.8 or box(L)['height']<view[1]*0.8,box(L))
        c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
