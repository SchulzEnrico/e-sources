"""A521, A522 (F-278): neues Gerät verbinden, eigene Desks je Gerät, fremden Desk zeigen und kopieren, frühere Fassung (nachgestelltes Gist mit Verlauf).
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
    # A522: Jedes Gerät behält seinen Desk
    alle=lambda w:{w.get('deskOwner'):auf(w),**{k:sorted(x['id'] for x in v['f']['panels']) for k,v in w.get('deskSets',{}).items()}}; ich=lambda p:p.evaluate("localStorage.getItem('esource.device.id')")
    M3=['mac1','mac2','mac3']; g=lambda: alle(stand[-1]['workspace']); tag=lambda p:p.locator('.devtag__name').inner_text()
    a=neu(MAC,M3); verbinde(a); A=ich(a); ck('Mac hat gesendet',g()=={A:M3},g()); ck('Gerätename im Kopf',tag(a)=='Mac',tag(a))
    w=neu(WIN,['win1']); t,link=verbinde(w,'verbinden.png'); W=ich(w)
    ck('Schlüsselname nennt Windows','„E-Sources Abgleich Windows“' in t and link.endswith('E-Sources%20Abgleich%20Windows'),link); ck('Hinweis auf vergebenen Namen','Note has already been taken' in t)
    ck('Windows behält seinen Desk',auf(ws(w))==['win1'],auf(ws(w))); ck('Abgleich trägt beide',g()=={A:M3,W:['win1']},g()); ck('kein Layout vom Mac',not ws(w).get('deskLayouts'),ws(w).get('deskLayouts'))
    a.reload(); warte(a,4500); ck('Mac unverändert, kennt Windows',alle(ws(a))=={A:M3,W:['win1']},alle(ws(a)))
    # Desk vom Mac unter Windows zeigen: erst wählen, dann „Zeigen“
    def waehle(p,knopf,bild=''):
        p.keyboard.press('Escape'); p.locator('.devtag__name').click(); p.wait_for_selector('.devpop'); p.wait_for_timeout(500)
        if bild: p.screenshot(path=OUT+bild)
        p.locator('.devpop').get_by_role('button',name=knopf,exact=True).click(); p.wait_for_timeout(1500)
    waehle(w,'Zeigen','desk_von.png'); ck('Windows zeigt den Desk vom Mac',auf(ws(w))==M3,auf(ws(w))); ck('im Kopf steht es',tag(w)=='Desk von Mac' and w.locator('.toolbar--away').count()==1,tag(w)); w.screenshot(path=OUT+'fremder_desk.png')
    ck('Umschalten zählt nicht als Änderung am Desk',alle(ws(w))=={A:M3,W:['win1']},alle(ws(w)))
    w.evaluate("document.querySelector('.area .tabs__add').click()"); w.wait_for_timeout(8000); n=lambda x:sum(len(p['tabs']) for p in x['panels']); ck('Änderung im fremden Desk gesendet',stand[-1]['workspace']['deskOwner']==A and n(stand[-1]['workspace'])==4,n(stand[-1]['workspace']))
    a.reload(); warte(a,4500); ck('und am Mac angekommen',n(ws(a))==4 and auf(ws(a))==M3,n(ws(a)))
    w.reload(); warte(w,3000); ck('Neustart: wieder der eigene Desk',auf(ws(w))==['win1'] and tag(w)=='Windows-PC',(auf(ws(w)),tag(w)))
    waehle(w,'Als Kopie hierher'); l=[x for x in ws(w).get('deskLayouts',{}).get('',{}).get('list',[]) if x.get('saved')]; ck('Kopie liegt als Layout da',len(l)==1 and len(l[0]['saved']['panels'])==3 and l[0]['name'].startswith('Main Desk von Mac'),l)
    ck('eigener Desk bleibt vorn',auf(ws(w))==['win1'])
    # Name ändern
    w.locator('.devtag__name').click(); w.locator('.devpop form input').fill('Büro'); w.locator('.devpop form button').click(); w.wait_for_timeout(8000); ck('neuer Name',tag(w)=='Büro',tag(w)); a.reload(); warte(a,4500); ck('auch am Mac bekannt',ws(a)['devices'][W]['name']=='Büro')
    # Frühere Fassung: nur die eigenen Desks
    a.goto(B+'leer'); a.evaluate("k=>{const r=JSON.parse(localStorage.getItem(k)),n=Date.now();r.panels=r.panels.slice(0,1);r.sync={...r.sync,t:{...r.sync?.t,desks:{'':{_:n}}},gone:{...r.sync?.gone,deskOf:{mac2:n,mac3:n}}};localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.sync.v1',JSON.stringify({changedAt:n,syncedAt:0}))}",K); a.goto(B); warte(a,5000); ck('Mac hat zwei Portale geschlossen',auf(ws(a))==['mac1'],auf(ws(a)))
    abgleich(a); d=a.locator('dialog[open]'); a.screenshot(path=OUT+'geraete.png'); d.get_by_role('button',name=re.compile('Frühere Fassungen')).click(); a.wait_for_timeout(900)
    gut=next(i for i,x in enumerate(reversed(stand)) if x['workspace'].get('deskOwner')==A and auf(x['workspace'])==M3); d.locator('.sync__versions li').nth(gut).locator('button').first.click(); a.wait_for_timeout(1200); d.get_by_role('button',name='Laden',exact=True).click(); a.wait_for_timeout(3000)
    ck('Mac: frühere Fassung zurück',auf(ws(a))==M3,auf(ws(a))); ck('Windows bleibt dabei, wie es ist',alle(ws(a)).get(W)==['win1'],alle(ws(a)))
    w.reload(); warte(w,5000); ck('und behält seinen Desk',auf(ws(w))==['win1'],auf(ws(w)))
    # G6: frisches Gerät, nichts angelegt
    f=geraet(WIN); f.goto(B); warte(f); f.evaluate("localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.sync.v1',JSON.stringify({changedAt:0,syncedAt:0}))"); f.reload(); warte(f); f.evaluate("localStorage.setItem('esource.sync.v1',JSON.stringify({changedAt:0,syncedAt:0}))")
    verbinde(f); f.keyboard.press('Escape'); f.wait_for_timeout(500); f.screenshot(path=OUT+'neu_leer.png'); ck('neues Gerät: Desk leer, Angebot da',not any(t.get('url') for p in ws(f)['panels'] for t in p['tabs']) and f.locator('.devhint').count()==1,[t.get('url') for p in ws(f)['panels'] for t in p['tabs']])
    if f.locator('.devhint').count(): f.locator('.devhint').get_by_role('button',name=re.compile('Mac')).click(); f.wait_for_timeout(1500); ck('Kopie liegt sofort auf dem Desk',len(ws(f)['panels'])==3 and ws(f)['deskOwner']==ich(f),auf(ws(f)))
    ck('keine Fehler auf der Seite',not err,err); br.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
