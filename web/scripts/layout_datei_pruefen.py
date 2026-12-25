"""A512 (F-210): Notizen- und Aufgaben-Layouts als Datei speichern und laden – per Tastatur, in beiden Bereichen, falsche Datei.
A516: „Rückgängig“ nach dem Laden, auch bei Board-Vorlagen; Desk-Layouts als Datei.
Aufruf in web/: npx vite build && python3 scripts/layout_datei_pruefen.py <Ordner für Bilder>"""
import sys,os,http.server,threading,json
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
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 r.panels=[{id:'a',name:'Liste',tabs:[{id:'a0'}],activeTab:'a0'}];r.windows=[];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};
 r.pads=[];r.padDesks={};r.deskNotes={};localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk"}')}"""
WS="()=>JSON.parse(localStorage.getItem('esource.workspace.v8'))"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--lang=de-DE'],**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,theme,loc in [('hell',1440,'light','de-DE'),('mittel',1100,'dark','de-DE'),('schmal',820,'dark','de-DE'),('englisch',1440,'light','en-US')]:
        de=loc=='de-DE'
        c=b.new_context(viewport={'width':vw,'height':900},locale=loc,color_scheme=theme,timezone_id='Europe/Berlin',accept_downloads=True); c.route(lambda u:not u.startswith('http://127.0.0.1') and not u.startswith('blob:'),lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html'))
        p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
        p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(700); p.evaluate(SEED); p.reload(); p.wait_for_selector('main section[data-panel-id="a"]'); p.wait_for_timeout(900)
        def cockpit():
            p.keyboard.press('Control+k'); p.wait_for_timeout(500); p.keyboard.type('Layouts'); p.wait_for_timeout(700)
            p.locator('[role=option]',has_text='Eine ganze Belegung eines Desks' if de else 'A complete arrangement of a desk').first.click(); p.wait_for_timeout(900)
        cockpit(); files={}
        # A516: Desk-Layouts
        g=p.locator('.lc__layouts'); cards=g.locator('.lc__card'); k0=cards.count(); fokus="()=>document.activeElement.matches('.lc__card.is-sel')&&!!document.activeElement.closest('.lc__layouts')"
        p.locator('#lc-file').focus()
        with p.expect_download() as dl: p.keyboard.press('Enter')
        df=dl.value.path(); j=json.load(open(df)); ck(f'{name}/desk: gespeichert, Meldung am Ort',dl.value.suggested_filename=='e-sources-desk-layout-layout-1.json' and [x['name'] for x in j['content']['panels']]==['Liste'] and dl.value.suggested_filename in g.locator('.layouts__undo').inner_text(),dl.value.suggested_filename)
        ck(f'{name}/desk: Fokus bleibt',p.evaluate('()=>document.activeElement.id')=='lc-file')
        vor=p.evaluate(WS)
        with p.expect_file_chooser() as fc: p.locator('#lc-load').focus(); p.keyboard.press('Enter')
        fc.value.set_files(df); p.wait_for_timeout(500); w=p.evaluate(WS)
        ck(f'{name}/desk: geladen, Desk unverändert, Fokus auf der neuen Karte',cards.count()==k0+1 and w['panels']==vor['panels'] and len(w['deskLayouts']['']['list'])==2 and p.evaluate(fokus),(cards.count(),k0))
        ck(f'{name}/desk: Rückgängig am Ort',g.locator('#lc-file-undo').count()==1,g.locator('.layouts__undo').all_inner_texts()); p.screenshot(path=f'{OUT}datei_{name}_desklayout.png')
        g.locator('#lc-file-undo').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(500); w=p.evaluate(WS)
        ck(f'{name}/desk: wieder weg, Fokus auf der Karte von vorher',cards.count()==k0 and w['panels']==vor['panels'] and p.evaluate(fokus),cards.count())
        g.locator('input[type=file]').set_input_files({'name':'x.json','mimeType':'application/json','buffer':b'{"format":"e-sources-slot"}'}); p.wait_for_timeout(300)
        ck(f'{name}/desk: falsche Datei wird erklärt',('Slot laden' if de else 'Load slot') in g.locator('[role=alert]').inner_text())
        r=g.evaluate("e=>{const b=e.getBoundingClientRect();const x=[...e.querySelectorAll('button')].filter(q=>q.offsetParent).map(q=>q.getBoundingClientRect());return {raus:x.some(q=>q.right>b.right+1||q.left<b.left-1),auf:x.some((q,i)=>x.some((z,j)=>j>i&&q.left<z.right-1&&q.right>z.left+1&&q.top<z.bottom-1&&q.bottom>z.top+1))}}")
        ck(f'{name}/desk: nichts läuft hinaus oder überlagert',not r['raus'] and not r['auf'],r)
        g.locator('input[type=file]').set_input_files(df); p.wait_for_timeout(500); g.locator('.lc__switch').click(); p.wait_for_timeout(1200); w=p.evaluate(WS)
        ck(f'{name}/desk: Wechseln zeigt das geladene Layout',[x['name'] for x in w['panels']]==['Liste'] and w['panels'][0]['id']!='a',w['panels'])
        for realm,pre in (('board','nl-'),('tasks','tl-')):
            n=f'{name}/{realm}'; g=p.locator('.lc__group.nl--tasks' if realm=='tasks' else '.lc__group.nl:not(.nl--tasks)')
            ck(f'{n}: Gruppe da',g.count()==1)
            card=g.locator('.lc__card',has_text='Fokus' if de else 'Focus').first; card.focus(); p.keyboard.press('Space'); p.wait_for_timeout(150)
            k=p.locator(f'#{pre}file'); k.focus()
            with p.expect_download() as dl: p.keyboard.press('Enter')
            f=json.load(open(dl.value.path())); files[realm]=dl.value.path()
            ck(f'{n}: mitgeliefertes Layout gespeichert',dl.value.suggested_filename==f"e-sources-{'aufgaben' if realm=='tasks' else 'notizen'}-layout-{'fokus' if de else 'focus'}.json" and [s['kind'] for x in f['layout']['pads'] for s in x['sheets']]==['kanban','todo'],dl.value.suggested_filename)
            ck(f'{n}: Meldung am Ort, Fokus bleibt',dl.value.suggested_filename in g.locator('.layouts__undo').inner_text() and p.evaluate('()=>document.activeElement.id')==pre+'file')
            vor=p.evaluate(WS); n0=len(vor.get('noteViews') or []); ids0=g.locator('.lc__card').count()
            with p.expect_file_chooser() as fc: p.locator(f'#{pre}load').focus(); p.keyboard.press('Enter')
            fc.value.set_files(files[realm]); p.wait_for_timeout(500); u=g.locator(f'#{pre}undo')
            ck(f'{n}: nach dem Laden steht Rückgängig am Ort',u.count()==1 and g.locator('.layouts__undo').count()==1 and g.locator('.lc__card').count()==ids0+1,g.locator('.layouts__undo').all_inner_texts())
            if realm=='board': u.scroll_into_view_if_needed(); p.screenshot(path=f'{OUT}datei_{name}_undo.png')
            u.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(500); w=p.evaluate(WS)
            ck(f'{n}: Rückgängig nimmt Layout und Sheets weg',g.locator('.lc__card').count()==ids0 and (w.get('noteViews') or [])==(vor.get('noteViews') or []) and (w.get('pads') or [])==(vor.get('pads') or []),(g.locator('.lc__card').count(),len(w.get('noteViews') or [])))
            ck(f'{n}: Fokus auf der Karte von vorher',p.evaluate("()=>document.activeElement.matches('.lc__card.is-sel')&&!!document.activeElement.closest('.nl')"),p.evaluate('()=>document.activeElement.outerHTML.slice(0,200)'))
            with p.expect_file_chooser() as fc: p.locator(f'#{pre}load').focus(); p.keyboard.press('Enter')
            fc.value.set_files(files[realm]); p.wait_for_timeout(700)
            w=p.evaluate(WS); d=w['deskNotes'][''][realm]; new=d['list'][-1]
            ck(f'{n}: geladen, zwei leere Sheets, aktives Layout unverändert',len(w['noteViews'])==n0+2 and new['id']!=d['active'] and len(new['saved']['pads'])==2 and (w.get('pads') or [])==(vor.get('pads') or []),d)
            ck(f'{n}: Fokus auf der neuen Karte',p.evaluate("()=>document.activeElement.matches('.lc__card.is-sel')&&!!document.activeElement.closest('.nl')"))
            g.scroll_into_view_if_needed(); p.wait_for_timeout(200); p.screenshot(path=f'{OUT}datei_{name}_{realm}.png')
            ck(f'{n}: Arten der Sheets in der Sprache der Oberfläche',('To-do-Liste' in g.inner_text())==de)
            r=g.evaluate("e=>{const b=e.getBoundingClientRect();const x=[...e.querySelectorAll('button')].filter(q=>q.offsetParent).map(q=>q.getBoundingClientRect());return {raus:x.some(q=>q.right>b.right+1||q.left<b.left-1),auf:x.some((q,i)=>x.some((z,j)=>j>i&&q.left<z.right-1&&q.right>z.left+1&&q.top<z.bottom-1&&q.bottom>z.top+1))}}")
            ck(f'{n}: nichts läuft hinaus oder überlagert',not r['raus'] and not r['auf'],r)
            bad_file=files['board'] if realm=='tasks' else {'name':'x.json','mimeType':'application/json','buffer':b'{"a":1}'}
            with p.expect_file_chooser() as fc: p.locator(f'#{pre}load').focus(); p.keyboard.press('Enter')
            fc.value.set_files(bad_file); p.wait_for_timeout(400); t=g.locator('[role=alert]').inner_text()
            ck(f'{n}: falsche Datei wird erklärt',('Notes & Docs Desk' if realm=='tasks' else ('kein Notizen-Layout' if de else 'not a notes layout')) in t,t)
        # A516: Board-Vorlagen
        g=p.locator('.lc__group.bt'); cards=g.locator('.lc__card'); k0=cards.count()
        with p.expect_download() as dl: g.get_by_role('button',name='Als Datei speichern' if de else 'Save as file').click()
        vf=dl.value.path(); g.locator('input[type=file]').set_input_files(vf); p.wait_for_timeout(500)
        ck(f'{name}: Vorlage geladen, Rückgängig am Ort',cards.count()==k0+1 and g.locator('#bt-undo').count()==1 and len(p.evaluate(WS).get('boardTemplates') or [])==1,g.locator('.layouts__undo').all_inner_texts())
        ck(f'{name}: Fokus auf der neuen Vorlage',p.evaluate("()=>document.activeElement.matches('.lc__card.is-sel')&&!!document.activeElement.closest('.bt')"))
        g.locator('#bt-undo').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(500)
        ck(f'{name}: Vorlage wieder weg, Fokus auf der Karte von vorher',cards.count()==k0 and not p.evaluate(WS).get('boardTemplates') and p.evaluate("()=>document.activeElement.matches('.lc__card.is-sel')&&!!document.activeElement.closest('.bt')"))
        g=p.locator('.lc__group.nl:not(.nl--tasks)'); g.locator('.lc__card.is-sel').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(1200)
        w=p.evaluate(WS); d=w['deskNotes']['']['board']; ck(f'{name}: Enter wechselt, zwei Pads liegen auf dem Desk',d['active']==d['list'][-1]['id'] and sum(1 for x in w['pads'] if not x.get('tasks'))==2,d)
        p.keyboard.press('Escape'); p.wait_for_timeout(700); p.screenshot(path=f'{OUT}datei_{name}_desk.png')
        p.reload(); p.wait_for_timeout(1200); w=p.evaluate(WS); ck(f'{name}: nach dem Neuladen alles da',len(w['deskNotes']['']['board']['list'])==2 and len(w['deskNotes']['']['tasks']['list'])==2)
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
