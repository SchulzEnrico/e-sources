"""A484 (F-286): Slots zwischen zwei echten Desk-Fenstern ziehen, mit echter Maus (XTEST).
Aufruf in web/: npx vite build && pip install python-xlib && xvfb-run -a -s "-screen 0 2700x900x24" python3 scripts/desk_ziehen_pruefen.py <Ordner für Bilder>"""
import sys,time,os,json,http.server,threading
from playwright.sync_api import sync_playwright
from Xlib import X,display
from Xlib.ext import xtest
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'; PAR='win'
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
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,m)
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=False,args=['--window-position=0,0','--window-size=1300,850','--lang=de-DE'])
    c=b.new_context(no_viewport=True,locale='de-DE'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
    p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
    p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
    p.evaluate("""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));const m=(i,w)=>({...r.panels[0],id:i,name:'P-'+i,tabs:[{id:'t'+i}],activeTab:'t'+i,...(w?{win:w}:{win:undefined}),areaName:undefined});
      r.panels=[m('a'),m('b'),m('x','zwei'),m('y','zwei')];r.windows=[{id:'zwei',name:'Desk 2'}];r.layouts={};r.stages=undefined;r.pads=[];r.profile={name:'T',greet:false};localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk","zwei":"desk"}')}""")
    p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1500); p.screenshot(path=OUT+'0.png'); print(p.evaluate("JSON.stringify([...document.querySelectorAll('section[data-panel-id]')].map(e=>[e.dataset.panelId,e.closest('main')?1:0,e.getBoundingClientRect().width,getComputedStyle(e).visibility,e.parentElement.className]))")); p.wait_for_selector('main section[data-panel-id=b]',timeout=3000); p.wait_for_timeout(1200)
    with c.expect_page() as q: p.evaluate("u=>{window.open(u,'esource-zwei','popup=yes,width=1300,height=850')}",B+'?'+PAR+'=zwei')
    q=q.value; q.on('pageerror',lambda e:err.append('2:'+str(e))); q.wait_for_selector('section[data-panel-id=x]')
    t=tops(); t[-1].configure(x=1320,y=0); d.sync(); time.sleep(1.5); p.screenshot(path=OUT+'0.png'); q.screenshot(path=OUT+'0b.png')
    info=lambda t:t.evaluate("[screenX,screenY,outerWidth,outerHeight,innerWidth,innerHeight]"); print(info(p),info(q))
    def scr(t,x,y):
        i=info(t); return i[0]+x, i[1]+i[3]-i[5]+y
    def box(t,i): return t.evaluate("i=>{const r=document.querySelector(`main section[data-panel-id=\"${i}\"]`).getBoundingClientRect();return [r.left,r.top,r.width,r.height]}",i)
    def grip(t,i): return t.evaluate("i=>{const r=document.querySelector(`main section[data-panel-id=\"${i}\"] :is(.win-drag,.win__title,.win__grip,.win__name)`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",i)
    def ziehe(s,i,z,ziel,fx,fy,bild=None,los=True):
        a=scr(s,*grip(s,i)); r=box(z,ziel); e=scr(z,r[0]+r[2]*fx,r[1]+r[3]*fy)
        mv(*a); time.sleep(.15); bt(X.ButtonPress); time.sleep(.1)
        for k in range(1,26): mv(a[0]+(e[0]-a[0])*k/25,a[1]+(e[1]-a[1])*k/25); time.sleep(.02)
        time.sleep(.4); tx=z.evaluate("[document.querySelector('.drop')?.className,document.querySelector('.drop')?.innerText,document.querySelector('.ghost')?.innerText]")
        if bild: z.screenshot(path=OUT+bild)
        if los:
            bt(X.ButtonRelease); time.sleep(.5); print('   Meldungen',[t.evaluate("[...document.querySelectorAll('.toast')].map(e=>e.innerText)") for t in (p,q)]); time.sleep(.4)
        return tx
    st=lambda:p.evaluate("()=>{const r=JSON.parse(localStorage.getItem('esource.workspace.v8'));return Object.fromEntries(r.panels.map(x=>[x.name,x.win||'main']))}")
    for t_ in (p,q): t_.evaluate("()=>{window.LG=[];new BroadcastChannel('esource.deskdrag').onmessage=e=>LG.push(JSON.stringify(e.data).slice(0,330))}")
    x=ziehe(p,'a',q,'x',.08,.5,'1.png'); print(x); ck('Slot links andocken',st().get('P-a')=='zwei',st())
    ck('Anzeige im Ziel nannte Slot',bool(x[0]) and 'P-a' in (x[2] or '')); q.screenshot(path=OUT+'2.png')
    ck('Anzeige ist danach weg',q.locator('.ghost').count()==0 and p.locator('.ghost').count()==0)
    q.locator('.toast button',has_text='Rückgängig').first.click(); time.sleep(.6); ck('Rückgängig',st().get('P-a')=='main',st())
    x=ziehe(p,'a',q,'y',.5,.5); print(x); s=st(); ck('Mitte tauscht',s.get('P-a')=='zwei' and s.get('P-y')=='main',s)
    p.evaluate('LG.length=0');q.evaluate('LG.length=0'); x=ziehe(q,'a',p,'b',.5,.95); print(x); print('P',p.evaluate('LG.slice(-4)')); print('Q',q.evaluate('LG.slice(-3)')); ck('zurück in den Main Desk',st().get('P-a')=='main',st())
    ziehe(q,'x',p,'b',.5,.06); s=st(); ck('letztes Portal: Desk 2 bleibt',s.get('P-x')=='main' and 'zwei' in s.values() and not q.is_closed(),s)
    # Esc bricht ab
    v=st(); ziehe(p,'a',q,[k for k in q.evaluate("[...document.querySelectorAll('main section[data-panel-id]')].map(e=>e.dataset.panelId)")][0],.1,.5,los=False)
    p.keyboard.press('Escape'); time.sleep(.3); g=q.locator('.ghost').count(); bt(X.ButtonRelease); time.sleep(.6); ck('Esc bricht ab',st()==v and g==0,(g,st()))
    ck('keine Fehler',not err,err[:3]); b.close()
print('FEHLER' if bad else 'alles ok',bad)
