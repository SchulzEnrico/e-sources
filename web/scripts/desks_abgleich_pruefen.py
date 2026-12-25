"""A488 (F-278): Desks je Desk abgleichen (zwei nachgestellte Geräte) und alle offenen Desks zusammen neu laden.
Aufruf in web/: npx vite build && python3 scripts/desks_abgleich_pruefen.py <Ordner für Bilder>"""
import json,re,sys,http.server,threading,os
from playwright.sync_api import sync_playwright
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); DIST=WEB+'/dist'; OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
BUILD=json.load(open(DIST+'/version.json'))['build']; neu={'an':False}
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]
        return DIST+'/index.html' if q.endswith('/') else DIST+q[len('/e-sources'):]
    def end_headers(s): s.send_header('cache-control','no-store'); super().end_headers()
    def do_GET(s):
        # „neue Fassung veröffentlicht“: dieselbe App mit späterer Bau-Kennung
        if neu['an'] and s.path.split('?')[0].endswith('.js'):
            b=open(s.translate_path(s.path),'rb').read().replace(BUILD.encode(),b'20990101T000000')
            s.send_response(200); s.send_header('content-type','text/javascript'); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; KEY='ghp_'+'x'*36; N='e-sources-arbeitsflaeche.json'; K='esource.workspace.v8'
