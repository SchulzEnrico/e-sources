"""A521 (F-185): Library nach Herkunft filtern – Cockpit „Library“ und Library am Portal, hell, dunkel, englisch, iPhone, Tastatur, Löschen eines Imports.
Aufruf in web/: npx vite build && python3 scripts/herkunft_pruefen.py <Ordner für Bilder>"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'radar_tauschen_pruefen.py'),encoding='utf-8').read().split('with sync_playwright')[0])
STAND="""(eine)=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k)),o=(via,at,from)=>({via,at,...(from?{from}:{})});
 const h=[o('import','2026-11-22T16:55:00','ein ziemlich langer Dateiname aus Chrome vom Rechner.html'),o('import','2026-11-22T16:55:00','ein ziemlich langer Dateiname aus Chrome vom Rechner.html'),o('import','2026-12-24T09:00:00','safari.html'),o('hand','2026-12-01T10:00:00'),undefined];
 r.categories=[{id:'k',name:'Arbeit'},{id:'l',name:'Leer'}];r.bookmarks=h.map((x,i)=>({id:'b'+i,title:'Seite '+i,url:'https://s'+i+'.example/',category:i%2?'k':'',tags:[],panels:i<4?['p0']:[],...((eine?h[3]:x)?{origin:eine?h[3]:x}:{})}));localStorage.setItem(k,JSON.stringify(r))}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,vh,theme,loc,touch in [('hell',1440,900,'light','de-DE',0),('dunkel',1100,800,'dark','en-US',0),('ipad',1024,768,'light','de-DE',1),('iphone',390,844,'dark','de-DE',1)]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_); err=[]
        c=b.new_context(viewport={'width':vw,'height':vh},locale=loc,color_scheme=theme,has_touch=bool(touch),is_mobile=bool(touch),timezone_id='Europe/Berlin'); p=c.new_page(); p.on('pageerror',lambda e:err.append(str(e)))
        warte=lambda:(p.wait_for_selector('button.tb-gear',state='attached'),p.wait_for_timeout(1300)); p.goto(B); warte()
        def stand(eine): p.evaluate(SEED); p.evaluate(STAND,eine); p.reload(); warte()
        def cockpit():
            p.keyboard.press('Control+.'); p.wait_for_selector('.overview'); p.wait_for_timeout(500); w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home')
            for _ in range(12):
                p.wait_for_timeout(500)
                if p.locator('.srcc .srcc__sum').count(): return True
                w.focus(); p.keyboard.press('ArrowRight')
            return False
        def pruefe(wo,zeile,alle):
            s=p.locator('.bm-originpick select'); ck(f'{name}/{wo}: Feld da',s.count()==1)
            t=s.locator('option').all_inner_texts(); ck(f'{name}/{wo}: Importe zuerst, neueste oben','safari.html' in t[1] and t[1].startswith('24.12.2026') and '(2)' in t[2],t); ck(f'{name}/{wo}: Sprache',T('Von Hand','Saved by hand') in t[3],t)
            ck(f'{name}/{wo}: alle da',p.locator(zeile).count()==alle,p.locator(zeile).count())
            m=p.evaluate("()=>{const s=document.querySelector('.bm-originpick select').getBoundingClientRect(),f=document.querySelector('.bm-originpick').getBoundingClientRect(),e=(document.querySelector('.srcc__filter')||document.querySelector('.bm-search')).getBoundingClientRect();return [s.height,s.right-e.right,f.left-e.left,innerWidth-s.right]}"); ck(f'{name}/{wo}: so breit wie die Suche',abs(m[1])<2 and abs(m[2])<2 and m[3]>0,m); ck(f'{name}/{wo}: Höhe',m[0]>=(44 if touch else 28),m)
            s.focus(); s.select_option(index=2); p.wait_for_timeout(300); ck(f'{name}/{wo}: nur der Import',p.locator(zeile).count()==2,p.locator(zeile).count()); ck(f'{name}/{wo}: Fokus bleibt',p.evaluate("document.activeElement.closest('.bm-originpick')!==null")); p.screenshot(path=f'{OUT}herkunft_{name}_{wo}.png')
        stand(False); ck(f'{name}: Cockpit Library',cockpit()); pruefe('cockpit','.srcc__groups .srcc__row',5)
        if name=='hell':
            p.locator('.bm-pickbar__all input').check(); p.wait_for_timeout(200); ck('hell: Alle wählen nimmt nur den Import',p.locator('.srcc__groups input.bm-pick:checked').count()>=2 and '2' in p.locator('.bm-pickbar__count').inner_text(),p.locator('.bm-pickbar__count').inner_text())
            p.locator('.srcc__filter').fill('gibtesnicht'); p.wait_for_timeout(200); ck('hell: Suche ohne Treffer, Filter bleibt sichtbar',p.locator('.bm-originpick select').input_value()!='' and p.locator('.overview__empty').count()==1)
        if not touch:
            p.keyboard.press('Escape'); p.wait_for_timeout(200); p.reload(); warte()
            p.locator('[data-panel-id="p0"]').get_by_role('button',name='Library').first.click(); p.wait_for_selector('.bm-tools'); p.wait_for_timeout(500); pruefe('portal','.bm-item',4)
        stand(True); cockpit(); ck(f'{name}: eine Herkunft, kein Feld',p.locator('.bm-originpick').count()==0)
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
