/** A353 (F-282, Stufe 1): ES-zen – ein Pad mit Eintragen (Umschalt-Rad, Kacheln) und Tagesansicht. */
import { ToTop } from './ui/ToTop';
import { MindNudge } from './ui/Mind';
import { SAFE_TEXT, askSafe, markAsked } from './model/safe';
import { useSync } from './ui/SyncSheet';
import { takeHash } from './model/connect';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../src/components/Icon';
import { Logo } from './ui/Logo';
import { accentVars } from '../../src/workspace/look';
import { fillStyle } from './ui/accents';
import * as D from './model/data';
import { fromES, sameName } from './model/esources';
import { AimBoard } from './ui/Aims';
import { DayRings, SollRow, SollSheet } from './ui/Soll';
import { MedDay, MedNew, RatsDay } from './ui/Meds';
import { type Med, MEDS_PAGE, dueOf, medsOf, onceOf, onceOn, type Once, putOnce, type Take, tilesOfMeds } from './model/meds';
import { MedTiles, OnceRow, OnceSheet, type OnceSeed } from './ui/MedOnce';
import { PinGate, PinHost, PinSheet, askPin, useAutoLock, useShut } from './ui/Pin';
import { hasPin, shutAll } from './model/pin';
import type { SollId } from './model/sollData';
import { Avatar } from './ui/Looks';
import { update, useProblem, useZen } from './model/store';
import { type Page, pagesOn } from './model/books';
import { type Cat, CATS, EFFORT, de, qty } from './model/units';
import { BookWindows, PageRow, type Win, Workbooks, blankPage } from './ui/Books';
import { CalcButton, Overview } from './ui/Overview';
import { ReportSheet } from './ui/ReportSheet';
import { AroundNote, aroundLines, BodySetup, BodyTiles, bodyName, FedAsk, VitalSheet } from './ui/Body';
import { VitalLinkSheet, VitalScan, useVitalLink } from './ui/VitalScan';
import { takePending } from './model/vitalLink';
import * as V from './model/vitals';
import * as H from './model/habits';
import * as W from './model/work';
import { workTips } from './model/tips';
import { fromEntry, hintsOf, mixOf } from './model/habitRate';
import { NightBar, useWake } from './ui/Night';
import * as N from './model/night';
import { HabitAsk, HabitRow, HabitSetup, HabitSheet, HabitTiles, HintRow, MixNote, useMixUses, useUses, WIPED } from './ui/Habits';
import { WorkRow, WorkSheet, WorkTiles } from './ui/Work';
import { RunPill } from './ui/TrainClock';
import { TrainAdd, TrainNow, TrainPage, TrainRow, TrainSheet, type TrainView } from './ui/Train';
import * as TR from './model/training';
import * as T from './model/tips';
import { TipRow, TipSheet } from './ui/Tips';
import { PrivacySheet } from './ui/Privacy';
import { type Ask, ScreenSheet } from './ui/Screen';
import { WeightSheet, weightOn } from './ui/WeightSheet';
import { type SpanId, SPANS } from './model/stats';
import { EntrySheet, SLEEP } from './ui/EntrySheet';
import { FeedbackHost } from './ui/Feedback';
import { askFeedback } from './ui/fbTools';
import { GrowText } from './ui/GrowText';
import { GuideHost, GuideInvite } from './ui/Guide';
import { GuideButton } from './ui/guideTools';
import { HelpSheet, LoadFile, MenuSheet, NewProfile, ProfileSheet } from './ui/ProfileSheets';
import { NutriCalcSheet } from './ui/NutriCalc';
import { useBls } from './ui/useBls';
import { GoodSheet, MoodBox, type GoodOpen } from './ui/Good';
import { SearchSheet } from './ui/Search';
import type { Target } from './model/search';
import { Sheet, forgetFocus, rememberFocus } from './ui/Sheet';
import { FreshBar } from './ui/FreshBar';
import { FolderBar, FolderSheet } from './ui/FolderSheet';
import { SyncSheet } from './ui/SyncSheet';
import { ScanAll } from './ui/ScanAll';
import { FriendLinkSheet, FriendsSheet, useFriendLink } from './ui/Friends';
import { seen } from './model/mailbox';
import { GET_TITLE, GetShare } from './ui/GetShare';
import { FixedMenu, TileButton, TileEdit, TileMenu } from './ui/TileMenu';
import { SwapSheet } from './ui/Swap';
import { ManyShareSheet, ReceiveSheet, ShareSheet, useReceived } from './ui/Share';
import { OrderSheet, TileSheet } from './ui/TileSheet';
import { TidySheet } from './ui/Tidy';
import { ModeDial } from './ui/Wheel';
import type { IconName } from '../../src/workspace/icons';
import { GuestBar, GuestPage, GuestSheet, LeftPage, OutAskHost, useGuest } from './ui/Guest';
import { askedGuest, justLeft } from './model/guest';
import * as O from './model/often';
import { focusSoon } from './ui/focusSoon';
import { lost as focusLost } from './ui/focusKeep';
import { OFTEN_KEY, OftenButton, OftenSheet } from './ui/Often';

type Open = { kind: 'entry'; tile: D.Tile; entry?: D.Entry; night?: N.Night } | { kind: 'tiles'; make?: boolean; dish?: boolean; food?: D.Food; scan?: boolean } | { kind: 'tile' | 'edit' | 'swap'; tile: D.Tile } | { kind: 'share'; tiles: D.Tile[] } | { kind: 'code' } | { kind: 'med'; seed: Partial<Med> } | { kind: 'calc'; from?: 'card' } | { kind: 'order' | 'tidy' | 'shares' | 'menu' | 'profile' | 'new' | 'sync' | 'guest' | 'folder' | 'weight' | 'body' | 'habits' | 'pin' } | { kind: 'arzt'; from?: 'menu' | 'good'; up?: Open } | { kind: 'help'; from?: 'menu' | 'tests'; up?: Open } | { kind: 'vitscan'; seed?: string; health?: boolean; back?: boolean } | { kind: 'good'; from?: 'menu' | 'help' | 'find'; start?: GoodOpen; up?: Open } | { kind: 'find' } | { kind: 'getshare'; from?: 'menu' } | { kind: 'friends'; from?: 'menu' | 'get'; start?: import('./model/friends').Invite; up?: Open } | { kind: 'privacy'; from?: 'menu' | 'habits' } | { kind: 'vital'; of: V.VitalId; vital?: V.Vital } | { kind: 'habit'; tile: H.HabitTile; habit?: H.Habit } | { kind: 'tests'; start?: Ask } | { kind: 'work'; shift?: W.Shift } | { kind: 'train'; session?: TR.Session; view?: TrainView } | { kind: 'tips' } | { kind: 'once'; once?: Once; seed?: OnceSeed } | { kind: 'often'; said?: string; back?: string; med?: { id: string; slot?: string } } | { kind: 'fixmenu'; key: string; sub?: string } | null;
/** Fünfter Bereich (A361, K4) – eigene Kacheln und eigener Speicher, deshalb kein `Cat` */
type Area = Cat | 'koerper' | 'arbeit' | 'gewohnheit' | 'medikamente';
/** A400 (Doc A399 MB1); A401 (Enrico 19.12. 18:56 „Der Abschnitt Medikamente muss nach Trinken kommen“): direkt nach „Trinken“ – sichtbar erst mit `MEDS_PAGE` (MB10) */
const MEDS_AREA: { id: Area; name: string }[] = MEDS_PAGE ? [{ id: 'medikamente', name: 'Medikamente' }] : [];
const AREAS: { id: Area; name: string }[] = [...CATS.flatMap((c) => (c.id === 'trinken' ? [c, ...MEDS_AREA] : [c])), { id: 'koerper', name: 'Körper' }, { id: 'arbeit', name: 'Arbeit und Erholung' }, { id: 'gewohnheit', name: 'Gewohnheiten' }];
/** A373 (F3): Ringe zum Soll klein bei den Kacheln des Bereichs */
const SOLL_AT: Partial<Record<Area, SollId[]>> = { essen: ['essen', 'eiweiss', 'kh', 'fett', 'ballast', 'salz'], trinken: ['trinken'], befinden: ['schlaf'], bewegung: ['bewegung', 'kraft', 'strecke', 'ruhe'], arbeit: ['arbeit'], gewohnheit: ['alk', 'koff'] };
const SLEEP_TILE: D.Tile = { id: 'schlaf', cat: 'befinden', name: SLEEP, units: [] };
/** A353 (Enrico 16:40): In der ersten Maske steht sichtbar, dass man auch Eigenes anlegen kann – je Bereich mit eigenem Wort */
const OWN: Record<Cat, [string, string]> = {
  essen: ['Eigenes Produkt anlegen', 'Vom Foto oder von Hand'],
  trinken: ['Eigenes Getränk anlegen', 'Vom Foto oder von Hand'],
  bewegung: ['Eigene Aktivität anlegen', 'Name und womit du sie zählst'],
  befinden: ['Eigenes Befinden anlegen', 'Ein Wort, das zu dir passt'],
};
const LIST: Record<Cat, string> = { essen: 'Lebensmittel mit Suche', trinken: 'Getränke mit Suche', bewegung: 'Aktivitäten mit Suche', befinden: 'Befinden mit Suche' };
/** A355: die Hauptseiten. Seit A361 (Enrico 17.12. 12:19) wählt das Rad links nur den Zeitraum. A400 (Enrico 19.12. 18:32): „Training“ ist eine eigene Seite wie „Eintragen“, kein Fenster mehr. */
type Main = 'tag' | 'train' | 'books' | 'over';
// A413 (Enrico 20.12. 12:11 „Workbooks soll ans Ende der Liste nach Überblick“)
const MAINS: { id: Main; name: string; icon: IconName }[] = [{ id: 'tag', name: 'Eintragen', icon: 'plus' }, { id: 'train', name: 'Training', icon: 'list' }, { id: 'over', name: 'Überblick', icon: 'catChart' }, { id: 'books', name: 'Workbooks', icon: 'doc' }];
const PAGES: { id: Main; name: string }[] = MAINS.map(({ id, name }) => ({ id, name }));
/** Seiten mit Tag-Auswahl (A400: „Training gestern“ geht wie auf „Eintragen“) */
const DAYLY = (m: Main) => m === 'tag' || m === 'train';
/** A413 (Enrico 12:11 „bei Workbooks verspringt es, weil dort der Scrollbutton mit dem Tag fehlt“): Workbooks zeigen das Zeitraum-Rad auf „Tag“ – Drehen auf Woche, Monat … führt wie von „Eintragen“ in den Überblick, zurück auf „Tag“ wieder zu den Workbooks */
const ONDAY = (m: Main) => DAYLY(m) || m === 'books';
const amountOf = (e: D.Entry) => (e.sleep ? D.hours(D.sleepMinutes(e.sleep)) : qty(e.amount, e.unit));
const catName = (c: Cat) => CATS.find((x) => x.id === c)!.name;
/** A401 (Enrico 19.12. 19:07 „Diese Liste ist auch ewig lang … Der Tagesablauf sollte gesondert anzeigbar sein“): auf der Seite nur die letzten, alles im Fenster „Tagesablauf“ */
const DAY_SHORT = 6; // Enrico 19.12. 19:08 „oben die letzten 5–7, mehr in erster Ansicht nicht“
function daySum(rows: object[]): string[] {
  const n = new Map<string, number>(); const add = (k: string) => n.set(k, (n.get(k) ?? 0) + 1);
  for (const r of rows) { if ('o' in r || 'k' in r) add('Medikamente'); else if ('t' in r) add('Training'); else if ('w' in r) add('Arbeit'); else if ('h' in r) add('Gewohnheiten'); else if ('v' in r) add('Körper'); else if ('p' in r) add('Workbooks'); else if ('e' in r) add(catName((r as { e: D.Entry }).e.cat as Cat)); }
  return [...n].map(([k, v]) => `${k} ${v}`);
}

