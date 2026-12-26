"""A525 (F-111): Rechnen im Suchfeld – Ergebnis als Treffer, Enter kopiert, echte Treffer gehen vor, Datum und Rufnummer nicht.
Aufruf in web/: npx vite build && CHROME=1 python3 scripts/rechnen_pruefen.py [Ordner für Bilder]"""
import http.server,threading,os,sys
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); bad=0; OUT=sys.argv[1] if len(sys.argv)>1 else ''
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0][len('/e-sources'):]; return DIST+q+('index.html' if q.endswith('/') else '')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
with sync_playwright() as pw:
    br=pw.chromium.launch(**({'channel':'chrome'} if os.environ.get('CHROME') else {})); err=[]
    def neu(w=1600,h=900,lang='de-DE',**o):
        c=br.new_context(locale=lang,viewport={'width':w,'height':h},permissions=['clipboard-read','clipboard-write'],**o); c.on('weberror',lambda e:err.append(str(e.error)))
        c.route('https://**/*',lambda r:r.fulfill(body='<h1>Seite</h1>',content_type='text/html')); p=c.new_page()
        p.add_init_script("localStorage.setItem('esource.tours.auto','off')"); p.goto(B); p.wait_for_timeout(2500); p.keyboard.press('Escape'); p.wait_for_timeout(300); return p
    def tippe(p,t):
        p.keyboard.press('Control+k'); p.wait_for_timeout(500); f=p.locator('.search__input'); f.fill(t); p.wait_for_timeout(400)
    zeilen=lambda p:p.locator('.search__hit').all_inner_texts()
    clip=lambda p:p.evaluate('navigator.clipboard.readText()')
    bild=lambda p,n: OUT and p.screenshot(path=f'{OUT}/{n}.png')
    p=neu(); tippe(p,'1250*12,5'); z=zeilen(p); ck('Ergebnis oben, mit Tausenderpunkt',z and '15.625' in z[0],z); ck('kein „Nichts gefunden“',p.locator('.search__empty').count()==0); ck('„Im Web suchen“ bleibt',any('Web' in x for x in z),z); bild(p,'rechnen')
    ck('Ansage nennt das Ergebnis','15.625' in p.locator('.search [role=status]').inner_text(),p.locator('.search [role=status]').inner_text())
    p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('Enter kopiert ohne Tausenderpunkt',clip(p)=='15625',clip(p)); ck('„Kopiert.“ am Treffer','Kopiert.' in zeilen(p)[0],zeilen(p)); bild(p,'kopiert')
    p.wait_for_timeout(2200); ck('Meldung nach 2 Sekunden weg','Kopiert.' not in zeilen(p)[0]); ck('Feld behält Fokus und Rechnung',p.evaluate("document.activeElement.value")=='1250*12,5')
    p.locator('.search__input').fill('200+19%'); p.wait_for_timeout(300); p.locator('.search__hit').first.click(); p.wait_for_timeout(300); ck('Klick kopiert, Prozent wie am Taschenrechner',clip(p)=='238',clip(p))
    p.locator('.search__input').fill('180 lb in kg'); p.wait_for_timeout(300); z=zeilen(p); ck('A526: Einheit umgerechnet',z and '81,6466 kg' in z[0] and '180 lb =' in z[0],z); bild(p,'einheit'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('kopiert nur die Zahl',clip(p)=='81,6466',clip(p))
    p.locator('.search__input').fill('07.12.2026 bis 29.01.2027'); p.wait_for_timeout(300); z=zeilen(p); ck('A528: Abstand in Tagen und Arbeitstagen',z and '53 Tage, 39 Arbeitstage' in z[0],z); bild(p,'abstand'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('kopiert nur die Zahl der Tage',clip(p)=='53',clip(p))
    p.locator('.search__input').fill('25.12.2026 + 14 Tage'); p.wait_for_timeout(300); z=zeilen(p); ck('A528: Tag in 14 Tagen',z and 'Freitag, 08.01.2027' in z[0],z); bild(p,'datum'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('kopiert nur das Datum',clip(p)=='08.01.2027',clip(p))
    p.locator('.search__input').fill('8:15 bis 16:40 - 30 min'); p.wait_for_timeout(300); z=zeilen(p); ck('A529: Arbeitszeit ohne Pause',z and '7 h 55 min, 7,92 Stunden' in z[0],z); bild(p,'zeit'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('kopiert die Dauer',clip(p)=='7:55',clip(p))
    p.locator('.search__input').fill('KW 3 2027'); p.wait_for_timeout(300); z=zeilen(p); ck('A529: Kalenderwoche',z and '18.01.2027 bis 24.01.2027' in z[0],z); bild(p,'kw')
    ck('Abstand vor „kopieren“',p.evaluate("parseFloat(getComputedStyle(document.querySelector('.search__title > .search__cat')).marginLeft)")>2)
    p.locator('.search__input').fill('jetzt + 0 min'); p.wait_for_timeout(300); z=zeilen(p); ck('A529: „jetzt“ nimmt die Uhr des Geräts',z and any(x in z[0] for x in p.evaluate("[0,1].map(i=>{const d=new Date(Date.now()-i*60000);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')+' Uhr'})")),z)
    p.locator('.search__input').fill('238 € inkl. 19 %'); p.wait_for_timeout(300); z=zeilen(p); ck('A530: Steuer herausgerechnet',z and '200,00 € ohne die 19 % (38,00 €)' in z[0],z); bild(p,'steuer'); p.keyboard.press('Enter'); p.wait_for_timeout(300); ck('kopiert nur den Betrag',clip(p)=='200,00',clip(p))
    p.locator('.search__input').fill('von 200 auf 250'); p.wait_for_timeout(300); z=zeilen(p); ck('A530: Veränderung in Prozent',z and '+25 %, Unterschied +50' in z[0],z); bild(p,'prozent')
    p.locator('.search__input').fill('KW 3'); p.wait_for_timeout(300); z=zeilen(p); ck('A530: Ergebnis vor ungefähren Treffern',len(z)>2 and '↵ kopieren' in z[0],[x[:60] for x in z])
    for t in ['3 von 5','25.12.2026','17:30','040/1234567','2026-12-25','10 Jobs in Berlin']:
        p.locator('.search__input').fill(t); p.wait_for_timeout(300); ck(f'„{t}“ bleibt Suche',not any('↵ kopieren' in x for x in zeilen(p)),zeilen(p))
    p.locator('.search__input').fill('Rechner'); p.wait_for_timeout(400); ck('Hilfe findet „Rechnen im Suchfeld“',any('Rechnen im Suchfeld' in x for x in zeilen(p)),zeilen(p)[:4]); p.context.close()
    p=neu(lang='en-GB'); tippe(p,'1,250*12.5'); ck('englisch: Schreibweise und Text',zeilen(p) and '15,625' in zeilen(p)[0] and '↵ copy' in zeilen(p)[0],zeilen(p)); p.context.close()
    p=neu(900,800); tippe(p,'(123456,78+987654,32)*(1000-0,5)/3+200*19%'); r=p.locator('.search__hit').first.bounding_box(); ck('schmal: Treffer im Bild',r and r['x']>=0 and r['x']+r['width']<=900,r); bild(p,'schmal'); p.context.close()
    ck('keine Fehler in der Seite',not err,err)
print('FEHLER' if bad else 'alles in Ordnung',bad); sys.exit(bad>0)
