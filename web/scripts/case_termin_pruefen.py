"""A511 (F-117): Case schlägt sich vor einem Termin vor – einschalten per Tastatur, Knopf in der Kopfleiste, „nicht zu diesem Termin“,
nächster Termin, aufrufen, Hinweis ohne Projekt.
Aufruf in web/: npx vite build && python3 scripts/case_termin_pruefen.py <Ordner für Bilder>"""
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
SEED="""(o)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=[{id:'a',name:'Liste',tabs:[{id:'a0'}],activeTab:'a0'}];
 r.spheres=[{id:'sp',name:'Privat'}];r.scenarios=[{id:'c1',name:'Bewerbung',space:'sp',color:'#64a970',sets:['s1'],...(o.on?{meets:true}:{})}];
 r.portalSets=[{id:'s1',name:'Unterlagen',sources:[],seen:[{url:'https://eins.example/',title:'Eins'}]}];
 r.projects=[...(r.projects||[]).filter(x=>x.id!=='pro'),...(o.pro?[{id:'pro',name:'Jobsuche Nord',scope:'c1'}]:[])];
 const n=(id,title,t)=>({id,title,text:'',state:'open',trail:[],project:'pro',due:'2026-12-25',dueTime:t});
 r.notes=[...(r.notes||[]).filter(x=>x.project!=='pro'),...(o.pro?[n('t1','Gespräch mit Frau Beispiel','10:00'),n('t2','Rückruf','11:00')]:[])];
 r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.pads=[];r.padDesks={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.removeItem('esource.caseTime.v1');localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        p.clock.install(time=datetime.datetime(2026,12,25,8,43,tzinfo=datetime.timezone.utc)) # 09:43 in Berlin
        def start(**o):
            p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700); p.evaluate(SEED,o); p.reload(); p.wait_for_selector('main section[data-panel-id="a"]'); p.wait_for_timeout(1000)
        hint=p.locator('.tb-casebox'); go=p.locator('.tb-casego'); no=p.locator('.tb-caseno')
        def bis():
            for _ in range(40):
                p.clock.run_for(5000); p.wait_for_timeout(30)
                if hint.count(): break
            p.clock.run_for(600); p.wait_for_timeout(200)
        def zeig():
            if not go.is_visible(): p.locator('header.toolbar .ovf__knob').first.click(); p.clock.run_for(500); p.wait_for_timeout(300)
        start(on=True,pro=True); ck(f'{name}: 17 Minuten vorher steht nichts da',hint.count()==0)
        bis(); ck(f'{name}: 15 Minuten vorher steht der Case da',go.count()==1)
        if vw>=1000: ck(f'{name}: sichtbar in der Leiste',go.is_visible())
        ck(f'{name}: Knopf nennt Uhrzeit und Termin','10:00' in go.get_attribute('aria-label') and 'Gespräch mit Frau Beispiel' in go.get_attribute('aria-label'),go.get_attribute('aria-label'))
        p.locator('header.toolbar').screenshot(path=f'{OUT}termin_{name}_kopf.png')
        r=p.evaluate("()=>{const v=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null};const all=[...document.querySelectorAll('header.toolbar button,header.toolbar [role=slider]')];const mine=all.filter(e=>e.closest('.tb-casebox')).map(v).filter(Boolean);return {over:document.documentElement.scrollWidth-innerWidth,hit:all.filter(e=>!e.closest('.tb-casebox')).filter(e=>{const r=v(e);return r&&mine.some(k=>r.left<k.right-1&&r.right>k.left+1&&r.top<k.bottom-1&&r.bottom>k.top+1)}).map(e=>e.getAttribute('aria-label')||e.textContent),in:mine.every(k=>k.left>=0&&k.right<=innerWidth)}}")
        ck(f'{name}: nichts überlagert, nichts läuft hinaus',r['over']<=0 and not r['hit'] and r['in'],r)
        zeig(); no.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300)
        ck(f'{name}: ✕ blendet aus, Fokus auf dem Rad daneben',hint.count()==0 and p.evaluate("()=>!!document.activeElement?.closest('.tb-mode')"))
        p.reload(); p.wait_for_timeout(1200); ck(f'{name}: bleibt nach dem Neuladen weg',hint.count()==0)
        p.clock.fast_forward(58*60000); bis(); ck(f'{name}: zum nächsten Termin wieder da',go.count()==1 and '11:00' in go.get_attribute('aria-label'),hint.count())
        zeig(); go.focus(); p.keyboard.press('Enter'); p.clock.run_for(1500); p.wait_for_timeout(700)
        ck(f'{name}: ein Klick ruft das Portal auf, der Vorschlag ist weg','Unterlagen' in [x['name'] for x in p.evaluate(WS)['panels']] and hint.count()==0)
        for pro in (False,True): # einstellen, zuerst ohne Projekt
            start(on=False,pro=pro); p.keyboard.press('Control+k'); p.clock.run_for(400); p.wait_for_timeout(200); t='Spaces und Cases' if de else 'Spaces and cases'; p.keyboard.type(t); p.clock.run_for(600); p.wait_for_timeout(300)
            p.get_by_role('option',name=t).first.click(); p.clock.run_for(500); p.wait_for_timeout(400)
            k=p.locator('dialog .csets__clock').first; k.focus(); p.keyboard.press('Enter'); p.clock.run_for(100); box=p.locator('.csets__when input[type=checkbox]').last; box.focus(); p.keyboard.press('Space'); p.clock.run_for(300); p.wait_for_timeout(200)
            txt=p.locator('.csets__when').inner_text(); ck(f'{name}: sagt, woher die Termine kommen ({"mit" if pro else "ohne"} Projekt)',('Jobsuche Nord' if pro else 'Scope (Case)') in txt,txt)
            box.scroll_into_view_if_needed(); p.screenshot(path=f'{OUT}termin_{name}_dialog_{int(pro)}.png')
            ck(f'{name}: gespeichert und in der Zeile genannt',p.evaluate(WS)['scenarios'][0].get('meets') is True and ('vor Terminen' if de else 'before appointments') in p.locator('.csets__names').first.inner_text())
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