bad=0
def ck(n,ok,more=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'→ '+str(more) if more!='' else '')
gist={'f':None}; offline=set()
def api(name):
    def f(route):
        if name in offline: return route.abort()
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
    return f
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    err=[]
    def geraet(name):
        c=br.new_context(locale='de-DE',viewport={'width':1440,'height':900}); c.route('https://api.github.com/**',api(name)); c.on('weberror',lambda e: err.append(str(e.error)))
        c.route('https://**/*',lambda r: r.fallback() if 'api.github.com' in r.request.url else r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); return p
    def start(p,url=B): p.goto(url); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200); p.keyboard.press('Escape'); p.wait_for_timeout(300)
    ws=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))
    tabs=lambda w,win: sum(len(x['tabs']) for x in w['panels'] if x.get('win','')==win)
    def plus(p):
        p.locator('.area .tabs__add').first.evaluate('e=>e.click()')  # die Leiste ist bei einem Tab zugeklappt
        p.wait_for_timeout(900)
    a=geraet('A'); b=geraet('B')
    # gemeinsamer Ausgangsstand: Main Desk und Desk 2
    start(a); a.evaluate("localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.device.id','geteilt')")  # A522: Desks gehören je einem Gerät, beide Seiten zeigen hier die desselben
    a.context.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); a.goto(B+'leer')
    a.evaluate("""k=>{const r=JSON.parse(localStorage.getItem(k));const q=(id,win)=>({id,name:id,tabs:[{id:'t'+id,url:'https://'+id+'.example/'}],activeTab:'t'+id,...(win?{win}:{})});
      r.panels=[q('a'),q('b'),q('c','d2'),q('d','d2')];r.windows=[{id:'d2',name:'Desk 2'}];r.layouts={};r.preferred={};delete r.sync;r.deskOwner='geteilt';delete r.devices;localStorage.setItem(k,JSON.stringify(r));}""",K)
    raw=a.evaluate(f"localStorage.getItem('{K}')")
    b.context.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); b.goto(B+'leer')
    b.evaluate("([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.device.id','geteilt')}",[K,raw])
    def verbinde(p):
        p.evaluate("t=>{localStorage.setItem('esource.gist.v1',JSON.stringify({token:t,gistId:'abc',seen:'',syncedAt:0}))}",KEY); start(p); p.wait_for_timeout(3000)
    verbinde(a); verbinde(b); ck('Ausgangsstand auf beiden',sorted(x['id'] for x in ws(b)['panels'])==['a','b','c','d'])
    # A ist ohne Internet und ändert Desk 2; B ändert danach den Main Desk
    offline.add('A'); start(a,B+'?win=d2')
    plus(a); ta=tabs(ws(a),'d2'); ck('A hat Desk 2 geändert',ta==3,ta)
    plus(b); b.wait_for_timeout(6500); ck('B hat gesendet',tabs(gist['f']['workspace'],'')==3)
    offline.discard('A'); start(a); a.wait_for_timeout(7000)
    w=ws(a); ck('A: beide Änderungen da',(tabs(w,''),tabs(w,'d2'))==(3,3),(tabs(w,''),tabs(w,'d2')))
    b.reload(); b.wait_for_selector('.toolbar .tb-gear'); b.wait_for_timeout(5000); w=ws(b); ck('B: beide Änderungen da',(tabs(w,''),tabs(w,'d2'))==(3,3),(tabs(w,''),tabs(w,'d2')))
    ck('kein überflüssiges Layout','deskLayouts' not in w,list((w.get('deskLayouts') or {}).keys()))
    # Nur starten ist keine Änderung, auch nicht auf dem kleinen Bildschirm (dort liegen Portale im Stack)
    z0=lambda p: (ws(p).get('sync') or {}).get('t',{}).get('desks'); vor=z0(b)
    for size in ({'width':390,'height':844},{'width':1440,'height':900}):
        b.set_viewport_size(size); b.reload(); b.wait_for_selector('.area'); b.wait_for_timeout(3000); ck(f"Start mit {size['width']} px ändert keine Zeit",z0(b)==vor,(vor,z0(b)) if z0(b)!=vor else '')
    # Beide ändern den Main Desk: A legt ein Portal an, B danach einen Tab
    offline.add('A'); a.reload(); a.wait_for_selector('.toolbar .tb-gear'); a.wait_for_timeout(1500)
    a.goto(B+'leer'); a.evaluate("""k=>{const r=JSON.parse(localStorage.getItem(k)),n=Date.now();r.panels.push({id:'neuA',name:'Nur auf A',tabs:[{id:'na',url:'https://neu.example/'}],activeTab:'na'});
      r.sync={...r.sync,t:{...r.sync?.t,desks:{...r.sync?.t?.desks,'':{_:n}},deskOf:{...r.sync?.t?.deskOf,neuA:{_:n}}}};localStorage.setItem(k,JSON.stringify(r));const m=JSON.parse(localStorage.getItem('esource.sync.v1')||'{}');localStorage.setItem('esource.sync.v1',JSON.stringify({...m,changedAt:n}))}""",K)
    plus(b); b.wait_for_timeout(6500); offline.discard('A'); a.goto(B); a.wait_for_selector('.toolbar .tb-gear')
    seen=''
    for _ in range(80):
        t=a.evaluate("document.body.innerText")
        if 'liegt in den Layouts' in t: seen=re.search(r'[^\n]*liegt in den Layouts',t).group(0); a.screenshot(path=OUT+'a488_meldung.png'); break
        a.wait_for_timeout(100)
    a.wait_for_timeout(3000); w=ws(a); L=[l['name'] for l in (w.get('deskLayouts',{}).get('') or {'list':[]})['list']]
    ck('frühere Fassung liegt als Layout im Main Desk',len(L)==2 and any(' vom ' in x for x in L),L); ck('Meldung nennt den Desk','Main Desk' in seen,seen)
    ck('B gilt im Main Desk',tabs(w,'')==4 and not any(x['id']=='neuA' for x in w['panels']),tabs(w,''))
    # Neue Fassung: ein Desk lädt neu, alle anderen folgen
    z=a.context.new_page(); start(z,B+'?win=d2'); y=a.context.new_page(); start(y,B+'?win=d3')
    for p in (a,z,y): p.evaluate("window.__alt=1")
    a.reload(); a.wait_for_selector('.toolbar .tb-gear'); a.wait_for_timeout(1500); ck('gleiche Fassung: die anderen laden nicht neu',z.evaluate("window.__alt")==1)
    a.evaluate("window.__alt=1"); neu['an']=True; n0=len(ws(z)['panels']); z.reload(); z.wait_for_selector('.toolbar .tb-gear'); a.wait_for_timeout(5000)
    ck('neue Fassung: die anderen laden mit neu',[p.evaluate("window.__alt??0") for p in (a,y)]==[0,0]); a.evaluate("window.__zwei=1"); a.wait_for_timeout(3000); ck('danach Ruhe, keine Schleife',a.evaluate("window.__zwei")==1); ck('Stand unverändert',len(ws(z)['panels'])==n0)
    neu['an']=False; a.evaluate("window.__alt=1"); z.reload(); a.wait_for_timeout(3000); ck('ältere Fassung zieht niemanden zurück',a.evaluate("window.__alt")==1)
    ck('keine Fehler auf der Seite',not err,err[:3])
print('Fehler:',bad)
