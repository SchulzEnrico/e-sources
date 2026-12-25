"""A517 (F-51, F-158, F-206, F-210): Dateien vom Rechner auf E-Sources ziehen – echtes Ziehen über das DevTools-Protokoll.
Slot, Pad, Layouts und Board-Vorlagen kommen dazu, ein ganzer Stand und fremde Dateien nicht. E-Sources bleibt immer offen.
Aufruf in web/: npx vite build && python3 scripts/datei_ziehen_pruefen.py <Ordner für Bilder>"""
import tempfile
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
TMP=tempfile.mkdtemp()
def liegt(name,inhalt):
    q=os.path.join(TMP,name); open(q,'wb').write(inhalt); return q
P={k:liegt(k+'.json',v['buffer']) for k,v in FILES.items()}
P['slot']=liegt('slot.json',json.dumps({'format':'e-sources-slot','version':1,'savedAt':'','name':'Geladen','front':'p1','panels':[{'id':'p1','name':'Geladen','tabs':[{'id':'t1'}],'activeTab':'t1'}],'categories':[]}).encode())
P['pad']=liegt('pad.json',json.dumps({'format':'e-sources-pad','version':1,'savedAt':'','name':'Geladen','active':0,'sheets':[{'id':'s1','kind':'todo','name':'Geladen','ids':[]}],'notes':[],'categories':[]}).encode())
P['text']=liegt('text.txt',b'Hallo'); P['kaputt']=liegt('kaputt.json',b'{'); P['fremd']=liegt('fremd.json',b'{"format":"e-sources-feedback"}')
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1100,'light','en-US')]:
        de=loc=='de-DE'; UNDO='Rückgängig' if de else 'Undo'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin'); c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('blob:') and not u.startswith('file:'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e))); neu=[]
        p.goto(B); p.wait_for_selector('button.tb-gear'); p.wait_for_timeout(700)
        p.evaluate(SEED.replace("tabs:[{id:'a0'}]","tabs:[{id:'a0',url:'https://seite.test/'}]")); p.reload(); p.wait_for_selector('main section[data-panel-id="a"]'); p.wait_for_timeout(1200); c.on('page',lambda x:neu.append(x.url))
        cdp=c.new_cdp_session(p); url=p.url
        def zieh(pfade,x=None,y=520):
            x=x or vw//2; d={'items':[],'files':pfade,'dragOperationsMask':1}
            # wie von Hand: über den Rand herein, dann über die Seite im Portal
            for t,xx,yy in (('dragEnter',x,3),('dragOver',x,3),('dragOver',x,y),('dragOver',x,y),('drop',x,y)):
                cdp.send('Input.dispatchDragEvent',{'type':t,'x':xx,'y':yy,'data':d})
                if t=='dragOver': p.wait_for_timeout(120); schutz.append(p.evaluate("()=>document.body.classList.contains('is-linkdrop')"))
            p.wait_for_timeout(450)
        schutz=[]; toast=p.locator('.toast'); da=lambda:p.url==url and p.locator('button.tb-gear').count()==1 and not neu
        for k in ('desk','notes','tasks','board','slot','pad'):
            n=f'{name}/{k}'; vor=p.evaluate(WS); zieh([P[k]]); w=p.evaluate(WS)
            ck(f'{n}: E-Sources bleibt offen',da(),(p.url,neu))
            t=toast.inner_text() if toast.count() else ''; ck(f'{n}: geladen, mit Rückgängig',w!=vor and UNDO in t,t)
            r=p.evaluate("()=>{const r=document.querySelector('.toast')?.getBoundingClientRect();return r?[r.left,r.top,r.right,r.bottom]:null}")
            ck(f'{n}: Meldung am Ort, ganz im Fenster',bool(r) and abs(r[1]-520)<130 and r[0]>=0 and r[2]<=vw and r[3]<=900,r); p.screenshot(path=f'{OUT}ziehen_{name}_{k}.png')
            toast.get_by_text(UNDO,exact=True).click(); p.wait_for_timeout(350); w=p.evaluate(WS)
            ck(f'{n}: wieder weg',len(w['panels'])==len(vor['panels']) and all(len(lay(w,q)['list'])==len(lay(vor,q)['list']) for q in ('desk','notes','tasks','board')) and len(w.get('noteViews') or [])==len(vor.get('noteViews') or []) and len(w.get('pads') or [])==len(vor.get('pads') or []))
        ck(f'{name}: Seiten im Portal lassen die Datei durch, danach wieder klickbar',all(schutz) and not p.evaluate("()=>document.body.classList.contains('is-linkdrop')"),schutz)
        vor=p.evaluate(WS); ganz=liegt('ganz.json',json.dumps({'format':'e-sources-arbeitsflaeche','version':14,'workspace':vor}).encode())
        for k,pf,soll in [('ganz',[ganz],'ganzer Stand' if de else 'complete state'),('fremd',[P['fremd']],'Feedback' if de else 'feedback'),('text',[P['text']],'Bilder ziehst du' if de else 'Drag pictures'),('kaputt',[P['kaputt']],'Bilder ziehst du' if de else 'Drag pictures'),('zwei',[P['desk'],P['notes']],'nur eine Datei' if de else 'only one file')]:
            zieh(pf); t=toast.inner_text() if toast.count() else ''; ck(f'{name}/{k}: erklärt, nichts geändert',soll in t and da() and p.evaluate(WS)['panels']==vor['panels'] and lay(p.evaluate(WS),'desk')==lay(vor,'desk'),t); p.wait_for_timeout(2100)
        if vw==1440: # im Text einer Notiz: Bilder fügt sie ein, alles andere lädt oder erklärt E-Sources
            p.keyboard.press('Control+k'); p.wait_for_timeout(500); p.keyboard.type('Neue Notiz'); p.wait_for_timeout(600); p.locator('[role=option]',has_text='Neue Notiz').first.click(); p.wait_for_timeout(1200); t=p.locator('[contenteditable=true]').last; q=t.bounding_box(); n0=len(lay(p.evaluate(WS),'desk')['list'])
            zieh([P['desk']],q['x']+q['width']/2,q['y']+min(20,q['height']/2)); ck(f'{name}: Layout auf den Notiztext gezogen, geladen',len(lay(p.evaluate(WS),'desk')['list'])==n0+1 and da() and 'Layout' not in t.inner_text(),toast.all_inner_texts()); p.screenshot(path=f'{OUT}ziehen_{name}_notiz.png')
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
