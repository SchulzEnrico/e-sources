"""A540 (F-290): Case-Vorlagen mit Plan und Pads im Dialog „Cases & Spaces“: speichern, ansehen, anlegen, rückgängig, aufrufen.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_vorlagen_pruefen.py [Ordner für Bilder]"""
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
N={'a':'Jobsuche','b':'Unterlagen'}
SETS=[{'id':x,'name':n,'sources':[],'seen':[f'https://{x}0.example/'],'tidy':True} for x,n in N.items()]
PLAN={'tree':{'dir':'row','sizes':[.6,.4],'children':[{'id':'s1'},{'dir':'col','sizes':[.5,.5],'children':[{'id':'s2'},{'id':'s3'}]}]},'slots':{'s1':['a'],'s2':['b']},'stage':'s1','pads':[{'sheets':['v2','v1'],'active':'v2','slot':'s3'}]}
FOC="()=>document.activeElement.outerHTML.slice(0,200)"
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang,touch in (('dark',(1500,1000),'de-DE',False),('light',(1500,1000),'de-DE',False),('dark',(700,900),'en-GB',False),('dark',(1180,820),'de-DE',True)):
        nm=f'{theme}_{view[0]}'+('_touch' if touch else ''); de=lang[:2]=='de'; c=br.new_context(locale=lang,viewport={'width':view[0],'height':view[1]},has_touch=touch,is_mobile=touch); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[{'id':'q','name':'Frei','tabs':[{'id':'q0','url':'https://frei.example/'}],'activeTab':'q0'}],layouts={},preferred={},portalSets=SETS,spheres=[{'id':'f','name':'Firma','color':'#66afe1','work':True},{'id':'v','name':'Privat','color':'#64a970'}],
          scenarios=[{'id':'m','name':'Bewerbung','space':'f','more':['v'],'sets':['a','b'],'project':'pp','plan':PLAN}],projects=[{'id':'pp','name':'Webseite'}],
          notes=[{'id':'n1','text':'geheim','created':1,'changed':1}],noteViews=[{'id':'v1','kind':'block','name':'Notizen Bewerbung','ids':['n1']},{'id':'v2','kind':'todo','name':'To-do Bewerbung','ids':['n1']}],pads=[]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]
        p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(1300)
        M='.overview__mode[role=slider], .overview__mode [role=slider]'; p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); p.locator(M).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900)
        for _ in range(9):
            if p.locator('.csets__box').count(): break
            p.locator(M).first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
        if not p.locator('.csets__box').count(): ck(f'{nm}: Cockpit „Collections“',False); shot(p,f'fehlt_{nm}'); continue
        p.locator('.csets__head button').first.click(); p.wait_for_timeout(500); G=p.locator('dialog.cases'); P=G.locator('.cases__tpls'); note=lambda:P.locator('.cases__tplnote')
        G.locator('.cases__tplsave').first.click(); p.wait_for_timeout(500); t=state()['caseTemplates'][0]
        ck(f'{nm}: „Als Vorlage“ speichert Plan, Spaces, Projekt, leere Sheets',t['plan']['slots']=={'s1':['Jobsuche'],'s2':['Unterlagen']} and [s['name'] for s in t['sheets']]==['To-do {case}','Notizen {case}'] and t['project']=='Webseite' and [m['name'] for m in t['more']]==['Privat'] and 'geheim' not in json.dumps(t),t)
        ck('Meldung nennt Collections und Pad','2 '+('Collections' if de else 'collections')+', 1 Pad'[:7 if de else 4] in note().inner_text(),note().inner_text())
        T=P.locator('.cases__tpl',has_text='Bewerbung').first; b=T.locator('button').first; b.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300); S=T.locator('.cases__tplshow')
        ck('Vorschau: kleines Bild mit 2 Slots und 1 Pad',S.locator('.ccard__slot').count()==2 and S.locator('.ccard__pad.is-fixed').count()==1 and S.locator('.ccard__slot.is-stage').count()==1)
        ck('Vorschau nennt Sheets und Projekt','To-do Bewerbung, Notizen Bewerbung' in S.inner_text() and 'Webseite' in S.inner_text(),S.inner_text()); S.scroll_into_view_if_needed(); shot(p,f'vorschau_{nm}')
        box=S.evaluate("e=>{const R=e.getBoundingClientRect();return [...e.querySelectorAll('*')].filter(x=>x.getBoundingClientRect().right>R.right+1).map(x=>x.className)}"); ck('nichts ragt heraus',not box,box)
        a=state(); T.locator('button').nth(1).focus(); p.keyboard.press('Enter'); p.wait_for_timeout(500); z=state(); C=[x for x in z['scenarios'] if x['id']!='m']
        ck('Anlegen: ein neuer Case mit Plan, der Desk bleibt',len(C)==1 and C[0]['name']=='Bewerbung 2' and C[0]['plan'].get('stage')=='s1' and C[0].get('more')==['v'] and C[0]['project']=='pp' and z['panels']==a['panels'] and z['windows']==a['windows'],C)
        neu=[v for v in z['noteViews'] if v['id'] not in('v1','v2') and v['name'].endswith('Bewerbung 2')]; ck('zwei leere Sheets mit dem neuen Namen',sorted(v['name'] for v in neu)==['Notizen Bewerbung 2','To-do Bewerbung 2'] and not any(v['ids'] for v in neu),neu)
        ck('Fokus steht auf „Aufrufen“',p.evaluate("()=>document.activeElement.textContent")==('Aufrufen' if de else 'Open') and note().locator('button').count()==2,p.evaluate(FOC)); note().scroll_into_view_if_needed(); shot(p,f'angelegt_{nm}')
        if touch: k44=note().evaluate("e=>[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)"); ck('Touch: Knöpfe gleich hoch, mindestens 44',min(k44)>=43.5 and max(k44)-min(k44)<1,k44)
        note().locator('button').nth(1).click(); p.wait_for_timeout(400); z=state(); ck('Rückgängig: Case und Sheets sind weg, der Dialog bleibt',len(z['scenarios'])==1 and len([v for v in z['noteViews'] if 'Bewerbung 2' in v['name']])==0 and G.is_visible(),z['scenarios'])
        T.locator('button').nth(1).click(); p.wait_for_timeout(500); note().locator('button').first.click(); p.wait_for_timeout(2600)
        ck('Aufrufen: eigener Desk, Dialog zu','win=case-' in p.url and p.locator('dialog.cases[open]').count()==0,p.url); z=state(); cw=[x for x in z['windows'] if x['id'].startswith('case-')]
        ck('mit zwei Collections und dem Pad am festen Platz',len(cw)==1 and len([x for x in z['panels'] if x.get('win')==cw[0]['id']])==2 and len([x for x in z['pads'] if x['desk']==cw[0]['id']])==1 and any(l.get('pads') for i,l in z['layouts'].items() if i.startswith(cw[0]['id'])),z.get('pads')); shot(p,f'desk_{nm}'); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
