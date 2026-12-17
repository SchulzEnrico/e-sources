/** A353 (F-282, Stufe 1): ES-zen – ein Pad mit Eintragen (Umschalt-Rad, Kacheln) und Tagesansicht. */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../src/components/Icon';
import { Logo } from './ui/Logo';
import { accentVars } from '../../src/workspace/look';
import * as D from './model/data';
import { fromES, sameName } from './model/esources';
import { AimBoard } from './ui/Aims';
import { Avatar } from './ui/Looks';
import { update, useProblem, useZen } from './model/store';
import { type Page, pagesOn } from './model/books';
import { type Cat, CATS, EFFORT, de, qty } from './model/units';
import { BookWindows, PageRow, type Win, Workbooks, blankPage } from './ui/Books';
import { Overview } from './ui/Overview';
import { PdfButton } from './ui/PdfButton';
import { WeightSheet, weightOn } from './ui/WeightSheet';
import { isOn } from './model/stats';
import { EntrySheet, SLEEP } from './ui/EntrySheet';
import { FeedbackHost } from './ui/Feedback';
import { askFeedback } from './ui/fbTools';
import { GrowText } from './ui/GrowText';
import { HelpSheet, LoadFile, MenuSheet, NewProfile, ProfileSheet } from './ui/ProfileSheets';
import { Sheet } from './ui/Sheet';
import { FolderBar, FolderSheet } from './ui/FolderSheet';
import { SyncBar, SyncSheet } from './ui/SyncSheet';
import { TileButton, TileEdit, TileMenu } from './ui/TileMenu';
import { OrderSheet, TileSheet } from './ui/TileSheet';
import { ModeDial } from './ui/Wheel';

