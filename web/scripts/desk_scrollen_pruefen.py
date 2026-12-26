"""A541 (F-290, P17): Portale ohne Slot rechts neben dem Desk, die Main Stage bleibt stehen; Schalter für alles und Rad je Case.
Aufruf in web/: npm run build && CHROME=1 python3 scripts/desk_scrollen_pruefen.py [Ordner für Bilder]"""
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
def pan(i,n=1): return {'id':i,'name':i.upper(),'tabs':[{'id':f'{i}{k}','url':f'https://{i}{k}.example/'} for k in range(n)],'activeTab':f'{i}0'}
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def start(view,extra,theme='dark',loc='de-DE',**kw):
        c=br.new_context(locale=loc,viewport=view,**kw); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<body style="background:#dde"><h1>%s</h1>'%r.request.url,content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        key=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        ws=json.loads(p.evaluate('k=>localStorage[k]',key)); ws.update(panels=[pan(x) for x in 'abcdefg'],layouts={},preferred={}); ws.pop('closed',None); ws.setdefault('look',{})['theme']=theme; ws.update(extra)
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(key),json.dumps(json.dumps(ws))))
        p2=c.new_page(); p.close(); p2.goto(B); p2.wait_for_timeout(2300); p2.keyboard.press('Escape'); p2.wait_for_timeout(300)
        p2.locator('header .tb-mode[role=slider], header .tb-mode [role=slider]').first.focus(); p2.keyboard.press('Home'); p2.wait_for_timeout(1300); p2.key=key; return p2
    def box(p,i): b=p.locator(f'section[data-panel-id={i}]').first.bounding_box(); return b and round(b['x'])
    fronts=lambda p:p.eval_on_selector_all('.tile:not(.is-back) section[data-panel-id]','l=>l.map(x=>x.dataset.panelId).sort()')
    names=lambda p:p.eval_on_selector_all('.portdock__name','l=>l.map(x=>x.textContent)')
    SC={'ruleSet':{'sw':{'overflow':'scroll'}}}
    p=start({'width':1700,'height':950},{}); ck('Ohne Wahl gilt das Dock',p.locator('.portdock__head').text_content()=='Dock' and p.locator('.portdock__steps').count()==0); 
    p.locator('button.tb-gear').click(); p.wait_for_timeout(400); p.get_by_role('menuitem',name='Portale & Leistung').click(); p.wait_for_timeout(500); w=p.locator('#set-overflow'); w=w if w.get_attribute('role')=='slider' else w.locator('[role=slider]'); w.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900); shot(p,'zahnrad'); ck('Zahnrad stellt alles auf Scrollen',p.locator('.portdock__head').text_content()=='Rechts',p.locator('.portdock__head').text_content()); p.context.close()
    p=start({'width':1700,'height':950},SC); f0=fronts(p); right=names(p)
    ck('Leiste heißt „Rechts“, Überzähliges steht darin',p.locator('.portdock__head').text_content()=='Rechts' and len(right)==3,(right,f0)); shot(p,'anfang')
    on=p.locator('.portdock__steps button').last; back=p.locator('.portdock__steps button').first
    ck('Links geht es am Anfang nicht weiter',back.get_attribute('aria-disabled')=='true'); on.click(); p.wait_for_timeout(700)
    ck('Ein Schritt: das erste Portal rechts ist zu sehen',right[0].lower() in fronts(p),fronts(p)); shot(p,'ein_schritt')
    for _ in range(4): on.click(force=True); p.wait_for_timeout(500)
    ck('Am Ende: alle bis zum letzten erreichbar',right[-1].lower() in fronts(p) and on.get_attribute('aria-disabled')=='true',fronts(p)); shot(p,'ende')
    ck('Nichts ist getauscht',names(p)==right); 
    for _ in range(5): back.click(force=True); p.wait_for_timeout(400)
    ck('Zurück am Anfang',fronts(p)==f0,fronts(p)); p.locator('.portdock__go').nth(1).click(); p.wait_for_timeout(700)
    ck('Klick auf den Namen scrollt hin, der Fokus steht im Portal',right[1].lower() in fronts(p) and p.evaluate("()=>document.activeElement.closest('[data-panel-id]')?.dataset.panelId")==right[1].lower(),fronts(p))
    b=p.locator(f'section[data-panel-id={right[1].lower()}]').bounding_box(); x0=box(p,right[1].lower()); p.mouse.move(b['x']+30,b['y']+12); p.mouse.wheel(-200,0); p.wait_for_timeout(300); ck('Quer scrollen über der Kopfzeile bewegt den Desk',box(p,right[1].lower())!=x0,(x0,box(p,right[1].lower())))
    p.locator('.portdock__go').nth(1).click(); p.wait_for_timeout(600)
    p.locator(f'section[data-panel-id={right[1].lower()}] .win__options button').first.click(); p.wait_for_timeout(400); shot(p,'menue'); it=p.get_by_role('menuitem',name='Auf den Desk holen'); ck('⋮ hat „Auf den Desk holen“',it.count()==1)
    if it.count(): it.click(); p.wait_for_timeout(700); ck('Danach liegt es auf einem Slot, der Desk steht am Anfang',right[1] not in names(p) and right[1].lower() in fronts(p) and back.get_attribute('aria-disabled')=='true',(names(p),fronts(p)))
    p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); ck('Cockpit nennt es „Rechts vom Desk“',p.locator('.radar__dock').filter(has_text='Rechts vom Desk').count()==1,p.locator('.radar__dock').all_inner_texts()); shot(p,'cockpit'); p.context.close()
    # Main Stage: links und rechts
    p=start({'width':1700,'height':950},SC); lk=p.evaluate("k=>JSON.parse(localStorage[k]).winSetup['']",p.key); p.context.close()
    ar=lambda *l:{'id':'area-'+l[0],'panels':list(l),'front':l[0]}; two={'dir':'col','children':[{'id':'area-b'},{'id':'area-c'}],'sizes':[.5,.5]}
    pad={'noteViews':[{'id':'s1','kind':'block','name':'Mein Notizblock','ids':[]}],'pads':[{'id':'p1','desk':'','sheets':['s1'],'active':'s1'}]}
    for side in ('left','right'):
        kids=[{'id':'area-a'},two] if side=='left' else [two,{'id':'area-a'}]; pl={'x':.62 if side=='left' else .12,'y':.2,'w':.3,'h':.5}
        p=start({'width':1700,'height':950},{**SC,**pad,'padDesks':{'':{'places':{'p1':pl}}},'layouts':{lk:{'tree':{'dir':'row','children':kids,'sizes':[.5,.5]},'areas':{'area-'+x:ar(x) for x in 'abc'},'dock':list('defg')}},'deskNotes':{'':{'stage':{'area':'area-a','fixed':True}}}})
        ck(f'Main Stage {side}: vier Portale rechts',names(p)==list('DEFG'),names(p)); xs=box(p,'a'); on=p.locator('.portdock__steps button').last; shot(p,f'stage_{side}_0'); n=0
        px=lambda:(lambda l:l.count() and round(l.first.bounding_box()['x']))(p.locator('.padlayer > .pad')); p0=px()
        for _ in range(9):
            if on.get_attribute('aria-disabled')=='true': break
            on.click(); p.wait_for_timeout(600); n+=1; ck(f'Main Stage {side} steht, Schritt {n}',box(p,'a')==xs and 'a' in fronts(p),(xs,box(p,'a')))
            if n==1: ck(f'Das Pad läuft mit ({side})',px()!=p0,(p0,px())); shot(p,f'stage_{side}_1')
        ck(f'Main Stage {side}: letztes Portal ganz daneben zu sehen','g' in fronts(p) and p.evaluate("()=>{const r=i=>document.querySelector(`section[data-panel-id=${i}]`).getBoundingClientRect(),x=r('g'),y=r('a');return x.right<=y.left+1||y.right<=x.left+1}"),fronts(p)); shot(p,f'stage_{side}_ende'); p.context.close()
    # Pad mit eigenem Platz
    p=start({'width':1700,'height':950},{**SC,**pad,'layouts':{lk:{'tree':{'dir':'row','children':[{'id':'area-a'},{'dir':'col','children':[{'id':'pad-p1'},{'id':'area-c'}],'sizes':[.5,.5]}],'sizes':[.5,.5]},'areas':{'area-'+x:ar(x) for x in 'ac'},'pads':{'pad-p1':'p1'},'dock':list('bdefg')}},'deskNotes':{'':{'stage':{'area':'area-a','fixed':True}}}})
    L=p.locator('.padlayer > .pad'); b0=L.first.bounding_box(); shot(p,'festes_pad_0'); ck('Festes Pad liegt am Anfang neben der Main Stage',b0['x']>800,b0); on=p.locator('.portdock__steps button').last; on.click(); p.wait_for_timeout(700)
    ck('Festes Pad läuft hinter die Main Stage und ist weg',L.count()==0 and 'a' in fronts(p),(L.count(),fronts(p))); shot(p,'festes_pad_1'); p.locator('.portdock__steps button').first.click(); p.wait_for_timeout(700); b1=L.first.bounding_box(); ck('Zurück liegt es genau am alten Platz',b1==b0,(b0,b1)); p.context.close()
    # Case weicht ab, Schalter, hell, englisch schmal, Touch
    case={'scenarios':[{'id':'c1','name':'Kunde','space':'','sets':[]}]}
    p=start({'width':1500,'height':900},{**case},'light'); p.locator('.focus-meter').first.click(); p.wait_for_timeout(800); w=p.locator('.overview__mode[role=slider], .overview__mode [role=slider]').first; w.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(1000)
    p.locator('.csets__plan').first.click(); p.wait_for_timeout(500); o=p.locator('.planed__over [role=slider], .planed__over[role=slider]').first; o.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(500); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
    got=p.evaluate("k=>JSON.parse(localStorage[k]).scenarios[0].over",p.key); ck('Rad im Plan: der Case scrollt',got=='scroll',got); p.locator('.planed__over').scroll_into_view_if_needed(); shot(p,'case_rad_hell'); p.context.close()
    p=start({'width':1100,'height':800},SC,'light',loc='en-GB',has_touch=True); ck('Englisch: „Right“',p.locator('.portdock__head').text_content()=='Right',p.locator('.portdock__head').text_content()); p.locator('.portdock__go').last.tap(); p.wait_for_timeout(700); ck('Antippen scrollt hin',names(p)[-1].lower() in fronts(p),fronts(p)); shot(p,'englisch_schmal')
    hw=p.evaluate("()=>{const h=document.querySelector('.portdock__head'),d=h.parentElement;return [h.scrollWidth,d.clientWidth]}"); ck('Überschrift passt in die Leiste',hw[0]<=hw[1],hw)
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