const DARK = '(prefers-color-scheme: dark)';
const subDark = (f: () => void) => { const m = matchMedia(DARK); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };

/** iPhone/iPad im Browser statt über das Symbol: eigener Speicher (Befund Enrico 16.12. 17:19) */
const inSafari = (/iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && !matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone;

function useToday(): string {
  const [t, set] = useState(() => D.dayKey(new Date()));
  useEffect(() => {
    const f = () => set(D.dayKey(new Date()));
    const i = window.setInterval(f, 30_000);
    document.addEventListener('visibilitychange', f);
    return () => { window.clearInterval(i); document.removeEventListener('visibilitychange', f); };
  }, []);
  return t;
}

export default function App() {
  const state = useZen();
  const problem = useProblem();
  const profile = D.activeProfile(state);
  useBls(useMemo(() => D.usesBlsIn(state), [state])); // A419: BLS-Zutaten im Gerät → gleich laden, damit Summen stimmen
  const [trial, setTrial] = useState(D.ACCENT_DEFAULT); // Vorschau, solange das erste Profil entsteht
  const sys = useSyncExternalStore(subDark, () => matchMedia(DARK).matches);
  const shown = state.look === 'auto' ? (sys ? 'dark' : 'light') : state.look;
  const accent = profile?.accent ?? trial;
  const [connectPay] = useState(() => takeHash()); // A412: Adresse mit „#verbinden=“ öffnet das Verbinden
  const [joining, setJoining] = useState(!!connectPay); const [legal, setLegal] = useState(false); const [guesting, setGuesting] = useState(false);
  const guest = useGuest(); // A376: Gast-Sitzung am fremden Gerät
  const [received, dropReceived] = useReceived(); // A378: geteilte Kachel (Link oder Datei)
  const [friendLink, dropFriendLink] = useFriendLink(); // A384: Freundes-Code, von der Kamera-App in Safari geöffnet
  const [vitLink, dropVitLink] = useVitalLink(); // A387: Körperwerte vom Kurzbefehl (#werte=…)
  const [held, setHeld] = useState(false); // „Als Gast übernehmen“: Vorschau wartet, bis die Gast-Sitzung steht
  useLayoutEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = shown;
    const vars = accentVars(accent, shown); for (const [k, v] of Object.entries({ ...vars, ...fillStyle(vars) })) r.style.setProperty(k, v);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', shown === 'dark' ? '#0c0c0f' : '#e6e9ef');
  }, [shown, accent]);
  // Profile von vor dem Avatar: gehört das E-Sources-Profil derselben Person, kommen Avatar und Farben einmal von dort
  useEffect(() => {
    if (!profile?.plain) return;
    const es = fromES();
    const mine = es && sameName(es.name, profile.name) ? es : null;
    update((s) => ({ ...D.editProfile(s, profile.id, ({ plain: _p, ...x }) => ({ ...x, ...(mine ? { kenn: mine.kenn, accent: mine.accent } : {}) })), ...(mine ? { look: mine.look } : {}) }));
  }, [profile?.id, profile?.plain]); // eslint-disable-line react-hooks/exhaustive-deps
  // A433 (Lehre 299): Profil angelegt, gewechselt, geladen oder gelöscht – die ganze Seite wird getauscht; Fokus auf den Menü-Knopf mit dem Namen, ohne Profil auf „Willkommen“
  const wasId = useRef(profile?.id);
  useEffect(() => { if (wasId.current === profile?.id) return; wasId.current = profile?.id; if (focusLost()) focusSoon(profile ? '.pad__head--main [data-fb="Menü"]' : '.pad--start h1'); }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="app">
      <FeedbackHost />
      {problem && <p className="alarm" role="alert">{problem === 'full' ? 'Der Speicher dieses Browsers ist voll – neue Einträge werden gerade nicht gesichert. Sichere im Menü eine Datei.' : 'Dieser Browser erlaubt kein Speichern (z. B. privates Fenster) – Einträge gehen beim Schließen verloren.'}</p>}
      <OutAskHost />
      {received && (!held || guest) && <ReceiveSheet state={state} share={received} onClose={() => { if (received.from) seen(received.from); setHeld(false); dropReceived(); }} onGuest={() => setHeld(true)} />}
      {received && held && !guest && <GuestSheet onClose={() => setHeld(false)} />}
      {friendLink && !received && <FriendLinkSheet profile={profile} invite={friendLink} onClose={dropFriendLink} />}
      {vitLink && !profile && <VitalLinkSheet text={vitLink} onClose={dropVitLink} />}
      {!guest && justLeft() ? <LeftPage /> : !guest && askedGuest() ? <GuestPage /> : profile ? <Day key={profile.id} state={state} profile={profile} vitLink={vitLink} onVitLink={dropVitLink} /> : (
        <>
        <header className="pad__head pad__head--main"><Logo alt="ES-zen" /><span className="grow1" /><div className="kbar" role="group" aria-label="Hilfe, Feedback"><GuideButton size={20} /><button type="button" className="btn fb-open fb-own" aria-label="Feedback geben" onClick={askFeedback}><Icon name="feedback" size={20} /><span>Feedback</span></button></div></header>
        <main className="pad pad--start">
          <div className="pad__body">
            <h1>Willkommen</h1>
            <p>Hier trägst du ein, was du isst und trinkst, wie du dich bewegst und wie es dir geht. Alles bleibt auf diesem Gerät, solange du keinen Abgleich einrichtest.</p>
            {inSafari && <div className="install" role="note"><p><b>Zuerst auf den Home-Bildschirm legen?</b></p><p>Tippe auf Teilen und „Zum Home-Bildschirm“ und öffne ES-zen dann über das Symbol. Das iPhone speichert Symbol und Safari getrennt – was du hier anlegst, steht dort nicht. Mitnehmen geht später über eine Datei.</p></div>}
            <button type="button" className="btn btn--wide" onClick={() => setJoining(true)}><Icon name="sync" size={18} /> <span>Ich nutze ES-zen schon auf einem anderen Gerät<small className="soft">Profil und alle Einträge über den Abgleich holen</small></span></button>
            {joining && <SyncSheet start={connectPay ?? undefined} onClose={() => setJoining(false)} />}
            <button type="button" className="btn btn--wide" onClick={() => setGuesting(true)}><Icon name="lock" size={18} /> <span>Am fremden Gerät: als Gast öffnen<small className="soft">Nur für diese Sitzung, danach bleibt hier nichts</small></span></button>
            {guesting && <GuestSheet onClose={() => setGuesting(false)} />}
            <NewProfile state={state} onDone={() => window.scrollTo({ top: 0, behavior: 'instant' })} onAccent={setTrial} />
            <h3>Schon eine Datei?</h3>
            <LoadFile state={state} />
            <button type="button" className="link link--wide" onClick={() => setLegal(true)}>Datenschutz</button>
            {legal && <PrivacySheet onClose={() => setLegal(false)} />}
          </div>
        </main>
        </>
      )}
      <GuideHost />
    </div>
  );
}

