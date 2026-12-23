"""A485 (F-286): Pads, Sheets und Tabs zwischen zwei echten Desk-Fenstern ziehen, dazu der Weg über das Menü.
Aufruf in web/: npx vite build && pip install python-xlib && xvfb-run -a -s "-screen 0 2700x900x24" python3 scripts/pads_tabs_ziehen_pruefen.py <Ordner für Bilder>"""
import sys,time,os,http.server,threading
from playwright.sync_api import sync_playwright
from Xlib import X,display
from Xlib.ext import xtest
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist'); OUT=(sys.argv[1].rstrip('/') if len(sys.argv)>1 else '/tmp')+'/'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,path):
        q=path.split('?')[0]; q=q[len('/e-sources'):] if q.startswith('/e-sources') else q
        return DIST+(q if not q.endswith('/') else q+'index.html')
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/e-sources/'
d=display.Display()
def mv(x,y): xtest.fake_input(d,X.MotionNotify,x=int(x),y=int(y)); d.sync()
def bt(t): xtest.fake_input(d,t,1); d.sync()
def tops(): return [w for w in d.screen().root.query_tree().children if w.get_geometry().width>300 and w.get_attributes().map_state==2]
bad=0
def ck(n,ok,m=''):
    global bad; bad+=not ok; print(('ok      ' if ok else 'FEHLER  ')+n,'' if ok else m)
