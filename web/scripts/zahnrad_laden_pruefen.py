"""A517 (F-51, F-210): „Aus Datei laden …“ im Zahnrad nimmt Desk-, Notizen- und Aufgaben-Layouts und Board-Vorlagen.
Per Tastatur: Meldung am Zahnrad, „Rückgängig“, „Wechseln“, kaputte und fremde Dateien.
Aufruf in web/: npx vite build && python3 scripts/zahnrad_laden_pruefen.py <Ordner für Bilder>"""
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
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=[{id:'a',name:'Liste',tabs:[{id:'a0'}],activeTab:'a0'}];r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};
 r.pads=[];r.padDesks={};r.deskNotes={};localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
def pad(kind): return {'sheets':[{'kind':kind,'name':'Probe'}],'active':0}
def datei(name,d): return {'name':name,'mimeType':'application/json','buffer':json.dumps(d).encode()}
FILES={
 'desk':datei('d.json',{'format':'e-sources-desk-layout','version':1,'savedAt':'','name':'Aus Datei','content':{'panels':[{'id':'p1','name':'Geladen','tabs':[{'id':'t1'}],'activeTab':'t1'}],'layouts':{},'preferred':{},'areaNames':[]}}),
 'notes':datei('n.json',{'format':'e-sources-notizen-layout','version':1,'savedAt':'','realm':'notes','layout':{'name':'Aus Datei','pads':[pad('todo')]}}),
 'tasks':datei('t.json',{'format':'e-sources-notizen-layout','version':1,'savedAt':'','realm':'tasks','layout':{'name':'Aus Datei','pads':[pad('todo')]}}),
 'board':datei('b.json',{'format':'e-sources-board-vorlage','version':1,'savedAt':'','template':{'name':'Aus Datei','cols':[{'name':'Neu','state':'open'},{'name':'Fertig','state':'done'}]}}),
}
def lay(w,k):
    if k=='desk': return (w.get('deskLayouts') or {}).get('') or {'active':'first','list':[{'id':'first'}]}
    if k=='board': return {'active':None,'list':w.get('boardTemplates') or []}
    d=((w.get('deskNotes') or {}).get('') or {}).get('tasks' if k=='tasks' else 'board'); return d or {'active':'first','list':[{'id':'first'}]}
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('handy',390,'light','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'; phone=vw<=600; UNDO='Rückgängig' if de else 'Undo'; SW='Wechseln' if de else 'Switch'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin'); c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('blob:'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        p.goto(B); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(700); p.evaluate(SEED); p.reload(); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(1000)
        inp=p.locator('input[type=file][accept*="zip"]'); toast=p.locator('.toast')
        def lade(f): inp.set_input_files(f); p.wait_for_timeout(350)
        def knoepfe(): return [t.strip() for t in p.locator('.toast .toast__undo').all_inner_texts()]
        for k in ('desk','notes','tasks','board'):
            n=f'{name}/{k}'; vor=p.evaluate(WS); L0=lay(vor,k)
            if k=='tasks' and phone:
                lade(FILES[k]); ck(f'{n}: ohne Task Desk steht da, wohin die Datei gehört','Task Desk' in p.locator('.notice').inner_text()); p.keyboard.press('Enter'); p.wait_for_timeout(200); continue
            lade(FILES[k]); w=p.evaluate(WS); L=lay(w,k)
            ck(f'{n}: dazugekommen, aktiv bleibt, Desk unverändert',len(L['list'])==len(L0['list'])+1 and L['active']==L0['active'] and w['panels']==vor['panels'] and (w.get('pads') or [])==(vor.get('pads') or []),L)
            t=toast.inner_text() if toast.count() else ''
            ck(f'{n}: Meldung mit Knöpfen','Aus Datei' in t and knoepfe()==([UNDO] if k=='board' else [SW,UNDO]),(t,knoepfe()))
            r=p.evaluate("()=>{const t=document.querySelector('.toast').getBoundingClientRect(),g=document.querySelector('button.tb-gear').getBoundingClientRect();return {drin:t.left>=0&&t.right<=innerWidth&&t.bottom<=innerHeight,nah:Math.abs(t.top-g.bottom)<60||Math.abs(g.top-t.bottom)<60,t:[t.left,t.top,t.right,t.bottom],g:[g.left,g.top,g.right,g.bottom]}}")
            ck(f'{n}: Meldung am Zahnrad und ganz im Fenster',r['drin'] and r['nah'],r); p.screenshot(path=f'{OUT}zahnrad_{name}_{k}.png')
            p.locator('.toast').get_by_text(UNDO,exact=True).focus(); p.keyboard.press('Enter'); p.wait_for_timeout(350); w=p.evaluate(WS)
            ck(f'{n}: Rückgängig nimmt es weg, Meldung sagt es',len(lay(w,k)['list'])==len(L0['list']) and w['panels']==vor['panels'] and (w.get('noteViews') or [])==(vor.get('noteViews') or []) and ('wieder weg' if de else 'gone') in toast.inner_text(),toast.all_inner_texts())
            ck(f'{n}: Fokus auf dem Zahnrad',p.evaluate("()=>document.activeElement.matches('button.tb-gear')"))
            if k=='board': continue
            lade(FILES[k]); p.locator('.toast').get_by_text(SW,exact=True).focus(); p.keyboard.press('Enter'); p.wait_for_timeout(1000); w=p.evaluate(WS); L=lay(w,k)
            mode=p.evaluate("()=>(JSON.parse(localStorage.getItem('esource.deskMode.v1')||'{}'))['']")
            ck(f'{n}: Wechseln zeigt es in der passenden Ansicht',L['active']==L['list'][-1]['id'] and (phone or mode==k),(L,mode)); p.screenshot(path=f'{OUT}zahnrad_{name}_{k}_da.png')
            if k=='desk': ck(f'{n}: Portal aus der Datei liegt auf dem Desk',[x['name'] for x in w['panels']]==['Geladen'],w['panels'])
        lade(datei('x.json',{'format':'e-sources-desk-layout','version':99})); ck(f'{name}: neuere Datei wird erklärt',('neueren Version' if de else 'newer version') in p.locator('.notice').inner_text()); p.keyboard.press('Enter'); p.wait_for_timeout(200)
        lade(datei('x.json',{'format':'e-sources-feedback'})) ; ck(f'{name}: fremde Datei wird benannt',p.locator('.notice').count()==1); p.keyboard.press('Enter')
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
