"""A525 (F-291): Optionen an der Zeile der Library – öffnen, verschieben, neue Kategorie, bearbeiten, Collection, löschen; Cockpit und Portal.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/library_optionen_pruefen.py [Ordner für Bilder]"""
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
    knopf=lambda p,i,n: zeile(p,i).locator('.srcact .srcact__btn').nth([0,2,4,5][n]) # A531: 1 ist die Vorschau, A534: 3 die Collection
    eintrag=lambda p,t: p.locator('.menu__list--float [role^=menuitem]',has_text=t).first
    p=neu(); cockpit(p); ck('Cockpit Library da',p.locator('.srcc').count()==1); ck('keine Webadresse in den Zeilen',p.locator('.srcc__host').count()==0); ck('ohne Wahl keine Optionen',p.locator('.srcact').count()==0); bild(p,'lib_ohne')
    ck('leere Kategorie steht da',p.locator('[data-cat="k3"]').count()==1)
    h0=zeile(p,'b60').bounding_box()['height']; waehle(p,'b60'); h1=zeile(p,'b60').bounding_box()['height']; ck('A526: Zeile bleibt gleich hoch',abs(h1-h0)<.6,(h0,h1)); ck('sechs Knöpfe an der Zeile',zeile(p,'b60').locator('.srcact__btn').count()==6,zeile(p,'b60').locator('.srcact__btn').count()); r=zeile(p,'b60').bounding_box(); a=zeile(p,'b60').locator('.srcact').bounding_box(); ck('Knöpfe in der Zeile',a['x']+a['width']<=r['x']+r['width']+1 and a['height']<=r['height']+2,(r,a)); bild(p,'lib_gewaehlt')
    ck('bei einem keine Leiste',p.locator('.bm-pickbar__actions').count()==0)
    # verschieben
    knopf(p,'b60',1).click(); p.wait_for_timeout(300); bild(p,'lib_kategorie'); ck('Neue Kategorie steht oben','Neue Kategorie' in p.locator('.menu__list--float [role^=menuitem]').first.inner_text()); eintrag(p,'Allgemein').click(); p.wait_for_timeout(500)
    ck('verschoben',bm(p,'b60')['category']=='k1'); ck('Auswahl ist leer',p.locator('.srcc .srcact').count()==0); ck('Fokus bleibt in der Liste','bm-pick' in fokus(p),fokus(p)); u=p.get_by_role('button',name='Rückgängig'); ck('Rückgängig da',u.count()>0); bild(p,'lib_verschoben'); u.first.click(); p.wait_for_timeout(500); ck('zurückgenommen',bm(p,'b60')['category']=='k2')
    # neue Kategorie aus dem Menü
    waehle(p,'b50'); knopf(p,'b50',1).click(); p.wait_for_timeout(200); eintrag(p,'Neue Kategorie').click(); p.wait_for_timeout(200); p.keyboard.type('Kunde <XY>'); bild(p,'lib_neu'); p.keyboard.press('Enter'); p.wait_for_timeout(600)
    n=[c for c in ws(p)['categories'] if c['name']=='Kunde <XY>']; ck('neu angelegt und verschoben',len(n)==1 and bm(p,'b50')['category']==n[0]['id'],n)
    # neue Kategorie über der Liste
    p.locator('.srcc__newcat').click(); p.keyboard.type('Rezepte'); p.keyboard.press('Enter'); p.wait_for_timeout(400); ck('Knopf über der Liste legt an',any(c['name']=='Rezepte' for c in ws(p)['categories']) and p.locator('.srcc__group',has_text='Rezepte').count()==1); ck('Meldung daneben','Rezepte' in p.locator('.srcc__said').inner_text())
    p.locator('.srcc__newcat').click(); p.keyboard.type('rezepte'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('gleicher Name nicht doppelt',sum(c['name'].lower()=='rezepte' for c in ws(p)['categories'])==1 and 'gibt es schon' in p.locator('.srcc__said').inner_text()); p.keyboard.press('Escape'); p.wait_for_timeout(200); ck('Esc schließt nur das Feld',p.locator('.srcc').count()==1)
    # bearbeiten
    waehle(p,'b40'); knopf(p,'b40',2).click(); p.wait_for_timeout(500); d=p.locator('.srcedit'); b=d.bounding_box(); ck('Bearbeiten daneben, ganz im Bild',b['x']>=0 and b['y']>=0 and b['x']+b['width']<=1500 and b['y']+b['height']<=900,b); z=zeile(p,'b40').bounding_box(); ck('verdeckt die Zeile nicht',b['x']>=z['x']+z['width'] or b['x']+b['width']<=z['x'],(b,z)); ck('Fokus im Titel',p.evaluate("document.activeElement===document.querySelector('.srcedit input')")); ck('Titel „.com“: Vorschlag',d.locator('.bm-sug__row').count()>0); bild(p,'lib_bearbeiten')
    d.locator('input').first.fill('Bootstrap'); p.keyboard.press('Enter'); p.wait_for_timeout(500); ck('gespeichert',bm(p,'b40')['title']=='Bootstrap' and p.locator('.srcedit').count()==0); ck('Fokus zurück am Stift','srcact__edit b40' in fokus(p),fokus(p)); ck('Meldung an der Zeile',zeile(p,'b40').locator('.srcc__note').count()==1)
    knopf(p,'b40',2).click(); p.wait_for_timeout(300); p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Esc schließt nur das Bearbeiten',p.locator('.srcedit').count()==0 and p.locator('.srcc').count()==1)
    # Menü
    knopf(p,'b40',3).click(); p.wait_for_timeout(300); bild(p,'lib_menue'); eintrag(p,'Zu Collection').click(); p.wait_for_timeout(200); eintrag(p,'Jobsuche').click(); p.wait_for_timeout(300); ck('zur Collection',ws(p)['portalSets'][0]['sources']==['b40'],ws(p)['portalSets'][0]); p.keyboard.press('Escape'); p.wait_for_timeout(100); p.keyboard.press('Escape'); p.wait_for_timeout(200); ck('Cockpit noch offen',p.locator('.srcc').count()==1)
    knopf(p,'b40',3).click(); p.wait_for_timeout(200); eintrag(p,'Adresse kopieren').click(); p.wait_for_timeout(200); ck('kopiert',p.evaluate('navigator.clipboard.readText()')=='https://getbootstrap.com/')
    # A534: Collection direkt an der Zeile, neue gleich anlegen; mehrere zusammen über die Leiste
    zeile(p,'b40').locator('.srcact__btn').nth(3).click(); p.wait_for_timeout(200); eintrag(p,'Neue Collection').click(); p.wait_for_timeout(200); p.keyboard.type('Technik'); p.keyboard.press('Enter'); p.wait_for_timeout(400); bild(p,'lib_collection'); s=[x for x in ws(p)['portalSets'] if x['name']=='Technik']; ck('neue Collection mit dem Lesezeichen, Menü bleibt offen',len(s)==1 and s[0]['sources']==['b40'] and p.locator('.menu__list--float').count()==1,s); p.keyboard.press('Escape'); p.wait_for_timeout(200)
    waehle(p,'b41'); p.locator('.bm-pickbar__actions button',has_text='Collection').click(); p.wait_for_timeout(200); eintrag(p,'Technik').click(); p.wait_for_timeout(300); s=[x for x in ws(p)['portalSets'] if x['name']=='Technik'][0]; ck('mehrere zusammen zugeordnet',sorted(s['sources'])==['b40','b41'],s); p.keyboard.press('Escape'); p.wait_for_timeout(200); waehle(p,'b41')
    # mehrere
    waehle(p,'b41'); bar=p.locator('.bm-pickbar').bounding_box(); ov=p.locator('.overview').bounding_box(); ck('ab zweien Leiste, bleibt beim Rollen sichtbar',p.locator('.bm-pickbar__actions').count()==1 and bar['y']>=ov['y']-1 and bar['y']<ov['y']+80,(bar,ov)); bild(p,'lib_mehrere'); ck('Leiste: Kategorie direkt',p.locator('.bm-pickbar__actions button',has_text='Kategorie').count()==1); knopf(p,'b41',1).click(); p.wait_for_timeout(200); ck('Menü nennt die Anzahl','2' in p.locator('.menu__head').first.inner_text(),p.locator('.menu__head').first.inner_text()); eintrag(p,'Rezepte').click(); p.wait_for_timeout(500); ck('beide verschoben',bm(p,'b40')['category']==bm(p,'b41')['category']!='k2')
    waehle(p,'b42'); knopf(p,'b42',3).click(); p.wait_for_timeout(200); eintrag(p,'Löschen').click(); p.wait_for_timeout(200); eintrag(p,'wirklich').click(); p.wait_for_timeout(500); ck('gelöscht',bm(p,'b42') is None); p.get_by_role('button',name='Rückgängig').first.click(); p.wait_for_timeout(400); ck('wieder da',bm(p,'b42') is not None)
    # öffnen
    waehle(p,'b43'); waehle(p,'b44'); knopf(p,'b44',3).click(); p.wait_for_timeout(200); eintrag(p,'Öffnen in').click(); p.wait_for_timeout(200); bild(p,'lib_oeffnen_in'); eintrag(p,'Rechts').click(); p.wait_for_timeout(900); t=[x.get('url') for x in ws(p)['panels'][1]['tabs']]; ck('beide im gewählten Portal','https://s43.example/' in t and 'https://s44.example/' in t,t); ck('Cockpit zu',p.locator('.overview').count()==0); bild(p,'lib_offen')
    cockpit(p); zeile(p,'b45').scroll_into_view_if_needed(); zeile(p,'b45').locator('.bm-pick').focus(); p.keyboard.press('Enter'); p.wait_for_timeout(900); ck('Enter am Haken öffnet',any(x.get('url')=='https://s45.example/' for q in ws(p)['panels'] for x in q['tabs']) and p.locator('.overview').count()==0)
    # Portal-Library
    p.locator('[data-panel-id="p1"]').get_by_role('button',name='Library').first.click(); p.wait_for_timeout(700); it=p.locator('.bm-item[data-src="b2"]'); it.locator('.bm-pick').check(); p.wait_for_timeout(300); ck('Portal-Library: gleiche sechs Knöpfe',it.locator('.srcact__btn').count()==6); bild(p,'lib_portal'); it.locator('.srcact__btn').nth(4).click(); p.wait_for_timeout(400); ck('Portal-Library: Bearbeiten',p.locator('.drawer .bm-form').count()==1); p.context.close()
    p=neu(1100,800,'en-GB','light'); cockpit(p); waehle(p,'b9'); knopf(p,'b9',3).click(); p.wait_for_timeout(300); m=p.locator('.menu__list--float').inner_text(); ck('englisch','Edit' in m and 'To another category' in m,m); bild(p,'lib_en_hell'); p.context.close()
    p=neu(820,1100,has_touch=True,is_mobile=True); cockpit(p); waehle(p,'b9'); a=zeile(p,'b9').locator('.srcact__btn').first.bounding_box(); ck('iPad: Knöpfe 44 groß',a['width']>=44 and a['height']>=44,a); bild(p,'lib_ipad'); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
