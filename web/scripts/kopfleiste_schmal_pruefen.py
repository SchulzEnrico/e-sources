"""A528 (F-228, F-166): Kopfleiste in schmalen Fenstern – kein Knopf liegt über einem anderen, nichts ragt hinaus.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/kopfleiste_schmal_pruefen.py [Ordner für Bilder]"""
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
# Die Lasche der Suche hängt mit Absicht unter der Leiste und zählt nicht mit
JS="""()=>{const t=document.querySelector('.toolbar'),T=t.getBoundingClientRect(),out=[];
const es=[...t.querySelectorAll('button,[role=slider],.tb-clock,.brand .tb-win,.brand-logo')].filter(e=>{const b=e.getBoundingClientRect(),c=getComputedStyle(e);return !e.closest('[class*=search]')&&b.width>2&&b.height>2&&c.visibility!='hidden'&&c.opacity!='0'});
const n=e=>(e.getAttribute('aria-label')||e.innerText||e.className).replace(/\\s+/g,' ').slice(0,30);
es.forEach((e,i)=>{const a=e.getBoundingClientRect();if(a.left<T.left-1||a.right>T.right+1)out.push(n(e)+' ragt hinaus');
for(const f of es.slice(i+1)){if(e.contains(f)||f.contains(e))continue;const b=f.getBoundingClientRect(),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>2&&y>3)out.push(n(e)+' über '+n(f)+' ('+Math.round(x)+' px)')}});return out}"""
WIDTHS=[1200,1100,1001,1000,900,861,860,800,781,780,720,680,640,600,521,481,480,430,390]
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for name,lang,scheme,touch,bind in [('deutsch dunkel','de-DE','dark',False,False),('englisch hell','en-GB','light',False,False),('Touch','de-DE','dark',True,False),('Desk zeigt ein Projekt','de-DE','light',False,True),('Case offen','de-DE','dark',False,'case'),('Case und Projekt','de-DE','light',False,'beides')]:
        c=br.new_context(locale=lang,color_scheme=scheme,viewport={'width':1400,'height':900},has_touch=touch,is_mobile=touch); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(300)
        if bind:
            # A534: Filter und offener Case direkt im Stand, „Alle Projekte“ gibt es in der Kopfleiste nicht mehr
            ck(f'{name}: ohne Filter kein Chip',p.locator('.dpj__chip').count()==0)
            p.wait_for_timeout(1200); k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})"); w=json.loads(p.evaluate('k=>localStorage[k]',k))
            if bind!='case': w['deskProjects']={'':{'project':w['projects'][0]['id']}}
            if bind!=True:
                w.update(spheres=[{'id':'sp','name':'Privat'}],scenarios=[{'id':'k','name':'Bewerbung und Unterlagen','space':'sp','color':'#66afe1'}],windows=[*w['windows'],{'id':'case-k','name':'Bewerbung'}]); w['panels'].append({'id':'ck','name':'Jobs','tabs':[{'id':'t','url':'https://x.example/'}],'activeTab':'t','win':'case-k'})
            c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(300)
            if bind!='case': ck('Desk ist an ein Projekt gebunden',p.locator('.dpj.is-bound').count()==1)
            if bind!=True: ck('Rad „Case“ steht da',p.locator('.tb-casewheel').count()==1)
        for w in WIDTHS:
            p.set_viewport_size({'width':w,'height':900}); p.wait_for_timeout(350); r=p.evaluate(JS); ck(f'{name}, {w} px',not r,r[:5])
            OUT and p.screenshot(path=f"{OUT}/kopf_{name.replace(' ','_')}_{w}.png",clip={'x':0,'y':0,'width':w,'height':100})
        c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
