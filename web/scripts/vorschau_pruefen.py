"""A531 (F-291): Vorschau in der Library – kleine Ansicht neben der angewählten Zeile, großes Fenster, Öffnen daraus; Cockpit und Portal.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/vorschau_pruefen.py [Ordner für Bilder]"""
import os
_k=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'library_optionen_pruefen.py'),encoding='utf-8').read().split("    def waehle(p,i)")[0]
exec(_k+'''
    ck=globals().get('ck') or locals()['ck']
    offen=lambda p: [t.get('url') for x in ws(p)['panels'] for t in x['tabs']]
    def waehle(p,i): zeile(p,i).scroll_into_view_if_needed(); zeile(p,i).locator('.srcc__label').click(); p.wait_for_timeout(900)
    p=neu(); cockpit(p); vor=offen(p); waehle(p,'b1'); k=p.locator('.srcpeek')
    ck('klein: geht neben der Zeile auf',k.count()==1 and 's1.example' in k.inner_text(),k.count())
    r=zeile(p,'b1').bounding_box(); q=k.bounding_box(); ck('klein: verdeckt die Zeile nicht',q['x']>=r['x']+r['width'] or q['x']+q['width']<=r['x'],(r,q))
    ck('klein: Fokus bleibt in der Liste','srcpeek' not in fokus(p) and 'IFRAME' not in fokus(p),fokus(p)); bild(p,'vorschau_klein')
    waehle(p,'b3'); ck('klein: folgt der zuletzt gewählten','s3.example' in k.inner_text()); waehle(p,'b3'); ck('klein: abgewählt, Vorschau weg',k.count()==0)
    waehle(p,'b1'); waehle(p,'b1'); k.get_by_role('button',name='Groß ansehen').click(); p.wait_for_timeout(900); g=p.locator('dialog.srcview')
    ck('groß: zeigt die echte Seite',g.locator('iframe').get_attribute('src')=='https://s1.example/' and g.locator('.srcview__wait').count()==0); bild(p,'vorschau_gross')
    x=g.locator('.help__x').bounding_box(); d=g.bounding_box(); ck('groß: X oben links',x['x']-d['x']<40 and x['y']-d['y']<40)
    ck('Schließen rot, Aktionen orange',p.evaluate("()=>['.srcpeek__x','.srcpeek__do button','.srcview__head .help__x','.srcview__do button'].map(s=>getComputedStyle(document.querySelector(s)).color).join('|')")=='rgb(255, 90, 77)|rgb(255, 159, 67)|rgb(255, 90, 77)|rgb(255, 159, 67)',p.evaluate("()=>getComputedStyle(document.querySelector('.srcpeek__x')).color"))
    p.keyboard.press('Escape'); p.wait_for_timeout(400); ck('groß: Esc schließt nur die Vorschau',g.count()==0 and p.locator('.overview').count()==1); ck('nichts geöffnet',offen(p)==vor,offen(p))
    zeile(p,'b1').locator('.bm-pick').focus(); p.keyboard.press('v'); p.wait_for_timeout(700); ck('Taste V öffnet das große Fenster',g.count()==1)
    g.get_by_role('button',name='Öffnen',exact=True).click(); p.wait_for_timeout(900); ck('aus der Vorschau geöffnet','https://s1.example/' in offen(p),offen(p)); p.context.close()
    p=neu(); vor=offen(p); p.locator('[data-panel-id="p1"]').get_by_role('button',name='Library').first.click(); p.wait_for_timeout(700); it=p.locator('.bm-item[data-src="b2"]'); it.locator('.bm-pick').check(); p.wait_for_timeout(900)
    ck('Portal-Library: kleine Vorschau',p.locator('.srcpeek').count()==1); bild(p,'vorschau_portal'); it.locator('.srcact__view').click(); p.wait_for_timeout(700); p.locator('dialog.srcview .help__x').click(); p.wait_for_timeout(300)
    ck('Portal-Library: bleibt nach dem Schließen offen',it.count()==1 and offen(p)==vor); it.locator('.srcact__view').click(); p.locator('dialog.srcview').get_by_role('button',name='Öffnen',exact=True).click(); p.wait_for_timeout(900)
    ck('Portal-Library: öffnet in diesem Portal','https://s2.example/' in [t.get('url') for t in ws(p)['panels'][0]['tabs']]); p.context.close()
    p=neu(); cockpit(p); kat=lambda: [c['name'] for c in ws(p)['categories']]; h=p.locator('.srcc [data-cat="k2"] .srcc__cat'); h.locator('.srcc__catname:not(.srcc__catgrip)').click(); i=p.locator('.srcc__catedit input'); i.fill('Allgemein'); p.keyboard.press('Enter'); p.wait_for_timeout(300)
    ck('Kategorie: vergebener Name bleibt stehen, mit Hinweis','WebDev' in kat() and 'schon' in p.locator('.srcc__catedit').inner_text()); i.fill('Web Design'); bild(p,'kategorie_name'); p.keyboard.press('Enter'); p.wait_for_timeout(500)
    ck('Kategorie: umbenannt, Fokus an der Überschrift','Web Design' in kat() and 'srcc__cat' in fokus(p),(kat(),fokus(p))); bild(p,'kategorie_neu'); p.locator('.toast button',has_text='Rückgängig').first.click(); p.wait_for_timeout(400); ck('Kategorie: Rückgängig','WebDev' in kat(),kat())
    h.dblclick(); i.fill('X'); p.keyboard.press('Escape'); p.wait_for_timeout(300); ck('Kategorie: Esc verwirft, Cockpit bleibt offen','WebDev' in kat() and p.locator('.overview').count()==1); p.context.close()
    p=neu(390,800,has_touch=True); cockpit(p); zeile(p,'b1').scroll_into_view_if_needed(); zeile(p,'b1').locator('.srcc__label').click(); p.wait_for_timeout(900); ck('Telefon: keine kleine Vorschau',p.locator('.srcpeek').count()==0)
    zeile(p,'b1').locator('.srcact__view').click(); p.wait_for_timeout(700); ck('Telefon: großes Fenster passt',p.locator('dialog.srcview').bounding_box()['width']<=390); bild(p,'vorschau_telefon'); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
''')
