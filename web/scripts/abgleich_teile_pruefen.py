"""A487 (F-278): Spaces, Regeln, Farben, Vorlagen und Layouts im Abgleich mit zwei Geräten. GitHub ist nachgestellt.
Aufruf in web/: npx vite build && python3 scripts/abgleich_teile_pruefen.py <Ordner für Bilder>"""
import json,sys,http.server,threading,os
from playwright.sync_api import sync_playwright
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); DIST=WEB+'/dist'; OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]
        return DIST+'/index.html' if q.endswith('/') else DIST+q[len('/e-sources'):]
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; KEY='ghp_'+'x'*36; N='e-sources-arbeitsflaeche.json'; K='esource.workspace.v8'
bad=0
def ck(n,ok,more=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'→ '+str(more) if more!='' else '')
gist={'f':None}
def api(route):
    rq=route.request; u=rq.url
    h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*','x-oauth-scopes':'gist'}
    if rq.method=='OPTIONS': return route.fulfill(status=204,headers=h)
    J=lambda o: route.fulfill(status=200,headers=h,content_type='application/json',body=json.dumps(o))
    if u.endswith('/user'): return J({'login':'SchulzEnrico'})
    if rq.method in('PATCH','POST'):
        gist['f']=json.loads(json.loads(rq.post_data)['files'][N]['content']); return J({'id':'abc'})
    if '/gists?' in u: return J([{'id':'abc','description':'E-Sources Abgleich','files':{N:{}}}] if gist['f'] else [])
    if not gist['f']: return route.fulfill(status=404,headers=h,body='{}')
    return J({'id':'abc','files':{N:{'content':json.dumps(gist['f'])}}})
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--lang=de-DE'])
    def geraet():
        c=br.new_context(locale='de-DE',viewport={'width':1440,'height':900}); c.route('https://api.github.com/**',api)
        p=c.new_page(); p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(800)
        p.evaluate("()=>{localStorage.setItem('esource.tours.auto','off')}"); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1000); p.keyboard.press('Escape'); p.wait_for_timeout(300); return p
    ws=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))
    def verbinde(p,seen='',synced=0):
        p.evaluate("([t,s,y])=>localStorage.setItem('esource.gist.v1',JSON.stringify({token:t,gistId:'abc',seen:s,syncedAt:y}))",[KEY,seen,synced]); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(3500)
    a=geraet(); b=geraet()
    # Gerät A: Inhalte, wie sie nach dem Bedienen gespeichert sind (mit Zeiten). Geschrieben auf einer leeren Seite,
    # damit die laufende App sie nicht überschreibt.
    def schreibe(p,js):
        p.context.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p.goto(B+'leer')
        p.evaluate("(js)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));new Function('r',js)(r);localStorage.setItem(k,JSON.stringify(r));const m=JSON.parse(localStorage.getItem('esource.sync.v1')||'{}');localStorage.setItem('esource.sync.v1',JSON.stringify({syncedAt:0,...m,changedAt:Date.now()}))}",js)
        p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
    schreibe(a,"""const n=Date.now();r.spheres=[{id:'s1',name:'Firma'}];r.scenarios=[{id:'c1',name:'Messe',space:'s1'}];r.tagColors={Idee:'green'};r.timerRules=[{id:'t1',kind:'every',n:2}];
      r.boardTemplates=[{id:'b1',name:'Mein Brett',cols:[{name:'Neu',state:'open'}]}];r.workPlan={off:'18:00',on:'08:00',free:[0]};
      const P={...r.panels[0],id:'lp',name:'Nur in Messe',tabs:[{id:'lt'}],activeTab:'lt'};r.deskLayouts={'':{active:'first',list:[{id:'first',name:'Layout 1'},{id:'l2',name:'Messe',saved:{panels:[P],layouts:{},preferred:{},areaNames:[]}}]}};
      r.sync={t:{...(r.sync?.t),spheres:{s1:{_:n,c:n}},scenarios:{c1:{_:n,c:n}},tagColors:{Idee:{_:n}}}};""")
    verbinde(a); g=gist['f']['workspace'] if gist['f'] else {}; ck('A hat gesendet',bool(g.get('spheres')) and 'Idee' in (g.get('tagColors') or {}))
    # Gerät B kennt nichts davon und ändert danach etwas: bis A486 war danach auf beiden Geräten alles weg
    schreibe(b,"r.spheres=[{id:'s9',name:'Verein'}];r.tagColors={Frage:'red'};r.engine='ddg'")
    verbinde(b)
    def da(p):
        w=ws(p); return {'Spaces':sorted(x['name'] for x in w['spheres']),'Cases':[x['name'] for x in w['scenarios']],'Farben':sorted(w.get('tagColors',{})),'Timer':[x['n'] for x in w.get('timerRules',[])],'Bretter':[x['name'] for x in w.get('boardTemplates',[])],'Plan':(w.get('workPlan') or {}).get('off'),'Layouts':sorted(l['name'] for l in (w.get('deskLayouts',{}).get('') or {'list':[]})['list'])}
    soll={'Spaces':['Firma','Verein'],'Cases':['Messe'],'Farben':['Frage','Idee'],'Timer':[2],'Bretter':['Mein Brett'],'Plan':'18:00','Layouts':['Layout 1','Messe']}
    ck('B: eigenes und fremdes da',da(b)==soll,da(b)); ck('im Abgleich ebenso',bool(gist['f']['workspace'].get('workPlan')) and len(gist['f']['workspace']['spheres'])==2)
    a.reload(); a.wait_for_selector('.toolbar .tb-gear'); a.wait_for_timeout(3500); ck('A: eigenes und fremdes da',da(a)==soll,da(a))
    # Ein weiterer Abgleich ändert nichts mehr
    b.reload(); b.wait_for_selector('.toolbar .tb-gear'); b.wait_for_timeout(3500); ck('B: nach dem Neuladen unverändert',da(b)==soll,da(b))
    err=a.evaluate("document.querySelector('.crash, .fatal')?.innerText??''"); ck('A läuft',err=='',err)
print('Fehler:',bad)
