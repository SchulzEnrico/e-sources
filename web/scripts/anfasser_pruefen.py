"""A534 (F-43): Anfasser an jeder Kreuzung. Vier Aufteilungen mit drei Portalen, ein Zug ändert alle drei; dazu ein Bild je Fall.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/anfasser_pruefen.py [Ordner für Bilder]"""
import http.server,threading,os,sys,json
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
pan=lambda i:{'id':i,'name':i.upper(),'tabs':[{'id':i+'0','url':f'https://{i}.example/'}],'activeTab':i+'0'}
L=lambda i:{'id':'area-'+i}
S=lambda d,*c:{'dir':d,'sizes':[1/len(c)]*len(c),'children':list(c)}
FALL={'links eins, rechts zwei':S('row',L('a'),S('col',L('b'),L('c'))),'rechts eins, links zwei':S('row',S('col',L('b'),L('c')),L('a')),'oben eins, unten zwei':S('col',L('a'),S('row',L('b'),L('c'))),'unten eins, oben zwei':S('col',S('row',L('b'),L('c')),L('a'))}
BOX="()=>Object.fromEntries([...document.querySelectorAll('.tile:not(.is-back) section[data-panel-id]')].map(x=>{const r=x.getBoundingClientRect();return [x.dataset.panelId,[r.width,r.height].map(Math.round)]}))"
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for touch in (False,True):
        for n,tree in FALL.items():
            c=br.new_context(locale='de-DE',viewport={'width':1700,'height':1000},has_touch=touch); c.on('weberror',lambda e:err.append(str(e.error)))
            c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
            p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(1800); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
            FK="()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})"
            k=p.evaluate(FK); w=json.loads(p.evaluate('k=>localStorage[k]',k)); w['panels']=[pan(x) for x in 'abc']; w.pop('closed',None); arr={'tree':tree,'areas':{'area-'+x:{'id':'area-'+x,'panels':[x],'front':x} for x in 'abc'}}
            keys=list(w['layouts']) or list(w['winSetup'].values()); w['layouts']={q:arr for q in keys}; w['preferred']={}
            c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(300)
            p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(1300)
            G=p.locator('.grip--br,.grip--bl,.grip--tr,.grip--tl'); a=p.evaluate(BOX); nm=n+(', Touch' if touch else ''); ck(f'{nm}: genau ein Anfasser im Kreuz',len(a)==3 and G.count()==1,(a,G.count()))
            if G.count()!=1: continue
            b=G.bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']/2; top=p.evaluate("([x,y])=>document.elementFromPoint(x,y).className",[x,y]); ck(f'{nm}: liegt frei obenauf','grip--' in str(top),top)
            OUT and p.screenshot(path=f"{OUT}/anfasser_{n.replace(' ','_').replace(',','')}.png")
            p.mouse.move(x,y); p.mouse.down(); p.mouse.move(x-60,y-50); p.mouse.move(x-120,y-90); p.mouse.up(); p.wait_for_timeout(500); z=p.evaluate(BOX)
            ck(f'{nm}: ein Zug ändert alle drei',all(z[i]!=a[i] for i in a) and all(max(abs(z[i][0]-a[i][0]),abs(z[i][1]-a[i][1]))>50 for i in a),(a,z)); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
