"""A543 (F-290): „Case schließen“ zurücknehmen, in der Meldung, mit Strg+Z und mit Alt+Z; neue Karten im Case eines Projekts gehören zum Projekt.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_zurueck_pruefen.py [Ordner für Bilder]"""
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
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else str(m)[:600],flush=True)
def pan(i,n,name): return {'id':i,'name':name,'set':i,'tabs':[{'id':f'{i}{k}','url':f'https://{i}{k}.example/'} for k in range(n)],'activeTab':f'{i}0'}
N={'a':'Jobsuche','b':'Unterlagen'}
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/'],'tidy':True} for x,n in N.items()]
PLAN={'tree':{'id':'s1'},'slots':{'s1':['a']},'pads':[{'sheets':['v2'],'active':'v2','place':{'x':.5,'y':.1,'w':.4,'h':.7}}]}
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang,touch in (('dark',(1500,1000),'de-DE',False),('light',(1000,1000),'en-GB',False),('dark',(1180,820),'de-DE',True)):
        nm=f'{theme}_{view[0]}'+('_touch' if touch else ''); de=lang[:2]=='de'; c=br.new_context(locale=lang,viewport={'width':view[0],'height':view[1]},has_touch=touch,is_mobile=touch,color_scheme=theme); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1000)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[pan('b',1,N['b'])],layouts={},preferred={},portalSets=SETS,spheres=[],projects=[{'id':'pp','name':'Webseite'}],scenarios=[{'id':'cc','name':'Bewerbung','space':'','sets':['a','b'],'project':'pp','plan':PLAN}],
          notes=[{'id':'n2','text':'Karte','created':1,'changed':1,'project':'pp'}],noteViews=[{'id':'v2','kind':'todo','name':'Aufgaben','ids':['n2']}])
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s);localStorage.setItem('esource.tours.auto','off')}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]
        D='case-cc'; mine=lambda s:(sorted((x['id'],x.get('set'),len(x['tabs'])) for x in s['panels'] if x.get('win')==D),{x:y for x,y in s['layouts'].items() if x.startswith(D)},[x['id'] for x in s.get('pads',[]) if x['desk']==D])
        p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('End'); p.wait_for_timeout(1500)
        p.locator('.pjcase .ccard .csets__call').first.click(); p.wait_for_timeout(1800); s0=state(); vor=mine(s0)
        ck(f'{nm}: Case ist offen, mit Portalen und Pad',len(vor[0])>=1 and len(vor[2])==1 and D in p.url,(vor,p.url)); shot(p,f'offen_{nm}')
        # Neue Karte im Pad
        inp=p.locator('[data-pad-id] input:visible').last
        if inp.count():
            inp.fill('Neu im Case'); inp.press('Enter'); n=[x for x in state()['notes'] if 'Neu im Case' in (x.get('text','')+x.get('title',''))]; ck('neue Karte gehört zum Projekt',len(n)==1 and n[0].get('project')=='pp',n)
        else: ck('Eingabe im Pad gefunden',False,p.locator('[data-pad-id]').first.inner_html()[:500])
        vor=mine(state()); zu=lambda:(p.locator('header .tb-center button',has_text='Case schließen' if de else 'Close case').first.evaluate('b=>b.click()'),p.wait_for_timeout(1100))
        zu(); s=state(); ck('geschlossen, freier Desk liegt da',mine(s)==([],{},[]) and D not in p.url,(mine(s),p.url))
        zurueck=p.locator('.toast button').first; ck('Meldung mit „Rückgängig“',zurueck.count()==1,p.locator('.toast').all_inner_texts()); shot(p,f'zu_{nm}')
        if zurueck.count():
            r=p.evaluate("()=>{const r=document.querySelector('.toast').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}"); ck('Meldung ganz im Fenster',r); y=p.evaluate("()=>document.querySelector('.toast').getBoundingClientRect().top"); ck('Meldung steht oben am Desk-Namen',y<160,y)
            zurueck.click(); p.wait_for_timeout(1500); s=state(); ck('Knopf bringt alles zurück',mine(s)==vor and D in p.url,(mine(s),vor)); shot(p,f'wieder_{nm}')
        for name,key in (('Strg+Z','Control+z'),('Alt+Z','Alt+z')):
            zu(); p.wait_for_timeout(2500); p.keyboard.press(key); p.wait_for_timeout(1500); s=state(); ck(f'{name} bringt alles zurück',mine(s)==vor and D in p.url,(mine(s),vor,p.url))
        ck('freier Desk unverändert',[x['id'] for x in s['panels'] if not x.get('win')]==['b'],s['panels']); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
