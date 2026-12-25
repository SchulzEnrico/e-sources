"""A526 (F-271): Ende einer Serie – Feld „wiederholen bis“ in der Notiz, auch per Tastatur, hell, englisch und schmal.
Dazu ES-zen: alkoholfreies Bier löst keine Warnung beim Mischen aus, ein normales schon.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/serienende_pruefen.py [Ordner für Bilder]"""
import datetime,http.server,json,threading,os,sys
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; K='esource.workspace.v8'; T=datetime.date.today(); d=lambda n:(T+datetime.timedelta(n)).isoformat()
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SETZ="""([k,heute])=>{const r=JSON.parse(localStorage.getItem(k));r.profile={name:'T',greet:false};
 const n=(i,o)=>({id:i,title:'Notiz '+i,text:'',state:'open',created:1,changed:1,trail:[],...o});
 r.notes=[n('n1',{due:heute,repeat:'day'})];r.noteViews=[{id:'s1',name:'Liste',kind:'todo',ids:['n1']}];
 r.pads=[{id:'p',desk:'',sheets:['s1'],active:'s1'}];r.padDesks={'':{places:{p:{x:.2,y:.1,w:.6,h:.8}}}};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def neu(w=1440,h=900,lang='de-DE',**o):
        c=br.new_context(locale=lang,viewport={'width':w,'height':h},**o); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
        p.goto(B); p.wait_for_timeout(2000); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K,T.isoformat()]); p.goto(B); p.wait_for_selector('[data-pad-id]'); p.wait_for_timeout(1200); return p
    note=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))['notes'][0]
    bild=lambda p,n: OUT and p.screenshot(path=f'{OUT}/{n}.png')
    def auf(p):
        p.get_by_text('Notiz n1').first.click(); p.wait_for_timeout(600)
        if not p.locator('[data-note-id]').count(): p.get_by_text('Notiz n1').first.dblclick(); p.wait_for_timeout(600)
        b=p.locator('.note__detbtn').first
        if b.get_attribute('aria-expanded')=='false': b.click(); p.wait_for_timeout(400)
    p=neu(); auf(p); f=p.locator('.note__opt--till input'); ck('Feld steht neben „Wiederholen“',f.count()==1); f.scroll_into_view_if_needed(); f.fill(d(1)); p.wait_for_timeout(400); bild(p,'ende')
    ck('Beschriftung',p.locator('.note__opt--till').inner_text().strip()=='wiederholen bis',p.locator('.note__opt--till').inner_text())
    f.focus(); ck('per Tastatur erreichbar',p.evaluate("!!document.activeElement.closest('.note__opt--till')"))
    r=f.bounding_box(); q=p.locator('[data-pad-id]').first.bounding_box(); ck('Feld liegt im Pad',r['x']>=q['x'] and r['x']+r['width']<=q['x']+q['width'],(r,q)); n=note(p); ck('Entwurf merkt sich das Ende',(n.get('draft') or {}).get('fields',{}).get('repeatEnd')==d(1) or n.get('repeatEnd')==d(1),n); p.context.close()
    p=neu(lang='en-GB',color_scheme='light'); auf(p); ck('englisch','repeat until' in p.locator('.note__opt--till').inner_text(),p.locator('.note__opt--till').inner_text()); bild(p,'ende_en'); p.context.close()
    # ES-zen: Alkoholfreies und Schlafmittel
    def zen(vol):
        c=br.new_context(locale='de-DE',viewport={'width':1200,'height':900}); c.on('weberror',lambda e:err.append(str(e.error))); p=c.new_page(); p.goto(B+'es-zen/'); p.wait_for_timeout(1500)
        h=T.isoformat(); s={'profiles':[{'id':'a','name':'Probe','kenn':{'color':1},'accent':'#64a970','base':{},'tiles':[],'entries':[{'id':'e1','day':h,'time':'17:27','cat':'trinken','name':'Fun','ref':'f1','amount':330,'unit':'ml','created':1}],'created':1,
          'meds':{'ok':{'at':1,'v':4},'list':[],'takes':[],'once':[{'id':'o1','day':h,'time':'16:00','group':'benzo','name':'Schlafmittel','created':2}]}}],'active':'a','foods':[{'id':'f1','name':'Fun','cat':'trinken','base':'ml','vol':vol,'created':1}]}
        p.evaluate("([s])=>localStorage.setItem('esource.zen.v1',JSON.stringify(s))",[s]); p.reload(); p.wait_for_timeout(2000); return p
    p=zen({'v':0.5,'lt':True}); ck('ES-zen: Eintrag steht im Tag','Fun' in p.inner_text('body'),p.inner_text('body')[:300]); ck('ES-zen: < 0,5 % ohne Warnung',p.locator('.mix').count()==0); bild(p,'zen_frei'); p.context.close()
    p=zen({'v':4.9}); ck('ES-zen: 4,9 % warnt weiter',p.locator('.mix').count()>0,p.inner_text('body')[:300]); bild(p,'zen_bier'); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