SEED="""()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));
 const t=(i,u)=>({id:i,...(u?{url:location.origin+'/leer/'+u,history:[location.origin+'/leer/'+u],pos:0}:{})});
 const m=(i,ts,w)=>({...r.panels[0],id:i,name:'P-'+i,tabs:ts,activeTab:ts[0].id,win:w||undefined,areaName:undefined});
 r.panels=[m('a',[t('a0','eins'),t('a1','zwei'),t('a2','drei')]),m('b',[t('b0','vier')]),m('x',[t('x0','fuenf')],'zwei'),m('y',[t('y0')],'zwei')];
 r.windows=[{id:'zwei',name:'Desk 2'}];r.layouts={};r.stages=undefined;r.profile={name:'T',greet:false};
 const n=(i)=>({id:i,title:'Notiz '+i,text:'Text',created:1,updated:1,createdAt:'2026-12-23T10:00:00.000Z',updatedAt:'2026-12-23T10:00:00.000Z'});
 r.noteViews=['s1','s2','s3'].map(i=>({id:i,name:'Blatt '+i,kind:'block',items:[]}));r.notes=r.notes||[];
 r.pads=[{id:'p',desk:'',sheets:['s1','s2'],active:'s1'},{id:'q',desk:'zwei',sheets:['s3'],active:'s3'}];
 r.padDesks={'':{places:{p:{x:.55,y:.35,w:.4,h:.55}}},zwei:{places:{q:{x:.55,y:.4,w:.4,h:.5}}}};
 localStorage.setItem(k,JSON.stringify(r));localStorage.setItem('esource.tours.auto','off');localStorage.setItem('esource.deskMode.v1','{"":"desk","zwei":"desk"}')}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=False,args=['--window-position=0,0','--window-size=1300,850','--lang=de-DE'])
    c=b.new_context(no_viewport=True,locale='de-DE'); c.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
    c.route('**/leer/*',lambda r:r.fulfill(body='<title>Seite</title><p>Seite',content_type='text/html'))
    p=c.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e)))
    p.goto(B); p.wait_for_selector('.toolbar .tb-gear'); p.wait_for_timeout(1200); p.evaluate(SEED); p.reload()
    p.wait_for_selector('main section[data-panel-id=b]'); p.wait_for_timeout(1500)
    with c.expect_page() as q: p.evaluate("u=>{window.open(u,'esource-zwei','popup=yes,width=1300,height=850')}",B+'?win=zwei')
    q=q.value; q.on('pageerror',lambda e:err.append('2:'+str(e))); q.wait_for_selector('section[data-panel-id=x]')
    tops()[-1].configure(x=1320,y=0); d.sync(); time.sleep(1.5); p.screenshot(path=OUT+'0a.png'); q.screenshot(path=OUT+'0b.png')
    def scr(t,x,y):
        i=t.evaluate("[screenX,screenY,outerWidth,outerHeight,innerWidth,innerHeight]"); return i[0]+x, i[1]+i[3]-i[5]+y
    def box(t,s): return t.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}",s)
    def pt(t,s,fx=.5,fy=.5): r=box(t,s); assert r,s; return scr(t,r[0]+r[2]*fx,r[1]+r[3]*fy)
    def ziehe(a,e,ziel=None,bild=None,los=True):
        mv(*a); time.sleep(.15); bt(X.ButtonPress); time.sleep(.1)
        for k in range(1,26): mv(a[0]+(e[0]-a[0])*k/25,a[1]+(e[1]-a[1])*k/25); time.sleep(.02)
        time.sleep(.4); tx=ziel and ziel.evaluate("[document.querySelector('.ghost')?.innerText,document.querySelector('.notedrop, .drop')?.innerText]")
        if bild: ziel.screenshot(path=OUT+bild)
        if los: bt(X.ButtonRelease); time.sleep(.6)
        return tx
    st=lambda:p.evaluate("()=>{const r=JSON.parse(localStorage.getItem('esource.workspace.v8'));return {t:Object.fromEntries(r.panels.map(x=>[x.id.length>3?'neu':x.id,x.tabs.map(t=>t.id.length>3?'-':t.id).join()+'@'+(x.win||'main')])),p:Object.fromEntries((r.pads||[]).map(x=>[x.id.length>3?'neu':x.id,x.sheets.join()+'@'+(x.desk||'main')]))}}")
    toast=lambda t:t.evaluate("[...document.querySelectorAll('.toast')].map(e=>e.innerText).join('|')")
    def zurueck(t): t.locator('.toast button',has_text='Rückgängig').first.click(timeout=2500); time.sleep(.6)
    tab=lambda i:f'main section[data-panel-id="{i[0]}"] .tabs [role=tab]:nth-of-type({int(i[1])+1})'
    leiste=lambda i:f'main section[data-panel-id="{i}"] .tabs'
    sec=lambda i:f'main section[data-panel-id="{i}"]'
    griff=lambda i:f'[data-pad-id="{i}"] .pad__hold'
    blatt=lambda s:f'.pad__tab[data-sheet="{s}"]'
    s0=st(); print(s0)
    # Tabs im selben Desk
    ziehe(pt(p,tab('a0'),.25),pt(p,tab('a2'),.8)); ck('Reihenfolge im eigenen Portal',st()['t']['a']=='a1,a2,a0@main',st())
    ziehe(pt(p,tab('a2'),.25),pt(p,tab('a0'),.05)); ck('und zurück',st()['t']['a']=='a0,a1,a2@main',st())
    x=ziehe(pt(p,tab('a1'),.25),pt(p,leiste('b'),.7),p,'1.png'); print(x); ck('Tab in anderes Portal, selber Desk',st()['t']['b']=='b0,a1@main' and st()['t']['a']=='a0,a2@main',st())
    print('  ',toast(p)); zurueck(p); ck('Rückgängig',st()==s0,st())
    x=ziehe(pt(p,tab('a1'),.25),pt(p,sec('b'),.95,.3),p,'2.png'); print(x); ck('Tab an den Rand: eigenes Portal',st()['t'].get('neu')=='a1@main',st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    x=ziehe(pt(p,tab('a1'),.25),pt(p,sec('b'),.3,.3),p); print(x); ck('Mitte: nichts passiert, Meldung',st()==s0 and 'Tab-Leiste' in toast(p),toast(p))
    # Tabs zwischen Desks
    x=ziehe(pt(p,tab('a1'),.25),pt(q,leiste('x'),.7),q,'3.png'); print(x); ck('Tab in Portal in Desk 2',st()['t']['x']=='x0,a1@zwei',st()); ck('Anzeige weg',q.locator('.ghost').count()==0 and p.locator('.ghost').count()==0); zurueck(q); ck('Rückgängig',st()==s0,st())
    ziehe(pt(q,tab('x0'),.25),pt(p,leiste('b'),.05)); ck('zurück in den Main Desk, vorn',st()['t']['b']=='x0,b0@main' and st()['t']['x']=='-@zwei',st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    ziehe(pt(p,tab('a1'),.25),pt(q,sec('x'),.04,.5)); ck('Tab an den Rand in Desk 2',st()['t'].get('neu')=='a1@zwei',st()); zurueck(q); ck('Rückgängig',st()==s0,st())
    ziehe(pt(p,tab('b0'),.25),pt(q,sec('x'),.5,.95)); ck('einziger Tab: Portal wandert',st()['t']['b']=='b0@zwei',st()); zurueck(q); ck('Rückgängig',st()==s0,st())
    ziehe(pt(p,tab('a1'),.25),pt(q,leiste('x'),.7),los=False); p.keyboard.press('Escape'); time.sleep(.3); g=q.locator('.ghost').count(); bt(X.ButtonRelease); time.sleep(.5); ck('Esc bricht Tab ab',st()==s0 and g==0,(g,st()))
    # Pads
    vor=box(p,'[data-pad-id="p"]'); z=pt(q,'main',.35,.3)
    x=ziehe(pt(p,griff('p')),z,q,'4.png'); print(x); s=st(); r=box(q,'[data-pad-id="p"]'); ck('Pad in Desk 2 mit beiden Sheets',s['p'].get('p')=='s1,s2@zwei',s); print('  ',vor,r); ck('gleiche Größe',r and abs(r[2]-vor[2])<3 and abs(r[3]-vor[3])<3,(vor,r)); q.screenshot(path=OUT+'5.png')
    h=pt(q,griff('p')); ck('liegt an der Mausstelle',abs(h[0]-z[0])<4 and abs(h[1]-z[1])<4,(h,z)); zurueck(q); ck('Rückgängig',st()==s0,st())
    ziehe(pt(p,griff('p')),pt(q,'main',.35,.3),los=False); p.keyboard.press('Escape'); time.sleep(.3); g=q.locator('.ghost').count(); bt(X.ButtonRelease); time.sleep(.5); ck('Esc bricht Pad ab, Pad bleibt offen',st()==s0 and g==0 and p.locator('[data-pad-id="p"]').count()==1,(g,st()))
    e=scr(q,1290,840); ziehe(pt(p,griff('p')),(e[0]+60,e[1]-300)); ck('außerhalb aller Desks: nichts, Meldung',st()==s0 and 'offenen Desk' in toast(p),(toast(p),st()))
    ziehe(pt(p,griff('p'),.5),scr(p,200,300)); n=box(p,'[data-pad-id="p"]'); ck('im eigenen Desk weiter wie bisher',n[0]<vor[0]-50,(vor,n)); s0=st()
    # Sheets
    x=ziehe(pt(p,blatt('s2')),pt(q,'[data-pad-id="q"]',.5,.6),q,'6.png'); print(x); ck('Sheet als Reiter in Pad in Desk 2',st()['p'].get('q')=='s3,s2@zwei',st()); zurueck(q); ck('Rückgängig',st()==s0,st())
    x=ziehe(pt(p,blatt('s2')),pt(q,'main',.25,.2),q,'7.png'); print(x); ck('Sheet als neues Pad in Desk 2',st()['p'].get('neu')=='s2@zwei' and st()['p']['p']=='s1@main',st()); zurueck(q); ck('Rückgängig',st()==s0,st())
    ziehe(pt(q,blatt('s3')),pt(p,'[data-pad-id="p"]',.5,.6)); ck('einziges Sheet zurück als Reiter',st()['p'].get('p')=='s1,s2,s3@main' and 'q' not in st()['p'],st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    # Tastatur
    p.bring_to_front(); time.sleep(.3)
    def menue(t,s,txt):
        # Bei wenig Platz steckt ⋮ im Überlauf der Kopfleiste: erst den öffnen
        opt=t.locator(s+' button[aria-label^="'+('Pad' if 'pad' in s else 'Portal')+'-Optionen"]').first
        if not opt.is_visible(): k=t.locator(s+(' .pad__head' if 'pad' in s else ' .win__bar')+' .ovf__knob:visible').last; k.focus(); k.press('Enter'); time.sleep(.5)
        opt.focus(); t.keyboard.press('Enter'); time.sleep(.4)
        t.screenshot(path=OUT+'m.png'); it=t.locator('[role^=menuitem]:visible',has_text=txt).first; it.focus(timeout=4000); t.keyboard.press('Enter'); time.sleep(.4)
    def eintrag(t,txt): it=t.locator('[role^=menuitem]:visible',has_text=txt).first; it.focus(); t.keyboard.press('Enter'); time.sleep(.4)
    menue(p,sec('a'),'Tab verschieben'); p.screenshot(path=OUT+'8.png'); eintrag(p,'Desk 2'); p.screenshot(path=OUT+'9.png'); p.keyboard.press('Enter'); time.sleep(.8); ck('Menü: Tab nach Desk 2','a0' in st()['t']['x']+st()['t'].get('neu','') and st()['t']['a']=='a1,a2@main',st()); print('  ',toast(p)); zurueck(p); ck('Rückgängig',st()==s0,st())
    menue(p,sec('b'),'Portal verschieben'); eintrag(p,'Stelle in „Desk 2“'); p.keyboard.press('Enter'); time.sleep(.8); ck('Menü: Portal an eine Stelle in Desk 2',st()['t']['b']=='b0@zwei',st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    menue(p,'[data-pad-id="p"]','In anderen Desk'); p.screenshot(path=OUT+'10.png'); eintrag(p,'Desk 2'); p.keyboard.press('Enter'); time.sleep(.8); ck('Menü: Pad nach Desk 2',st()['p'].get('p')=='s1,s2@zwei',st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    menue(p,'[data-pad-id="p"]','Sheet verschieben'); eintrag(p,'Blatt s3'); ck('Menü: Sheet als Reiter',st()['p'].get('q')=='s3,s1@zwei',st()); zurueck(p); ck('Rückgängig',st()==s0,st())
    # Was vorher das Ziehen des Browsers tat: Tab auf die Quellen einer Notiz
    p.locator('[data-pad-id="p"] .nblock__new').first.click(); time.sleep(.8); p.screenshot(path=OUT+'14a.png'); p.add_style_tag(content='.note__det{display:block!important}'); p.evaluate("document.querySelector('.pad .srcs:not(.people)').scrollIntoView({block:'center'})"); time.sleep(.4); p.screenshot(path=OUT+'14a.png')
    quellen=lambda:p.evaluate("[...document.querySelectorAll('.pad .srcs:not(.people) .srcs__item')].map(e=>e.innerText.replace(/\\s+/g,' '))")
    v=st()['t']; q0=quellen(); x=ziehe(pt(p,tab('a1'),.25),pt(p,'.pad .srcs:not(.people) .srcs__head'),p,'14.png'); q1=quellen(); print('  ',x,q0,q1); ck('Tab auf die Quellen einer Notiz',len(q1)==len(q0)+1 and 'zwei' in ' '.join(q1) and st()['t']==v and p.locator('.srcs.is-over').count()==0,st())
    p.evaluate("document.querySelector('.pad textarea[placeholder^=Kommentar]').scrollIntoView({block:'center'})"); time.sleep(.3); ziehe(pt(p,tab('a1'),.25),pt(p,'.pad textarea[placeholder^=Kommentar]')); ck('Tab in ein Textfeld: Adresse steht dort','/leer/zwei' in p.evaluate("document.querySelector('.pad textarea[placeholder^=Kommentar]').value") and st()['t']==v)
    # Notes & Docs Desk auf beiden Seiten: Pads liegen gekachelt
    p.evaluate('localStorage.setItem("esource.deskMode.v1",JSON.stringify({"":"notes","zwei":"notes"}))'); p.reload(); q.reload(); p.wait_for_selector('[data-pad-id]'); q.wait_for_selector('[data-pad-id]'); time.sleep(1.5); s1=st()
    x=ziehe(pt(p,blatt('s2')),pt(q,'[data-pad-id="q"]',.5,.95),q,'11.png'); print(x); s=st(); ck('Notizen: Sheet als Kachel in Desk 2',s['p'].get('neu')=='s2@zwei',s); r=box(q,'[data-pad-id="q"]'); n=box(q,'[data-pad-id]:not([data-pad-id="q"])'); ck('liegt darunter',r and n and n[1]>r[1]+r[3]-20,(r,n)); zurueck(q); ck('Rückgängig',st()==s1,(s1,st()))
    x=ziehe(pt(p,griff('p')),pt(q,'[data-pad-id="q"]',.05,.5),q,'12.png'); print(x); s=st(); ck('Notizen: ganzes Pad in Desk 2',s['p'].get('p')=='s1,s2@zwei',s); q.screenshot(path=OUT+'13.png'); zurueck(q); ck('Rückgängig',st()['p'].get('p')=='s1,s2@main' and st()['p'].get('q')=='s3@zwei',st())
    # A486: der Lückenfüller macht Platz – letztes Pad geht, leerer Notizblock entsteht, Pad kommt zurück, er verschwindet
    s2=st(); ziehe(pt(p,griff('p')),pt(q,'[data-pad-id="q"]',.95,.5)); time.sleep(.5); s=st(); ck('letztes Pad weg: ein leerer Notizblock im Main Desk',s['p'].get('neu','').endswith('@main') and s['p'].get('p')=='s1,s2@zwei',s); p.screenshot(path=OUT+'15.png')
    ziehe(pt(q,griff('p')),pt(p,'[data-pad-id]',.95,.5)); time.sleep(.6); ck('Pad zurück: Lückenfüller ist weg',st()==s2,st()); r=box(p,'[data-pad-id="p"]'); m=box(p,'main'); p.screenshot(path=OUT+'16.png'); ck('Pad füllt den Desk wieder',r and r[2]>m[2]*.95,(r,m))
    ziehe(pt(p,griff('p')),pt(q,'[data-pad-id="q"]',.95,.5)); time.sleep(.5); zurueck(q); time.sleep(.4); ck('Rückgängig nimmt den Lückenfüller mit',st()==s2,st())
    # A486: Zeigt das Ziel eine andere Ansicht, steht der Grund in der Meldung; Task Desk als Ziel
    def modus(a,z):
        p.evaluate('m=>localStorage.setItem("esource.deskMode.v1",JSON.stringify(m))',{'':a,'zwei':z}); p.reload(); q.reload(); p.wait_for_selector('.toolbar .tb-gear'); q.wait_for_selector('.toolbar .tb-gear'); time.sleep(1.8)
    modus('desk','notes'); s4=st()
    ziehe(pt(p,tab('a1'),.25),pt(q,'main',.5,.5)); ck('Tab auf Notes & Docs: Grund genannt',st()==s4 and '„Desk 2“ zeigt „Notes & Docs“' in toast(p),(toast(p),st()))
    ziehe(pt(p,sec('b')+' .win__hold, '+sec('b')+' .win__grip, '+sec('b')+' .win__title'),pt(q,'main',.5,.5)); p.screenshot(path=OUT+'17.png'); ck('Portal auf Notes & Docs: Grund genannt',st()==s4 and '„Desk 2“ zeigt „Notes & Docs“' in toast(p),(toast(p),st()))
    p.evaluate("()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));r.pads=r.pads.map(x=>{const y={...x};delete y.notes;return y});localStorage.setItem(k,JSON.stringify(r))}"); modus('desk','tasks')
    ziehe(pt(p,sec('a')+' .win__title'),pt(q,'main',.5,.5)); ck('Portal auf Task Desk: Grund genannt','Tasks' in toast(p),toast(p))
    if box(p,griff('p')): ziehe(pt(p,griff('p')),pt(q,'main',.5,.5)); ck('Pad auf Task Desk: Grund genannt','Aufgaben-Pads' in toast(p),toast(p))
    else: ck('Pad im Main Desk zu sehen',False,st())
    p.evaluate("()=>{const k='esource.workspace.v8',r=JSON.parse(localStorage.getItem(k));r.pads=r.pads.map(x=>{const y={...x};delete y.notes;return {...y,tasks:true}});localStorage.setItem(k,JSON.stringify(r))}"); modus('tasks','tasks'); s6=st(); p.screenshot(path=OUT+'18.png')
    x=ziehe(pt(p,griff('p')),pt(q,'[data-pad-id="q"]',.95,.5),q,'19.png'); s=st(); ck('Task Desk nimmt Aufgaben-Pad',s['p'].get('p')=='s1,s2@zwei' and box(q,'[data-pad-id="p"]') is not None,s); q.screenshot(path=OUT+'20.png'); zurueck(q); ck('Rückgängig',st()==s6,st())
    ck('keine Fehler',not err,err[:3]); b.close()
print('FEHLER' if bad else 'alles ok',bad)
