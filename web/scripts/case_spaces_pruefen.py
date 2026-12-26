"""A539 (F-290): Ein Case in mehreren Spaces, im Cockpit „Collections“ und im Dialog „Cases & Spaces“.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/case_spaces_pruefen.py [Ordner für Bilder]"""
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
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[pan('a',1,N['a'])],layouts={},preferred={},portalSets=SETS,spheres=[{'id':'f','name':'Firma','color':'#66afe1','work':True},{'id':'v','name':'Privat','color':'#64a970'}],scenarios=[{'id':'m','name':'Mail','space':'','sets':['b']},{'id':'u','name':'Urlaub','space':'v','sets':['a']}],projects=[{'id':'pp','name':'Webseite'}],
          notes=[{'id':'n1','text':'Idee','created':1,'changed':1,'project':'pp'},{'id':'n2','text':'Karte','created':1,'changed':1,'project':'pp'}],noteViews=[{'id':'v1','kind':'block','name':'Ideen','ids':['n1']},{'id':'v2','kind':'todo','name':'Aufgaben Webseite','ids':['n2']}],pads=[]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]
        p.keyboard.press('Escape'); p.wait_for_timeout(300); p.locator('header .tb-mode[role=slider]').first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(1300)
        M='.overview__mode[role=slider], .overview__mode [role=slider]'; p.locator('.focus-meter').first.click(); p.wait_for_timeout(900); p.locator(M).first.focus(); p.keyboard.press('Home'); p.wait_for_timeout(900)
        for _ in range(9):
            if p.locator('.csets__box').count(): break
            p.locator(M).first.focus(); p.keyboard.press('ArrowDown'); p.wait_for_timeout(900)
        sec=lambda n:p.locator('.ccard__space').filter(has=p.locator('.ccard__spacename',has_text=n)); mail=lambda:next(z for z in state()['scenarios'] if z['id']=='m')
        if not p.locator('.csets__box').count(): ck(f'{nm}: Cockpit „Collections“',False); shot(p,f'fehlt_{nm}'); continue
        X=p.locator('.ccard',has_text='Mail').first; b=X.locator('.cspace__btn'); ck(f'{nm}: Knopf „Space …“ an der Karte',b.count()==1 and b.inner_text().strip().startswith('Space'))
        b.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(300); K=X.locator('.cspace__pick'); ck('Haken je Space, keiner gesetzt',K.locator('input').count()==2 and K.locator('input:checked').count()==0); K.locator('input').first.focus(); p.keyboard.press('Space'); p.wait_for_timeout(500)
        ck('erster Space: Karte wandert, Auswahl bleibt offen, Fokus bleibt',sec('Firma').locator('.ccard').count()==1 and p.locator('.cspace__pick').count()==1 and p.evaluate("()=>document.activeElement.value")=='f',p.evaluate(FOC))
        p.keyboard.press('Tab'); p.keyboard.press('Space'); p.wait_for_timeout(500); z=mail(); ck('zweiter Space dazu',z['space']=='f' and z.get('more')==['v'],z)
        ck('eine Karte, im anderen Space ein Hinweis',p.locator('.ccard',has_text='Mail').count()==1 and sec('Privat').locator('.cspace__also').count()==1 and 'Firma' in sec('Privat').locator('.cspace__also').inner_text()); ck('sagt, wann er im Feierabend ruht',('Feierabend' if de else 'Off duty') in p.locator('.cspace__pick').inner_text()); shot(p,f'offen_{nm}')
        p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Esc schließt nur die Auswahl, Fokus am Knopf',p.locator('.cspace__pick').count()==0 and p.locator('.overview').count()==1 and 'cspace__btn' in p.evaluate(FOC),p.evaluate(FOC)); ck('Knopf nennt beide','Firma, Privat' in p.locator('.ccard',has_text='Mail').locator('.cspace__btn').inner_text())
        A=sec('Privat').locator('.cspace__also'); A.scroll_into_view_if_needed(); shot(p,f'hinweis_{nm}'); A.locator('.help__run').click(); p.wait_for_timeout(400); ck('„Dorthin“ führt zur Karte','data-spacebtn="m"' in p.evaluate(FOC),p.evaluate(FOC))
        ck('nichts ragt heraus',p.evaluate("()=>[...document.querySelectorAll('.ccard,.cspace__also')].every(c=>{const R=c.getBoundingClientRect();return [...c.querySelectorAll('button,span,select,li,label')].every(e=>e.closest('.sr-only')||e.getBoundingClientRect().right<=R.right+1)})"))
        if touch: k44=p.evaluate("()=>[...document.querySelectorAll('.cspace__btn,.cspace__also button')].filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.className+b.getBoundingClientRect().height)"); ck('Touch: Knöpfe mindestens 44 hoch',not k44,k44)
        # Dialog: gleicher Aufbau; Space löschen lässt den Case im anderen
        p.locator('.csets__head button').click(); p.wait_for_timeout(500); G=p.locator('dialog.cases'); V=G.locator('section[data-space=v]'); ck('Dialog: Zeile unter Firma, Hinweis unter Privat',G.locator('section[data-space=f] .cspace__btn').count()==1 and V.locator('.cspace__also').count()==1); V.scroll_into_view_if_needed(); shot(p,f'dialog_{nm}')
        V.locator('.cspace__also .help__run').click(); p.wait_for_timeout(300); ck('auch hier „Dorthin“','data-spacebtn="m"' in p.evaluate(FOC),p.evaluate(FOC)); p.keyboard.press('Enter'); p.wait_for_timeout(300); p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Esc schließt nur die Auswahl, der Dialog bleibt',G.locator('.cspace__pick').count()==0 and G.count()==1 and G.is_visible())
        G.locator('section[data-space=f] > .cases__row button[data-del]').first.click(); G.locator('.cases__ask button').first.click(); p.wait_for_timeout(400); z=mail(); ck('Space gelöscht: Case bleibt in Privat',z['space']=='v' and 'more' not in z,z)
        G.locator('.cases__undo button').click(); p.wait_for_timeout(400); z=mail(); ck('Rückgängig: wieder in beiden',z['space']=='f' and z.get('more')==['v'],z)
        G.locator('.help__x').first.click(); p.wait_for_timeout(500); sec('Privat').locator('.cspace__also .csets__call').click(); p.wait_for_timeout(2300); ck('Aufrufen geht auch am Hinweis','win=case-m' in p.url,p.url); shot(p,f'desk_{nm}'); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
