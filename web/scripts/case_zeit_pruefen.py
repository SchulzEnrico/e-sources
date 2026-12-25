"""A509 (F-117): Case schlägt sich zu seiner Uhrzeit vor – einstellen per Tastatur, Knopf in der Kopfleiste, aufrufen, „heute nicht“,
nächster Tag, zweiter Desk, Smartphone.
Aufruf in web/: npx vite build && python3 scripts/case_zeit_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading,datetime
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
SEED="""(when)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=[{id:'a',name:'Liste',tabs:[{id:'a0'}],activeTab:'a0'}];
 r.spheres=[{id:'sp',name:'Privat'}];r.scenarios=[{id:'c1',name:'Bewerbung',space:'sp',color:'#64a970',sets:['s1','s2'],...(when?{when:{from:'09:00',to:'12:00',days:[5]}}:{})}];
 r.portalSets=[{id:'s1',name:'Jobsuche',sources:[],seen:[{url:'https://eins.example/',title:'Eins'}]},{id:'s2',name:'Unterlagen',sources:[],seen:[{url:'https://zwei.example/',title:'Zwei'}]}];
 r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.pads=[];r.padDesks={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.removeItem('esource.caseTime.v1');localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
FOC="()=>{const e=document.activeElement;return (e?.className||'')+' '+(e?.getAttribute('aria-label')||e?.textContent||'')}"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'])
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('dunkel',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        p.clock.install(time=datetime.datetime(2026,12,25,7,58,tzinfo=datetime.timezone.utc)) # 08:58 in Berlin
        def start(when=True):
            p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700); p.evaluate(SEED,when); p.reload(); p.wait_for_selector('main section[data-panel-id="a"]'); p.wait_for_timeout(1000)
        start(); hint=p.locator('.tb-casebox'); go=p.locator('.tb-casego'); no=p.locator('.tb-caseno')
        ck(f'{name}: vor der Zeit steht nichts da',hint.count()==0)
        for _ in range(40): # in kleinen Schritten, die Meldung steht nur 2 Sekunden
            p.clock.run_for(5000); p.wait_for_timeout(30)
            if hint.count(): break
        p.clock.run_for(600); p.wait_for_timeout(200)
        if vw>=1000: ck(f'{name}: um 9 Uhr steht der Case in der Leiste',go.is_visible() and 'Bewerbung' in go.inner_text(),hint.count())
        else:
            ck(f'{name}: wenig Platz, der Case liegt unter „weitere Elemente“ und eine kurze Meldung sagt es',not go.is_visible() and p.get_by_text('Passt jetzt: Case „Bewerbung“').count()>=2,p.get_by_text('Passt jetzt').count())
        p.screenshot(path=f'{OUT}zeit_{name}_leiste.png'); p.locator('header.toolbar').screenshot(path=f'{OUT}zeit_{name}_kopf.png')
        r=p.evaluate("()=>{const v=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null};const all=[...document.querySelectorAll('header.toolbar button,header.toolbar [role=slider]')];const mine=all.filter(e=>e.closest('.tb-casebox')).map(v).filter(Boolean);return {over:document.documentElement.scrollWidth-innerWidth,hit:all.filter(e=>!e.closest('.tb-casebox')).filter(e=>{const r=v(e);return r&&mine.some(k=>r.left<k.right-1&&r.right>k.left+1&&r.top<k.bottom-1&&r.bottom>k.top+1)}).map(e=>e.getAttribute('aria-label')||e.textContent),in:mine.every(k=>k.left>=0&&k.right<=innerWidth)}}")
        ck(f'{name}: nichts überlagert, nichts läuft hinaus',r['over']<=0 and not r['hit'] and r['in'],r)
        ck(f'{name}: nimmt keinen Fokus','tb-case' not in p.evaluate(FOC),p.evaluate(FOC))
        p2=c.new_page(); p2.clock.install(time=datetime.datetime(2026,12,25,8,2,tzinfo=datetime.timezone.utc)); p2.goto(B); p2.wait_for_selector('.tb-casebox',state='attached',timeout=8000); p.bring_to_front()
        def zeig():
            if not go.is_visible(): p.locator('header.toolbar .ovf__knob').first.click(); p.clock.run_for(500); p.wait_for_timeout(300); p.screenshot(path=f'{OUT}zeit_{name}_weitere.png')
        zeig(); no.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300)
        ck(f'{name}: „heute nicht“ blendet aus, Fokus auf dem Rad daneben',hint.count()==0 and 'tb-mode' in p.evaluate("()=>document.activeElement?.closest('.tb-mode')?'tb-mode':document.activeElement?.className"),p.evaluate(FOC))
        p.screenshot(path=f'{OUT}zeit_{name}_nicht.png')
        p2.wait_for_timeout(300); ck(f'{name}: auch im zweiten Fenster weg',p2.locator('.tb-casebox').count()==0); p2.close()
        p.clock.run_for(3600000); p.wait_for_timeout(200); ck(f'{name}: bleibt den Rest der Zeit weg',hint.count()==0)
        p.reload(); p.wait_for_timeout(1200); ck(f'{name}: auch nach dem Neuladen',hint.count()==0)
        p.clock.fast_forward(7*86400000-1800000); p.clock.run_for(31000); p.wait_for_timeout(300); ck(f'{name}: nächste Woche wieder da',go.count()==1)
        zeig(); go.focus(); p.keyboard.press('Enter'); p.clock.run_for(1500); p.wait_for_timeout(800); w=p.evaluate(WS); names=[x['name'] for x in w['panels']]
        ck(f'{name}: ein Klick ruft beide Portale auf, der Vorschlag ist weg','Jobsuche' in names and 'Unterlagen' in names and hint.count()==0,(names,hint.count()))
        ck(f'{name}: Fokus nicht verloren',p.evaluate("()=>document.activeElement!==document.body"),p.evaluate(FOC)); p.screenshot(path=f'{OUT}zeit_{name}_auf.png')
        # Einstellen: Cockpit „Spaces und Cases“ über die Suche
        start(False); p.keyboard.press('Control+k'); p.clock.run_for(400); p.wait_for_timeout(200); p.keyboard.type('Spaces und Cases' if de else 'Spaces and cases'); p.clock.run_for(600); p.wait_for_timeout(300)
        p.get_by_role('option',name='Spaces und Cases' if de else 'Spaces and cases').first.click(); p.clock.run_for(500); p.wait_for_timeout(400)
        k=p.locator('dialog .csets__clock').first; k.focus(); p.keyboard.press('Enter'); p.clock.run_for(100); box=p.locator('.csets__when input[type=checkbox]').first; box.focus(); p.keyboard.press('Space'); p.clock.run_for(300); p.wait_for_timeout(200)
        box.scroll_into_view_if_needed(); p.screenshot(path=f'{OUT}zeit_{name}_dialog.png')
        ck(f'{name}: Zeile nennt die Zeit',('Mo–Fr 09:00–12:00' if de else 'Mon–Fri 09:00–12:00') in p.locator('.csets__names').first.inner_text(),p.locator('.csets__names').first.inner_text())
        ck(f'{name}: gespeichert',p.evaluate(WS)['scenarios'][0].get('when')=={'from':'09:00','to':'12:00','days':[1,2,3,4,5]},p.evaluate(WS)['scenarios'][0])
        p.keyboard.press('Escape'); p.clock.run_for(200); p.wait_for_timeout(200)
        ck(f'{name}: Esc klappt nur die Uhrzeit zu, Fokus am Knopf',p.locator('.csets__when').count()==0 and p.locator('dialog[open]').count()==1 and 'csets__clock' in p.evaluate(FOC),p.evaluate(FOC))
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    c=b.new_context(viewport={'width':390,'height':800},locale='de-DE',timezone_id='Europe/Berlin'); p=c.new_page(); p.clock.install(time=datetime.datetime(2026,12,25,9,0,tzinfo=datetime.timezone.utc)); p.goto(B); p.wait_for_timeout(1500); p.evaluate(SEED,True); p.reload(); p.wait_for_timeout(1500)
    ck('Smartphone: kein Vorschlag',p.locator('.tb-casebox').count()==0); b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
