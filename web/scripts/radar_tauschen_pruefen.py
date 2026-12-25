"""A519 (F-153): zwei Slots im Cockpit-Radar tauschen – mit Umschalt beim Ziehen und ohne Maus über Umschalt+V, mit „Rückgängig“.
Aufruf in web/: npx vite build && python3 scripts/radar_tauschen_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));r.panels=['Alpha','Beta','Gamma'].map((name,i)=>({id:'p'+i,name,tabs:[{id:'t'+i}],activeTab:'t'+i}));
 r.windows=[];r.layouts={};r.deskNotes={};r.profile={name:'T',greet:false};r.notes=[];r.noteViews=[];r.pads=[];localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
DREI="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k)),n=Object.keys(r.layouts);const a=(id,p)=>({id,panels:[p],front:p});
 for(const x of n)r.layouts[x]={tree:{dir:'row',sizes:[.6,.4],children:[{id:'A'},{dir:'col',sizes:[.5,.5],children:[{id:'B'},{id:'C'}]}]},areas:{A:a('A','p0'),B:a('B','p1'),C:a('C','p2')}};localStorage.setItem(k,JSON.stringify(r));return n.length}"""
POS="()=>Object.fromEntries([...document.querySelectorAll('.radar__map:not(.lc__map) .radar__tile')].map(e=>[e.dataset.title,[e.style.left,e.style.top,e.style.width,e.style.height].join('|')]))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1100,'light','en-US')]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_); err=[]
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin')
        p=c.new_page(); p.on('pageerror',lambda e:err.append(str(e))); p.goto(B); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(700)
        p.evaluate(SEED); p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1200)
        def radar(): p.keyboard.press('Control+.'); p.wait_for_selector('.radar__tile'); p.wait_for_timeout(700)
        radar(); p.locator('.radar__tile').last.focus(); p.keyboard.press('Alt+ArrowLeft'); p.wait_for_timeout(400)  # legt die Belegung dieses Bildschirms an
        ck(f'{name}: Belegung gesetzt',p.evaluate(DREI)>0); p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1200); radar()
        tile=lambda t:p.locator(f'.radar__tile[data-title="{t}"]')
        def mitte(t): x=tile(t).bounding_box(); return x['x']+x['width']/2,x['y']+x['height']/2
        def zieh(a,z,taste):  # taste: 'vorher' | 'unterwegs' | ''
            x,y=mitte(a); u,v=mitte(z)
            if taste=='vorher': p.keyboard.down('Shift')
            p.mouse.move(x,y); p.mouse.down(); p.mouse.move((x+u)/2,(y+v)/2,steps=4); p.mouse.move(u,v,steps=4)
            if taste=='unterwegs': p.keyboard.down('Shift')
            p.wait_for_timeout(80)
        v0=p.evaluate(POS); ck(f'{name}: drei Slots',len(v0)==3,v0)
        for wie in ('vorher','unterwegs'):
            v=p.evaluate(POS); seite=p.locator('.radar__side').bounding_box(); zieh('Alpha','Gamma',wie); ck(f'{name}/{wie}: Kachel sagt es',T('Tauschen','Swap') in tile('Gamma').inner_text(),tile('Gamma').inner_text())
            ck(f'{name}/{wie}: am Zeiger',T('mit „Gamma“ tauschen','swap with “Gamma”') in p.locator('.radar__ghost').inner_text())
            if wie=='vorher': p.screenshot(path=f'{OUT}radar_{name}_ziehen.png')
            p.mouse.up(); p.keyboard.up('Shift'); p.wait_for_timeout(250); n=p.evaluate(POS)
            ck(f'{name}/{wie}: getauscht',n['Alpha']==v['Gamma'] and n['Gamma']==v['Alpha'] and n['Beta']==v['Beta'],(v,n))
            u=p.locator('.overview .audio__undo'); ck(f'{name}/{wie}: Meldung',p.get_by_text(T('„Alpha“ und „Gamma“ haben','“Alpha” and “Gamma” have')).count()>0 and u.count()==1)
            ck(f'{name}/{wie}: Liste rutscht nicht',p.locator('.radar__side').bounding_box()['x']==seite['x'] and (vw<1000 or p.locator('.radar__side').bounding_box()['y']==seite['y']))
            if wie=='vorher': p.screenshot(path=f'{OUT}radar_{name}_meldung.png')
            u.click(); p.wait_for_timeout(250); ck(f'{name}/{wie}: Rückgängig',p.evaluate(POS)==v,p.evaluate(POS))
            ck(f'{name}/{wie}: Fokus auf einer Kachel',p.evaluate("document.activeElement.classList.contains('radar__tile')"))
        zieh('Alpha','Gamma','unterwegs'); p.mouse.move(*mitte('Gamma'),steps=2); p.keyboard.up('Shift'); p.wait_for_timeout(80); ck(f'{name}: Umschalt los = wieder ablegen',T('Im Portal ablegen','Put into the portal').lower() in tile('Gamma').inner_text().lower(),tile('Gamma').inner_text())  # beim Ziehen rückt das Radar unter „Eigener neuer Slot“
        x,y=mitte('Alpha'); p.mouse.move(x,y,steps=3); p.mouse.up(); p.wait_for_timeout(200); ck(f'{name}: zurück auf sich selbst ändert nichts',p.evaluate(POS)==v0)
        tile('Alpha').focus(); p.keyboard.press('Shift+V'); p.wait_for_selector('.overview__pick'); z=p.get_by_role('button',name=T('Mit „Beta“ tauschen','Swap with “Beta”')); ck(f'{name}: in der Liste, „ablegen“ bleibt zuerst',z.count()==1 and p.evaluate("document.activeElement.textContent").startswith(T('In „','Put into'))); p.screenshot(path=f'{OUT}radar_{name}_liste.png')
        for _ in range(12):
            if p.evaluate("document.activeElement.textContent")==T('Mit „Beta“ tauschen','Swap with “Beta”'): break
            p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter'); p.wait_for_timeout(300); n=p.evaluate(POS); ck(f'{name}: Tastatur tauscht',n['Alpha']==v0['Beta'] and n['Beta']==v0['Alpha'],n)
        ck(f'{name}: Fokus bleibt am Slot',p.evaluate("document.activeElement.dataset.title")=='Alpha',p.evaluate("document.activeElement.outerHTML.slice(0,200)"))
        p.keyboard.press('Enter'); p.wait_for_timeout(200); p.keyboard.press('v'); p.wait_for_selector('.overview__pick'); ck(f'{name}: einzelnes Portal ohne Tauschen',p.locator('.overview__pick').get_by_text(T('Platz tauschen','Swap places')).count()==0); p.keyboard.press('Escape')
        w=p.evaluate("()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));const a=document.querySelector('.radar__tile[data-title=\"Alpha\"]').dataset.area;r.deskNotes={'':{stage:{area:a,fixed:true}}};localStorage.setItem(k,JSON.stringify(r));return a}")
        p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1200); radar(); v=p.evaluate(POS)
        zieh('Beta','Alpha','vorher'); p.mouse.up(); p.keyboard.up('Shift'); p.wait_for_timeout(250); ck(f'{name}: feste Main Stage bleibt',p.evaluate(POS)==v and p.get_by_text(T('fest im Layout – sie lässt sich nicht tauschen','fixed in the layout – it cannot be swapped')).count()>0 and p.locator('.overview .audio__undo').count()==0)
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
