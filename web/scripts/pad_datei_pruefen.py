"""A514 (F-206, N9): Pad im Cockpit „Notizen“ als Datei speichern und laden – Datei, neues Pad, Rückgängig, Fehler, leerer Desk, Zahnrad.
Aufruf in web/: npx vite build && python3 scripts/pad_datei_pruefen.py <Ordner für Bilder>"""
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
 const t=(id)=>({id,name:id.toUpperCase(),tabs:[{id:id+'0'}],activeTab:id+'0'});const n=(id,title,o)=>({id,title,text:'',state:'open',trail:[],created:1,changed:1,...o});
 r.panels=[t('a'),t('b')];r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};
 r.notes=[n('n1','Milch',{watch:['GEHEIM']}),n('n2','Brot',{text:'[[Milch|n1]]'}),n('n3','Karte')];
 r.noteViews=[{id:'v1',name:'Einkauf',kind:'todo',ids:['n1','n2'],star:true},{id:'v2',name:'Brett',kind:'kanban',ids:[],cols:[{id:'c1',name:'Neu',ids:['n3'],state:'open'}]},{id:'v3',name:'Im Dock',kind:'block',ids:[]}];
 const f=mode==='notes'?{notes:true}:{};
 r.pads=mode==='leer'?[]:[{id:'p1',desk:'',sheets:['v1','v2'],active:'v1',...f},{id:'p2',desk:'',sheets:['v3'],active:'v3',docked:true}];
 r.padDesks={'':{places:{p1:{x:.5,y:0,w:.4,h:.6}}}};r.deskNotes={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':mode==='notes'?'notes':'desk'}))}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_)
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin',accept_downloads=True); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        def start(mode):
            p.evaluate(SEED,mode); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
            p.keyboard.press('Control+.'); p.wait_for_timeout(700)
            w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home'); p.wait_for_timeout(600)  # das Rad ordnet sich nach Nutzung
            for _ in range(12):
                if w.get_attribute('aria-valuetext').startswith(T('Notizen','Notes')): break
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(450)
            p.wait_for_selector('.ncp .radar__slotfile',timeout=8000); p.wait_for_timeout(400)
        bar=p.locator('.ncp .radar__slotfile'); save=bar.get_by_role('button',name=T('als Datei speichern','as file')); load=bar.get_by_role('button',name=T('Pad laden','Load pad')); inp=bar.locator('input[type=file]'); undo=p.locator('.ncp__undo')
        ws=lambda:p.evaluate(WS)
        p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700)
        start('desk'); p.locator('.ncp__frame',has_text='Einkauf').first.click(); p.wait_for_timeout(200)
        ck(f'{name}: Speichern nennt das gewählte Pad','Einkauf' in save.get_attribute('aria-label'),save.get_attribute('aria-label'))
        save.focus()
        with p.expect_download() as d: p.keyboard.press('Enter')
        f=f'{OUT}{name}_{d.value.suggested_filename}'; d.value.save_as(f); j=json.load(open(f)); raw=open(f).read()
        ck(f'{name}: Datei mit Sheets und Notizen',d.value.suggested_filename=='e-sources-pad-einkauf.json' and [s['name'] for s in j['sheets']]==['Einkauf','Brett'] and len(j['notes'])==3 and 'GEHEIM' not in raw,raw[:300])
        p.wait_for_timeout(100); ck(f'{name}: Meldung am Ort','e-sources-pad-einkauf.json' in undo.inner_text())
        p.screenshot(path=f'{OUT}pad_{name}_gespeichert.png')
        with p.expect_file_chooser() as fc: load.click()
        fc.value.set_files(f); p.wait_for_timeout(500); w=ws(); neu=w['pads'][-1]
        ck(f'{name}: neues Pad mit eigenen Notizen',len(w['pads'])==3 and len(w['notes'])==6 and [v['name'] for v in w['noteViews'] if v['name'][-1]=='2']==['Einkauf 2','Brett 2'] and neu['desk']=='' and not neu.get('notes'),w['pads'])
        ck(f'{name}: Meldung mit neuem Namen und Rückgängig','Einkauf 2' in undo.inner_text() and undo.locator('button').count()==1,undo.inner_text())
        ck(f'{name}: Fokus auf dem neuen Pad','Einkauf 2' in p.evaluate('()=>document.activeElement.innerText'),p.evaluate('()=>document.activeElement.outerHTML.slice(0,200)'))
        p.screenshot(path=f'{OUT}pad_{name}_geladen.png')
        undo.locator('button').click(); p.wait_for_timeout(400); w=ws(); ck(f'{name}: Rückgängig nimmt alles zurück',len(w['pads'])==2 and len(w['notes'])==3 and not [v for v in w['noteViews'] if v['name'][-1]=='2'],(len(w['pads']),len(w['notes'])))
        bad_f=f'{OUT}falsch.json'; open(bad_f,'w').write('{"format":"e-sources-slot"}'); inp.set_input_files(bad_f); p.wait_for_timeout(300)
        ck(f'{name}: falsche Datei wird am Ort erklärt',T('kein Pad','not an E-Sources pad') in undo.inner_text() and len(ws()['pads'])==2)
        p.locator('.ncp__dock').first.click(); p.wait_for_timeout(200); ck(f'{name}: im Dock das gewählte Pad','Im Dock' in save.get_attribute('aria-label'))
        ck(f'{name}: nichts läuft hinaus',p.evaluate("()=>{const r=document.querySelector('.radar').getBoundingClientRect();return [...document.querySelectorAll('.radar button')].filter(q=>q.offsetParent&&q.getBoundingClientRect().right>r.right+1).length===0}"))
        start('notes'); inp.set_input_files(f); p.wait_for_timeout(500); w=ws(); ck(f'{name}: Notes & Docs Desk: Pad gehört dorthin',w['pads'][-1].get('notes') is True and p.locator('.ncp__frame',has_text='Einkauf 2').count()==1,w['pads'])
        start('leer'); ck(f'{name}: ohne Pads nur Laden',save.count()==0 and load.count()==1); p.screenshot(path=f'{OUT}pad_{name}_leer.png')
        inp.set_input_files(f); p.wait_for_timeout(500); ck(f'{name}: Laden ohne Pads',len(ws()['pads'])==1 and p.locator('.ncp__frame').count()==1)
        # Zahnrad › „Aus Datei laden …“ nimmt die Pad-Datei auch
        start('desk'); p.keyboard.press('Escape'); p.wait_for_timeout(200); p.keyboard.press('Escape'); p.wait_for_timeout(400)
        p.locator('input[type=file][accept*="application/zip"]').first.set_input_files(f)
        p.wait_for_timeout(600); w=ws(); ck(f'{name}: „Aus Datei laden …“ im Zahnrad',len(w['pads'])==3 and p.locator('.toast').count()==1 and 'Einkauf 2' in p.locator('.toast').inner_text(),(len(w['pads']),p.locator('.toast').all_inner_texts()))
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
