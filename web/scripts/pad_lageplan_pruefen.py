"""A513 (F-206, Option C2): Pads im Lageplan des Cockpits „Notizen“ ziehen – Slot, Hälfte, Rand, Dock, anderer Desk, Tastatur, Notes & Docs Desk.
Aufruf in web/: npx vite build && python3 scripts/pad_lageplan_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading,json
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
SEED="""(mode)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 const t=(id,w)=>({id,name:id.toUpperCase(),tabs:[{id:id+'0'}],activeTab:id+'0',...(w?{win:w}:{})});
 r.panels=[t('a'),t('b'),t('x','zwei')];r.windows=[{id:'zwei',name:'Desk 2'}];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};
 r.noteViews=['eins','zwo','drei'].map(n=>({id:'v'+n,name:'Liste '+n,kind:'todo',ids:[],star:true}));
 const n=mode==='notes'?{notes:true}:{};
 r.pads=[{id:'p1',desk:'',sheets:['veins'],active:'veins',...n},{id:'p2',desk:'',sheets:['vzwo'],active:'vzwo',...n},{id:'p3',desk:'',sheets:['vdrei'],active:'vdrei',docked:true}];
 r.padDesks={'':{places:{p1:{x:.5,y:0,w:.4,h:.5},p2:{x:.1,y:.4,w:.35,h:.5}}}};r.deskNotes={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':mode,zwei:'desk'}))}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        def start(mode):
            p.evaluate(SEED,mode); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
            p.keyboard.press('Control+.'); p.wait_for_timeout(700)
            w=p.locator('.overview__head [role=slider]').first; w.focus()
            for _ in range(12):
                if w.get_attribute('aria-valuetext').startswith('Notizen' if de else 'Notes'): break
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(450)
            p.wait_for_selector('.ncp__map'); p.wait_for_timeout(500)
        pad=lambda i:next(x for x in p.evaluate(WS)['pads'] if x['id']==i)
        place=lambda i,d='':(p.evaluate(WS).get('padDesks') or {}).get(d,{}).get('places',{}).get(i)
        rnd=lambda r:r and [round(r[k],2) for k in 'xywh']
        tile=lambda t:p.locator('.ncp__frame',has_text=t).first
        def drag(src,to,shot=None,esc=False,unten=False):
            q=src.bounding_box(); y=q['height']-8 if unten else 10; p.mouse.move(q['x']+20,q['y']+y); p.mouse.down(); p.mouse.move(q['x']+30,q['y']+y+8,steps=3); p.mouse.move(*to,steps=6); p.wait_for_timeout(200)
            g=p.locator('.radar__ghost').inner_text() if p.locator('.radar__ghost').count() else ''
            if shot: p.screenshot(path=f'{OUT}plan_{name}_{shot}.png')
            if esc: p.keyboard.press('Escape'); p.wait_for_timeout(150)
            p.mouse.up(); p.wait_for_timeout(350); return g
        p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700)
        start('desk'); m=lambda i=0:p.locator('.ncp__map').nth(i).bounding_box(); q=m(); d2=m(1)
        dockw=1-(p.locator('.ncp__dock').first.bounding_box()['x']-q['x'])/q['width']
        slots=p.locator('.ncp__map').first.locator('.ncp__slot'); s=slots.nth(0).bounding_box()
        mid=(s['x']+s['width']/2,s['y']+s['height']/2)
        ck(f'{name}: Beschriftung in der Sprache der Oberfläche',('Dieser Desk' in p.locator('.radar__maps').inner_text())==de)
        old=place('p1'); g=drag(tile('Liste eins'),mid,'ziehen')
        pl=place('p1'); ck(f'{name}: Mitte eines Slots = ganzer Slot',rnd(pl) in ([0,0,.5,1],[0,0,1,.5]),(g,old,pl)); ck(f'{name}: Name am Zeiger','→' in g and 'Liste eins' in g,g)
        u=p.locator('.ncp__undo'); ck(f'{name}: Meldung mit Rückgängig am Ort',u.count()==1 and 'Liste eins' in u.inner_text() and u.locator('button').count()==1)
        u.locator('button').click(); p.wait_for_timeout(300); ck(f'{name}: Rückgängig',rnd(place('p1'))==rnd(old),place('p1'))
        drag(tile('Liste eins'),(s['x']+s['width']*.15+8,s['y']+s['height']/2)); a=place('p1'); ck(f'{name}: linke Hälfte des Slots',abs(a['x'])<.01 and a['w']<pl['w']-.01 or a['w']*vw<=300,(a,pl))
        drag(tile('Liste eins'),(q['x']+q['width']*.4,q['y']+3)); a=place('p1'); ck(f'{name}: oberer Rand = obere Hälfte des Desks',rnd(a)==[0,0,1,.5],a)
        k=p.locator('.ncp__dock').first.bounding_box(); z=drag(tile('Liste zwo'),(k['x']+k['width']/2,k['y']+k['height']*.7),'dock',unten=True); ck(f'{name}: ins Dock',pad('p2').get('docked') is True,z)
        old=place('p1'); drag(tile('Liste eins'),(q['x']+q['width']*.4,q['y']+q['height']*.7),esc=True); ck(f'{name}: Esc bricht ab, Cockpit bleibt offen',place('p1')==old and p.locator('.ncp__map').count()>0)
        drag(tile('Liste eins'),(q['x']+q['width']/2,q['y']-60)); ck(f'{name}: ohne Ziel wird es erklärt',p.locator('.ncp__undo').count()==1 and p.locator('.ncp__undo button').count()==0 and place('p1')==old)
        # Tastatur
        t=tile('Liste eins'); t.focus(); drag(t,mid); t=tile('Liste eins'); t.focus(); p.keyboard.press('Alt+Shift+ArrowLeft'); p.keyboard.press('Alt+Shift+ArrowLeft'); p.keyboard.press('Alt+ArrowRight'); p.wait_for_timeout(300)
        n=place('p1'); w0=a and pl['w']; ck(f'{name}: Alt+Pfeil verschiebt, mit Umschalt kleiner',abs(n['w']-(w0-.04))<.01 and abs(n['x']-.02)<.005,n)
        ck(f'{name}: Fokus bleibt auf dem Pad','Liste eins' in p.evaluate('()=>document.activeElement.innerText'))
        # Pad aus dem Dock über die Zeile ziehen, auf Desk 2
        p.locator('.ncp__dock').first.click(); p.wait_for_timeout(200); r=p.locator('.ncp__pad .overview__go',has_text='Liste drei').first
        z=drag(r,(d2['x']+d2['width']*.5,d2['y']+d2['height']*.5),'desk2'); x=pad('p3'); ck(f'{name}: Zeile aus dem Dock auf Desk 2',x['desk']=='zwei' and not x.get('docked') and place('p3','zwei') is not None and 'Desk 2' in z,(x,z))
        ck(f'{name}: Ziehen öffnet das Pad nicht',p.locator('.ncp__map').count()>0)
        p.locator('.ncp__undo button').click(); p.wait_for_timeout(300); x=pad('p3'); ck(f'{name}: Rückgängig holt es ins Dock zurück',x['desk']=='' and x.get('docked') is True,x)
        # Notes & Docs Desk
        start('notes'); q=m(); a=tile('Liste eins').bounding_box(); o=tile('Liste zwo').bounding_box()
        z=drag(tile('Liste eins'),(o['x']+o['width']/2,o['y']+o['height']/2),'notes'); a2=tile('Liste eins').bounding_box(); ck(f'{name}: Notes & Docs Desk: Mitte tauscht',abs(a2['x']-o['x'])<3 and abs(a2['y']-o['y'])<3,(z,a,o,a2))
        t=tile('Liste eins'); t.focus(); p.keyboard.press('Alt+ArrowLeft' if a['x']<o['x'] else 'Alt+ArrowRight'); p.wait_for_timeout(300); a3=tile('Liste eins').bounding_box(); ck(f'{name}: Alt+Pfeil tauscht zurück',abs(a3['x']-a['x'])<3,(a,a3))
        ck(f'{name}: nichts läuft hinaus',p.evaluate("()=>{const r=document.querySelector('.radar').getBoundingClientRect();return [...document.querySelectorAll('.radar button')].filter(q=>q.offsetParent&&q.getBoundingClientRect().right>r.right+1).length===0}"))
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
