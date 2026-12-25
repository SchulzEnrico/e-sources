"""A518 (F-158, F-206, F-51): Bilder in Slot-, Pad- und Desk-Layout-Datei – auf einem Gerät speichern, auf einem leeren laden und sehen.
Aufruf in web/: npx vite build && python3 scripts/bilder_datei_pruefen.py <Ordner für Bilder>"""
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
SEED="""(voll)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));const n=(id,title,o)=>({id,title,text:'',state:'open',trail:[],created:1,changed:1,...o});
 r.panels=[{id:'a',name:'Liste',tabs:[voll?{id:'a0',note:'n1'}:{id:'a0'}],activeTab:'a0'}];r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.deskNotes={};r.padDesks={'':{places:{p1:{x:.45,y:.02,w:.5,h:.9}}}};
 r.notes=voll?[n('n1','Mit Foto',{text:'Vorher\\n![Foto](es-img:foto1)\\nNachher'}),n('n2','Mit Titelbild',{cover:{img:'foto2'}})]:[];
 r.noteViews=voll?[{id:'v1',name:'Brett',kind:'kanban',ids:[],cols:[{id:'c1',name:'Neu',ids:['n1','n2'],state:'open'}]}]:[];r.pads=voll?[{id:'p1',desk:'',sheets:['v1'],active:'v1'}]:[];
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
PICS="""async()=>{const mal=(f)=>new Promise(ok=>{const c=document.createElement('canvas');c.width=320;c.height=200;const g=c.getContext('2d');g.fillStyle=f;g.fillRect(0,0,320,200);c.toBlob(ok,'image/jpeg',.8)});
 const d=await new Promise((ok,no)=>{const r=indexedDB.open('esource.images',1);r.onupgradeneeded=()=>r.result.createObjectStore('pics',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=no});
 for(const [id,f] of [['foto1','#c0392b'],['foto2','#2471a3']]){const blob=await mal(f);await new Promise(ok=>{const t=d.transaction('pics','readwrite');t.objectStore('pics').put({id,blob,mime:'image/jpeg',w:320,h:200,at:Date.now()});t.oncomplete=ok})}d.close()}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
COVER="()=>{const i=document.querySelector('.kcover--img img');return i?i.naturalWidth:0}"
TEXT="()=>{const i=document.querySelector('.nedit__img img');return i?i.naturalWidth:0}"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1100,'light','en-US')]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_); err=[]
        def geraet(voll):
            c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin',accept_downloads=True); c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('blob:'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
            p=c.new_page(); p.on('pageerror',lambda e:err.append(str(e))); p.goto(B); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(700)
            if voll=='voll': p.evaluate(PICS)
            p.evaluate(SEED,bool(voll)); p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1200); return c,p
        def cockpit(p,wort,sel):
            if wort=='Layouts':
                p.keyboard.press('Control+k'); p.wait_for_timeout(500); p.keyboard.type('Layouts'); p.wait_for_timeout(700); p.locator('[role=option]',has_text=T('Eine ganze Belegung eines Desks','A complete arrangement of a desk')).first.click(); p.wait_for_selector(sel,timeout=8000); return
            p.keyboard.press('Control+.'); p.wait_for_timeout(700); w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home'); p.wait_for_timeout(600)
            for _ in range(12):
                if w.get_attribute('aria-valuetext').startswith(wort): break
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(450)
            p.wait_for_selector(sel,timeout=8000); p.wait_for_timeout(300)
        def hol(p,knopf,f):
            with p.expect_download() as d: knopf.click()
            d.value.save_as(f); return json.load(open(f))
        wege=[('pad',T('Notizen','Notes'),'.ncp .radar__slotfile',lambda p:p.locator('.ncp .radar__slotfile').get_by_role('button',name=T('als Datei speichern','as file'))),
              ('slot',T('Portale','Portals'),'.radar__slotfile',lambda p:p.locator('.radar__slotfile').get_by_role('button',name=T('Slot als Datei speichern','Save slot as file'))),
              ('desk','Layouts','#lc-file',lambda p:p.locator('#lc-file'))]
        datei={}
        for k,wort,sel,knopf in wege:
            c,p=geraet('voll')  # jedes Mal frisch, das Rad im Cockpit ordnet sich nach Nutzung
            cockpit(p,wort,sel)
            if k=='pad': p.locator('.ncp__frame',has_text='Brett').first.click(); p.wait_for_timeout(200)
            if k=='slot': p.locator('.radar__maps button').first.click(); p.wait_for_timeout(200)
            f=f'{OUT}bilder_{name}_{k}.json'; j=hol(p,knopf(p),f); datei[k]=f; soll=['foto1','foto2'] if k=='pad' else ['foto1']
            ck(f'{name}/{k}: Bilder in der Datei',[x['id'] for x in j.get('pics',[])]==soll and all(x['mime']=='image/jpeg' for x in j['pics']),[x['id'] for x in j.get('pics',[])])
            p.wait_for_timeout(150); ck(f'{name}/{k}: Meldung ohne „fehlt“',p.locator('.ncp__undo, .lcock [role=status], [role=status]').filter(has_text=f'e-sources-{"desk-layout" if k=="desk" else k}').count()>0 and T('fehl','missing') not in ' '.join(p.locator('[role=status]').all_inner_texts())); c.close()
        c,p=geraet('leer aber mit Notiz')  # dieselben Notizen, die Bilder fehlen hier
        cockpit(p,T('Notizen','Notes'),'.ncp .radar__slotfile'); p.locator('.ncp__frame',has_text='Brett').first.click(); p.wait_for_timeout(200); f=f'{OUT}bilder_{name}_ohne.json'; j=hol(p,wege[0][3](p),f)
        p.wait_for_timeout(150); t=p.locator('.ncp__undo').inner_text(); ck(f'{name}: fehlende Bilder werden genannt','pics' not in j and T('2 Bilder fehlen','2 images are missing') in t,t); p.screenshot(path=f'{OUT}bilder_{name}_fehlen.png'); c.close()
        # A519: beim Laden nennt die Meldung, was hier fehlt – über das Zahnrad und im Cockpit
        c,p=geraet(''); p.locator('input[type=file][accept*="application/zip"]').first.set_input_files(f); p.wait_for_timeout(700); t=' '.join(p.locator('.toast').all_inner_texts()); ck(f'{name}: beim Laden genannt',T('geladen. 2 Bilder fehlen hier.','loaded. 2 images are missing here.') in t,t); p.screenshot(path=f'{OUT}bilder_{name}_laden.png'); c.close()
        c,p=geraet(''); cockpit(p,T('Notizen','Notes'),'.ncp .radar__slotfile'); p.locator('.ncp input[type=file]').set_input_files(f); p.wait_for_timeout(500); t=p.locator('.ncp__undo').inner_text(); ck(f'{name}: im Cockpit genannt',T('2 Bilder fehlen hier','2 images are missing here') in t,t); p.screenshot(path=f'{OUT}bilder_{name}_cockpit.png'); c.close()
        for k in ('pad','slot','desk'):
            c,p=geraet(''); p.locator('input[type=file][accept*="application/zip"]').first.set_input_files(datei[k]); p.wait_for_timeout(900)
            if k=='desk': p.locator('.toast').get_by_text(T('Wechseln','Switch'),exact=True).click(); p.wait_for_timeout(900)
            w=p.evaluate(WS); ck(f'{name}/{k}: geladen',len(w['notes'])==(2 if k=='pad' else 1),len(w['notes']))
            if k=='pad': ck(f'{name}/pad: Titelbild zu sehen',p.evaluate(COVER)==320,p.evaluate(COVER))
            else: ck(f'{name}/{k}: Bild im Text zu sehen',p.evaluate(TEXT)==320,p.evaluate(TEXT))
            p.wait_for_timeout(200); p.screenshot(path=f'{OUT}bilder_{name}_{k}.png')
            p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1500); ck(f'{name}/{k}: nach dem Neuladen noch da',p.evaluate(COVER if k=='pad' else TEXT)==320); c.close()
        ck(f'{name}: keine Fehler auf der Seite',not err,err)
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