type Open = { kind: 'entry'; tile: D.Tile; entry?: D.Entry } | { kind: 'tiles'; make?: boolean; food?: D.Food } | { kind: 'tile' | 'edit'; tile: D.Tile } | { kind: 'order' | 'menu' | 'profile' | 'new' | 'help' | 'sync' | 'folder' | 'weight' } | null;
const SLEEP_TILE: D.Tile = { id: 'schlaf', cat: 'befinden', name: SLEEP, units: [] };
/** A353 (Enrico 16:40): In der ersten Maske steht sichtbar, dass man auch Eigenes anlegen kann – je Bereich mit eigenem Wort */
const OWN: Record<Cat, [string, string]> = {
  essen: ['Eigenes Produkt anlegen', 'Nährwerttabelle fotografieren oder von Hand eintragen'],
  trinken: ['Eigenes Getränk anlegen', 'Nährwerttabelle fotografieren oder von Hand eintragen'],
  bewegung: ['Eigene Aktivität anlegen', 'Name und womit du sie zählst'],
  befinden: ['Eigenes Befinden anlegen', 'Ein Wort, das zu dir passt'],
};
const LIST: Record<Cat, string> = { essen: 'Lebensmittel mit Suche', trinken: 'Getränke mit Suche', bewegung: 'Aktivitäten mit Suche', befinden: 'Befinden mit Suche' };
/** A355: die drei Hauptseiten */
type Main = 'tag' | 'books' | 'over';
const MAINS: { id: Main; name: string }[] = [{ id: 'tag', name: 'Tag' }, { id: 'books', name: 'Workbooks' }, { id: 'over', name: 'Überblick' }];
const amountOf = (e: D.Entry) => (e.sleep ? D.hours(D.sleepMinutes(e.sleep)) : qty(e.amount, e.unit));
const catName = (c: Cat) => CATS.find((x) => x.id === c)!.name;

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
  const [trial, setTrial] = useState(D.ACCENT_DEFAULT); // Vorschau, solange das erste Profil entsteht
  const sys = useSyncExternalStore(subDark, () => matchMedia(DARK).matches);
  const shown = state.look === 'auto' ? (sys ? 'dark' : 'light') : state.look;
  const accent = profile?.accent ?? trial;
  const [joining, setJoining] = useState(false);
  useLayoutEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = shown;
    for (const [k, v] of Object.entries(accentVars(accent, shown))) r.style.setProperty(k, v);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', shown === 'dark' ? '#0c0c0f' : '#e6e9ef');
  }, [shown, accent]);
  // Profile von vor dem Avatar: gehört das E-Sources-Profil derselben Person, kommen Avatar und Farben einmal von dort
  useEffect(() => {
    if (!profile?.plain) return;
    const es = fromES();
    const mine = es && sameName(es.name, profile.name) ? es : null;
    update((s) => ({ ...D.editProfile(s, profile.id, ({ plain: _p, ...x }) => ({ ...x, ...(mine ? { kenn: mine.kenn, accent: mine.accent } : {}) })), ...(mine ? { look: mine.look } : {}) }));
  }, [profile?.id, profile?.plain]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="app">
      <FeedbackHost />
      {problem && <p className="alarm" role="alert">{problem === 'full' ? 'Der Speicher dieses Browsers ist voll – neue Einträge werden gerade nicht gesichert. Sichere im Menü eine Datei.' : 'Dieser Browser erlaubt kein Speichern (z. B. privates Fenster) – Einträge gehen beim Schließen verloren.'}</p>}
      {profile ? <Day key={profile.id} state={state} profile={profile} /> : (
        <main className="pad pad--start">
          <div className="pad__head pad__head--main"><Logo alt="ES-zen" /><span className="grow1" /><button type="button" className="btn fb-open fb-own" aria-label="Feedback geben" onClick={askFeedback}><Icon name="feedback" size={20} /><span>Feedback</span></button></div>
          <div className="pad__body">
            <h1>Willkommen</h1>
            <p>Hier trägst du ein, was du isst und trinkst, wie du dich bewegst und wie es dir geht. Alles bleibt auf diesem Gerät, solange du keinen Abgleich einrichtest.</p>
            {inSafari && <div className="install" role="note"><p><b>Zuerst auf den Home-Bildschirm legen?</b></p><p>Tippe auf Teilen und „Zum Home-Bildschirm“ und öffne ES-zen dann über das Symbol. Das iPhone speichert Symbol und Safari getrennt – was du hier anlegst, steht dort nicht. Mitnehmen geht später über eine Datei.</p></div>}
            <button type="button" className="btn btn--wide" onClick={() => setJoining(true)}><Icon name="sync" size={18} /> <span>Ich nutze ES-zen schon auf einem anderen Gerät<small className="soft">Profil und alle Einträge über den Abgleich holen</small></span></button>
            {joining && <SyncSheet onClose={() => setJoining(false)} />}
            <NewProfile state={state} onDone={() => undefined} onAccent={setTrial} />
            <h3>Schon eine Datei?</h3>
            <LoadFile state={state} />
          </div>
        </main>
      )}
    </div>
  );
}

