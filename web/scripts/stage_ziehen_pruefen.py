"""A487 (F-286): Tabs auf die Main Stage und auf ein Gast-Portal ziehen (Main Stage „auf allen Desks“), mit zwei echten Fenstern.
Aufruf in web/: npx vite build && pip install python-xlib && xvfb-run -a -s "-screen 0 2700x900x24" python3 scripts/stage_ziehen_pruefen.py <Ordner für Bilder>"""
import json,sys,time,os,http.server,threading
from playwright.sync_api import sync_playwright
from Xlib import X,display
from Xlib.ext import xtest
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
d=display.Display()
def mv(x,y): xtest.fake_input(d,X.MotionNotify,x=int(x),y=int(y)); d.sync()
def bt(t): xtest.fake_input(d,t,1); d.sync()
def tops(): return [w for w in d.screen().root.query_tree().children if w.get_geometry().width>300 and w.get_attributes().map_state==2]
bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 const t=(i,u)=>({id:i,...(u?{url:location.origin+'/leer/'+u,history:[location.origin+'/leer/'+u],pos:0}:{})});
 const m=(i,ts,w)=>({...r.panels[0],id:i,name:'P-'+i,tabs:ts,activeTab:ts[0].id,win:w||undefined,areaName:undefined});
 r.panels=[m('a',[t('a0','eins'),t('a1','zwei'),t('a2','drei')]),m('b',[t('b0','vier'),t('b1','acht')]),m('x',[t('x0','fuenf'),t('x1','sechs')],'zwei'),m('y',[t('y0','sieben')],'zwei')];
 r.windows=[{id:'zwei',name:'Desk 2'}];r.layouts={};r.profile={name:'T',greet:false};r.pads=[];r.deskNotes=undefined;
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk","zwei":"desk"}')}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=False,args=['--window-position=0,0','--window-size=1300,850','--lang=de-DE'])
    c=b.new_context(no_viewport=True,locale='de-DE'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
    c.route('**/leer/*',lambda r:r.fulfill(body='<title>Seite</title><p>Seite',content_type='text/html'))
    p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
    p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200); p.evaluate(SEED); p.reload()
    p.wait_for_selector('main section[data-panel-id=b]'); p.wait_for_timeout(1500)
    with c.expect_page() as q: p.evaluate("u=>{window.open(u,'esource-zwei','popup=yes,width=1300,height=850')}",B+'?win=zwei')
    q=q.value; q.on('pageerror',lambda e:err.append('2:'+str(e))); q.wait_for_selector('section[data-panel-id=x]')
    tops()[-1].configure(x=1320,y=0); d.sync(); time.sleep(1.5)
    def scr(t,x,y):
        i=t.evaluate("[screenX,screenY,outerWidth,outerHeight,innerWidth,innerHeight]"); return i[0]+x, i[1]+i[3]-i[5]+y
    def box(t,s): return t.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}",s)
    def pt(t,s,fx=.5,fy=.5): r=box(t,s); assert r,s; return scr(t,r[0]+r[2]*fx,r[1]+r[3]*fy)
    def ziehe(a,e,ziel=None,bild=None):
        mv(*a); time.sleep(.15); bt(X.ButtonPress); time.sleep(.1)
        for k in range(1,26): mv(a[0]+(e[0]-a[0])*k/25,a[1]+(e[1]-a[1])*k/25); time.sleep(.02)
        time.sleep(.4); tx=ziel and ziel.evaluate("[document.querySelector('.ghost')?.innerText,document.querySelector('.notedrop, .drop')?.innerText]")
        if bild: ziel.screenshot(path=OUT+bild)
        bt(X.ButtonRelease); time.sleep(.6); return tx
    raw=lambda:p.evaluate("JSON.parse(localStorage.getItem('esource.workspace.v8'))")
    st=lambda:{(x['id'] if len(x['id'])<4 else 'neu'):','.join(t['id'] if len(t['id'])<4 else '-' for t in x['tabs'])+'@'+(x.get('win') or 'main') for x in raw()['panels']}
    toast=lambda t:t.evaluate("[...document.querySelectorAll('.toast')].map(e=>e.innerText).join('|')")
    def zurueck(t): t.locator('.toast button',has_text='Rückgängig').first.click(timeout=2500); time.sleep(.6)
    tab=lambda i:f'section[data-panel-id="{i[0]}"] .tabs [role=tab]:nth-of-type({int(i[1])+1})'
    leiste=lambda i:f'section[data-panel-id="{i}"] .tabs'
    sec=lambda i:f'section[data-panel-id="{i}"]'
    # Main Stage im Main Desk über das Menü des Portals „a“, wie Enrico es macht
    def stage(alle,fest):
        ws=raw(); key=[k for k in ws['layouts'] if '/' not in k][0]; ar=[k for k,v in ws['layouts'][key]['areas'].items() if 'a' in v['panels']][0]
        p.evaluate("([s])=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));r.deskNotes={'':{stage:s}};localStorage.setItem(k,JSON.stringify(r))}",[{'area':ar,**({'fixed':True} if fest else {}),**({'allDesks':True,'share':{'side':'left','f':.5}} if alle else {})}])
        p.reload(); q.reload(); p.wait_for_selector(sec('b')); q.wait_for_selector(sec('x')); time.sleep(1.8)
    def runde(titel,s0):
        print('—',titel)
        x=ziehe(pt(p,tab('b1'),.25),pt(p,leiste('a'),.9),p); ck('Tab auf die Main Stage, eigener Desk',st()['a']=='a0,a1,a2,b1@main' and st()['b']=='b0@main',(x,st(),toast(p)))
        if st()!=s0: zurueck(p)
        ck('Rückgängig',st()==s0,st())
        x=ziehe(pt(q,tab('x1'),.25),pt(p,leiste('a'),.9),p); ck('Tab aus Desk 2 auf die Main Stage',st()['a']=='a0,a1,a2,x1@main',(x,st(),toast(q)))
        if st()!=s0: zurueck(p)
        ck('Rückgängig',st()==s0,st())
        x=ziehe(pt(p,tab('a1'),.25),pt(p,leiste('b'),.9),p); ck('Tab von der Main Stage weg',st()['a']=='a0,a2@main' and st()['b']=='b0,b1,a1@main',(x,st(),toast(p)))
        if st()!=s0: zurueck(p)
        ck('Rückgängig',st()==s0,st())
        x=ziehe(pt(p,tab('b1'),.25),pt(p,sec('a'),.95,.5),p); ck('Tab an den Rand der Main Stage: eigenes Portal',st().get('neu')=='b1@main',(x,st(),toast(p)))
        if st()!=s0: zurueck(p)
        ck('Rückgängig, Main Stage noch da',st()==s0 and bool(raw().get('deskNotes',{}).get('',{}).get('stage')),st())
    # die Anordnung steht erst nach einer Bedienung im Speicher: Portal „b“ nach links legen
    ziehe(pt(p,sec('b')+' .win__title'),pt(p,sec('a'),.04,.5)); s0=st(); stage(False,False); ck('Anfang',st()==s0,st()); runde('Main Stage, frei',s0)
    stage(False,True); runde('Main Stage, fest im Layout',s0)
    # Gast-Portal: „g“ ist die Main Stage auf allen Desks, sein Desk 3 ist zu. Es steht dann links in beiden offenen Desks.
    p.evaluate("""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k)),v=r.panels[0];
     const t=(i,u)=>({id:i,url:location.origin+'/leer/'+u,history:[location.origin+'/leer/'+u],pos:0}),ts=[t('g0','neun'),t('g1','zehn')];
     r.panels.push({...v,id:'g',name:'P-g',tabs:ts,activeTab:'g0',win:'drei',areaName:undefined});r.windows.push({id:'drei',name:'Desk 3'});
     const key='drei/'+Object.keys(r.layouts).find(x=>!x.includes('/'));r.layouts[key]={tree:{id:'gs'},areas:{gs:{id:'gs',panels:['g'],front:'g'}}};r.winSetup={...r.winSetup,drei:key};
     r.deskNotes={drei:{stage:{area:'gs',fixed:true,allDesks:true,share:{side:'left',f:.4}}}};localStorage.setItem(k,JSON.stringify(r))}""")
    p.reload(); q.reload(); p.wait_for_selector(sec('b')); q.wait_for_selector(sec('x')); time.sleep(1.8); s0=st(); print('— Gast-Portal',s0)
    p.screenshot(path=OUT+'s1.png'); q.screenshot(path=OUT+'s2.png')
    ck('„g“ ist in beiden Desks zu Gast',p.locator('.gueststage '+sec('g')).count()==1 and q.locator('.gueststage '+sec('g')).count()==1)
    def eins(n,a,e,ziel,soll,bild=None):
        x=ziehe(a,e,ziel,bild); s=st(); ck(n,all(s.get(k)==v for k,v in soll.items()),(x,s,toast(p),toast(q)))
        if s!=s0: zurueck(ziel)
        ck('Rückgängig',st()==s0,st())
    eins('Tab auf das Gast-Portal',pt(p,tab('b1'),.25),pt(p,leiste('g'),.9),p,{'g':'g0,g1,b1@drei','b':'b0@main'},'g1.png')
    eins('Tab aus Desk 2 auf das Gast-Portal im Main Desk',pt(q,tab('x1'),.25),pt(p,leiste('g'),.9),p,{'g':'g0,g1,x1@drei','x':'x0@zwei'},'g2.png')
    eins('Tab vom Gast-Portal in ein Portal',pt(p,tab('g1'),.25),pt(p,leiste('b'),.9),p,{'g':'g0@drei','b':'b0,b1,g1@main'},'g3.png')
    eins('Tab vom Gast-Portal an den Rand: eigenes Portal hier',pt(p,tab('g1'),.25),pt(p,sec('a'),.95,.5),p,{'g':'g0@drei','neu':'g1@main'},'g4.png')
    eins('Tab vom Gast-Portal nach Desk 2',pt(p,tab('g1'),.25),pt(q,leiste('x'),.9),q,{'g':'g0@drei','x':'x0,x1,g1@zwei'})
    eins('Tab vom Gast-Portal an den Rand in Desk 2',pt(p,tab('g1'),.25),pt(q,sec('x'),.95,.5),q,{'g':'g0@drei','neu':'g1@zwei'})
    ziehe(pt(p,tab('g0'),.25),pt(p,tab('g1'),.8)); ck('Reihenfolge im Gast-Portal',st()['g']=='g1,g0@drei',st())
    ziehe(pt(p,tab('g1'),.25),pt(p,tab('g0'),.05)); ck('und zurück',st()==s0,st())
    x=ziehe(pt(p,tab('b1'),.25),pt(p,'.gueststage',.5,.6),p,'g5.png'); ck('Mitte des Gast-Portals: nichts, Hinweis nennt die Tab-Leiste',st()==s0 and 'Tab-Leiste' in str(x) + toast(p),(x,toast(p)))
    ck('Main Stage noch da',raw()['deskNotes']['drei']['stage']['area']=='gs')
    ck('keine Fehler',not err,err[:3]); b.close()
print('FEHLER' if bad else 'alles ok',bad)
