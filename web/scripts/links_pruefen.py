"""A508 (F-108): Links aus Portal A öffnen sich in Portal B – Menü per Tastatur, Quelle und Link einer Notiz, Link mit neuem Fenster,
schon offene Seite, volle Tab-Leiste, „Solo“, Neuladen, Lösen.
Aufruf in web/: npx vite build && python3 scripts/links_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading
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
SEED="""(full)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k)),now=Date.now();
 const t=(i,u)=>({id:i,...(u?{url:u,history:[u],pos:0}:{})});
 r.panels=[{id:'a',name:'Liste',tabs:[{id:'a0',note:'n1'}],activeTab:'a0'},{id:'b',name:'Inhalt',tabs:full?Array.from({length:9},(_,i)=>t('b'+i,'https://voll'+i+'.example/')):[t('b0')],activeTab:'b0'}];
 r.notes=[{id:'n1',title:'Links der Woche',text:'Siehe [Zweite Seite](https://zwei.example/) dazu.',created:now,updated:now,sources:[{id:'s1',url:'https://eins.example/',title:'Erste Seite'}]}];
 r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.pads=[];r.padDesks={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
def urls(p,i):
    p.wait_for_timeout(900); return [t.get('url') for t in next(x for x in p.evaluate(WS)['panels'] if x['id']==i)['tabs']]
def front(p,i):
    x=next(x for x in p.evaluate(WS)['panels'] if x['id']==i); return next(t.get('url') for t in x['tabs'] if t['id']==x['activeTab'])
A='main section[data-panel-id="a"]'; Z='main section[data-panel-id="b"]'
def options(p,at=A):
    k=p.locator(at+' .ovf__knob')
    if not p.locator(at+' .win__options button').first.is_visible() and k.count(): k.first.click(); p.wait_for_timeout(400)
    p.locator(at+' .win__options button').first.click(); p.wait_for_timeout(350)
def link_page(p,w,at=A):
    options(p,at); p.get_by_role('menuitem',name=w).click(); p.wait_for_timeout(300)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'])
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('dunkel',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'; W=('Links öffnen in' if de else 'Open links in')
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; pops=[]; p.on('pageerror',lambda e:err.append(str(e))); c.on('page',lambda x:pops.append(x))
        def start(full=False):
            p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700); p.evaluate(SEED,full); p.reload(); p.wait_for_selector(A); p.wait_for_timeout(1300)
        start()
        link_page(p,W); p.screenshot(path=f'{OUT}links_{name}_menue.png')
        ck(f'{name}: „In diesem Portal“ ist gewählt',p.get_by_role('menuitemcheckbox').first.get_attribute('aria-checked')=='true')
        t=p.get_by_role('menuitemcheckbox',name='Inhalt'); t.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300)
        ck(f'{name}: Häkchen wandert, Menü bleibt offen',t.get_attribute('aria-checked')=='true')
        p.screenshot(path=f'{OUT}links_{name}_gewaehlt.png'); p.keyboard.press('Escape'); p.wait_for_timeout(200); p.keyboard.press('Escape'); p.wait_for_timeout(300)
        p.locator(A).get_by_text('Erste Seite').first.click()
        ck(f'{name}: Quelle der Notiz geht nach „Inhalt“',urls(p,'b')==['https://eins.example/'] and urls(p,'a')==[None],(urls(p,'a'),urls(p,'b')))
        p.screenshot(path=f'{OUT}links_{name}_offen.png')
        lk=p.locator(A+' a[href="https://zwei.example/"]').first
        lk.click(); ck(f'{name}: einfacher Klick im Notiztext öffnet nichts',len(urls(p,'b'))==1)
        lk.click(modifiers=['Control']); ck(f'{name}: Strg-Klick im Notiztext geht nach „Inhalt“, kein Fenster',urls(p,'b')==['https://eins.example/','https://zwei.example/'] and not pops,(urls(p,'b'),pops))
        p.evaluate("""(s)=>{const a=Object.assign(document.createElement('a'),{href:'https://drei.example/',target:'_blank',textContent:'Drei',id:'probe'});a.style.cssText='position:absolute;left:40px;bottom:40px;z-index:9';document.querySelector(s+' .win__body, '+s).append(a)}""",A)
        p.locator('#probe').click(); ck(f'{name}: Link mit neuem Fenster geht nach „Inhalt“',urls(p,'b')[-1]=='https://drei.example/' and not pops,(urls(p,'b'),pops))
        ck(f'{name}: aktiv bleibt „Liste“',p.evaluate("()=>document.querySelector('main section.win--active')?.dataset.panelId")=='a',p.evaluate("()=>document.querySelector('main section.win--active')?.className"))
        p.reload(); p.wait_for_selector(A); p.wait_for_timeout(1200)
        p.locator(A).get_by_text('Erste Seite').first.click()
        ck(f'{name}: nach dem Neuladen, schon offene Seite kommt nach vorn',len(urls(p,'b'))==3 and front(p,'b')=='https://eins.example/',(urls(p,'b'),front(p,'b')))
        # Solo: das Ziel kommt nach vorn
        options(p); p.get_by_role('menuitem',name='maximieren' if de else 'Maximi',exact=False).first.click(); p.wait_for_timeout(500)
        p.locator(A+' a[href="https://zwei.example/"]').first.click(modifiers=['Control']); p.wait_for_timeout(500)
        ck(f'{name}: „Solo“ zeigt das Ziel',p.locator(Z).is_visible() and not p.locator(A).is_visible()); p.keyboard.press('Escape'); p.wait_for_timeout(400)
        # lösen
        link_page(p,W); p.get_by_role('menuitemcheckbox').first.click(); p.keyboard.press('Escape'); p.wait_for_timeout(300); p.keyboard.press('Escape'); p.wait_for_timeout(700)
        ck(f'{name}: gelöst',not any('linkTo' in x for x in p.evaluate(WS)['panels']))
        # voll
        start(True); link_page(p,W); p.get_by_role('menuitemcheckbox',name='Inhalt').click(); p.keyboard.press('Escape'); p.wait_for_timeout(200); p.keyboard.press('Escape'); p.wait_for_timeout(300)
        p.locator(A).get_by_text('Erste Seite').first.click(); p.wait_for_timeout(400)
        ck(f'{name}: voll – Hinweis am eigenen Portal',p.locator(A+' .win__alert').count()==1 and len(urls(p,'b'))==9); p.screenshot(path=f'{OUT}links_{name}_voll.png')
        ck(f'{name}: keine Fehler',not err,err); c.close()
    b.close()
print('FEHLER: '+str(bad) if bad else 'alles ok'); sys.exit(1 if bad else 0)
