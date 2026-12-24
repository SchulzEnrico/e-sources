"""A487 (F-286): Ziehen von Tab, Portal, Pad und Sheet in WebKit, dem Browser-Kern von Safari (hier WebKitGTK), zwei echte Fenster.
Einrichten: apt-get install gir1.2-webkit2-4.1 python3-gi python3-xlib python3-gi-cairo. Aufruf in web/: npx vite build &&
xvfb-run -a -s "-screen 0 2700x900x24" /usr/bin/python3.12 scripts/safari_ziehen_pruefen.py <Ordner für Bilder>"""
import json,sys,time,os,http.server,threading
import gi
gi.require_version('Gtk','3.0'); gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
from Xlib import X,display
from Xlib.ext import xtest
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def do_GET(s):
        if '/leer/' in s.path: s.send_response(200); s.send_header('content-type','text/html'); s.end_headers(); s.wfile.write(b'<title>Seite</title><p>Seite'); return
        super().do_GET()
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
d=display.Display()
def ruhe(s):
    e=time.time()+s
    while time.time()<e:
        while Gtk.events_pending(): Gtk.main_iteration_do(False)
        time.sleep(.004)
def mv(x,y): xtest.fake_input(d,X.MotionNotify,x=int(x),y=int(y)); d.sync()
def bt(t): xtest.fake_input(d,t,1); d.sync()
bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m,flush=True)
class Seite:
    def __init__(s,x):
        s.x=x; s.v=WebKit2.WebView(); s.v.get_settings().set_enable_developer_extras(False); s.w=Gtk.Window(); s.w.set_decorated(False); s.w.set_default_size(1300,850); s.w.add(s.v); s.w.move(x,0); s.w.show_all()
    def auf(s,u): s.v.load_uri(u); ruhe(4)
    def ev(s,js):
        r=[]
        def fertig(v,res):
            try: r.append(v.evaluate_javascript_finish(res).to_string())
            except Exception as e: r.append(json.dumps({'fehler':str(e)}))
        s.v.evaluate_javascript('JSON.stringify((()=>{return '+js+'})()??null)',-1,None,None,None,fertig)
        while not r: ruhe(.01)
        return json.loads(r[0])
    def box(s,q): return s.ev("(()=>{const e=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"%json.dumps(q))
    def pt(s,q,fx=.5,fy=.5): r=s.box(q); assert r,q; return s.x+r[0]+r[2]*fx,r[1]+r[3]*fy
    def bild(s,n):
        r=[]; s.v.get_snapshot(WebKit2.SnapshotRegion.VISIBLE,WebKit2.SnapshotOptions.NONE,None,lambda v,q:r.append(v.get_snapshot_finish(q)))
        while not r: ruhe(.01)
        r[0].write_to_png(OUT+n)
SEED="""(()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 const t=(i,u)=>({id:i,...(u?{url:location.origin+'/leer/'+u,history:[location.origin+'/leer/'+u],pos:0}:{})});
 const m=(i,ts,w)=>({...r.panels[0],id:i,name:'P-'+i,tabs:ts,activeTab:ts[0].id,win:w||undefined,areaName:undefined});
 r.panels=[m('a',[t('a0','eins'),t('a1','zwei'),t('a2','drei')]),m('b',[t('b0','vier')]),m('x',[t('x0','fuenf')],'zwei'),m('y',[t('y0')],'zwei')];
 r.windows=[{id:'zwei',name:'Desk 2'}];r.layouts={};r.profile={name:'T',greet:false};r.notes=r.notes||[];
 r.noteViews=['s1','s2','s3'].map(i=>({id:i,name:'Blatt '+i,kind:'block',items:[]}));
 r.pads=[{id:'p',desk:'',sheets:['s1','s2'],active:'s1'},{id:'q',desk:'zwei',sheets:['s3'],active:'s3'}];
 r.padDesks={'':{places:{p:{x:.55,y:.35,w:.4,h:.55}}},zwei:{places:{q:{x:.55,y:.4,w:.4,h:.5}}}};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk","zwei":"desk"}');return 1})()"""
p=Seite(0); p.auf(B); print(p.ev('navigator.userAgent')); p.auf(B+'leer/start'); p.ev(SEED); ruhe(1); p.auf(B); q=Seite(1320); q.auf(B+'?win=zwei')
FEHL="(window.__f=window.__f||[],window.__h||(window.__h=1,addEventListener('error',e=>__f.push(e.message))),1)"; p.ev(FEHL); q.ev(FEHL)
p.bild('w0a.png'); q.bild('w0b.png')
def ziehe(a,e,ziel=None,bild=None,los=True):
    mv(*a); ruhe(.2); bt(X.ButtonPress); ruhe(.12)
    for k in range(1,26): mv(a[0]+(e[0]-a[0])*k/25,a[1]+(e[1]-a[1])*k/25); ruhe(.025)
    ruhe(.5); tx=ziel and ziel.ev("[document.querySelector('.ghost')?.innerText,document.querySelector('.notedrop, .drop')?.innerText]")
    if bild: ziel.bild(bild)
    if los: bt(X.ButtonRelease); ruhe(.8)
    return tx