function Day({ state, profile, vitLink, onVitLink }: { state: D.State; profile: D.Profile; vitLink?: string | null; onVitLink?: () => void }) {
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null); // null = heute, läuft über Mitternacht mit
  const day = picked ?? today;
  const setDay = (d: string) => setPicked(d >= today ? null : d);
  const [main, setMain] = useState<Main>('tag'); const [trainPlan, setTrainPlan] = useState<string | null>(null);
  const via = useRef<Main | null>(null); // von „Eintragen“ oder „Training“ aus auf Woche, Monat, Jahr gedreht: zurück auf „Tag“ führt wieder dorthin
  // „Eintragen“ führt immer zurück zu heute; zwischen „Eintragen“ und „Training“ bleibt der gewählte Tag
  const goMain = (m: Main) => { via.current = null; if (m === 'tag' && !DAYLY(main)) setPicked(null); setMain(m); window.scrollTo({ top: 0 }); };
  const span: SpanId = ONDAY(main) ? 't' : SPANS.find((x) => x.id === profile.view?.span)?.id ?? 'w';
  const turn = (id: SpanId) => {
    // A437: „Tag“ führt immer zum Tag – ohne gemerkte Seite (Überblick über das Seiten-Rad geöffnet) blieb die Seite sonst stehen, während das Rad schon „Tag“ zeigte
    if (id === 't') { if (ONDAY(main)) return; if (via.current) { setMain(via.current); via.current = null; } else goMain('tag'); return; }
    if (ONDAY(main)) { via.current = main; setMain('over'); }
    update((s) => D.editProfile(s, profile.id, (x) => ({ ...x, view: { ...x.view, span: id } })));
  };
  const [win, setWin] = useState<Win>(null);
  const [report, setReport] = useState(''); // A372: Tag, für den das Fenster „Was soll in den Bericht?“ offen ist
  const [binned, setBinned] = useState(false);
  const binT = useRef(0);
  const [area, setArea] = useState<Area>('essen');
  const cat: Cat = area === 'koerper' || area === 'arbeit' || area === 'gewohnheit' || area === 'medikamente' ? 'bewegung' : area; const setCat = (c: Cat) => setArea(c);
  const [vGone, setVGone] = useState<V.Vital | null>(null); const vT = useRef(0); useEffect(() => () => window.clearTimeout(vT.current), []);
  const [hGone, setHGone] = useState<H.Habit | null>(null); const hT = useRef(0); const [wiped, setWiped] = useState(''); const wipeT = useRef(0); useEffect(() => () => window.clearTimeout(wipeT.current), []); useEffect(() => () => window.clearTimeout(hT.current), []);
  const [oGone, setOGone] = useState<Once | null>(null); const oT = useRef(0); useEffect(() => () => window.clearTimeout(oT.current), []);
  const [wGone, setWGone] = useState<W.Shift | null>(null); const wT = useRef(0); useEffect(() => () => window.clearTimeout(wT.current), []);
  const [open, setOpen] = useState<Open>(null);
  const [findQ, setFindQ] = useState(''); const [moodSeen, setMoodSeen] = useState(''); const [moodOff, setMoodOff] = useState(false); const syncSt = useSync(profile.id); const [safeHide, setSafeHide] = useState(false); // A412 (V6) // A412: kurzer Hinweis am Ort nach „Nicht mehr zeigen“ // A411 (W8): Kasten nach dem Befinden für diesen Eintrag ausgeblendet // A411 (W7): Suchwort bleibt, wenn man von einem Treffer zurückkommt
  const [fresh, setFresh] = useState(''); const [dayAll, setDayAll] = useState(false); // A401: ganzer Tagesablauf im Fenster
  const [gone, setGone] = useState<{ entry: D.Entry; index: number } | null>(null);
  const goneT = useRef(0);
  const [lost, setLost] = useState<{ tile: D.Tile; at: number } | null>(null);
  const lostT = useRef(0);
  // A425 (Doc A424b O9): Schnelleintrag aus „Oft genutzt“ – danach (oder beim Schließen ohne Eintrag) steht wieder das Reiter-Fenster da
  const [oftenRet, setOftenRet] = useState<string | null>(null);
  const menuAt = useRef(''); // A430: Eintrag im Menü, aus dem ein Fenster geöffnet wurde (Fokus beim Zurück)
  // A431 (Lehre 297): Fenster öffnet Unterfenster – Knopf merken (Fokus beim Zurück) und den eigenen Stand als Rückweg mitgeben
  const child = (next: Open) => { rememberFocus(); setOpen(next && open ? { ...next, up: open } as Open : next); };
  const close = () => { forgetFocus(); if (oftenRet && open?.kind !== 'often') { setOpen({ kind: 'often', back: oftenRet }); setOftenRet(null); } else setOpen(null); };
  const savedTo = (id: string) => { setFresh(id); if (oftenRet) { setOpen({ kind: 'often', said: oftenRet }); setOftenRet(null); } else setOpen(null); };
  const oftenFrom = useRef<HTMLElement | null>(null);
  const closeOften = () => { const back = oftenFrom.current; oftenFrom.current = null; setOftenRet(null); setOpen(null); window.setTimeout(() => (back?.isConnected ? back : document.getElementById('often-tab'))?.focus(), 0); };
  // A387: Werte vom Kurzbefehl (Link #werte=…) öffnen „Werte aus Bild“ mit den Zeilen „bitte prüfen“ – nie von selbst eingetragen
  useEffect(() => { if (vitLink) { setOpen({ kind: 'vitscan', seed: vitLink, health: true }); onVitLink?.(); } }, [vitLink]);
  // A388: Zurück vom Kurzbefehl, den ES-zen gestartet hat → „Werte aus Health“ öffnet sich von selbst, „Einfügen“ hervorgehoben
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible' && takePending(Date.now())) setOpen({ kind: 'vitscan', health: true, back: true }); };
    document.addEventListener('visibilitychange', back); window.addEventListener('pageshow', back);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('pageshow', back); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // A503: Am Morgen fragt ES-zen gleich nach dem Schlaf. Ist gerade ein anderes Fenster offen, erst danach
  const [asking, setAsking] = useState(false); useWake(profile, () => setAsking(true));
  useEffect(() => { if (!asking || open || win || report) return; setAsking(false); if (N.isOpen(profile.night) && profile.night.up) setOpen({ kind: 'entry', tile: SLEEP_TILE, night: profile.night }); }, [asking, open, win, report, profile.night]);
  /** Kachel „Schlaf“: Steht noch eine Nacht aus, geht es um sie */
  const sleepOpen = (): Open => ({ kind: 'entry', tile: SLEEP_TILE, ...(day === today && N.isOpen(profile.night) && profile.night.up ? { night: profile.night } : {}) });
  const list = D.entriesOf(profile, day);
  const kg = weightOn(profile, day);
  useAutoLock(profile.id); const locked = useShut(profile); // A374 (W7): PIN für Workbooks
  const dayBooks = locked ? [] : profile.books.filter((b) => b.from !== 'halt');
  const hidden = locked ? pagesOn(profile, day).length : 0;
  const pages = locked ? [] : pagesOn(profile, day);
  // Einträge und Workbook-Seiten in einer Liste nach Uhrzeit (W6)
  const rows: ({ e: D.Entry; i: number } | { p: Page } | { v: V.Vital } | { h: H.Habit } | { w: W.Shift } | { t: TR.Session } | { o: Once } | { k: Take; name: string })[] = list.map((e, i) => ({ e, i }));
  const timeOf = (r: (typeof rows)[number]) => ('e' in r ? r.e.time || r.e.sort || '99' : 'v' in r ? r.v.time || '99' : 'h' in r ? r.h.time || '99' : 'w' in r ? r.w.from : 't' in r ? r.t.start || '99' : 'o' in r ? r.o.time || '99' : 'k' in r ? r.k.time || '99' : r.p.time || '99');
  // Körperwerte auf derselben Zeitleiste (K1); gleiche Uhrzeit wie die Bewegung: direkt darunter
  for (const v of V.vitalsOf(profile, day)) { const at = v.time ? rows.findIndex((r) => timeOf(r) > v.time) : -1; rows.splice(at < 0 ? rows.length : at, 0, { v }); }
  for (const d of dueOf(profile, day)) for (const k of d.take ? [d.take] : d.takes ?? []) { const at = k.time ? rows.findIndex((r) => timeOf(r) > k.time) : -1; rows.splice(at < 0 ? rows.length : at, 0, { k, name: [d.med.name, d.med.strength].filter(Boolean).join(' ') }); }
  for (const o of onceOn(profile, day)) { const at = o.time ? rows.findIndex((r) => timeOf(r) > o.time) : -1; rows.splice(at < 0 ? rows.length : at, 0, { o }); }
  for (const h of H.habitsOf(profile, day)) { const at = h.time ? rows.findIndex((r) => timeOf(r) > h.time) : -1; rows.splice(at < 0 ? rows.length : at, 0, { h }); }
  const shifts = W.workOf(profile, day); const notes = workTips(profile, day, today);
  for (const w of shifts) { const at = rows.findIndex((r) => timeOf(r) > w.from); rows.splice(at < 0 ? rows.length : at, 0, { w }); }
  for (const t of TR.sessionsOn(profile, day)) { const at = t.start ? rows.findIndex((r) => timeOf(r) > t.start!) : -1; rows.splice(at < 0 ? rows.length : at, 0, { t }); }
  for (const p of pages) { const at = p.time ? rows.findIndex((r) => timeOf(r) > p.time!) : -1; rows.splice(at < 0 ? rows.length : at, 0, { p }); }
  const tiles = [...(cat === 'befinden' ? [SLEEP_TILE] : []), ...profile.tiles.filter((t) => t.cat === cat)];
  const uses = useUses(state, profile); const mixL = useMixUses(state, profile); const mix = mixOf(mixL, day); const hints = useMemo(() => (day === today ? hintsOf(profile, uses, day) : []), [profile, uses, day, today]);
  const hintAt = (id: string) => hints.filter((x) => x.at === id).map((x) => <HintRow key={x.key} profile={profile} hint={x} day={day} onHelp={() => setOpen({ kind: 'help' })} onTest={(start) => setOpen({ kind: 'tests', start })} />);
  const past = D.usedDays(profile).filter((d) => d !== day).slice(0, 7);
  // A411 (Doc A409b W8): nur heute, nur der letzte Befinden-Eintrag, abschaltbar unter „Hinweise einstellen“
  const moodNow = day === today && T.tipOn(profile, 'guttut') ? list.filter((e) => e.cat === 'befinden' && !e.sleep).at(-1) : undefined;
  const showMood = moodNow && moodNow.id !== moodSeen ? moodNow : undefined;

  const mlIn = (e: D.Entry) => (e.cat === 'trinken' ? D.gramsOf(state, e) : null);
  const nutOf = (e: D.Entry) => ((e.cat === 'essen' || e.cat === 'trinken') && D.showsNumbers(profile) ? D.shortNutrients(D.entryNutrients(state, e)) : '');

  const drop = (id: string) => {
    const index = list.findIndex((e) => e.id === id);
    const entry = list[index];
    if (!entry) return;
    update((s) => D.dropEntry(s, profile.id, id));
    close();
    setGone({ entry, index });
    window.clearTimeout(goneT.current);
    goneT.current = window.setTimeout(() => setGone(null), 2000);
  };
  const undoBin = () => { update(D.undoBin); window.clearTimeout(binT.current); setBinned(false); };
  const onGone = () => { setBinned(true); window.clearTimeout(binT.current); binT.current = window.setTimeout(() => setBinned(false), 2000); };
  const binNote = binned && state.bin?.profile === profile.id && <div className="row row--gone row--bin" role="status"><span>{state.bin.name} gelöscht</span><button type="button" className="btn" onClick={undoBin}><Icon name="undo" size={16} /> Rückgängig</button></div>;
  const undo = () => { if (binned) { undoBin(); return; } update(D.undoDrop); window.clearTimeout(goneT.current); setGone(null); if (gone) setFresh(gone.entry.id); };
  useEffect(() => () => window.clearTimeout(goneT.current), []);
  // Strg/⌘+Z holt den zuletzt gelöschten Eintrag zurück – nicht, während man in ein Feld schreibt
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !(e.target as HTMLElement).closest('input,textarea')) { e.preventDefault(); undo(); } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });
  useEffect(() => { if (!fresh) return; const row = document.getElementById(`e-${fresh}`); const hint = row?.nextElementSibling; (hint?.matches('.row--hint') ? hint : row)?.scrollIntoView({ block: 'nearest' }); const t = window.setTimeout(() => setFresh(''), 2000); return () => window.clearTimeout(t); }, [fresh]);

  const tileFor = (e: D.Entry): D.Tile => (e.sleep ? SLEEP_TILE : profile.tiles.find((t) => D.sameTile(t, e)) ?? { id: '', cat: e.cat, name: e.name, units: e.unit ? [e.unit] : ['st'], ...(e.ref ? { ref: e.ref } : {}) });
  const dayNav = (
      <nav className="days" aria-label="Tag wählen">
        <button type="button" className="round" aria-label="Einen Tag zurück" title="Einen Tag zurück" onClick={() => setDay(D.addDays(day, -1))}><Icon name="arrowLeft" size={20} /></button>
        <div className="days__now">
          <h2 aria-live="polite">{D.dayName(day, today)}</h2>
          <span className="days__pick"><input type="date" aria-label="Tag aus dem Kalender wählen" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} /></span>
          {day !== today && <button type="button" className="link" onClick={() => setPicked(null)}>Zurück zu heute</button>}
        </div>
        <button type="button" className="round" aria-label="Einen Tag vor" title="Einen Tag vor" aria-disabled={day >= today} onClick={() => setDay(D.addDays(day, 1))}><Icon name="arrowRight" size={20} /></button>
      </nav>
  );
  const goneRow = gone && gone.entry.day === day && (
    <li key="gone" className="row row--gone" role="status"><span>„{gone.entry.name}“ gelöscht</span><button type="button" className="btn" onClick={undo}><Icon name="undo" size={16} /> Rückgängig</button></li>
  );
  // A412: Nach „Ausblenden“/„Nicht mehr zeigen“ bleibt die Tastatur in der Tagesliste (sonst springt der Fokus auf die Seite)
  const moodFocus = () => window.setTimeout(() => document.querySelector<HTMLElement>('[aria-label="Tagesansicht"] li button, [aria-label="Kurznotiz zum Tag"]')?.focus(), 30);
  // A411 (W7): Treffer der Suche öffnet die Stelle
  const goTo = (t: Target, from?: 'find') => {
    const toDay = (d: string) => { setDay(d); setMain('tag'); window.scrollTo({ top: 0 }); };
    if (t.k === 'tile') { const tile = profile.tiles.find((x) => x.id === t.id); if (tile) { setMain('tag'); setOpen({ kind: 'entry', tile }); } else close(); return; }
    if (t.k === 'habitTile') { const tile = H.tilesOf(profile).find((x) => x.id === t.id); if (tile) { setMain('tag'); setOpen({ kind: 'habit', tile }); } else close(); return; }
    if (t.k === 'medTile') { const x = tilesOfMeds(profile).find((y) => y.id === t.id); if (x) { setMain('tag'); setOpen({ kind: 'once', seed: { group: x.group, name: x.name, ...(x.str ? { str: x.str } : {}), ...(x.dose ? { dose: x.dose } : {}), ...(x.rx ? { rx: true } : {}), ...(x.herst ? { herst: x.herst } : {}), tile: x.id, kachel: x.id } }); } else close(); return; }
    if (t.k === 'plan') { const m = medsOf(profile).find((y) => y.id === t.id); if (m) { setMain('tag'); setOpen({ kind: 'once', seed: { group: m.group ?? 'med', name: m.name, ...(m.strength ? { str: m.strength } : {}), ...(m.dose ? { dose: m.dose } : {}), rx: true, plan: m.id } }); } else close(); return; }
    if (t.k === 'entry') { const e = profile.entries.find((x) => x.id === t.id); if (e) { toDay(e.day); setOpen({ kind: 'entry', tile: tileFor(e), entry: e }); } else close(); return; }
    if (t.k === 'once') { const o = onceOf(profile).find((x) => x.id === t.id); if (o) { toDay(o.day); setOpen({ kind: 'once', once: o }); } else close(); return; }
    if (t.k === 'habit') { const h = (profile.habits ?? []).find((x) => x.id === t.id); if (h) { toDay(h.day); setOpen({ kind: 'habit', tile: { id: '', group: h.group, name: h.name, ml: h.ml, vol: h.vol, mg: h.mg }, habit: h }); } else close(); return; }
    if (t.k === 'note') { close(); toDay(t.day); window.setTimeout(() => document.querySelector<HTMLElement>('[aria-label="Kurznotiz zum Tag"]')?.focus(), 60); return; }
    if (t.k === 'good') { setOpen({ kind: 'good', start: { k: 'good', id: t.id }, ...(from ? { from } : {}) }); return; } // A412: aus der Suche führt „Zurück“ wieder zur Suche
    if (t.k === 'page') { const page = profile.pages.find((x) => x.id === t.id); close(); if (page) setWin({ k: 'page', page }); }
  };
  // A425 (O9): Kachel aus „Oft genutzt“ im gewohnten Fenster öffnen – ohne die Seite zu wechseln
  const openOften = (key: string) => {
    const [k, id] = [key.slice(0, 1), key.slice(2)]; let next: Open = null;
    if (k === 't') { const tile = profile.tiles.find((x) => x.id === id); if (id === 'schlaf') next = sleepOpen(); else if (tile) next = { kind: 'entry', tile }; }
    else if (k === 'h') { const tile = H.tilesOf(profile).find((x) => x.id === id); if (tile) next = { kind: 'habit', tile }; }
    else if (k === 'm') { const x = tilesOfMeds(profile).find((y) => y.id === id); if (x) next = { kind: 'once', seed: { group: x.group, name: x.name, ...(x.str ? { str: x.str } : {}), ...(x.dose ? { dose: x.dose } : {}), ...(x.rx ? { rx: true } : {}), ...(x.herst ? { herst: x.herst } : {}), tile: x.id, kachel: x.id } }; }
    else if (k === 'p') { const m = medsOf(profile).find((y) => y.id === id); if (m) next = { kind: 'once', seed: { group: m.group ?? 'med', name: m.name, ...(m.strength ? { str: m.strength } : {}), ...(m.dose ? { dose: m.dose } : {}), rx: true, plan: m.id } }; }
    else if (k === 'v') next = id === 'gewicht' ? { kind: 'weight' } : { kind: 'vital', of: id as V.VitalId };
    else if (k === 'w') next = { kind: 'work' };
    if (!next) return; setOftenRet(key); setOpen(next);
  };
  /** A427: feste Kacheln (Körper, Arbeit und Erholung) aus ihrem Kachel-Menü öffnen – wie das Antippen, ohne Rückweg nach „Oft genutzt“ */
  const openFixed = (key: string): Open => {
    const [k, id] = [key.slice(0, 1), key.slice(2)];
    if (k === 'v') return id === 'gewicht' ? { kind: 'weight' } : { kind: 'vital', of: id as V.VitalId };
    if (k === 'w') return { kind: 'work' };
    return sleepOpen();
  };
  const fixedName = (key: string): string => (key === 'w:arbeit' ? 'Arbeitszeit' : key === 't:schlaf' ? 'Schlaf' : bodyName(key.slice(2) as V.VitalId | 'gewicht'));
  // Alt/⌥+O öffnet „Oft genutzt“ (O2)
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === OFTEN_KEY) { e.preventDefault(); setOftenRet(null); setOpen({ kind: 'often' }); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, []);
  // Alt/⌥+S öffnet die Suche
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS') { e.preventDefault(); setOpen({ kind: 'find' }); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, []);
  return (
    <>
      <header className="pad__head pad__head--main">
        <h1 className="sr">ES-zen</h1>
        <Logo alt="" />
        <span className="grow1" />
        {/* A476 (Enrico 05:49): Suche, Hilfe und Feedback als Knopfleiste */}
        <div className="kbar" role="group" aria-label="Suche, Hilfe, Feedback">
        {/* A411 (Doc A409b W7): Lupe neben dem Fragezeichen – globale Suche */}
        <button type="button" className="round find-open" aria-label="Suchen" title="Suchen (Alt/⌥+S)" aria-haspopup="dialog" data-fb="Suchen" onClick={() => setOpen({ kind: 'find' })}><Icon name="search" size={20} /></button>
        <GuideButton size={20} />
        <button type="button" className="btn fb-open fb-own" aria-label="Feedback geben" title="Feedback geben (Alt/⌥+F)" onClick={askFeedback}><Icon name="feedback" size={20} /><span>Feedback</span></button>
        </div>
        <button type="button" className="btn who" data-fb="Menü" aria-label={`Menü, Profil ${profile.name}`} onClick={() => { menuAt.current = ''; setOpen({ kind: 'menu' }); }}><Avatar p={profile} size={32} /><span className="who__name">{profile.name}</span><Icon name="menu" size={18} /></button>
      </header>
    <main className="pad">
      <GuestBar />
      <div className="mains">
        {/* A395 (Enrico 16:39): Seiten als Umschalt-Rad rechts, Zeitraum links daneben. A400: „Training“ ist eine eigene Seite */}
        <div className="mains__row">
          {<div className="mains__span"><ModeDial bare label="Zeitraum" options={SPANS.filter((x) => x.id !== 'frei' || span === 'frei').map((x) => ({ id: x.id, name: x.id === 'frei' ? 'Eigener' : x.name }))} value={span} onChange={turn} /></div>}
          <div className="mains__pages" data-page={main} data-name={MAINS.find((m) => m.id === main)!.name}><ModeDial bare label="Seite" options={PAGES} value={main} onChange={goMain} /></div>
        </div>
      </div>
      <DayRings state={state} profile={profile} day={DAYLY(main) ? day : today} today={today} />
      <FreshBar />
      {/* A395 (Enrico 16:39): Synchronisieren und „Werte aus Health“ stehen im Menü am Avatar, der Strichcode bei den Kacheln */}
      <FolderBar pid={profile.id} onOpen={() => setOpen({ kind: 'folder' })} />
      {main === 'books' && (locked ? <PinGate profile={profile} onForgot={() => setOpen({ kind: 'pin' })} /> : <>{binNote}{hasPin(profile) && <button type="button" className="btn btn--wide" onClick={shutAll}><Icon name="lock" size={18} /> Workbooks sperren</button>}<Workbooks state={state} profile={profile} today={today} open={setWin} onFolder={() => setOpen({ kind: 'folder' })} load={<LoadFile state={state} label="Vorhandene Einträge laden …" />} /></>)}
      {main === 'over' && <Overview state={state} profile={profile} today={today} onCalc={() => setOpen({ kind: 'calc', from: 'card' })} onHelp={() => setOpen({ kind: 'help' })} onTests={() => setOpen({ kind: 'tests' })} onDay={(d) => { via.current = null; setDay(d); setMain('tag'); window.scrollTo({ top: 0 }); }} />}
      {DAYLY(main) && dayNav}
      {main === 'train' && <TrainPage profile={profile} day={day} today={today} shown={trainPlan} onShow={setTrainPlan} busy={open?.kind === 'train'} fresh={fresh} onOpen={(view) => { if (view.k === 'today' && view.day) setDay(view.day); setOpen({ kind: 'train', view }); }} onSession={(session) => setOpen({ kind: 'train', session })} />}
      {main === 'tag' && <>
      <GuideInvite />
      <NightBar profile={profile} onAsk={() => setAsking(true)} />
      <AimBoard small state={state} profile={profile} day={day} today={today} />
      <div className="cols">
        <section className="pad__body" aria-label="Eintragen">
          {/* A434 (Enrico 21.12. 07:09 „Oft genutzt soll rechts neben das Scrollrad“) */}
          <div className="arearow">
            <ModeDial bare label="Was möchtest du eintragen?" options={AREAS} value={area} onChange={setArea} />
            <OftenButton open={open?.kind === 'often'} onOpen={() => { setOftenRet(null); setOpen({ kind: 'often' }); }} />
          </div>
          {SOLL_AT[area] && <SollRow small state={state} profile={profile} ids={SOLL_AT[area]!} days={[day]} today={today} more={area === 'essen' ? <CalcButton fb="Nährwerte berechnen (Eintragen)" onClick={() => setOpen({ kind: 'calc', from: 'card' })} /> : undefined} />}
          {area === 'arbeit' ? <WorkTiles profile={profile} day={day} today={today} onWork={() => setOpen({ kind: 'work' })} onSleep={() => setOpen(sleepOpen())} onSetup={() => setOpen({ kind: 'tips' })} onMenu={(key) => setOpen({ kind: 'fixmenu', key })} /> : area === 'koerper' ? <BodyTiles profile={profile} today={today} day={day} onSetup={() => setOpen({ kind: 'body' })} onArzt={() => setOpen({ kind: 'arzt' })} onScan={() => setOpen({ kind: 'vitscan' })} onHealth={() => setOpen({ kind: 'vitscan', health: true })} onOpen={(k) => setOpen(k === 'gewicht' ? { kind: 'weight' } : { kind: 'vital', of: k })} onMenu={(k) => setOpen({ kind: 'fixmenu', key: `v:${k}` })} /> : area === 'medikamente' ? <MedTiles state={state} profile={profile} day={day} today={today} onOnce={(seed) => setOpen({ kind: 'once', seed })} onPlan={() => setOpen({ kind: 'arzt' })} onPrivacy={() => setOpen({ kind: 'privacy' })} onHelp={() => setOpen({ kind: 'help' })} onTests={() => setOpen({ kind: 'tests' })} /> : area === 'gewohnheit' ? (H.agreed(profile)
            ? <HabitTiles profile={profile} onOpen={(tile) => setOpen({ kind: 'habit', tile })} onSetup={() => setOpen({ kind: 'habits' })} onHelp={() => setOpen({ kind: 'help' })} onTests={() => setOpen({ kind: 'tests' })} />
            : <>{wiped && <p className="took" role="status"><Icon name="check" size={18} /> {wiped}</p>}<HabitAsk profile={profile} onPrivacy={() => setOpen({ kind: 'privacy' })} onNo={() => { setArea('essen'); focusSoon('[role="slider"][aria-label="Was möchtest du eintragen?"]'); }} /></>) : <>
          {cat === 'bewegung' && <TrainNow profile={profile} day={day} today={today} onOpen={(plan) => setOpen({ kind: 'train', view: { k: 'today', plan } })} />}
          <div className="tiles" role="group" aria-label={`Kacheln ${catName(cat)}`}>
            {tiles.map((t) => <TileButton key={t.id} tile={t} {...(t === SLEEP_TILE ? { fb: 'Kachel Schlaf' } : {})} pinned={O.isPinned(profile, `t:${t.id}`)} onOpen={() => setOpen(t === SLEEP_TILE ? sleepOpen() : { kind: 'entry', tile: t })} onMenu={t === SLEEP_TILE ? () => setOpen({ kind: 'fixmenu', key: 't:schlaf', sub: 'Kachel Befinden' }) : () => setOpen({ kind: 'tile', tile: t })} />)}
            {/* A429: Schlaf unter „Befinden“ hat dasselbe Kachel-Menü wie unter „Arbeit und Erholung“ (FixedMenu, weitestgehend gleicher Aufbau) */}
            {/* A395 (Enrico 16:39 „der Strichcode Button soll bei den Kacheln hin“) */}
            {(cat === 'essen' || cat === 'trinken') && <button type="button" className="tile tile--code" data-fb="Strichcode bei den Kacheln" onClick={() => setOpen({ kind: 'code' })}><Icon name="barcode" size={22} /><span>Strichcode</span></button>}
            {lost && lost.tile.cat === cat && <button type="button" className="tile tile--undo" data-fb="Kachel zurückholen" onClick={() => { update((s) => D.insertTile(s, profile.id, lost.tile, lost.at)); setLost(null); }}><Icon name="undo" size={18} />„{lost.tile.name}“ zurück</button>}
          </div>
          {profile.tiles.some((t) => t.cat === cat) && <button type="button" className="link link--tiles" onClick={() => setOpen({ kind: 'order' })}>Kacheln ordnen oder entfernen</button>}
          {profile.tiles.some((t) => t.cat === cat) && <p className="hint hint--tight">Oder eine Kachel lange drücken (Maus: Rechtsklick)</p>}
          <div className="adds" role="group" aria-label="Neue Kachel">
            <button type="button" className="add" onClick={() => setOpen({ kind: 'tiles', make: true })}><Icon name={cat === 'essen' || cat === 'trinken' ? 'catPhoto' : 'rename'} size={22} /><span><b>{OWN[cat][0]}</b><small>{OWN[cat][1]}</small></span></button>
            {(cat === 'essen' || cat === 'trinken') && <button type="button" className="add" onClick={() => setOpen({ kind: 'tiles', dish: true })}><Icon name="stack" size={20} /><span><b>{cat === 'essen' ? 'Gericht zusammenstellen' : 'Getränk mischen'}</b><small>{cat === 'essen' ? 'Aus mehreren Lebensmitteln' : 'Zum Beispiel Pulver und Hafermilch'}</small></span></button>}
            {(cat === 'essen' || cat === 'trinken') && <button type="button" className="add" onClick={() => setOpen({ kind: 'getshare' })}><Icon name="import" size={22} /><span><b>{GET_TITLE}</b><small>Per Link oder QR-Code</small></span></button>}
            {cat === 'bewegung' && <TrainAdd onOpen={() => goMain('train')} />}
            <button type="button" className="add" onClick={() => setOpen({ kind: 'tiles' })}><Icon name="search" size={20} /><span><b>Aus der Liste wählen</b><small>{LIST[cat]}</small></span></button>
          </div>
          {!profile.tiles.some((t) => t.cat === cat) && <p className="hint">Was du anlegst oder auswählst, steht danach hier oben als Kachel zum Antippen.</p>}
          </>}
        </section>
        <section className="pad__body" aria-label="Tagesansicht">
          <h3>Das steht drin</h3>
          {day === today && <FedAsk profile={profile} today={today} onEat={() => { setArea('essen'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
          <RatsDay profile={profile} day={day} onOpen={() => setOpen({ kind: 'arzt' })} />
          <MixNote mix={mix} />
          {!safeHide && day === today && askSafe(profile, syncSt.status !== 'off') && <section className="moodbox" aria-label="Einträge sichern" data-fb="Einträge sichern"><p className="moodbox__head">{SAFE_TEXT}</p><div className="moodbox__foot"><button type="button" className="btn" onClick={() => { markAsked(profile.id); setOpen({ kind: 'sync' }); }}><Icon name="sync" size={16} /> Abgleich einrichten</button><button type="button" className="btn" onClick={() => { markAsked(profile.id); setOpen({ kind: 'menu' }); }}><Icon name="export" size={16} /> Zum Sichern im Menü</button><button type="button" className="link" onClick={() => { markAsked(profile.id); setSafeHide(true); moodFocus(); }}>Nicht mehr fragen</button></div></section>}
          {moodOff && <p className="hint hint--left" role="status">Abgeschaltet. Wieder einschalten: Überblick › „Hinweise einstellen“.</p>}
          {!locked && day === today && <MindNudge profile={profile} today={today} onOpen={() => setWin({ k: 'mind', form: 'who5' })} />}
          {showMood && <MoodBox profile={profile} mood={showMood.name} onOpen={(h) => goTo(h.kind === 'good' ? { k: 'good', id: h.item.id } : medsOf(profile).some((m) => m.id === h.med.id) ? { k: 'plan', id: h.med.id } : { k: 'medTile', id: h.med.id })} onHalt={() => setOpen({ kind: 'help' })} onHide={() => { setMoodSeen(showMood.id); moodFocus(); }} onOff={() => { moodFocus(); setMoodOff(true); window.setTimeout(() => setMoodOff(false), 2000); update((s) => D.editProfile(s, profile.id, (x) => T.switchTip(x, 'guttut', false))); setMoodSeen(showMood.id); }} />}
          {/* A425 (Enrico 20.12. 18:28 „Wenn wir diesen Schnellzugriff Reiter bauen, brauchen wir diesen Bereich so nicht mehr“): der Plan steht in „Oft genutzt“; Genommenes bleibt als Zeile im Tagesablauf */}
          {(() => { const dayList = (all: boolean) => <ul className="rows" data-fb="Eintrag in der Tagesansicht">
            {gone && gone.index >= list.length && goneRow /* A403: neueste oben – ein gelöschter letzter Eintrag steht deshalb oben */}
            {(all ? rows : rows.slice(-DAY_SHORT)).slice().reverse().map((r) => /* A403 (Enrico 19.12. 19:54 „oben das letzte“) */ ('k' in r ? <li key={r.k.id} className="row"><button type="button" data-fb="Einnahme aus dem Plan" aria-label={`${r.k.time || 'ohne Uhrzeit'}, Medikamente: ${r.name}, aus dem Plan genommen – in „Oft genutzt“ ändern`} onClick={(ev) => { oftenFrom.current = ev.currentTarget; setOftenRet(null); setOpen({ kind: 'often', med: { id: r.k.med, ...(r.k.slot ? { slot: r.k.slot } : {}) } }); }}><span className="row__time">{r.k.time || '–'}</span><span className="row__what"><b>{r.name}</b><small>Medikamente · aus dem Plan{r.k.slot && r.k.slot !== r.k.time ? ` · geplant ${r.k.slot}` : ''}</small></span><span className="row__qty">{r.k.dose ?? ''}</span></button></li> : 'o' in r ? <FragmentRow key={r.o.id} after={null}><OnceRow once={r.o} fresh={r.o.id === fresh} onOpen={() => setOpen({ kind: 'once', once: r.o })} />{hintAt(r.o.id)}</FragmentRow> : 't' in r ? <TrainRow key={r.t.id} session={r.t} fresh={r.t.id === fresh} onOpen={() => setOpen({ kind: 'train', session: r.t })} /> : 'w' in r ? <FragmentRow key={r.w.id} after={null}><WorkRow shift={r.w} fresh={r.w.id === fresh} onOpen={() => setOpen({ kind: 'work', shift: r.w })} />{r.w === shifts.at(-1) && notes.map((n) => <TipRow key={n.id} profile={profile} note={n} today={today} />)}</FragmentRow> : 'h' in r ? <FragmentRow key={r.h.id} after={null}><HabitRow habit={r.h} fresh={r.h.id === fresh} onOpen={() => setOpen({ kind: 'habit', tile: { id: '', group: r.h.group, name: r.h.name, ml: r.h.ml, vol: r.h.vol, mg: r.h.mg }, habit: r.h })} />{hintAt(r.h.id)}</FragmentRow> : 'v' in r ? <VitalRow key={r.v.id} p={profile} v={r.v} fresh={r.v.id === fresh} onOpen={() => setOpen({ kind: 'vital', of: r.v.kind, vital: r.v })} /> : 'p' in r ? <li key={r.p.id} className="row"><PageRow inDay profile={profile} page={r.p} today={today} onOpen={() => setWin({ k: 'page', page: r.p })} /></li> : (({ e, i }) => (
              <FragmentRow key={e.id} after={gone?.index === i ? goneRow : null}>
                <li className={e.id === fresh ? 'row is-fresh' : 'row'} id={`e-${e.id}`}>
                  <button type="button" onClick={() => setOpen({ kind: 'entry', tile: tileFor(e), entry: e })} aria-label={`${e.time || e.label || 'ohne Uhrzeit'}, ${catName(e.cat)}: ${e.name}, ${amountOf(e)}${e.dish ? `, ${D.dishText(e.dish)}` : ''}${e.adds ? `, ${D.addsText(e.adds, mlIn(e))}` : ''}${nutOf(e) ? `, ${nutOf(e)}` : ''}${e.how ? `, ${e.how}` : ''}${e.cat === 'bewegung' ? aroundLines(state, profile, e).map((t) => `. ${t}`).join('') : ''} – ändern`}>
                    <span className="row__time">{e.time || e.label || '–'}</span>
                    <span className="row__what"><b>{e.name}</b><small>{[catName(e.cat), e.sleep && `${e.sleep.to} bis ${e.sleep.up}`, e.dish && D.dishText(e.dish), e.adds && D.addsText(e.adds, mlIn(e)), e.how, e.effort && `Anstrengung ${EFFORT[e.effort - 1]}`].filter(Boolean).join(' · ')}</small>{nutOf(e) && <small className="row__nut">{nutOf(e)}</small>}{e.cat === 'bewegung' && <AroundNote state={state} profile={profile} entry={e} />}{D.mixOpen(e) && <small className="row__nut">Wie viel {D.mixedOf(e.ref)![0]!.name} drin ist, steht noch nicht fest. Antippen und einstellen.</small>}{e.note && <small className="row__note">{e.note}</small>}</span>
                    <span className="row__qty">{amountOf(e)}</span>
                  </button>
                </li>
                {hintAt(e.id)}
              </FragmentRow>
            ))(r)))}
            {vGone && vGone.day === day && <li className="row row--gone" role="status"><span>„{V.kindOf(vGone.kind).name}“ gelöscht</span><button type="button" className="btn" onClick={() => { update((s) => D.editProfile(s, profile.id, (x) => V.putVital(x, vGone))); setVGone(null); setFresh(vGone.id); }}><Icon name="undo" size={16} /> Rückgängig</button></li>}
            {hGone && hGone.day === day && <li className="row row--gone" role="status"><span>„{hGone.name}“ gelöscht</span><button type="button" className="btn" onClick={() => { update((s) => D.editProfile(s, profile.id, (x) => H.putHabit(x, hGone))); setHGone(null); setFresh(hGone.id); }}><Icon name="undo" size={16} /> Rückgängig</button></li>}
            {oGone && oGone.day === day && <li className="row row--gone" role="status"><span>„{oGone.name || 'Medikament'}“ gelöscht</span><button type="button" className="btn" onClick={() => { update((s) => D.editProfile(s, profile.id, (x) => putOnce(x, oGone))); setOGone(null); setFresh(oGone.id); }}><Icon name="undo" size={16} /> Rückgängig</button></li>}
            {wGone && wGone.day === day && <li className="row row--gone" role="status"><span>„Arbeitszeit“ gelöscht</span><button type="button" className="btn" onClick={() => { const id = D.newId(); update((s) => D.editProfile(s, profile.id, (x) => W.putShift(x, { ...wGone, id }))); setWGone(null); setFresh(id); }}><Icon name="undo" size={16} /> Rückgängig</button></li>}
            {kg !== undefined && <li className="row"><button type="button" onClick={() => setOpen({ kind: 'weight' })} aria-label={`Körper: Gewicht, ${de(kg)} kg – ändern`}><span className="row__time">–</span><span className="row__what"><b>Gewicht</b><small>Körper</small></span><span className="row__qty">{de(kg)} kg</span></button></li>}
            {hidden > 0 && <li className="row"><button type="button" data-fb="Gesperrte Workbook-Einträge" onClick={() => askPin()}><span className="row__time"><Icon name="lock" size={16} /></span><span className="row__what">{hidden === 1 ? '1 Workbook-Eintrag' : `${hidden} Workbook-Einträge`}<small>gesperrt, zum Entsperren antippen</small></span></button></li>}
          </ul>;
          return <>{rows.length > DAY_SHORT && <p className="daysum" data-fb="Tag in Kürze">{rows.length} Einträge: {daySum(rows).join(' · ')}. Hier die letzten {DAY_SHORT}:</p>}{dayList(false)}{rows.length > DAY_SHORT && <button type="button" className="btn daysum__all" data-fb="Ganzer Tagesablauf" onClick={() => setDayAll(true)}><Icon name="list" size={16} /> Ganzen Tagesablauf zeigen ({rows.length})</button>}{dayAll && <Sheet place="Tagesablauf" title="Tagesablauf" sub={D.dayName(day, today)} onClose={() => setDayAll(false)}>{dayList(true)}</Sheet>}</>; })()}
          {main === 'tag' && binNote}
          {!rows.length && !gone && !vGone && !hGone && !wGone && !oGone && kg === undefined && !binned && <p className="hint hint--left">Noch nichts eingetragen.</p>}
          {dayBooks.length > 0 && (
            <fieldset className="chips chips--day"><legend>Etwas festhalten</legend>
              {dayBooks.slice(0, 4).map((b) => <button key={b.id} type="button" className="chip" data-fb="Neuer Eintrag im Workbook" onClick={() => setWin({ k: 'page', page: blankPage(b.id, day) })}><Icon name="plus" size={14} />{b.name}</button>)}
            </fieldset>
          )}
          <GrowText key={day} tell label="Kurznotiz zum Tag" hint="Was sonst noch war" value={profile.notes[day] ?? ''} onChange={(t) => update((s) => D.editProfile(s, profile.id, (p) => { const notes = { ...p.notes }; if (t) notes[day] = t; else delete notes[day]; return { ...p, notes }; }))} />
          <button type="button" className="btn btn--wide" aria-haspopup="dialog" onClick={() => setReport(day)}><Icon name="docPdf" size={18} /> <span>Diesen Tag als PDF<small className="soft">Erst wählen, was hinein soll. Nicht verschlüsselt.</small></span></button>
          {report && <ReportSheet state={state} profile={profile} today={today} days={[report]} fixed go="pdf" onShow={() => undefined} onClose={() => setReport('')} />}
          {past.length > 0 && (
            <>
              <h3>Andere Tage</h3>
              <ul className="rows" data-fb="Andere Tage">{past.map((d) => <li key={d} className="row"><button type="button" onClick={() => { setDay(d); window.scrollTo({ top: 0 }); }}><span className="row__time row__time--day">{D.dayName(d, today, false)}</span><span className="row__what"><small>{[...new Set(D.entriesOf(profile, d).map((e) => e.name)), ...new Set(pagesOn(profile, d).map((x) => (locked ? 'Workbook' : profile.books.find((b) => b.id === x.book)?.name ?? 'Workbook'))), ...(W.workOf(profile, d).length ? ['Arbeit'] : []), ...(TR.sessionsOn(profile, d).length ? ['Training'] : []), ...(H.habitsOf(profile, d).length ? ['Gewohnheiten'] : [])].join(', ') || 'Kurznotiz'}</small></span></button></li>)}</ul>
            </>
          )}
        </section>
      </div>
      </>}
      {/* „Wenn es zu viel wird“ bleibt ohne PIN erreichbar */}
      {(!locked || (win?.k === 'page' && profile.books.find((b) => b.id === win.page.book)?.from === 'halt')) && <BookWindows state={state} profile={profile} today={today} win={win} set={setWin} onGone={onGone} />}
      <PinHost profile={profile} />
      {open?.kind === 'arzt' && <SollSheet arzt state={state} profile={profile} today={today} onClose={close} onBack={open.from === 'menu' ? () => setOpen({ kind: 'menu' }) : open.from === 'good' ? () => setOpen(open.up ?? { kind: 'good' }) : undefined} onPrivacy={() => setOpen({ kind: 'privacy' })} />}
      {/* A429: „Zurück“ nur, wenn das Fenster aus dem Menü oder aus „Was mir guttut“ kam – aus „Körper“, Medikamente oder dem Tag führt Esc/X zurück auf die Seite (vorher immer ins Menü) */}
      {open?.kind === 'pin' && <PinSheet profile={profile} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'entry' && <EntrySheet mixing={(e) => (H.agreed(profile) && fromEntry(state, e).some((x) => x.group === 'alk') ? mixOf(mixL.filter((x) => x.id !== e.id), e.day, { group: 'alk' }) : null)} state={state} profile={profile} day={open.entry?.day ?? day} today={today} tile={open.tile} entry={open.entry} night={open.night} onClose={close} onSaved={savedTo} onDeleted={drop} onPhoto={() => setOpen({ kind: 'tiles', make: true })} />}
      {open?.kind === 'code' && <ScanAll state={state} profile={profile} onClose={close} onEat={(tile) => { if (tile.cat === 'essen' || tile.cat === 'trinken') setArea(tile.cat); setOpen({ kind: 'entry', tile }); }} onHabit={(tile) => { setArea('gewohnheit'); setOpen({ kind: 'habit', tile }); }} onSetup={() => setOpen({ kind: 'habits' })} onMed={(seed) => setOpen({ kind: 'med', seed })} />}
      {open?.kind === 'med' && <MedNew profile={profile} today={today} seed={open.seed} onClose={close} />}
      {open?.kind === 'tiles' && <TileSheet state={state} profile={profile} cat={cat} make={open.make} dish={open.dish} food={open.food} scan={open.scan} onClose={close} onEat={(tile) => setOpen({ kind: 'entry', tile })} />}
      {open?.kind === 'fixmenu' && <FixedMenu profile={profile} pinKey={open.key} title={fixedName(open.key)} sub={open.sub ?? (open.key.startsWith('v:') ? 'Kachel Körper' : 'Kachel Arbeit und Erholung')} onClose={close} onOpen={() => setOpen(openFixed(open.key))} onSetup={open.key.startsWith('v:') ? () => setOpen({ kind: 'body' }) : undefined} />}
      {open?.kind === 'tile' && <TileMenu profile={profile} state={state} tile={open.tile} onClose={close} onOpen={() => setOpen({ kind: 'entry', tile: profile.tiles.find((t) => t.id === open.tile.id) ?? open.tile })} onEdit={() => { rememberFocus(); const food = state.foods.find((f) => f.id === open.tile.ref); setOpen(food ? { kind: 'tiles', food } : { kind: 'edit', tile: open.tile }); }} onSwap={() => { rememberFocus(); setOpen({ kind: 'swap', tile: open.tile }); }} onShare={() => { rememberFocus(); setOpen({ kind: 'share', tiles: [profile.tiles.find((t) => t.id === open.tile.id) ?? open.tile] }); }} onGone={(tile, at) => { close(); setLost({ tile, at }); window.clearTimeout(lostT.current); lostT.current = window.setTimeout(() => setLost(null), 2000); }} />}
      {open?.kind === 'swap' && <SwapSheet state={state} profile={profile} tile={profile.tiles.find((t) => t.id === open.tile.id) ?? open.tile} onClose={close} onBack={() => setOpen({ kind: 'tile', tile: open.tile })} />}
      {open?.kind === 'edit' && <TileEdit profile={profile} tile={open.tile} onClose={close} onBack={() => setOpen({ kind: 'tile', tile: open.tile })} />}
      {open?.kind === 'order' && <OrderSheet profile={profile} cat={cat} onClose={close} onAdd={(c) => { setCat(c); setOpen({ kind: 'tiles' }); }} />}
      {open?.kind === 'tidy' && <TidySheet state={state} profile={profile} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'share' && <ShareSheet state={state} profile={profile} tiles={open.tiles} onClose={close} onBack={open.tiles.length === 1 ? () => setOpen({ kind: 'tile', tile: open.tiles[0]! }) : undefined} />}
      {open?.kind === 'shares' && <ManyShareSheet state={state} profile={profile} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'menu' && <MenuSheet state={state} profile={profile} at={menuAt.current} onClose={close} go={(kind) => { menuAt.current = kind; setOpen(kind === 'health' ? { kind: 'vitscan', health: true } : kind === 'privacy' || kind === 'getshare' || kind === 'friends' || kind === 'arzt' || kind === 'help' || kind === 'good' ? { kind, from: 'menu' } : { kind }); }} />}
      {open?.kind === 'getshare' && <GetShare pid={profile.id} onFriends={(start) => child({ kind: 'friends', from: 'get', start })} onClose={close} onBack={open.from === 'menu' ? () => setOpen({ kind: 'menu' }) : undefined} />}
      {open?.kind === 'friends' && <FriendsSheet profile={profile} start={open.start} onClose={close} onBack={open.from === 'menu' ? () => setOpen({ kind: 'menu' }) : open.from === 'get' ? () => setOpen(open.up ?? { kind: 'getshare' }) : undefined} />}
      {open?.kind === 'profile' && <ProfileSheet profile={profile} today={today} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'body' && <BodySetup profile={profile} onClose={close} />}
      {open?.kind === 'vitscan' && <VitalScan profile={profile} day={day} today={today} seed={open.seed} health={open.health} back={open.back} onClose={close} onSaved={(id) => { close(); if (id) setFresh(id); }} />}
      {open?.kind === 'vital' && <VitalSheet profile={profile} kind={open.of} vital={open.vital} day={day} today={today} onClose={close} onSaved={savedTo} onDeleted={(v) => { close(); setVGone(v); window.clearTimeout(vT.current); vT.current = window.setTimeout(() => setVGone(null), 2000); }} />}
      {open?.kind === 'habit' && <HabitSheet state={state} profile={profile} tile={open.tile} habit={open.habit} day={day} today={today} onClose={close} onSaved={savedTo} onDeleted={(h) => { close(); setHGone(h); window.clearTimeout(hT.current); hT.current = window.setTimeout(() => setHGone(null), 2000); }} />}
      {open?.kind === 'tests' && <ScreenSheet profile={profile} today={today} start={open.start} onHelp={() => { rememberFocus(); setOpen({ kind: 'help', from: 'tests' }); }} onClose={close} />}
      {open?.kind === 'habits' && <HabitSetup profile={profile} onClose={close} onPrivacy={() => { rememberFocus(); setOpen({ kind: 'privacy', from: 'habits' }); }} onWiped={(how) => { close(); setHGone(null); setWiped(WIPED[how]); focusSoon('.consent[aria-label="Einwilligung für den Bereich Gewohnheiten"] > h3'); window.clearTimeout(wipeT.current); if (how !== 'later') wipeT.current = window.setTimeout(() => setWiped(''), 2000); /* A434: nur „GitHub nicht erreichbar“ bleibt stehen */ }} />}
      {open?.kind === 'privacy' && <PrivacySheet onClose={close} onBack={open.from ? () => setOpen({ kind: open.from! }) : undefined} />}
      {open?.kind === 'train' && <TrainSheet profile={profile} day={day} today={today} session={open.session} view={open.view} onClose={close} onPage={(plan) => { close(); if (plan) setTrainPlan(plan); if (main !== 'train') goMain('train'); }} onSaved={savedTo} />}
      {open?.kind === 'work' && <WorkSheet profile={profile} shift={open.shift} day={day} today={today} onClose={close} onSaved={savedTo} onDeleted={(w) => { close(); setWGone(w); window.clearTimeout(wT.current); wT.current = window.setTimeout(() => setWGone(null), 2000); }} />}
      {open?.kind === 'once' && <OnceSheet state={state} profile={profile} once={open.once} seed={open.seed} day={day} today={today} onClose={close} onSaved={savedTo} onDeleted={(o) => { close(); setOGone(o); window.clearTimeout(oT.current); oT.current = window.setTimeout(() => setOGone(null), 2000); }} />}
      {open?.kind === 'tips' && <TipSheet state={state} profile={profile} onClose={close} />}
      {open?.kind === 'weight' && <WeightSheet profile={profile} day={day} today={today} onClose={close} onSaved={() => savedTo('')} />}
      {open?.kind === 'guest' && <GuestSheet onClose={close} />}
      {open?.kind === 'sync' && <SyncSheet profile={profile} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'folder' && <FolderSheet profile={profile} onClose={close} />}
      {open?.kind === 'new' && <Sheet title="Neues Profil" onClose={close} onBack={() => setOpen({ kind: 'menu' })}><NewProfile state={state} onDone={close} /></Sheet>}
      {open?.kind === 'calc' && <NutriCalcSheet state={state} profile={profile} onClose={close} onBack={open.from === 'card' ? undefined : () => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'help' && <HelpSheet profile={profile} onPlan={(page) => { close(); setWin({ k: 'page', page }); }} onGood={() => child({ kind: 'good', from: 'help' })} onClose={close} onBack={open.from ? () => setOpen(open.up ?? (open.from === 'menu' ? { kind: 'menu' } : { kind: 'tests' })) : undefined} />}
      {open?.kind === 'find' && <SearchSheet profile={profile} today={today} q={findQ} onQ={setFindQ} onPick={(t) => goTo(t, 'find')} onClose={close} />}
      {open?.kind === 'good' && <GoodSheet profile={profile} today={today} start={open.start} onClose={close} onBack={open.from ? () => setOpen(open.up ?? (open.from === 'menu' ? { kind: 'menu' } : open.from === 'help' ? { kind: 'help' } : { kind: 'find' })) : undefined} onMeds={() => child({ kind: 'arzt', from: 'good' })} />}
      {open?.kind === 'often' && <OftenSheet key={open.said ?? open.back ?? ''} profile={profile} today={today} said={open.said} back={open.back} med={open.med} plan={<MedDay profile={profile} day={day} today={today} />} onOpen={openOften} onClose={closeOften} />}
      <p className="sr" role="status">{fresh ? 'Eingetragen' : ''}</p>
      {/* A449: laufende Trainingsuhr auf jeder Seite; in Fenstern zeigt sie `Sheet` */}
      <RunPill onOpen={(r) => { setDay(r.day); setOpen({ kind: 'train', view: { k: 'today', plan: r.plan } }); }} />
      <ToTop />
    </main>
    </>
  );
}
function VitalRow({ p, v, fresh, onOpen }: { p: D.Profile; v: V.Vital; fresh: boolean; onOpen: () => void }) {
  const name = V.kindOf(v.kind).name; const text = V.vitalText(v, p.body?.mmol); const word = V.ratingWord(V.rate(p, v));
  return <li className={fresh ? 'row is-fresh' : 'row'} id={`e-${v.id}`}><button type="button" onClick={onOpen} aria-label={`${v.time || 'ohne Uhrzeit'}, Körper: ${name}, ${text}${v.when ? `, ${v.when}` : ''}${word ? `, ${word}` : ''} – ändern`}><span className="row__time">{v.time || '–'}</span><span className="row__what"><b>{name}</b><small>{['Körper', v.when, word].filter(Boolean).join(' · ')}</small></span><span className="row__qty">{text}</span></button></li>;
}
/** A403: Liste steht neueste oben – die Zeile „gelöscht“ kommt deshalb unter den späteren Nachbarn */
function FragmentRow(props: { after: React.ReactNode; children: React.ReactNode }) { return <>{props.children}{props.after}</>; }