function Day({ state, profile }: { state: D.State; profile: D.Profile }) {
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null); // null = heute, läuft über Mitternacht mit
  const day = picked ?? today;
  const setDay = (d: string) => setPicked(d >= today ? null : d);
  const [main, setMain] = useState<Main>('tag');
  const [win, setWin] = useState<Win>(null);
  const [binned, setBinned] = useState(false);
  const binT = useRef(0);
  const [cat, setCat] = useState<Cat>('essen');
  const [open, setOpen] = useState<Open>(null);
  const [fresh, setFresh] = useState('');
  const [gone, setGone] = useState<{ entry: D.Entry; index: number } | null>(null);
  const goneT = useRef(0);
  const [lost, setLost] = useState<{ tile: D.Tile; at: number } | null>(null);
  const lostT = useRef(0);
  const close = () => setOpen(null);
  const list = D.entriesOf(profile, day);
  const kg = weightOn(profile, day);
  const dayBooks = profile.books.filter((b) => b.from !== 'halt');
  const pages = pagesOn(profile, day);
  // Einträge und Workbook-Seiten in einer Liste nach Uhrzeit (W6)
  const rows: ({ e: D.Entry; i: number } | { p: Page })[] = list.map((e, i) => ({ e, i }));
  for (const p of pages) { const at = p.time ? rows.findIndex((r) => ('e' in r ? r.e.time || r.e.sort || '99' : r.p.time || '99') > p.time) : -1; rows.splice(at < 0 ? rows.length : at, 0, { p }); }
  const tiles = [...(cat === 'befinden' ? [SLEEP_TILE] : []), ...profile.tiles.filter((t) => t.cat === cat)];
  const past = D.usedDays(profile).filter((d) => d !== day).slice(0, 7);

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
  useEffect(() => { if (!fresh) return; document.getElementById(`e-${fresh}`)?.scrollIntoView({ block: 'nearest' }); const t = window.setTimeout(() => setFresh(''), 2000); return () => window.clearTimeout(t); }, [fresh]);

  const tileFor = (e: D.Entry): D.Tile => (e.sleep ? SLEEP_TILE : profile.tiles.find((t) => D.sameTile(t, e)) ?? { id: '', cat: e.cat, name: e.name, units: e.unit ? [e.unit] : ['st'], ...(e.ref ? { ref: e.ref } : {}) });
  const goneRow = gone && gone.entry.day === day && (
    <li key="gone" className="row row--gone" role="status"><span>„{gone.entry.name}“ gelöscht</span><button type="button" className="btn" onClick={undo}><Icon name="undo" size={16} /> Rückgängig</button></li>
  );
  return (
    <main className="pad">
      <div className="pad__head pad__head--main">
        <h1 className="sr">ES-zen</h1>
        <Logo alt="" />
        <span className="grow1" />
        <button type="button" className="btn fb-open fb-own" aria-label="Feedback geben" title="Feedback geben (Alt/⌥+F)" onClick={askFeedback}><Icon name="feedback" size={20} /><span>Feedback</span></button>
        <button type="button" className="btn who" data-fb="Menü" aria-label={`Menü, Profil ${profile.name}`} onClick={() => setOpen({ kind: 'menu' })}><Avatar p={profile} size={32} /><span className="who__name">{profile.name}</span><Icon name="menu" size={18} /></button>
      </div>
      <div className="mains"><ModeDial label="Seite" options={MAINS} value={main} onChange={setMain} /></div>
      <SyncBar pid={profile.id} onSetup={() => setOpen({ kind: 'sync' })} />
      <FolderBar pid={profile.id} onOpen={() => setOpen({ kind: 'folder' })} />
      {main === 'books' && <>{binNote}<Workbooks state={state} profile={profile} today={today} open={setWin} onFolder={() => setOpen({ kind: 'folder' })} load={<LoadFile state={state} label="Vorhandene Einträge laden …" />} /></>}
      {main === 'over' && <Overview state={state} profile={profile} today={today} onDay={(d) => { setDay(d); setMain('tag'); window.scrollTo({ top: 0 }); }} />}
      {main === 'tag' && <>
      <nav className="days" aria-label="Tag wählen">
        <button type="button" className="round" aria-label="Einen Tag zurück" title="Einen Tag zurück" onClick={() => setDay(D.addDays(day, -1))}><Icon name="arrowLeft" size={20} /></button>
        <div className="days__now">
          <h2 aria-live="polite">{D.dayName(day, today)}</h2>
          <span className="days__pick"><input type="date" aria-label="Tag aus dem Kalender wählen" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} /></span>
          {day !== today && <button type="button" className="link" onClick={() => setPicked(null)}>Zurück zu heute</button>}
        </div>
        <button type="button" className="round" aria-label="Einen Tag vor" title="Einen Tag vor" aria-disabled={day >= today} onClick={() => setDay(D.addDays(day, 1))}><Icon name="arrowRight" size={20} /></button>
      </nav>
      <AimBoard small state={state} profile={profile} day={day} today={today} />
      <div className="cols">
        <section className="pad__body" aria-label="Eintragen">
          <ModeDial label="Was möchtest du eintragen?" options={CATS} value={cat} onChange={setCat} />
          <div className="tiles" role="group" aria-label={`Kacheln ${catName(cat)}`}>
            {tiles.map((t) => <TileButton key={t.id} tile={t} onOpen={() => setOpen({ kind: 'entry', tile: t })} onMenu={t === SLEEP_TILE ? undefined : () => setOpen({ kind: 'tile', tile: t })} />)}
            {lost && lost.tile.cat === cat && <button type="button" className="tile tile--undo" data-fb="Kachel zurückholen" onClick={() => { update((s) => D.insertTile(s, profile.id, lost.tile, lost.at)); setLost(null); }}><Icon name="undo" size={18} />„{lost.tile.name}“ zurück</button>}
          </div>
          {profile.tiles.some((t) => t.cat === cat) && <button type="button" className="link link--tiles" onClick={() => setOpen({ kind: 'order' })}>Kacheln ordnen oder entfernen</button>}
          {profile.tiles.some((t) => t.cat === cat) && <p className="hint hint--tight">Oder eine Kachel lange drücken (Maus: Rechtsklick)</p>}
          <div className="adds" role="group" aria-label="Neue Kachel">
            <button type="button" className="add" onClick={() => setOpen({ kind: 'tiles', make: true })}><Icon name={cat === 'essen' || cat === 'trinken' ? 'catPhoto' : 'rename'} size={22} /><span><b>{OWN[cat][0]}</b><small>{OWN[cat][1]}</small></span></button>
            <button type="button" className="add" onClick={() => setOpen({ kind: 'tiles' })}><Icon name="search" size={20} /><span><b>Aus der Liste wählen</b><small>{LIST[cat]}</small></span></button>
          </div>
          {!profile.tiles.some((t) => t.cat === cat) && <p className="hint">Was du anlegst oder auswählst, steht danach hier oben als Kachel zum Antippen.</p>}
        </section>
        <section className="pad__body" aria-label="Tagesansicht">
          <h3>Das steht drin</h3>
          <ul className="rows" data-fb="Eintrag in der Tagesansicht">
            {rows.map((r) => ('p' in r ? <li key={r.p.id} className="row"><PageRow inDay profile={profile} page={r.p} today={today} onOpen={() => setWin({ k: 'page', page: r.p })} /></li> : (({ e, i }) => (
              <FragmentRow key={e.id} before={gone?.index === i ? goneRow : null}>
                <li className={e.id === fresh ? 'row is-fresh' : 'row'} id={`e-${e.id}`}>
                  <button type="button" onClick={() => setOpen({ kind: 'entry', tile: tileFor(e), entry: e })} aria-label={`${e.time || e.label || 'ohne Uhrzeit'}, ${catName(e.cat)}: ${e.name}, ${amountOf(e)}${e.adds ? `, ${D.addsText(e.adds, mlIn(e))}` : ''}${nutOf(e) ? `, ${nutOf(e)}` : ''}${e.how ? `, ${e.how}` : ''} – ändern`}>
                    <span className="row__time">{e.time || e.label || '–'}</span>
                    <span className="row__what"><b>{e.name}</b><small>{[catName(e.cat), e.sleep && `${e.sleep.to} bis ${e.sleep.up}`, e.adds && D.addsText(e.adds, mlIn(e)), e.how, e.effort && `Anstrengung ${EFFORT[e.effort - 1]}`].filter(Boolean).join(' · ')}</small>{nutOf(e) && <small className="row__nut">{nutOf(e)}</small>}{D.mixOpen(e) && <small className="row__nut">Wie viel {D.mixedOf(e.ref)![0]!.name} drin ist, steht noch nicht fest. Antippen und einstellen.</small>}{e.note && <small className="row__note">{e.note}</small>}</span>
                    <span className="row__qty">{amountOf(e)}</span>
                  </button>
                </li>
              </FragmentRow>
            ))(r)))}
            {gone && gone.index >= list.length && goneRow}
          </ul>
          {main === 'tag' && binNote}
          {!rows.length && !gone && !binned && <p className="hint hint--left">Noch nichts eingetragen.</p>}
          {dayBooks.length > 0 && (
            <fieldset className="chips chips--day"><legend>Etwas festhalten</legend>
              {dayBooks.slice(0, 4).map((b) => <button key={b.id} type="button" className="chip" data-fb="Neuer Eintrag im Workbook" onClick={() => setWin({ k: 'page', page: blankPage(b.id, day) })}><Icon name="plus" size={14} />{b.name}</button>)}
            </fieldset>
          )}
          <button type="button" className="btn btn--wide btn--kg" onClick={() => setOpen({ kind: 'weight' })}><Icon name={kg === undefined ? 'plus' : 'check'} size={18} /> {kg === undefined ? 'Gewicht eintragen' : `Gewicht: ${de(kg)} kg`}</button>
          <GrowText key={day} tell label="Kurznotiz zum Tag" hint="Was sonst noch war" value={profile.notes[day] ?? ''} onChange={(t) => update((s) => D.editProfile(s, profile.id, (p) => { const notes = { ...p.notes }; if (t) notes[day] = t; else delete notes[day]; return { ...p, notes }; }))} />
          {(rows.length > 0 || kg !== undefined) && <PdfButton label="Diesen Tag als PDF" hint="Mit den Bereichen, die im Überblick gewählt sind" make={(m) => m.healthPdf(state, profile, [day], (c) => isOn(profile, c))} />}
          {past.length > 0 && (
            <>
              <h3>Andere Tage</h3>
              <ul className="rows" data-fb="Andere Tage">{past.map((d) => <li key={d} className="row"><button type="button" onClick={() => { setDay(d); window.scrollTo({ top: 0 }); }}><span className="row__time row__time--day">{D.dayName(d, today, false)}</span><span className="row__what"><small>{[...new Set(D.entriesOf(profile, d).map((e) => e.name)), ...new Set(pagesOn(profile, d).map((x) => profile.books.find((b) => b.id === x.book)?.name ?? 'Workbook'))].join(', ') || 'Kurznotiz'}</small></span></button></li>)}</ul>
            </>
          )}
        </section>
      </div>
      </>}
      <BookWindows state={state} profile={profile} today={today} win={win} set={setWin} onGone={onGone} />
      {open?.kind === 'entry' && <EntrySheet state={state} profile={profile} day={open.entry?.day ?? day} today={today} tile={open.tile} entry={open.entry} onClose={close} onSaved={(id) => { close(); setFresh(id); }} onDeleted={drop} onPhoto={() => setOpen({ kind: 'tiles', make: true })} />}
      {open?.kind === 'tiles' && <TileSheet state={state} profile={profile} cat={cat} make={open.make} food={open.food} onClose={close} />}
      {open?.kind === 'tile' && <TileMenu profile={profile} tile={open.tile} onClose={close} onOpen={() => setOpen({ kind: 'entry', tile: profile.tiles.find((t) => t.id === open.tile.id) ?? open.tile })} onEdit={() => { const food = state.foods.find((f) => f.id === open.tile.ref); setOpen(food ? { kind: 'tiles', food } : { kind: 'edit', tile: open.tile }); }} onGone={(tile, at) => { close(); setLost({ tile, at }); window.clearTimeout(lostT.current); lostT.current = window.setTimeout(() => setLost(null), 2000); }} />}
      {open?.kind === 'edit' && <TileEdit profile={profile} tile={open.tile} onClose={close} onBack={() => setOpen({ kind: 'tile', tile: open.tile })} />}
      {open?.kind === 'order' && <OrderSheet profile={profile} cat={cat} onClose={close} onAdd={(c) => { setCat(c); setOpen({ kind: 'tiles' }); }} />}
      {open?.kind === 'menu' && <MenuSheet state={state} profile={profile} onClose={close} go={(kind) => setOpen({ kind })} />}
      {open?.kind === 'profile' && <ProfileSheet profile={profile} today={today} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'weight' && <WeightSheet profile={profile} day={day} today={today} onClose={close} />}
      {open?.kind === 'sync' && <SyncSheet profile={profile} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      {open?.kind === 'folder' && <FolderSheet profile={profile} onClose={close} />}
      {open?.kind === 'new' && <Sheet title="Neues Profil" onClose={close} onBack={() => setOpen({ kind: 'menu' })}><NewProfile state={state} onDone={close} /></Sheet>}
      {open?.kind === 'help' && <HelpSheet profile={profile} onPlan={(page) => { close(); setWin({ k: 'page', page }); }} onClose={close} onBack={() => setOpen({ kind: 'menu' })} />}
      <p className="sr" role="status">{fresh ? 'Eingetragen' : ''}</p>
    </main>
  );
}
function FragmentRow(props: { before: React.ReactNode; children: React.ReactNode }) { return <>{props.before}{props.children}</>; }
