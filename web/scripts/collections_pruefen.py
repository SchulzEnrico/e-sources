"""A523 (F-290, Doc A521 M2–M8): Auswahl am + und an „+ Slot“, Umziehen mit „Rückgängig“, „In Slot …“ im Cockpit, Tastatur, schmale Breite.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/collections_pruefen.py [Ordner für Bilder]"""
import json,http.server,threading,os,sys
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); K='esource.workspace.v8'; bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SETZ="""([k,n])=>{const r=JSON.parse(localStorage.getItem(k));const t=(i,h)=>({id:i,url:'https://'+h+'.example/'});
r.panels=[{id:'p1',name:'Portal 1',tabs:[t('t1','links')],activeTab:'t1'},{id:'p2',name:'Portal 2',tabs:[t('t2','rechts')],activeTab:'t2'}];r.windows=[];r.layouts={};r.preferred={};delete r.deskLayouts;delete r.setSlots;r.profile={name:'T',greet:false};
r.portalSets=n?[{id:'s1',name:'Jobsuche',sources:[],seen:['https://eins.example/','https://zwei.example/'],tidy:true},...Array.from({length:n-1},(_,i)=>({id:'x'+i,name:'Thema '+(i+1),sources:[],seen:['https://thema'+i+'.example/'],tidy:true}))]:[];localStorage.setItem(k,JSON.stringify(r))}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def neu(n,w=2400,h=960,lang='de-DE',**o):
        c=br.new_context(locale=lang,viewport={'width':w,'height':h},**o); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
        p.goto(B); p.wait_for_timeout(2500); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K,n]); p.evaluate("localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))"); p.goto(B); p.wait_for_timeout(2500); p.keyboard.press('Escape'); return p
    ws=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))
    bild=lambda p,n: OUT and p.screenshot(path=f'{OUT}/{n}.png')
    fokus=lambda p: p.evaluate("(document.activeElement?.className||document.activeElement?.tagName)+''")
    plus=lambda p,i: p.locator(f'section[data-panel-id="{i}"] .win__stack-add')
    def drueck(p,i):
        if not plus(p,i).is_visible(): p.locator(f'section[data-panel-id="{i}"] .win__bar .ovf__knob').click(); p.wait_for_timeout(400)
        plus(p,i).click()
    ask=lambda p: p.locator('.slotask')
    def slot(p,name):
        r=ws(p); ids=[x['id'] for x in r['panels'] if x['name']==name]
        for a in r['layouts'].values():
            for s in a['areas'].values():
                if ids and ids[0] in s['panels']: return [next(x['name'] for x in r['panels'] if x['id']==q) for q in s['panels']]
    # 1 ohne Collection: keine Frage
    p=neu(0); drueck(p,'p1'); p.wait_for_timeout(900); ck('ohne Collection keine Frage, Portal sofort da',ask(p).count()==0 and len(ws(p)['panels'])==3,len(ws(p)['panels'])); p.context.close()
    # 2 Auswahl am +
    p=neu(2); drueck(p,'p1'); p.wait_for_timeout(300); ck('Auswahl offen, „Neues Portal“ hat den Fokus','slotask__new' in fokus(p),fokus(p)); bild(p,'auswahl')
    r=ask(p).bounding_box(); ck('Auswahl ganz im Bild',r['x']>=0 and r['y']>=0 and r['x']+r['width']<=2400 and r['y']+r['height']<=960,r)
    p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Esc schließt, Fokus wieder am +',ask(p).count()==0 and 'stack-add' in fokus(p),fokus(p)); ck('Esc legt nichts an',len(ws(p)['panels'])==2)
    drueck(p,'p1'); p.wait_for_timeout(200); drueck(p,'p1'); p.wait_for_timeout(200); ck('zweiter Klick aufs + schließt',ask(p).count()==0)
    drueck(p,'p1'); p.wait_for_timeout(200); p.keyboard.press('ArrowDown'); p.keyboard.press('Enter'); p.wait_for_timeout(1300)
    ck('Collection im gewählten Slot',slot(p,'Jobsuche')==['Portal 1','Jobsuche'],slot(p,'Jobsuche')); j=next(x for x in ws(p)['panels'] if x['name']=='Jobsuche'); ck('mit beiden Seiten',len(j['tabs'])==2,j['tabs']); ck('Slot gemerkt',ws(p).get('setSlots',{}).get('',{}).get('s1') is not None,ws(p).get('setSlots'))
    ck('Collection liegt vorn',p.locator(f'section[data-panel-id="{j["id"]}"] .win__bar').is_visible()); bild(p,'geoeffnet')
    # 3 umziehen und zurück
    p.wait_for_timeout(1500); drueck(p,'p2'); p.wait_for_timeout(300); t=ask(p).locator('[data-ask=s1]').inner_text(); ck('Hinweis „offen in“','offen in' in t,t); ask(p).locator('[data-ask=s1]').click(); p.wait_for_timeout(700)
    ck('umgezogen, nicht doppelt',slot(p,'Jobsuche')==['Portal 2','Jobsuche'] and sum(x['name']=='Jobsuche' for x in ws(p)['panels'])==1,slot(p,'Jobsuche')); bild(p,'umgezogen')
    p.get_by_role('button',name='Rückgängig').first.click(); p.wait_for_timeout(900); ck('Rückgängig',slot(p,'Jobsuche')==['Portal 1','Jobsuche'],slot(p,'Jobsuche'))
    # 3b A524: Meldung weg, Strg+Z holt den Umzug zurück; schon Zurückgenommenes überspringt es
    p.wait_for_timeout(2200); drueck(p,'p2'); p.wait_for_timeout(300); ask(p).locator('[data-ask=s1]').click(); p.wait_for_timeout(3000); ck('Meldung ist weg',p.get_by_role('button',name='Rückgängig').count()==0); p.keyboard.press('Control+z'); p.wait_for_timeout(900); ck('Strg+Z nach dem Umziehen',slot(p,'Jobsuche')==['Portal 1','Jobsuche'],slot(p,'Jobsuche')); bild(p,'strg_z')
    v=ws(p)['layouts']; p.keyboard.press('Control+z'); p.wait_for_timeout(700); ck('zweites Strg+Z ändert nichts',ws(p)['layouts']==v)
    # 4 zu und wieder auf: gleicher Slot
    p.wait_for_timeout(2200); p.locator(f'section[data-panel-id="{j["id"]}"]').get_by_role('button',name='Portal schließen').first.click(); p.wait_for_timeout(900)
    if p.locator('dialog button, [role=alertdialog] button').count(): bild(p,'schliessen')
    ck('Collection zu',not any(x['name']=='Jobsuche' for x in ws(p)['panels']))
    # 5 neuer Slot
    n=len(ws(p)['panels']); p.keyboard.press('Escape'); p.locator('.tb-newwheel--ui').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(350); p.locator('.menu__list [role=menuitem]',has_text='Neue Spalte').first.click(); p.wait_for_timeout(1000); ck('neuer Slot fragt genauso',ask(p).count()==1 and 'slotask__new' in fokus(p),(ask(p).count(),fokus(p))); bild(p,'neuer_slot')
    if ask(p).count(): ask(p).locator('[data-ask=x0]').click(); p.wait_for_timeout(1100)
    ck('Collection nimmt den Platz des leeren Portals ein',slot(p,'Thema 1')==['Thema 1'] and len(ws(p)['panels'])==n+1,(slot(p,'Thema 1'),len(ws(p)['panels']),n)); p.wait_for_timeout(2200)
    # 6 neue Collection
    drueck(p,'p1'); p.wait_for_timeout(300); p.set_default_timeout(6000); ask(p).locator('.slotask__make').click(); p.wait_for_timeout(200); p.keyboard.type('jobsuche'); ck('doppelter Name wird gemeldet',ask(p).locator('.slotask__taken').count()==1); p.keyboard.press('Control+a'); p.keyboard.type('Reise'); bild(p,'neue_collection'); p.keyboard.press('Enter'); p.wait_for_timeout(1100)
    ck('neue Collection im Slot',slot(p,'Reise')==['Portal 1','Reise'],slot(p,'Reise')); ck('steht in der Liste',[s['name'] for s in ws(p)['portalSets']][-1]=='Reise')
    # 7 Cockpit
    p.wait_for_timeout(2200); p.keyboard.press('Control+.'); p.wait_for_timeout(900); w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home'); p.wait_for_timeout(300)
    for _ in range(10):
        if p.locator('.sset').count(): break
        w.focus(); p.keyboard.press('ArrowRight'); p.wait_for_timeout(700)
    bild(p,'cockpit0'); ck('Cockpit zeigt „Collections“','Collections' in p.locator('.overview').inner_text()); card=p.locator('[data-set=s1]'); card.locator('.sset__into').click(); p.wait_for_timeout(400); bild(p,'cockpit')
    ck('Lageplan bietet Slots an',card.locator('.overview__target').count()>=4,card.locator('.overview__target').count()); card.locator('.overview__pick').press('Escape'); p.wait_for_timeout(300); ck('Esc zurück auf „In Slot …“, Cockpit bleibt offen','sset__into' in fokus(p) and card.count()==1,fokus(p))
    card.locator('.sset__into').click(); p.wait_for_timeout(300); card.locator('.overview__target').nth(1).click(); p.wait_for_timeout(1200); ck('aus dem Cockpit im zweiten Slot',slot(p,'Jobsuche')==['Portal 2','Jobsuche'] and p.locator('.sset').count()==0,slot(p,'Jobsuche')); p.context.close()
    # A524: zwei Collections mit gleichem Namen werden eine
    p=neu(2); p.goto(B+'leer'); p.evaluate("""k=>{const r=JSON.parse(localStorage.getItem(k));r.portalSets.push({id:'a0',name:'jobsuche',sources:[],seen:['https://drei.example/'],tidy:true});localStorage.setItem(k,JSON.stringify(r))}""",K); p.goto(B); p.wait_for_timeout(2500); p.keyboard.press('Escape'); drueck(p,'p1'); p.wait_for_timeout(300); bild(p,'zwillinge'); ask(p).locator('[data-ask]',has_text='obsuche').first.click(); p.wait_for_timeout(1300)
    j=[s for s in ws(p)['portalSets'] if s['name'].lower()=='jobsuche']; ck('gleicher Name: eine Collection mit allen Seiten',len(j)==1 and len(j[0].get('seen',[]))==3,j); p.context.close()
    # 7b + im Überlauf der Kopfleiste
    p=neu(2,1440,900); ck('+ steckt bei 1440 im Überlauf',not plus(p,'p1').is_visible()); drueck(p,'p1'); p.wait_for_timeout(500); r=ask(p).bounding_box() if ask(p).count() else None; ck('+ im Überlauf fragt auch, ganz im Bild',bool(r) and r['x']>=0 and r['x']+r['width']<=1440,r); bild(p,'ueberlauf'); p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Esc: Fokus bleibt an der Kopfleiste',p.evaluate("!!document.activeElement?.closest('section[data-panel-id=p1]')"),fokus(p))
    p.context.close()
    # 8 viele, schmal, Touch, englisch
    p=neu(9); drueck(p,'p1'); p.wait_for_timeout(300); f=ask(p).locator('.slotask__find'); ck('ab acht ein Suchfeld',f.count()==1); f.fill('jobs'); ck('Suche filtert',ask(p).locator('[data-ask]').count()==1); bild(p,'viele'); f.press('Enter'); p.wait_for_timeout(1000); ck('Enter öffnet den Treffer',slot(p,'Jobsuche') is not None); p.context.close()
    # iPad hochkant, mit dem Finger. Auf dem Handy gibt es keine Slots und kein +
    p=neu(9,820,1180,has_touch=True,is_mobile=True); p.set_default_timeout(6000); bild(p,'ipad0')
    if not plus(p,'p1').is_visible(): p.locator('section[data-panel-id=p1] .win__bar .ovf__knob').tap(); p.wait_for_timeout(500)
    plus(p,'p1').tap(); p.wait_for_timeout(500); r=ask(p).bounding_box() if ask(p).count() else None; ck('iPad: Auswahl ganz im Bild',bool(r) and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=820 and r['y']+r['height']<=1180,r); bild(p,'ipad')
    if r: h=min(b['height'] for b in [x.bounding_box() for x in ask(p).locator('button').all()]); ck('iPad: Knöpfe mindestens 44 Pixel hoch',h>=44,h); ask(p).locator('[data-ask=s1]').tap(); p.wait_for_timeout(1000); ck('iPad: Collection offen',slot(p,'Jobsuche') is not None)
    p.context.close()
    p=neu(2,2400,960,'en-US',color_scheme='dark'); drueck(p,'p1'); p.wait_for_timeout(400); t=ask(p).inner_text(); ck('englisch',all(x in t for x in ['New portal','Open a collection','New collection']),t); bild(p,'englisch_dunkel'); p.context.close()
    ck('keine Fehler',not err,err); br.close()
print('FERTIG' if not bad else f'{bad} FEHLER'); raise SystemExit(bool(bad))
