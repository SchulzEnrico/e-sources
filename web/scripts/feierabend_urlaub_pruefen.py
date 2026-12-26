"""A542 (F-116): Private Spaces ruhen bei der Arbeit, Urlaub im Dialog „Cases & Spaces“.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/feierabend_urlaub_pruefen.py [Ordner für Bilder]"""
import http.server,threading,os,sys,json,datetime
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
def pan(i,name,**x): return {'id':i,'name':name,'tabs':[{'id':i+'0','url':f'https://{i}.example/'}],'activeTab':i+'0',**x}
FOC="()=>document.activeElement.outerHTML.slice(0,200)"
T=datetime.date.today(); iso=lambda k:(T+datetime.timedelta(k)).isoformat()
def shot(p,n): OUT and p.screenshot(path=f'{OUT}/{n}.png')
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    for theme,view,lang,touch in (('dark',(1500,1000),'de-DE',False),('light',(1500,1000),'de-DE',False),('dark',(900,1000),'en-GB',False),('dark',(1180,820),'de-DE',True)):
        nm=f'{theme}_{view[0]}'+('_touch' if touch else ''); de=lang[:2]=='de'; c=br.new_context(locale=lang,viewport={'width':view[0],'height':view[1]},has_touch=touch,is_mobile=touch); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); p.wait_for_timeout(1200)
        k=p.evaluate("()=>Object.keys(localStorage).find(k=>{try{return Array.isArray(JSON.parse(localStorage[k]).panels)}catch{return false}})")
        w=json.loads(p.evaluate('k=>localStorage[k]',k)); w.update(panels=[pan('a','Mail',sphere='f'),pan('b','Familie',sphere='v'),pan('d','Karten')],layouts={},preferred={},portalSets=[],spheres=[{'id':'f','name':'Firma','work':True},{'id':'v','name':'Privat'}],scenarios=[],pads=[]); w.pop('closed',None); w.setdefault('look',{})['theme']=theme
        c.add_init_script("try{if(!sessionStorage.seed){sessionStorage.seed=1;localStorage.setItem(%s,%s)}}catch{}"%(json.dumps(k),json.dumps(json.dumps(w)))); q=c.new_page(); p.close(); p=q; p.goto(B); p.wait_for_timeout(2200)
        state=lambda:(p.wait_for_timeout(500),json.loads(p.evaluate("k=>localStorage[k]",k)))[1]
        rest=lambda:p.evaluate("()=>[...document.querySelectorAll('.win--offwork')].map(x=>x.getAttribute('data-panel-id'))")
        p.keyboard.press('Escape'); p.wait_for_timeout(300)
        ck(f'{nm}: am Anfang ruht nichts',rest()==[],rest())
        def dialog():
            p.keyboard.press('Control+k'); p.wait_for_timeout(500)
            if not p.locator('dialog.cases').count(): p.evaluate("()=>window.dispatchEvent(new CustomEvent('esource:cases'))"); p.wait_for_timeout(500)
        # Dialog über die Suche
        def cases():
            for sel in ('[data-find] input','.find input','input[type=search]'):
                if p.locator(sel).count(): p.locator(sel).first.fill('Cases & Spaces' if de else 'Cases & spaces'); p.wait_for_timeout(700); p.keyboard.press('Enter'); p.wait_for_timeout(800); break
        dialog(); 
        if not p.locator('dialog.cases').count(): cases()
        G=p.locator('dialog.cases')
        if not G.count(): ck('Dialog geht auf',False,p.evaluate(FOC)); shot(p,f'fehlt_{nm}'); continue
        ck('Haken nur am Space ohne „Arbeit“',G.locator('section[data-space=f] .cases__priv').count()==0 and G.locator('section[data-space=v] .cases__priv').count()==1)
        G.locator('section[data-space=v] .cases__priv input').focus(); p.keyboard.press('Space'); z=state(); ck('Haken gespeichert, Fokus bleibt',z['spheres'][1].get('priv') is True and 'checkbox' in p.evaluate(FOC),z['spheres'])
        shot(p,f'space_{nm}'); V=G.locator('.cases__vac'); V.scroll_into_view_if_needed()
        ein=V.locator('form button'); ein.click(); ck('leer: sagt, was fehlt',V.locator('[role=alert]').count()==1)
        D=V.locator('input[type=date]'); D.nth(0).fill(iso(3)); D.nth(1).fill(iso(1)); ein.click(); ck('falsche Reihenfolge wird gesagt',V.locator('[role=alert]').count()==1 and not state().get('vacation'))
        D.nth(0).fill(iso(0)); D.nth(1).fill(iso(9)); D.nth(1).focus(); p.keyboard.press('Enter'); z=state(); ck('Urlaub eingetragen',z.get('vacation')==[{'from':iso(0),'to':iso(9)}],z.get('vacation')); ck('Fokus im ersten Feld, Felder leer','type="date"' in p.evaluate(FOC) and D.nth(0).input_value()=='',p.evaluate(FOC))
        V.scroll_into_view_if_needed(); shot(p,f'urlaub_{nm}'); V.locator('.cases__vacrow button').click(); p.wait_for_timeout(200); ck('Entfernen, Fokus auf „Rückgängig“',not state().get('vacation') and 'help__run' in p.evaluate(FOC),p.evaluate(FOC)); p.keyboard.press('Enter'); ck('Rückgängig',len(state().get('vacation',[]))==1)
        G.locator('.help__foot button, .dialog-foot button, footer button').first.click(); p.wait_for_timeout(300); z=state(); ck('Zurücksetzen nimmt Urlaub und Haken zurück',not z.get('vacation') and not z['spheres'][1].get('priv'),[z.get('vacation'),z['spheres']]); G.locator('section[data-space=v] .cases__priv input').check(); D.nth(0).fill(iso(0)); D.nth(1).fill(iso(9)); ein.click(); p.wait_for_timeout(300); V.scroll_into_view_if_needed()
        ck('nichts ragt heraus',p.evaluate("()=>{const d=document.querySelector('dialog.cases'),R=d.getBoundingClientRect();return [...d.querySelectorAll('.cases__vac *,.cases__priv')].every(e=>e.getBoundingClientRect().right<=R.right+1)}"))
        if touch: k44=p.evaluate("()=>[...document.querySelectorAll('.cases__vac button,.cases__vac input,.cases__priv')].filter(b=>b.getBoundingClientRect().height<43.5).map(b=>b.className+b.getBoundingClientRect().height)"); ck('Touch: mindestens 44 hoch',not k44,k44)
        G.locator('.help__x').first.click(); p.wait_for_timeout(900)
        ck('Urlaub: die Arbeit ruht, Privates ist da',rest()==['a'],rest()); R=p.locator('.tb-awbox [role=slider]').first; ck('Rad sagt „Urlaub“',('Urlaub' if de else 'Vacation') in (R.get_attribute('aria-valuetext') or '')+p.locator('.tb-awbox').first.inner_text(),R.get_attribute('aria-valuetext')); shot(p,f'desk_urlaub_{nm}')
        p.keyboard.press('Alt+Shift+F'); p.wait_for_timeout(500); A=p.locator('.tb-awask'); ck('fragt nach Urlaub',A.count()==1 and ('Du hast Urlaub' if de else 'on vacation') in A.inner_text(),A.count() and A.inner_text()); shot(p,f'frage_{nm}')
        p.keyboard.press('Enter'); p.wait_for_timeout(900); z=state(); mid=int(datetime.datetime.combine(T+datetime.timedelta(1),datetime.time()).timestamp()*1000); ck('Arbeit bis Mitternacht',z.get('afterWork')=={'off':False,'until':mid},z.get('afterWork')); ck('bei der Arbeit ruht Privates',rest()==['b'],rest())
        H1=p.locator('[data-panel-id=b] .win__hidden'); ck('Portal sagt, warum',('bis zum Feierabend' if de else 'off duty') in H1.inner_text(),H1.inner_text()); shot(p,f'desk_arbeit_{nm}')
        H1.locator('button').evaluate('b=>b.click()'); p.wait_for_timeout(800); ck('Knopf im Portal: wieder Urlaub',rest()==['a'] and not state().get('afterWork'),rest()); c.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
