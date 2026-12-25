"""A520 (F-153, NF-03): Cockpit-Radar ohne Maus – Knöpfe der Zeilen sichtbar und groß genug, Rad „Nur dieses Portal | Ganzer Slot“, Tauschen mit dem Finger.
Aufruf in web/: npx vite build && python3 scripts/radar_touch_pruefen.py <Ordner für Bilder>"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'radar_tauschen_pruefen.py'),encoding='utf-8').read().split('with sync_playwright')[0])
KNOEPFE="s=>[...document.querySelectorAll(s+' .overview__row')].map(r=>({w:r.clientWidth,over:r.scrollWidth>r.clientWidth+1,name:r.querySelector('.overview__name').getBoundingClientRect().width,t:[...r.querySelectorAll('.overview__tool')].map(t=>{const b=t.getBoundingClientRect();return [+getComputedStyle(t).opacity,b.width,b.height]})}))"
def zeilen(p,n):
    r=p.evaluate(KNOEPFE,'.overview'); ck(f'{n}: Zeilen da',len(r)>0)
    ck(f'{n}: Knöpfe sichtbar und mindestens 44 Pixel',all(o>=.8 and w>=44 and h>=44 for x in r for o,w,h in x['t']) and any(x['t'] for x in r),r)
    ck(f'{n}: nichts läuft über, Name lesbar',all(not x['over'] and x['name']>=40 for x in r),r)
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {}))
    for name,vw,vh,theme,loc in [('ipad quer',1024,768,'light','de-DE'),('ipad hoch',820,1180,'dark','en-US'),('iphone',390,844,'light','de-DE')]:
        de=loc=='de-DE'; T=(lambda a,b_:a if de else b_); err=[]
        c=b.new_context(viewport={'width':vw,'height':vh},locale=loc,color_scheme=theme,has_touch=True,is_mobile=True,timezone_id='Europe/Berlin'); p=c.new_page(); p.on('pageerror',lambda e:err.append(str(e)))
        warte=lambda:(p.wait_for_selector('button.tb-gear',state='attached'),p.wait_for_timeout(1300))
        bild=lambda n:p.screenshot(path=f'{OUT}touch_{name.replace(" ","_")}_{n}.png')
        p.goto(B); warte(); p.evaluate(SEED); p.reload(); warte()
        def radar(): p.keyboard.press('Control+.'); p.wait_for_selector('.overview'); p.wait_for_timeout(700)
        radar(); kopf=p.evaluate("(()=>{const o=document.querySelector('.overview').getBoundingClientRect();return [...document.querySelectorAll('.overview__head > *')].filter(e=>e.offsetWidth>1).map(e=>[e.className,e.getBoundingClientRect().right-o.right]).filter(x=>x[1]>0)})()")
        ck(f'{name}: Kopf passt in die Breite',not kopf,kopf)
        if name=='iphone': zeilen(p,name+' Notizen'); bild('notizen'); ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close(); continue
        p.locator('.radar__tile').last.focus(); p.keyboard.press('Alt+ArrowLeft'); p.wait_for_timeout(400); ck(f'{name}: Belegung gesetzt',p.evaluate(DREI)>0); p.reload(); warte(); radar()
        tile=lambda t:p.locator(f'.radar__tile[data-title="{t}"]'); tile('Alpha').tap(); p.wait_for_timeout(200); zeilen(p,name); bild('radar'); v=p.evaluate(POS)
        p.locator('.overview__tool').first.tap(); p.wait_for_selector('.overview__pick'); w=p.locator('.overview__pick .mwheel'); ck(f'{name}: Rad steht im Fenster',w.count()==1); ck(f'{name}: zuerst nur das Portal',p.locator('.overview__pick').get_by_text(T('Platz tauschen','Swap places')).count()==0)
        w.tap(); p.wait_for_timeout(1200); z=p.get_by_role('button',name=T('Mit „Gamma“ tauschen','Swap with “Gamma”')); ck(f'{name}: Ganzer Slot zeigt Tauschen',z.count()==1,p.locator('.overview__pick').inner_text()); bild('liste')
        ck(f'{name}: Ziele groß genug',z.bounding_box()['height']>=44); z.tap(); p.wait_for_timeout(400); n=p.evaluate(POS); ck(f'{name}: getauscht',n['Alpha']==v['Gamma'] and n['Gamma']==v['Alpha'],(v,n))
        p.locator('.overview .audio__undo').tap(); p.wait_for_timeout(300); ck(f'{name}: Rückgängig',p.evaluate(POS)==v)
        # Tastatur am Rad: Pfeile drehen das Rad, Esc schließt das Fenster
        tile('Alpha').focus(); p.keyboard.press('Shift+V'); p.wait_for_selector('.overview__pick'); t0=p.locator('.overview__pick strong').inner_text(); p.locator('.overview__pick [role=slider], .overview__pick .mwheel [tabindex="0"]').first.focus(); p.keyboard.press('ArrowUp'); p.wait_for_timeout(1200)
        ck(f'{name}: Pfeil am Rad wechselt',p.locator('.overview__pick strong').inner_text()!=t0,t0); ck(f'{name}: Fokus bleibt am Rad',p.evaluate("!!document.activeElement.closest('.overview__pick .mwheel')")); p.keyboard.press('Escape'); p.wait_for_timeout(200); ck(f'{name}: Esc schließt nur das Fenster',p.locator('.overview__pick').count()==0 and p.locator('.overview').count()==1)
        ck(f'{name}: keine Fehler auf der Seite',not err,err); c.close()
    b.close()
print('fertig, Fehler:',bad); sys.exit(bad>0)
