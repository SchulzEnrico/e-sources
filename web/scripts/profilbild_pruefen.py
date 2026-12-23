"""A483: Profilbild im Abgleich mit zwei Geräten. GitHub ist nachgestellt.
Aufruf in web/: npx vite build && python3 scripts/profilbild_pruefen.py <Ordner für Bilder>"""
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
    bild=lambda p: p.locator('.tb-me .has-photo img').count()==1
    def verbinde(p,seen='',synced=0):
        p.evaluate("([t,s,y])=>localStorage.setItem('esource.gist.v1',JSON.stringify({token:t,gistId:'abc',seen:s,syncedAt:y}))",[KEY,seen,synced]); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(3500)
    a=geraet(); b=geraet()
    def name(p,n):
        p.click('.tb-me'); p.wait_for_selector('.profile input[type=text]'); p.fill('.profile__name input',n); p.wait_for_timeout(200)
    fertig=lambda p: (p.click('.dialog-foot__done'),p.wait_for_timeout(400))
    # Gerät A: Name und Bild über den Dialog, wie Enrico es macht
    name(a,'Enrico'); a.set_input_files('.profile input[type=file]',WEB+'/public/icon-512.png'); a.wait_for_timeout(800); a.screenshot(path=OUT+'p1.png'); fertig(a)
    ck('A: Bild steht oben neben dem Logo',bild(a)); a.screenshot(path=OUT+'p2.png',clip={'x':0,'y':0,'width':500,'height':60})
    ck('A: Zeit der Änderung am Bild gemerkt',bool(ws(a)['sync']['t']['profile']['ich'].get('photo')))
    a.reload(); a.wait_for_selector('.tb-me'); a.wait_for_timeout(800); ck('A: nach dem Neuladen noch da',bild(a))
    a2=a.context.new_page(); a2.goto(B+'?win=zwei'); a2.wait_for_timeout(1500); ck('A: auch in Desk 2',bild(a2)); a2.close()
    verbinde(a); ck('A hat gesendet',bool(gist['f'] and gist['f']['workspace'].get('profile',{}).get('photo')))
    # Gerät B: ohne Bild, ändert später etwas anderes – bis A482 war das Bild danach überall weg
    name(b,'Enrico'); fertig(b); b.wait_for_timeout(300)
    verbinde(b); ck('B: Bild kommt an, obwohl B zuletzt geändert hat',bild(b),b.evaluate("document.querySelector('.tb-me').innerHTML")[:60])
    a.reload(); a.wait_for_selector('.tb-me'); a.wait_for_timeout(3500); ck('A: Bild noch da',bild(a))
    ck('im Abgleich steht das Bild',bool(gist['f']['workspace']['profile'].get('photo')))
    # Entfernen gilt überall
    b.click('.tb-me'); b.get_by_role('button',name='Bild entfernen').click(); fertig(b); b.wait_for_timeout(7000)
    a.reload(); a.wait_for_selector('.tb-me'); a.wait_for_timeout(3500); ck('auf B entfernt, auf A auch weg',not bild(a) and not bild(b))
print('Fehler:',bad)
