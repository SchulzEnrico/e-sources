"""A521 (F-278): erstes Verbinden eines neuen Geräts und Rettung nach dem Vorfall vom 25.12. (nachgestelltes Gist mit Verlauf).
Aufruf in web/: npx vite build && python3 scripts/erstes_verbinden_pruefen.py <Ordner für Bilder>"""
import json,re,sys,http.server,threading,os
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; KEY='ghp_'+'x'*36; N='e-sources-arbeitsflaeche.json'; K='esource.workspace.v8'; bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
stand=[]  # alle Fassungen, neueste hinten
def api(route):
    rq=route.request; u=rq.url; h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*','x-oauth-scopes':'gist'}
    if rq.method=='OPTIONS': return route.fulfill(status=204,headers=h)
    J=lambda o: route.fulfill(status=200,headers=h,content_type='application/json',body=json.dumps(o)); F=lambda f:{'id':'abc','files':{N:{'content':json.dumps(f)}}}
    if u.endswith('/user'): return J({'login':'x'})
    if rq.method in('PATCH','POST'): stand.append(json.loads(json.loads(rq.post_data)['files'][N]['content'])); return J({'id':'abc'})
    if '/gists?' in u: return J([{'id':'abc','description':'E-Sources Abgleich','files':{N:{}}}] if stand else [])
    if '/commits' in u: return J([{'version':f'v{i}','committed_at':s['savedAt']} for i,s in reversed(list(enumerate(stand)))])
    m=re.search(r'/abc/v(\d+)$',u)
    return J(F(stand[int(m[1])] if m else stand[-1]))
WIN='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
MAC='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
SETZ="""([k,ids])=>{const r=JSON.parse(localStorage.getItem(k));r.panels=ids.map(id=>({id,name:id,tabs:[{id:'t'+id,url:'https://'+id+'.example/'}],activeTab:'t'+id}));r.windows=[];r.layouts={};r.preferred={};r.profile={name:'T',greet:false};delete r.deskLayouts;const now=Date.now();r.sync={t:{desks:{'':{_:now}}}};localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.sync.v1',JSON.stringify({changedAt:now,syncedAt:0}))}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def geraet(ua,loc='de-DE'):
        c=br.new_context(locale=loc,user_agent=ua,viewport={'width':1440,'height':900}); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('https://api.github.com/**',api); return c.new_page()
    def warte(p,ms=1500): p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(ms)
    ws=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')")); auf=lambda w: sorted(x['id'] for x in w['panels'])
    def neu(ua,ids,loc='de-DE'):
        p=geraet(ua,loc); p.goto(B); warte(p); p.context.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K,ids]); p.goto(B); warte(p); return p
    def abgleich(p,de=True):
        p.keyboard.press('Escape'); p.locator('.toolbar .tb-gear').click(); p.wait_for_timeout(400)
        x=p.get_by_role('menuitem',name=re.compile('Abgleich zwischen|Sync between'))
        if not x.count() or not x.first.is_visible(): p.get_by_role('menuitem',name=re.compile('Daten & Geräte|Data & devices')).first.click(); p.wait_for_timeout(400)
        x.first.click(); p.wait_for_selector('dialog[open]'); p.wait_for_timeout(300)
    def verbinde(p,bild=''):
        abgleich(p); d=p.locator('dialog[open]'); t=d.inner_text(); link=d.locator('a[href*="tokens/new"]').get_attribute('href')
        if bild: p.screenshot(path=OUT+bild)
        d.locator('.sync__form input').fill(KEY); d.locator('.sync__form button[type=submit]').click(); p.wait_for_timeout(3500); return t,link
    a=neu(MAC,['mac1','mac2','mac3']); verbinde(a); ck('Mac hat gesendet',auf(stand[-1]['workspace'])==['mac1','mac2','mac3'],[auf(s['workspace']) for s in stand])
    # neuer Rechner, eine Sekunde später eingerichtet
    w=neu(WIN,['win1']); t,link=verbinde(w,'verbinden.png')
    ck('Schlüsselname nennt Windows','„E-Sources Abgleich Windows“' in t and link.endswith('E-Sources%20Abgleich%20Windows'),link); ck('Hinweis auf vergebenen Namen','Note has already been taken' in t)
    ck('Windows: Desk vom Mac gilt',auf(ws(w))==['mac1','mac2','mac3'],auf(ws(w))); ck('Abgleich ebenso',auf(stand[-1]['workspace'])==['mac1','mac2','mac3'],auf(stand[-1]['workspace']))
    l=[x for x in ws(w).get('deskLayouts',{}).get('',{}).get('list',[]) if x.get('saved')]; ck('Eigenes Portal als Layout',len(l)==1 and [p['id'] for p in l[0]['saved']['panels']]==['win1'] and 'Windows' in l[0]['name'],l)
    w.reload(); warte(w,4000); ck('Windows: bleibt nach Neustart',auf(ws(w))==['mac1','mac2','mac3'])
    a.reload(); warte(a,4500); ck('Mac: unverändert',auf(ws(a))==['mac1','mac2','mac3'],auf(ws(a)))
    # Rettung: der falsche Stand ist überall gespeichert, am Mac wird die frühere Fassung geholt, danach startet Windows
    w.goto(B+'leer'); w.evaluate(SETZ,[K,['falsch']]); falsch=dict(stand[-1],workspace=ws(w),savedAt=w.evaluate('new Date().toISOString()')); stand.append(falsch)
    w.evaluate("([s,x])=>{const c=JSON.parse(localStorage.getItem('esource.gist.v1'));localStorage.setItem('esource.gist.v1',JSON.stringify({...c,seen:s,syncedAt:x}))}",[falsch['savedAt'],1])  # 1: der Rechner hält eigene Änderungen für neu
    a.goto(B+'leer'); a.evaluate("([k,v])=>localStorage.setItem(k,v)",[K,json.dumps(falsch['workspace'])]); a.evaluate("([s,x])=>{const c=JSON.parse(localStorage.getItem('esource.gist.v1'));localStorage.setItem('esource.gist.v1',JSON.stringify({...c,seen:s,syncedAt:Date.now()+x}))}",[falsch['savedAt'],0]); a.goto(B); warte(a,3500); ck('Vorfall nachgestellt',auf(ws(a))==['falsch'],auf(ws(a)))
    abgleich(a); d=a.locator('dialog[open]'); d.get_by_role('button',name=re.compile('Frühere Fassungen')).click(); a.wait_for_timeout(900); a.screenshot(path=OUT+'fassungen.png')
    gut=next(i for i,x in enumerate(reversed(stand)) if auf(x['workspace'])==['mac1','mac2','mac3']); d.locator('.sync__versions li').nth(gut).locator('button').first.click(); a.wait_for_timeout(1200)
    d.get_by_role('button',name='Laden',exact=True).click(); a.wait_for_timeout(3000)
    ck('Mac: frühere Fassung zurück',auf(ws(a))==['mac1','mac2','mac3'],auf(ws(a))); ck('und gesendet',auf(stand[-1]['workspace'])==['mac1','mac2','mac3'])
    w.goto(B); warte(w,5000); ck('Windows startet danach mit dem Stand vom Mac',auf(ws(w))==['mac1','mac2','mac3'],auf(ws(w))); ck('und verdrängt ihn nicht wieder',auf(stand[-1]['workspace'])==['mac1','mac2','mac3'],auf(stand[-1]['workspace']))
    ck('keine Fehler auf der Seite',not err,err); br.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
