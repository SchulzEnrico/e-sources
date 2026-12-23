"""A482 (F-285): Gast-Modus im echten Browser. GitHub ist nachgestellt, der Besitzer hat eigene Daten und ein offenes E-Sources.
Aufruf in web/: npx vite build && python3 scripts/gast_pruefen.py <Ordner für Bilder>"""
import json,sys,time,http.server,threading,os,functools
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]
        if q.startswith('/e-sources/es-zen/'): return OUT+'zen.html'
        return DIST+(q[len('/e-sources'):] if q.startswith('/e-sources') else q) if not q.endswith('/') else DIST+'/index.html'
    def log_message(s,*a): pass
open(OUT+'zen.html','w').write('<title>zen</title><p id=q></p><script>q.textContent=location.search+"|"+(localStorage.getItem("esource.workspace.v8")||"").length</script>')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
bad=0
def ck(n,ok,more=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'→ '+str(more) if more!='' else '')
KEY='ghp_'+'x'*36
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--lang=de-DE']); c=br.new_context(locale='de-DE',viewport={'width':1440,'height':900},accept_downloads=True,permissions=['clipboard-read','clipboard-write'])
    # Besitzer: normales E-Sources mit eigener Notiz
    own=c.new_page(); own.goto(B); own.wait_for_selector('.toolbar .tb-gear'); own.wait_for_timeout(1500)
    own.evaluate("""()=>{const k='esource.workspace.v8';const r=JSON.parse(localStorage.getItem(k));r.notes=[...(r.notes||[]),{id:'own1',kind:'note',text:'GEHEIM BESITZER',created:1,updated:1}];localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off')}""")
    own.reload(); own.wait_for_selector('.toolbar .tb-gear'); own.wait_for_timeout(1500)
    base=json.loads(own.evaluate("localStorage.getItem('esource.workspace.v8')"))
    # Stand des Gasts im nachgestellten Gist
    ws=json.loads(json.dumps(base)); ws['notes']=[{'id':'g1','kind':'note','text':'MEINE GASTNOTIZ','created':1,'updated':1}]; ws['windows']=[{'id':'zwei','name':'Desk 2'}]
    gist={'saved':'2026-12-23T08:00:00.000Z','ws':ws,'pushes':[],'down':False}
    def api(route):
        rq=route.request; u=rq.url
        h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*','x-oauth-scopes':'gist'}
        if rq.method=='OPTIONS': return route.fulfill(status=204,headers=h)
        if gist['down']: return route.abort()
        if rq.headers.get('authorization')!='Bearer '+KEY: return route.fulfill(status=401,headers=h,body='{}')
        J=lambda o: route.fulfill(status=200,headers=h,content_type='application/json',body=json.dumps(o))
        N='e-sources-arbeitsflaeche.json'
        if u.endswith('/user'): return J({'login':'SchulzEnrico'})
        if '/gists?' in u: return J([{'id':'abc','description':'E-Sources Abgleich','files':{N:{}}}])
        if rq.method=='PATCH':
            f=json.loads(json.loads(rq.post_data)['files'][N]['content']); gist['pushes'].append(f); gist['ws']=f['workspace']; gist['saved']=f['savedAt']; return J({'id':'abc'})
        return J({'files':{N:{'content':json.dumps({'format':'e-sources-arbeitsflaeche','version':19,'savedAt':gist['saved'],'device':'Mac','workspace':gist['ws']})}}})
    c.route('https://api.github.com/**',api)
    c.route(lambda u: not u.startswith('http://127.0.0.1') and 'api.github.com' not in u, lambda r: r.fulfill(content_type='text/html',body='<title>zen</title>'+r.request.url) if 'es-zen' in r.request.url else r.abort())
    snap="""async()=>JSON.stringify([Object.entries(localStorage).sort(),Object.entries(sessionStorage).length,(await indexedDB.databases()).map(d=>d.name).sort(),(await caches.keys())])"""
    before=own.evaluate(snap)
    g=c.new_page(); err=[]; g.on('pageerror',lambda e: err.append(str(e)))
    g.goto(B+'?gast'); g.wait_for_selector('#guest-key'); g.wait_for_timeout(400)
    ck('Anmeldung zeigt nichts vom Besitzer','GEHEIM' not in g.content()); g.screenshot(path=OUT+'1.png')
    ck('Feld hat den Fokus',g.evaluate("document.activeElement.id")=='guest-key')
    g.keyboard.press('Enter'); g.wait_for_timeout(200); ck('leerer Schlüssel: Hinweis',g.inner_text('#guest-msg')!='',g.inner_text('#guest-msg'))
    g.fill('#guest-key','ghp_falsch'); g.keyboard.press('Enter'); g.wait_for_timeout(600); ck('falscher Schlüssel: Hinweis','kennt diesen' in g.inner_text('#guest-msg'))
    g.fill('#guest-key',KEY); g.keyboard.press('Enter'); g.wait_for_selector('.toolbar .tb-gear'); g.wait_for_timeout(2500)
    ck('Gast-Leiste da',g.is_visible('.guestbar'),g.inner_text('.guestbar').replace('\n',' | ')); g.screenshot(path=OUT+'2.png')
    ck('eigener Stand geladen','MEINE GASTNOTIZ' in g.evaluate("localStorage.getItem('esource.workspace.v8')"))
    ck('keine Datenbank, kein Kanal',g.evaluate("typeof indexedDB+typeof BroadcastChannel+typeof Notification")=='undefined'*3)
    # Besitzer ändert nebenbei: storage-Ereignis mit seinem Stand
    own.evaluate("""()=>{const k='esource.workspace.v8';const r=JSON.parse(localStorage.getItem(k));r.nextNumber=(r.nextNumber||1)+1;localStorage.setItem(k,JSON.stringify(r))}"""); g.wait_for_timeout(700)
    ck('Änderung des Besitzers kommt nicht an','GEHEIM' not in g.evaluate("localStorage.getItem('esource.workspace.v8')"))
    before=own.evaluate(snap)
    # Menü
    g.click('.tb-gear'); g.wait_for_timeout(400); g.get_by_role('menuitem',name='Daten & Geräte').first.click(); g.wait_for_timeout(400)
    items=[x.strip().split('\n')[0] for x in g.locator('[role=menuitem]:visible').all_inner_texts()]; ck('Menü ohne Dateien',not any('Datei' in x or 'sichern' in x for x in items),items); g.screenshot(path=OUT+'3.png')
    g.get_by_role('menuitem',name='Abgleich zwischen').click(); g.wait_for_timeout(500); t=g.inner_text('dialog.sync'); ck('Abgleich ohne Trennen','Trennen' not in t and 'Frühere Fassungen' not in t.replace('frühere Fassungen','')); g.screenshot(path=OUT+'4.png'); g.keyboard.press('Escape'); g.wait_for_timeout(300)
    # ES-zen als Gast
    g.click('.tb-zen'); g.wait_for_timeout(400); g.get_by_role('menuitem',name='Schwebendes').first.click(); g.wait_for_timeout(900); z=[f for f in g.frames if 'es-zen' in f.url]; ck('ES-zen öffnet als Gast',bool(z) and 'gast' in z[0].url,[f.url for f in z]); g.screenshot(path=OUT+'3b.png'); g.reload if 0 else None
    # Download
    dl=[]; g.on('download',lambda d: dl.append(d.suggested_filename))
    mk="()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['x']));a.download='bericht.csv';a.click()}"
    g.evaluate(mk); g.wait_for_selector('.guest__file'); g.screenshot(path=OUT+'5.png'); g.keyboard.press('Escape'); g.wait_for_timeout(500); ck('Datei erst nach Rückfrage',dl==[],dl)
    g.evaluate(mk); g.wait_for_selector('.guest__file'); g.click('.guest__file .sync__btns button:nth-child(2)'); g.wait_for_timeout(800); ck('nach Zustimmung genau eine Datei',dl==['bericht.csv'],dl)
    # zweiter Desk
    n=len(c.pages); g.evaluate("document.querySelector('.tb-gear')&&1")
    # Änderung → Gist
    np=len(gist['pushes']); g.evaluate("()=>document.activeElement.blur()"); g.click('.tb-user, .toolbar .brand button',timeout=2000); g.wait_for_timeout(600); g.screenshot(path=OUT+'6.png')
    inp=g.locator('dialog[open] input[type=text], dialog[open] input:not([type])').first; inp.fill('Gast Test'); g.keyboard.press('Tab'); g.wait_for_timeout(300); g.keyboard.press('Escape'); g.wait_for_timeout(7500)
    ck('Änderung ging in den Abgleich',len(gist['pushes'])>np,[p['device'] for p in gist['pushes']]); 
    ck('nichts vom Besitzer im Abgleich',all('GEHEIM' not in json.dumps(p) for p in gist['pushes']))
    # ohne Netz abmelden
    gist['down']=True
    g.click('.toolbar .brand button'); g.wait_for_timeout(500); inp=g.locator('dialog[open] input[type=text], dialog[open] input:not([type])').first; inp.fill('Gast Zwei'); g.keyboard.press('Tab'); g.wait_for_timeout(200); g.keyboard.press('Escape'); g.wait_for_timeout(500)
    g.click('.guestbar__out'); g.wait_for_selector('.guestbar--ask',timeout=20000); g.wait_for_timeout(300); ck('ohne Verbindung Rückfrage',True,g.inner_text('.guestbar').replace('\n',' | ')); g.screenshot(path=OUT+'7.png')
    gist['down']=False; g.get_by_role('button',name='Noch einmal senden').click(); g.wait_for_url('**?abgemeldet',timeout=20000); g.wait_for_timeout(500)
    ck('letzte Änderung noch gesendet','Gast Zwei' in json.dumps(gist['ws'])); g.screenshot(path=OUT+'8.png')
    ck('Zwischenablage leer',g.evaluate("navigator.clipboard.readText()")=='')
    after=own.evaluate(snap); ck('Speicher des Rechners unverändert',before==after)
    ck('Schlüssel nirgends auf dem Rechner',KEY not in after and 'GASTNOTIZ' not in after)
    g.go_back(); g.wait_for_timeout(1000); ck('Zurück zeigt nichts','GASTNOTIZ' not in g.content(),g.url)
    ck('keine Fehler',not err,err[:3])
    # Zeit abgelaufen
    g2=c.new_page(); g2.clock.install(); g2.goto(B+'?gast'); g2.fill('#guest-key',KEY); g2.keyboard.press('Enter'); 
    for _ in range(20): g2.clock.run_for(500); g2.wait_for_timeout(50)
    g2.wait_for_selector('.guestbar'); g2.clock.run_for(14*60000+5000); g2.wait_for_timeout(300); ck('Hinweis eine Minute vorher',g2.is_visible('.guestbar--ask'),g2.inner_text('.guestbar').replace('\n',' | ')); g2.screenshot(path=OUT+'9.png')
    for _ in range(80):
        if 'abgemeldet' in g2.url: break
        g2.clock.run_for(1000); g2.wait_for_timeout(60)
    ck('danach von selbst abgemeldet','abgemeldet' in g2.url,g2.url)
    # A483: Logo da, und E-Sources startet auch auf Englisch (in A482 blieb die Seite dort leer)
    LOGO="[...document.images].every(i=>i.complete&&i.naturalWidth>0)&&document.images.length>0"
    g3=c.new_page(); e3=[]; g3.on('pageerror',lambda e: e3.append(str(e)))
    g3.goto(B+'?gast'); g3.wait_for_selector('#guest-key'); g3.wait_for_timeout(500); ck('Logo der Anmeldung lädt',g3.evaluate(LOGO))
    g3.goto(B+'?gast&lang=en'); g3.wait_for_timeout(1500); ck('Gast-Anmeldung auf Englisch',g3.locator('#guest-key').count()==1 and 'Schlüssel' not in g3.inner_text('body'),g3.inner_text('body')[:60].replace('\n',' | ')); g3.screenshot(path=OUT+'10.png')
    g3.goto(B+'?lang=en'); g3.wait_for_timeout(2500); ck('E-Sources startet auf Englisch',g3.locator('.toolbar .tb-gear').count()==1); g3.screenshot(path=OUT+'11.png')
    ck('keine Fehler auf Englisch',not e3,e3[:2])
print('Fehler:',bad)
