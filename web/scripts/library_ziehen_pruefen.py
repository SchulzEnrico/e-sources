"""A527 (F-291, Enrico 25.12. 19:29 und 19:31): Lesezeichen in eine andere Kategorie ziehen, einzeln und mehrere; leere Kategorie löschen.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/library_ziehen_pruefen.py [Ordner für Bilder]"""
import json,os,sys
_k=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rechnen_pruefen.py'),encoding='utf-8').read().split('with sync_playwright')[0]; exec(_k)
K='esource.workspace.v8'
SETZ="""([k])=>{const r=JSON.parse(localStorage.getItem(k));const t=(i,h)=>({id:i,url:'https://'+h+'.example/'});
r.panels=[{id:'p1',name:'Links',tabs:[t('t1','links')],activeTab:'t1'},{id:'p2',name:'Rechts',tabs:[t('t2','rechts')],activeTab:'t2'}];r.windows=[];r.layouts={};r.preferred={};delete r.deskLayouts;r.profile={name:'T',greet:false};
r.categories=[{id:'k1',name:'Allgemein'},{id:'k2',name:'WebDev'},{id:'k3',name:'Leer'}];r.portalSets=[{id:'s1',name:'Jobsuche',sources:[],seen:[],tidy:true}];
r.bookmarks=Array.from({length:70},(_,i)=>({id:'b'+i,title:i==40?'.com':'Seite '+i+' mit einem etwas längeren Namen',url:i==40?'https://getbootstrap.com/':'https://s'+i+'.example/',category:i<10?'k1':'k2',tags:i%9?[]:['doku'],panels:i<6?['p1']:[]}));localStorage.setItem(k,JSON.stringify(r))}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def neu(w=1500,h=900,lang='de-DE',scheme='dark',**o):
        c=br.new_context(locale=lang,viewport={'width':w,'height':h},color_scheme=scheme,permissions=['clipboard-read','clipboard-write'],**o); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); c.route('**/leer',lambda r:r.fulfill(body='x',content_type='text/html')); p=c.new_page()
        p.goto(B); p.wait_for_timeout(2000); p.goto(B+'leer'); p.evaluate("localStorage.setItem('esource.tours.auto','off')"); p.evaluate(SETZ,[K]); p.evaluate("localStorage.setItem('esource.deskMode.v1',JSON.stringify({'':'desk'}))"); p.goto(B); p.wait_for_timeout(2000); p.keyboard.press('Escape'); return p
    ws=lambda p: json.loads(p.evaluate(f"localStorage.getItem('{K}')"))
    bm=lambda p,i: next((x for x in ws(p)['bookmarks'] if x['id']==i),None)
    bild=lambda p,n: OUT and p.screenshot(path=f'{OUT}/{n}.png')
    fokus=lambda p: p.evaluate("(document.activeElement?.className||document.activeElement?.tagName)+' '+(document.activeElement?.closest('[data-src]')?.dataset.src||'')")
    zeile=lambda p,i: p.locator(f'.srcc [data-src="{i}"]')
    def cockpit(p):
        p.keyboard.press('Control+.'); p.wait_for_selector('.overview'); p.wait_for_timeout(500); w=p.locator('.overview__head [role=slider]').first; w.focus(); p.keyboard.press('Home')
        for _ in range(12):
            p.wait_for_timeout(700)
            if p.locator('.srcc .srcc__sum').count(): break
            w.focus(); p.keyboard.press('ArrowRight')
        for f in p.locator('.srcc button',has_text='zeigen').all():
            if 'Alle' in f.inner_text() or 'weitere' in f.inner_text() or 'mehr' in f.inner_text().lower(): f.click()
        p.wait_for_timeout(300)
    def waehle(p,i): zeile(p,i).scroll_into_view_if_needed(); zeile(p,i).locator('.srcc__label').click(); p.wait_for_timeout(300)
    knopf=lambda p,i,n: zeile(p,i).locator('.srcact .srcact__btn').nth(n)
    eintrag=lambda p,t: p.locator('.menu__list--float [role^=menuitem]',has_text=t).first
    def zieh(p,von,ziel,bild_name=''):
        a=von.bounding_box(); p.mouse.move(a['x']+90,a['y']+a['height']/2); p.mouse.down(); p.mouse.move(a['x']+100,a['y']+a['height']/2+6,steps=4); p.wait_for_timeout(250)
        z=ziel().bounding_box(); p.mouse.move(z['x']+min(30,z['width']/2),z['y']+z['height']/2,steps=8); p.mouse.move(z['x']+min(32,z['width']/2+2),z['y']+z['height']/2+1); p.wait_for_timeout(250); bild_name and (bild(p,bild_name),ck('Ziel hervorgehoben: '+bild_name,p.locator('.srcc .is-over').count()==1 and p.evaluate("getComputedStyle(document.querySelector('.srcc .is-over')).outlineStyle")=='solid')); p.mouse.up(); p.wait_for_timeout(500)
    kat=lambda p,i: bm(p,i)['category']
    p=neu(); cockpit(p); zeile(p,'b2').scroll_into_view_if_needed()
    zieh(p,zeile(p,'b2'),lambda:p.locator('[data-cat="k3"]'),'zieh_gruppe'); ck('auf die Gruppe gezogen',kat(p,'b2')=='k3',kat(p,'b2')); ck('Cockpit bleibt offen',p.locator('.srcc').count()==1); ck('nichts mehr hervorgehoben',p.locator('.srcc .is-over, .srcc.is-dragging, .bm-dragging').count()==0)
    u=p.locator('.toast').get_by_role('button',name='Rückgängig'); ck('Rückgängig steht da',u.count()==1); r=p.locator('.toast').first.bounding_box(); z=p.locator('[data-cat="k3"]').bounding_box(); ck('Meldung am Ort',abs(r['x']-z['x'])<450 and abs(r['y']-z['y'])<160,(r,z)); bild(p,'zieh_danach'); u.click(); p.wait_for_timeout(400); ck('zurückgenommen',kat(p,'b2')=='k1')
    waehle(p,'b3'); waehle(p,'b4'); zeile(p,'b4').scroll_into_view_if_needed(); zieh(p,zeile(p,'b3'),lambda:p.locator('.srcc__jump',has_text='WebDev'),'zieh_mehrere'); ck('beide gewählten oben auf „WebDev“ gezogen',kat(p,'b3')==kat(p,'b4')=='k2',(kat(p,'b3'),kat(p,'b4'))); ck('Auswahl ist leer',p.locator('.srcc .bm-pick:checked').count()==0)
    waehle(p,'b5'); zieh(p,zeile(p,'b6'),lambda:p.locator('[data-cat="k3"]')); ck('nicht gewählte Zeile geht allein',kat(p,'b6')=='k3' and kat(p,'b5')=='k1'); waehle(p,'b5')
    zieh(p,zeile(p,'b7'),lambda:zeile(p,'b8')); ck('gleiche Kategorie: nichts geändert',kat(p,'b7')=='k1')
    # weit unten: Namen der Kategorien bleiben oben erreichbar
    zeile(p,'b69').scroll_into_view_if_needed(); p.wait_for_timeout(200); zieh(p,zeile(p,'b69'),lambda:p.locator('.srcc__jump',has_text='Allgemein'),'zieh_unten'); ck('von weit unten nach oben auf den Namen',kat(p,'b69')=='k1',kat(p,'b69'))
    zeile(p,'b9').scroll_into_view_if_needed(); zieh(p,zeile(p,'b9'),lambda:p.locator('.srcc__newcat')); p.keyboard.type('Gezogen'); p.keyboard.press('Enter'); p.wait_for_timeout(500); g=[c['id'] for c in ws(p)['categories'] if c['name']=='Gezogen']; ck('auf „Neue Kategorie …“ gezogen',len(g)==1 and kat(p,'b9')==g[0],g)
    # leere Kategorie löschen
    zieh(p,zeile(p,'b6'),lambda:p.locator('.srcc__jump',has_text='Allgemein')); d=p.locator('[data-cat="k3"] .srcc__catdel'); d.scroll_into_view_if_needed(); ck('nur leere haben „Löschen“',p.locator('.srcc__catdel').count()==1,p.locator('.srcc__catdel').count()); bild(p,'kat_leer'); d.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(400)
    ck('gelöscht',not any(c['id']=='k3' for c in ws(p)['categories']) and p.locator('[data-cat="k3"]').count()==0); ck('Fokus bleibt in der Liste','srcc__cat' in fokus(p),fokus(p)); bild(p,'kat_geloescht'); o=[c['id'] for c in ws(p)['categories']]; p.locator('.toast').get_by_role('button',name='Rückgängig').click(); p.wait_for_timeout(400); ck('Kategorie wieder da, an alter Stelle',[c['id'] for c in ws(p)['categories']][2]=='k3',ws(p)['categories'])
    ck('Hinweis am Knopf „Öffnen“ verständlich',(waehle(p,'b0'),'am Haken' not in (knopf(p,'b0',0).get_attribute('title') or knopf(p,'b0',0).get_attribute('data-tip') or ''))[1])
    p.context.close()
    # Library eines Portals: mehrere
    p=neu(); p.locator('[data-panel-id="p1"]').get_by_role('button',name='Library').first.click(); p.wait_for_timeout(700); q=lambda i:p.locator(f'.bm-item[data-src="{i}"]')
    w=p.locator('.drawer [role=slider]').nth(1); w.focus(); p.keyboard.press('ArrowRight'); p.wait_for_timeout(800); p.locator('.bm-search').fill('#doku'); p.wait_for_timeout(300)
    q('b0').locator('.bm-pick').check(); q('b9').locator('.bm-pick').check(); q('b9').scroll_into_view_if_needed(); q('b18').scroll_into_view_if_needed(); p.wait_for_timeout(200); a=q('b9').bounding_box(); p.mouse.move(a['x']+6,a['y']+a['height']/2); p.mouse.down(); p.mouse.move(a['x']+12,a['y']+a['height']/2+8,steps=4); p.wait_for_timeout(200)
    z=q('b18').bounding_box(); p.mouse.move(z['x']+60,z['y']+z['height']/2,steps=8); p.mouse.move(z['x']+62,z['y']+z['height']/2+1); p.wait_for_timeout(200); p.mouse.up(); p.wait_for_timeout(500)
    ck('Portal-Library: beide gewählten gezogen',kat(p,'b0')==kat(p,'b9')=='k2',(kat(p,'b0'),kat(p,'b9'))); bild(p,'zieh_portal'); ck('Portal-Library: Rückgängig da',p.locator('.toast').get_by_role('button',name='Rückgängig').count()==1); p.context.close()
    p=neu(1100,800,'en-GB','light'); cockpit(p); p.locator('.srcc__catdel').scroll_into_view_if_needed(); ck('englisch','Delete' in p.locator('.srcc__catdel').inner_text()); bild(p,'kat_en'); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
