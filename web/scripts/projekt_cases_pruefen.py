"""A538 (F-290, P12): Case am Steckbrief eines Projekts anlegen, aufrufen, im Cockpit bearbeiten, herausnehmen und wieder zuordnen.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/projekt_cases_pruefen.py [Ordner für Bilder]"""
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
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else str(m)[:600])
def pan(i,n,name): return {'id':i,'name':name,'set':i,'tabs':[{'id':f'{i}{k}','url':f'https://{i}{k}.example/'} for k in range(n)],'activeTab':f'{i}0'}
N={'a':'Jobsuche','b':'Unterlagen'}
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/'],'tidy':True} for x,n in N.items()]
FOC="()=>document.activeElement.outerHTML.slice(0,200)"
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang,touch in (('dark',(1500,1000),'de-DE',False),('light',(1500,1000),'de-DE',False),('dark',(900,1000),'en-GB',False),('dark',(1180,820),'de-DE',True)):
        nm=f'{theme}_{view[0]}'+('_touch' if touch else ''); de=lang[:2]=='de'; c=br.new_context(locale=lang,viewport={'width':view[0],'height':view[1]},has_touch=touch,is_mobile=touch); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[pan('a',1,N['a'])],layouts={},preferred={},portalSets=SETS,spheres=[],scenarios=[{'id':'alt','name':'Alltag','space':'','sets':['b']}],projects=[{'id':'pp','name':'Webseite'}],
          notes=[{'id':'n1','text':'Idee','created':1,'changed':1,'project':'pp'},{'id':'n2','text':'Karte','created':1,'changed':1,'project':'pp'}],noteViews=[{'id':'v1','kind':'block','name':'Ideen','ids':['n1']},{'id':'v2','kind':'todo','name':'Aufgaben Webseite','ids':['n2']}],pads=[]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]
        def projekte():
            p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('End'); p.wait_for_timeout(1800); shot(p,f'projekte_{nm}')
        projekte(); S=p.locator('.pjcase').first
        if not S.count(): ck(f'{nm}: Bereich „Cases“ am Steckbrief',False,p.url); shot(p,f'fehlt_{nm}'); continue
        S.scroll_into_view_if_needed(); ck(f'{nm}: Bereich steht da, noch ohne Case',S.locator('.ccard').count()==0)
        S.locator('.pjcase__new').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300); F=S.locator('.pjcase__form')
        ck('Name ist vorausgefüllt und im Fokus',F.locator('.pjcase__name input').input_value()=='Webseite' and 'maxlength' in p.evaluate(FOC),p.evaluate(FOC)); t=F.inner_text(); ck('Collections, Notizen, Tasks stehen zur Wahl',all(x in t for x in ('Jobsuche','Unterlagen','Ideen','Aufgaben Webseite')),t); shot(p,f'formular_{nm}')
        F.locator('.pjcase__name input').fill(''); p.keyboard.press('Enter'); p.wait_for_timeout(200); ck('Name fehlt: sagt es am Ort',F.locator('[role=alert]').count()==1); F.locator('.pjcase__name input').fill('Recherche')
        for x in ('Jobsuche','Ideen','Aufgaben Webseite'): F.locator('.csets__pick label',has_text=x).first.click()
        F.locator('button[type=submit]').click(); p.wait_for_timeout(500); C=S.locator('.ccard').first; x=state()['scenarios'][-1]
        ck('angelegt mit Projekt, Collection und zwei Pads',x.get('project')=='pp' and x.get('sets')==['a'] and len(x['plan']['pads'])==2,x); ck('Fokus auf „Aufrufen“, Bild zeigt drei Plätze','csets__call' in p.evaluate(FOC) and C.locator('.ccard__slot').count()==1 and C.locator('.ccard__pad').count()==2,p.evaluate(FOC)); shot(p,f'karte_{nm}')
        S.locator('.csets__note button').click(); p.wait_for_timeout(300); ck('Rückgängig nimmt ihn wieder weg',S.locator('.ccard').count()==0 and 'pjcase__new' in p.evaluate(FOC),p.evaluate(FOC))
        S.locator('.pjcase__new').click(); p.wait_for_timeout(200); p.keyboard.press('Escape'); p.wait_for_timeout(200); ck('Esc schließt nur das Formular',S.locator('.pjcase__form').count()==0 and 'pjcase__new' in p.evaluate(FOC),p.evaluate(FOC))
        S.locator('.pjcase__new').click(); p.wait_for_timeout(200); F.locator('.csets__pick label',has_text='Jobsuche').first.click(); F.locator('.csets__pick label',has_text='Recherche · Webseite' if de else 'Webseite').first.click(); F.locator('button[type=submit]').click(); p.wait_for_timeout(500)
        S.locator('.pjcase__have select').select_option(label='Alltag'); p.wait_for_timeout(400); ck('vorhandener Case zugeordnet',S.locator('.ccard').count()==2 and S.locator('.pjcase__have').count()==0)
        S.locator('.ccard',has_text='Alltag').locator('.pjcase__out').click(); p.wait_for_timeout(400); ck('herausgenommen, der Case bleibt',S.locator('.ccard').count()==1 and any(z['id']=='alt' and 'project' not in z for z in state()['scenarios']))
        ck('nichts ragt heraus',p.evaluate("()=>{const b=document.querySelector('.pjcase'),R=b.getBoundingClientRect();return [...b.querySelectorAll('button,span,select,li,label')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.right<=R.right+1})}"))
        if touch: k44=p.evaluate("()=>[...document.querySelectorAll('.pjcase button')].filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.className+b.getBoundingClientRect().height)"); ck('Touch: Knöpfe mindestens 44 hoch',not k44,k44)
        S.locator('.pjcase__edit').first.click(); p.wait_for_timeout(1400); ck('„In Collections bearbeiten“ öffnet das Cockpit am Case','csets__plan' in p.evaluate(FOC),p.evaluate(FOC)); ck('die Karte nennt das Projekt','Webseite' in (p.locator('.overview .ccard__project').first.inner_text() if p.locator('.overview .ccard__project').count() else '')); shot(p,f'cockpit_{nm}')
        p.keyboard.press('Escape'); p.wait_for_timeout(500); p.keyboard.press('Escape'); p.wait_for_timeout(700); S=p.locator('.pjcase').first; ck('zweimal Esc führt zurück ins Projekt',p.locator('.overview').count()==0); S.locator('.csets__call').first.click(); p.wait_for_timeout(2500); ck('Aufrufen öffnet den Case als eigenen Desk','win=case-' in p.url,p.url); shot(p,f'desk_{nm}'); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
