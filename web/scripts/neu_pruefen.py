"""A486: Rad „New“ in jeder Ansicht – Pads entstehen sichtbar, Slots und Portale führen nach „Sources“.
Aufruf in web/: npx vite build && python3 scripts/neu_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'; bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SEED="""m=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=['a','b'].map(i=>({...r.panels[0],id:i,name:'P-'+i,tabs:[{id:i+'0'}],activeTab:i+'0',win:undefined,areaName:undefined}));
 r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};r.pads=[];r.padDesks={};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':m}))}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'])
    for m in ['desk','notes','tasks','projects']:
        for was in ['pad','slot','portal']:
            c=b.new_context(viewport={'width':1728,'height':960},locale='de-DE'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
            p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
            p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(900); p.evaluate(SEED,m); p.reload(); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200)
            rad=p.locator('.tb-newwheel--ui'); soll='Pad' if m in('notes','tasks') else 'Slot'
            st=lambda:p.evaluate("""()=>{const r=JSON.parse(localStorage.getItem('esource.workspace.v8'));const s=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
              return {pads:(r.pads||[]).length,panels:r.panels.length,padSicht:[...document.querySelectorAll('[data-pad-id]')].filter(s).length,mode:JSON.parse(localStorage.getItem('esource.deskMode.v1')||'{}')[''],fit:!!document.querySelector('.tb-fit')}}""")
            if was=='pad': ck(f'{m}: Rad steht auf „{soll}“',(rad.get_attribute('aria-valuetext') or '').startswith(soll),rad.get_attribute('aria-valuetext'))
            v=st(); rad.focus()
            order=['Desk','Slot','Pad','Portal']; ziel={'pad':'Pad','slot':'Slot','portal':'Portal'}[was]
            n=order.index(ziel)-order.index(soll)
            for _ in range(abs(n)): p.keyboard.press('ArrowRight' if n>0 else 'ArrowLeft'); p.wait_for_timeout(120)
            p.keyboard.press('Enter'); p.wait_for_timeout(350)
            name={'pad':'Neues Pad','slot':'Neue Spalte','portal':'Neues Portal'}[was]
            it=p.locator('.menu__list [role=menuitem]',has_text=name).first
            if not it.count(): ck(f'{m}/{was}: Menüpunkt „{name}“',False,p.locator('.menu__list').all_inner_texts()); continue
            it.click(); p.wait_for_timeout(900); w=st(); p.screenshot(path=f'{OUT}{m}_{was}.png')
            if was=='pad': ck(f'{m}: neues Pad ist zu sehen',w['pads']>v['pads'] and w['padSicht']>v['padSicht'],(v,w))
            else: ck(f'{m}: {was} entsteht und „Sources“ ist zu sehen',w['panels']==v['panels']+1 and (w['mode'] or 'desk')=='desk',(v,w))
            ck(f'{m}/{was}: keine Fehler',not err,err); c.close()
    b.close()
print('Fehler:',bad); sys.exit(bool(bad))