def st(w=None):
    r=(w or p).ev("(()=>{const r=JSON.parse(localStorage.getItem('esource.workspace.v8')),n=i=>i.length>3?'neu':i;return {t:Object.fromEntries(r.panels.map(x=>[n(x.id),x.tabs.map(t=>t.id.length>3?'-':t.id).join()+'@'+(x.win||'main')])),p:Object.fromEntries((r.pads||[]).map(x=>[n(x.id),x.sheets.join()+'@'+(x.desk||'main')]))}})()"); return r
# Jedes Fenster ist ein eigener Prozess, der gemeinsame Speicher kommt mit kurzer Verzögerung an:
# erst im Ziel lesen, damit „Rückgängig“ in den 2 Sekunden der Meldung klappt, danach in beiden
def warte(ok,w=None):
    for _ in range(25):
        s=st(w)
        if ok(s): break
        ruhe(.12)
    return s
toast=lambda s:s.ev("[...document.querySelectorAll('.toast')].map(e=>e.innerText).join('|')")
def zurueck(s): s.ev("([...document.querySelectorAll('.toast button')].find(b=>b.innerText.includes('Rückgängig'))?.click(),1)"); ruhe(.8)
tab=lambda i:f'main section[data-panel-id="{i[0]}"] .tabs [role=tab]:nth-of-type({int(i[1])+1})'
leiste=lambda i:f'main section[data-panel-id="{i}"] .tabs'
sec=lambda i:f'main section[data-panel-id="{i}"]'
griff=lambda i:f'[data-pad-id="{i}"] .pad__hold'
blatt=lambda s:f'.pad__tab[data-sheet="{s}"]'
s0=st(); print(s0)
def eins(n,a,e,ziel,art,soll,bild=None):
    x=ziehe(a,e,ziel,bild); m=(toast(p),toast(q)); s=warte(lambda s:all(s[art].get(k)==v for k,v in soll.items()),ziel); ck(n,all(s[art].get(k)==v for k,v in soll.items()),(x,s,m))
    if s!=s0: zurueck(ziel)
    s=warte(lambda s:s==s0,ziel); ck('Rückgängig',s==s0,s); warte(lambda s:s==s0,p); warte(lambda s:s==s0,q)
eins('Tab in anderes Portal, selber Desk',p.pt(tab('a1'),.25),p.pt(leiste('b'),.7),p,'t',{'a':'a0,a2@main','b':'b0,a1@main'},'w1.png')
eins('Tab an den Rand: eigenes Portal',p.pt(tab('a1'),.25),p.pt(sec('b'),.95,.2),p,'t',{'neu':'a1@main'},'w2.png')
eins('Tab in ein Portal in Desk 2',p.pt(tab('a1'),.25),q.pt(leiste('x'),.7),q,'t',{'x':'x0,a1@zwei'},'w3.png')
eins('Tab an den Rand in Desk 2',p.pt(tab('a1'),.25),q.pt(sec('x'),.04,.5),q,'t',{'neu':'a1@zwei'})
eins('Tab zurück in den Main Desk',q.pt(tab('x0'),.25),p.pt(leiste('b'),.7),p,'t',{'b':'b0,x0@main'})
eins('Portal nach Desk 2',p.pt(sec('b')+' .win__title'),q.pt(sec('x'),.04,.5),q,'t',{'b':'b0@zwei'},'w4.png')
eins('Pad nach Desk 2',p.pt(griff('p')),q.pt('main',.35,.3),q,'p',{'p':'s1,s2@zwei'},'w5.png')
eins('Sheet als Reiter in ein Pad in Desk 2',p.pt(blatt('s2')),q.pt('[data-pad-id="q"]',.5,.6),q,'p',{'q':'s3,s2@zwei'})
eins('Sheet als neues Pad in Desk 2',p.pt(blatt('s2')),q.pt('main',.25,.2),q,'p',{'neu':'s2@zwei'})
ziehe(p.pt(tab('a0'),.25),p.pt(tab('a2'),.8)); s=warte(lambda s:s['t']['a']=='a1,a2,a0@main'); ck('Reihenfolge im eigenen Portal',s['t']['a']=='a1,a2,a0@main',s); ziehe(p.pt(tab('a2'),.25),p.pt(tab('a0'),.05)); s=warte(lambda s:s==s0); ck('und zurück',s==s0,s)
x=ziehe(p.pt(tab('a1'),.25),p.pt(sec('b'),.3,.32),p); ck('Mitte: nichts, Hinweis',st()==s0 and 'Tab-Leiste' in str(x)+toast(p),(x,toast(p)))
f=p.ev('window.__f')+q.ev('window.__f'); ck('keine Fehler',not f,f[:3])
print('FEHLER' if bad else 'alles ok',bad); os._exit(bad>0)
