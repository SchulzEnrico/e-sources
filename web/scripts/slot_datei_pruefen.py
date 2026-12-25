"""A515 (F-158): Slot im Cockpit „Portale“ als Datei speichern und laden – Inhalt, neuer Slot, Meldung am Ort, Rückgängig, Fehler, Zahnrad.
Aufruf in web/: npx vite build && python3 scripts/slot_datei_pruefen.py <Ordner für Bilder>"""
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
SEED="""(leer)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 const n=(id,title,o)=>({id,title,text:'',state:'open',trail:[],created:1,changed:1,...o});
 r.panels=leer?[]:[{id:'a',name:'Kunden',tabs:[{id:'a0',note:'n1'},{id:'a1',view:'v1'}],activeTab:'a0'},{id:'b',name:'Portal 2',tabs:[{id:'b0'}],activeTab:'b0'}];
 r.windows=[];r.layouts={};r.stages=undefined;r.portalSets=undefined;r.areaNames=[];r.profile={name:'T',greet:false};
 r.notes=[n('n1','Angebot',{watch:['GEHEIM'],text:'[[Brot|n2]]'}),n('n2','Brot',{trail:[{at:1,what:'comment',id:'k',text:'GEHEIM'}]})];
 r.noteViews=[{id:'v1',name:'Einkauf',kind:'todo',ids:['n2'],star:true}];r.pads=[];r.deskNotes={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_)
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin',accept_downloads=True); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        def start(leer=False,cockpit=True):
            p.evaluate(SEED,leer); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
            if not cockpit: return
            p.keyboard.press('Control+.'); p.wait_for_timeout(700)
            w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home'); p.wait_for_timeout(600)
            for _ in range(12):
                if w.get_attribute('aria-valuetext').startswith(T('Portale','Portals')): break
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(450)
            p.wait_for_selector('.radar__slotfile',timeout=8000); p.wait_for_timeout(400)
        bar=p.locator('.radar__slotfile'); save=bar.get_by_role('button',name=T('Slot als Datei speichern','Save slot as file')); load=bar.get_by_role('button',name=T('Slot aus Datei laden','Load slot from file')); inp=bar.locator('input[type=file]'); undo=p.locator('.ncp__undo')
        ws=lambda:p.evaluate(WS)
        p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700)
        start(); p.locator('.radar__maps button',has_text='Kunden').first.click(); p.wait_for_timeout(200); save.focus()
        with p.expect_download() as d: p.keyboard.press('Enter')
        f=f'{OUT}{name}_{d.value.suggested_filename}'; d.value.save_as(f); raw=open(f).read(); j=json.loads(raw)
        ck(f'{name}: Datei mit Notizen, ohne Kommentare und Beobachter',len(j['notes'])==2 and len(j['noteViews'])==1 and 'GEHEIM' not in raw,raw[:400])
        p.wait_for_timeout(100); ck(f'{name}: Meldung am Ort',d.value.suggested_filename in undo.inner_text() and p.locator('.toast').count()==0,undo.all_inner_texts())
        p.screenshot(path=f'{OUT}slot_{name}_gespeichert.png')
        n0=len(ws()['panels'])
        with p.expect_file_chooser() as fc: load.click()
        fc.value.set_files(f); p.wait_for_timeout(500); w=ws()
        ck(f'{name}: neuer Slot mit eigenen Notizen',len(w['panels'])==n0+1 and len(w['notes'])==4,(len(w['panels']),len(w['notes'])))
        ck(f'{name}: Meldung mit Rückgängig',undo.locator('button').count()==1,undo.all_inner_texts())
        ck(f'{name}: Fokus auf dem neuen Slot',p.evaluate("()=>!!document.activeElement.closest('.radar__maps')"),p.evaluate('()=>document.activeElement.outerHTML.slice(0,200)'))
        p.screenshot(path=f'{OUT}slot_{name}_geladen.png')
        undo.locator('button').click(); p.wait_for_timeout(500); w=ws(); ck(f'{name}: Rückgängig nimmt alles zurück',[x['id'] for x in w['panels']]==['a','b'] and len(w['notes'])==2 and len([v for v in w['noteViews'] if v['name']=='Einkauf'])==1,(w['panels'],len(w['notes'])))
        ck(f'{name}: Fokus bleibt im Cockpit',p.evaluate("()=>!!document.activeElement.closest('.radar')"))
        bad_f=f'{OUT}falsch.json'; open(bad_f,'w').write('{"format":"e-sources-pad"}'); inp.set_input_files(bad_f); p.wait_for_timeout(300)
        ck(f'{name}: falsche Datei wird am Ort erklärt',T('Pad laden','Load pad') in undo.inner_text() and len(ws()['panels'])==2,undo.all_inner_texts())
        ck(f'{name}: nichts läuft hinaus',p.evaluate("()=>{const r=document.querySelector('.radar').getBoundingClientRect();return [...document.querySelectorAll('.radar button')].filter(q=>q.offsetParent&&q.getBoundingClientRect().right>r.right+1).length===0}"))
        # Zahnrad › „Slot aus Datei laden …“ (gleicher Weg für „Aus Datei laden …“)
        for sel in ['input[type=file][accept="application/json,.json"]','input[type=file][accept*="application/zip"]']:
            start(cockpit=False); p.locator(sel).first.set_input_files(f); p.wait_for_timeout(600)
            t=p.locator('.toast'); ck(f'{name}: Zahnrad lädt mit Rückgängig',len(ws()['panels'])==3 and t.count()==1 and t.get_by_role('button',name=T('Rückgängig','Undo')).count()==1,(len(ws()['panels']),t.all_inner_texts()))
            t.get_by_role('button',name=T('Rückgängig','Undo')).click(); p.wait_for_timeout(500); ck(f'{name}: Zahnrad Rückgängig',len(ws()['panels'])==2)
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
