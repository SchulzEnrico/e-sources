/** A355 (F-282, W1–W8): Momente und Workbooks – Übersicht, Eintrag, Vorlagen, Baukasten, Spielregeln. */
import { MindSheet } from './Mind';
import { type MindId, formOf, testsOfMind } from '../model/mind';
import { Fragment, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as B from '../model/books';
import * as D from '../model/data';
import { canFolder } from '../model/folder';
import { update } from '../model/store';
import { qty } from '../model/units';
import { useFolder } from './FolderSheet';
import { GrowText } from './GrowText';
import { bookTables } from '../model/table';
import { BookLook } from './BookLook';
import { FileButton, PdfButton, tableFile } from './PdfButton';
import { InkView, ScribbleSheet } from './Scribble';
import { Chips, Choices, Sheet, forgetFocus, rememberFocus } from './Sheet';
import { GUARD_HINT, ModeDial, Wheel } from './Wheel';

export type Win = { k: 'page'; page: B.Page } | { k: 'book'; id: string } | { k: 'look'; id: string; /** Eintrag, der gerade darüber offen ist */ page?: B.Page } | { k: 'build'; id: string } | { k: 'tpl' } | { k: 'rules' } | /** A421: Fragebögen */ { k: 'mind'; form?: MindId } | null;
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
const entries = (n: number) => many(n, 'Eintrag', 'Einträge');
export const blankPage = (book: string, day?: string): B.Page => { const t = new Date(); return B.newPage(book, day ?? D.dayKey(t), D.clock(t)); };
const when = (x: { day: string; time: string; undated?: true }, today: string) => x.undated ? 'Ohne Datum' : `${D.dayName(x.day, today, false)}${x.time ? `, ${x.time}` : ''}`;

/** Zeile eines Eintrags – in der Tagesansicht, in der Übersicht und im Workbook gleich */
export function PageRow(props: { profile: D.Profile; page: B.Page; today: string; onOpen: () => void; inDay?: boolean; noBook?: boolean }) {
  const { page: x, profile, today } = props;
  const name = B.bookOf(profile, x.book)?.name ?? 'Workbook';
  const text = B.excerpt(profile, x);
  return (
    <button type="button" data-fb="Eintrag im Workbook" onClick={props.onOpen} aria-label={`${when(x, today)}: ${name}${text ? `, ${text}` : ''} – öffnen`}>
      <span className={props.inDay ? 'row__time' : 'row__time row__time--day'}>{props.inDay ? x.time || '–' : x.undated ? <small>ohne Datum</small> : <>{D.dayName(x.day, today, false)}<small>{x.time}</small></>}</span>
      <span className="row__what">{!props.noBook && <b>{name}</b>}<small className="row__note">{text || 'Noch ohne Text'}</small></span>
      {props.inDay && <span className="row__qty"><Icon name="doc" size={18} /></span>}
    </button>
  );
}

// ================================================================ Hauptseite „Workbooks“
export function Workbooks(props: { state: D.State; profile: D.Profile; today: string; open: (w: Win) => void; /** Vorhandene Einträge aus einer Datei holen */ load: ReactNode; onFolder: () => void }) {
  const { profile: p, today } = props;
  const [stand, setStand] = useState<'alle' | B.Status>('alle');
  const [q, setQ] = useState('');
  const [max, setMax] = useState(30);
  const list = B.findPages(p, B.pagesOf(p, undefined, stand === 'alle' ? undefined : stand), q);
  const fresh = B.pagesOf(p, undefined, 'neu').length;
  const folder = useFolder(p.id);
  const nothing = !p.pages.length && !p.rules.list.length;
  const load = <>
    {canFolder() && folder.status === 'off' && <button type="button" className="btn btn--wide" onClick={props.onFolder}><Icon name="inbox" size={18} /> <span>Ordner verbinden<small className="soft">Einmal wählen, danach kommen neue Dateien von selbst</small></span></button>}
    {props.load}
    <p className="hint hint--left">Gemeint ist eine Datei für ES-zen mit der Endung „.json“, zum Beispiel aus dem Ordner „1 Für ES-zen“. Bilder und andere Dateien sind im Fenster grau.</p>
  </>;
  return (
    <div className="cols">
      <section className="pad__body" aria-label="Meine Workbooks">
        <h3 className="first">Meine Workbooks</h3>
        {p.books.length > 0 && <p className="hint hint--left">„+“ beginnt sofort einen neuen Eintrag.</p>}
        <ul className="books">
          {p.books.map((b) => (
            <li key={b.id}>
              <button type="button" className="pick" data-fb="Workbook" onClick={() => props.open({ k: 'book', id: b.id })}><span>{b.name}<small>{entries(B.pagesOf(p, b.id).length)}</small></span><Icon name="chevronRight" size={18} /></button>
              <button type="button" className="round round--go" data-fb="Neuer Eintrag im Workbook" aria-label={`${b.name}: neuer Eintrag`} title="Neuer Eintrag" onClick={() => props.open({ k: 'page', page: blankPage(b.id) })}><Icon name="plus" size={20} /></button>
            </li>
          ))}
        </ul>
        {!p.books.length && <p>Hier hältst du Momente fest und arbeitest mit Fragen statt einer leeren Seite. Nimm eine Vorlage oder bau dir etwas Eigenes – jede Vorlage lässt sich danach ändern.</p>}
        <div className="adds" role="group" aria-label="Neues Workbook">
          <button type="button" className="add" onClick={() => props.open({ k: 'tpl' })}><Icon name="collect" size={22} /><span><b>Vorlage nehmen</b><small>10 Vorlagen, z. B. „Moment betrachten“</small></span></button>
          <button type="button" className="add" onClick={() => { const b = B.emptyBook(B.freeName(p, 'Mein Workbook')); update((s) => D.editProfile(s, p.id, (x) => B.putBook(x, b))); props.open({ k: 'build', id: b.id }); }}><Icon name="rename" size={20} /><span><b>Eigenes Workbook bauen</b><small>Teile und Fragen frei zusammenstellen</small></span></button>
        </div>
        {p.pages.length ? <details className="more"><summary>Vorhandene Einträge aus einer Datei holen</summary>{load}</details> : <><h3>Schon woanders geschrieben?</h3><p className="hint hint--left">Vorhandene Einträge kommen aus einer Datei in die passenden Workbooks. Danach liest und änderst du sie hier.</p>{load}</>}
        <h3>Fragebögen</h3>
        <button type="button" className="pick pick--full" data-fb="Fragebögen" onClick={() => props.open({ k: 'mind' })}><span>WHO-5, Kurztest, PHQ-9, GAD-7<small>{(() => { const t = testsOfMind(p)[0]; return t ? `Zuletzt ${formOf(t.kind).name} am ${Number(t.day.slice(8))}.${Number(t.day.slice(5, 7))}.` : 'Wohlbefinden, Niedergeschlagenheit und Angst – mit offizieller Auswertung'; })()}</small></span><Icon name="chevronRight" size={18} /></button>
        <h3>Was ich mir merken will</h3>
        <button type="button" className="pick pick--full" data-fb="Spielregeln" onClick={() => props.open({ k: 'rules' })}><span>{p.rules.name}<small>{p.rules.list.length ? many(p.rules.list.length, 'Satz', 'Sätze') : 'Sammelt deine Erkenntnisse aus den Einträgen'}</small></span><Icon name="chevronRight" size={18} /></button>
        <><h3>Alles mitnehmen</h3>
          <p className="hint hint--left">{nothing ? 'Das geht, sobald es einen Eintrag oder einen Satz zum Merken gibt.' : `Alle Workbooks mit allen Einträgen, auch ohne Datum, dazu „${p.rules.name}“. Ein einzelnes Workbook gibt es dort, wo du es öffnest.`}</p>
          <PdfButton label="Alle Workbooks als PDF" off={nothing} make={(m) => m.booksPdf(p)} />
          <FileButton label="Alle Workbooks für Excel" hint="Je Workbook eine CSV-Datei" icon="table" what="Datei" off={nothing} make={async () => tableFile(bookTables(p), `ES-zen_Workbooks_${D.dayKey(new Date())}`)} /></>
      </section>
      <section className="pad__body" aria-label="Einträge">
        <h3 className="first">Einträge</h3>
        <ModeDial small label="Stand" options={[{ id: 'alle' as const, name: 'Alle' }, { id: 'neu' as const, name: 'Neu' }, { id: 'abstand' as const, name: 'Mit Abstand' }, { id: 'fertig' as const, name: 'Übernommen' }]} value={stand} onChange={setStand} />
        {p.pages.length > 4 && <label className="field">Suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Wort aus einem Eintrag" /></label>}
        {stand === 'neu' && fresh > 0 && <p className="hint hint--left">Diese kannst du mit etwas Abstand noch einmal ansehen – wenn du magst.</p>}
        <ul className="rows rows--gap">{list.slice(0, max).map((x) => <li key={x.id} className="row"><PageRow profile={p} page={x} today={today} onOpen={() => props.open({ k: 'page', page: x })} /></li>)}</ul>
        {list.length > max && <button type="button" className="link link--wide" onClick={() => setMax(max + 50)}>Weitere zeigen ({list.length - max})</button>}
        {!list.length && <p className="hint hint--left">{q.trim() ? 'Nichts gefunden.' : p.pages.length ? 'Hier steht gerade nichts.' : 'Noch kein Eintrag.'}</p>}
      </section>
    </div>
  );
}

// ================================================================ Fenster
export function BookWindows(props: { state: D.State; profile: D.Profile; today: string; win: Win; set: (w: Win) => void; onGone: () => void }) {
  const { win, set, profile, today } = props;
  const close = () => { forgetFocus(); set(null); };
  if (!win) return null;
  if (win.k === 'page') return <PageSheet key={win.page.id} profile={profile} page={win.page} today={today} onClose={close} onOpen={(page) => set({ k: 'page', page })} onGone={() => { close(); props.onGone(); }} />;
  if (win.k === 'tpl') return <TemplateSheet profile={profile} onClose={close} onTaken={(id) => set({ k: 'book', id })} />;
  if (win.k === 'mind') return <MindSheet profile={profile} today={today} start={win.form} onClose={close} onPlan={(page) => set({ k: 'page', page })} />;
  if (win.k === 'rules') return <RulesSheet profile={profile} state={props.state} today={today} onClose={close} onOpen={(page) => set({ k: 'page', page })} />;
  const book = B.bookOf(profile, win.id);
  if (!book) return null;
  if (win.k === 'look') { // Der Überblick bleibt unter dem Eintrag offen: Stelle, Suche und Aufgeklapptes sind danach noch da
    const back = () => set({ k: 'look', id: book.id });
    return <><BookLook key={book.id} state={props.state} profile={profile} book={book} today={today} onClose={close} onBack={() => set({ k: 'book', id: book.id })} onOpen={(page) => set({ k: 'look', id: book.id, page })} open={win.page?.id} />
      {win.page && <PageSheet key={win.page.id} profile={profile} page={win.page} today={today} onClose={back} onBack={back} onOpen={(page) => set({ k: 'look', id: book.id, page })} onGone={back} />}</>;
  }
  if (win.k === 'build') return <BuildSheet key={book.id} profile={profile} book={book} onClose={close} onBack={() => set({ k: 'book', id: book.id })} />;
  return <BookSheet key={book.id} profile={profile} book={book} today={today} onClose={close} set={set} onGone={() => { close(); props.onGone(); }} />;
}

function BookSheet(props: { profile: D.Profile; book: B.Book; today: string; onClose: () => void; set: (w: Win) => void; onGone: () => void }) {
  const { profile: p, book: b } = props;
  const [sure, setSure] = useState(false);
  const all = B.pagesOf(p, b.id);
  return (
    <Sheet place="Workbook" title={b.name} sub={entries(all.length)} onClose={props.onClose}>
      {b.about && <p className="hint hint--left">{b.about}</p>}
      <button type="button" className="go" data-first="" onClick={() => props.set({ k: 'page', page: blankPage(b.id) })}>Neuer Eintrag</button>
      {all.length > 0 && <button type="button" className="btn btn--wide" onClick={() => { rememberFocus(); props.set({ k: 'look', id: b.id }); }}><Icon name="spread" size={18} /> <span>Überblick über alle Einträge<small className="soft">Alles auf einer Seite lesen, nach Fragen oder nach Einträgen</small></span></button>}
      {B.STATUS.map((s) => { const l = all.filter((x) => x.status === s.id); return l.length > 0 && <section key={s.id} aria-label={s.name}><h3>{s.name} ({l.length})</h3><ul className="rows">{l.map((x) => <li key={x.id} className="row"><PageRow noBook profile={p} page={x} today={props.today} onOpen={() => props.set({ k: 'page', page: x })} /></li>)}</ul></section>; })}
      <h3>Dieses Workbook</h3>
      <button type="button" className="btn btn--wide" onClick={() => { rememberFocus(); /* A434: Zurück führt auf diesen Knopf */ props.set({ k: 'build', id: b.id }); }}><Icon name="rename" size={18} /> Name, Teile und Fragen ändern</button>
      <button type="button" className="btn btn--wide" onClick={() => { const c = B.copyBook(b, B.freeName(p, b.name)); update((s) => D.editProfile(s, p.id, (x) => B.putBook(x, c))); props.set({ k: 'build', id: c.id }); }}><Icon name="copy" size={18} /> Kopieren – nur die Fragen, ohne Einträge</button>
      {all.length > 0 && <PdfButton label={`Alle Einträge als PDF (${all.length})`} make={(m) => m.pagesPdf(p, B.inOrder(all), b.name)} />}
      {all.length > 0 && <FileButton label="Als Tabelle für Excel" hint="Je Eintrag eine Zeile, je Frage eine Spalte" icon="table" what="Tabelle" make={async () => tableFile(bookTables(p, b), `ES-zen_${D.dayKey(new Date())}`)} />}
      {sure ? (
        <div className="ask" role="group" aria-label="Workbook wirklich entfernen?"><p>Mit dem Workbook {all.length === 1 ? 'verschwindet 1 Eintrag' : `verschwinden ${all.length} Einträge`}. Zurückholen geht, solange du danach nichts anderes löschst.</p>
          <button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Behalten</button><button type="button" className="btn" onClick={() => { update((s) => D.dropBook(s, p.id, b.id)); props.onGone(); }}>Entfernen</button></div>
      ) : <button type="button" className="btn btn--wide" onClick={() => { if (all.length) setSure(true); else { update((s) => D.dropBook(s, p.id, b.id)); props.onGone(); } }}><Icon name="trash" size={18} /> Entfernen{all.length ? ' …' : ''}</button>}
    </Sheet>
  );
}

function TemplateSheet(props: { profile: D.Profile; onClose: () => void; onTaken: (id: string) => void }) {
  const { profile: p } = props;
  return (
    <Sheet title="Vorlage nehmen" sub="Danach kannst du alles daran ändern" onClose={props.onClose}>
      <ul className="tpls">
        {B.TEMPLATES.map((t) => {
          const have = p.books.some((b) => b.from === t.id);
          return (
            <li key={t.id}>
              <h3>{t.name}</h3>
              <p>{t.about}</p>
              <details className="more"><summary>Fragen ansehen ({B.fieldsOf(t).length})</summary>{t.parts.map((x) => <div key={x.id}><p><b>{x.name}</b></p><ul>{x.fields.map((f) => <li key={f.id}>{f.name}</li>)}</ul></div>)}</details>
              <button type="button" className="btn btn--wide" aria-label={`${t.name}: ${have ? 'noch einmal nehmen' : 'nehmen'}`} onClick={() => { const b = B.copyBook(t, B.freeName(p, t.name)); update((s) => D.editProfile(s, p.id, (x) => B.putBook(x, b))); props.onTaken(b.id); }}><Icon name={have ? 'copy' : 'plus'} size={18} /> {have ? 'Hast du schon – noch einmal nehmen' : 'Nehmen'}</button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

// ================================================================ Eintrag
function PageSheet(props: { profile: D.Profile; page: B.Page; today: string; onClose: () => void; onBack?: () => void; onOpen: (p: B.Page) => void; onGone: () => void }) {
  const { profile: p, today } = props;
  const [blank, setBlank] = useState(props.page);
  const saved = p.pages.find((x) => x.id === blank.id);
  const page = saved ?? blank;
  const book = B.bookOf(p, page.book);
  const [ink, setInk] = useState<B.Field | null>(null);
  const [link, setLink] = useState<B.Field | null>(null);
  const [started] = useState(() => !!saved); // Überschrift und Aufklappen richten sich nach dem Stand beim Öffnen
  const edit = (f: (x: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const set = (f: B.Field, v: B.Value | undefined) => edit((x) => B.setValue(x, blank, f, v));
  const stamp = (part: Partial<B.Page>) => { setBlank((b) => ({ ...b, ...part })); if (saved) edit((x) => B.putPage(x, { ...(x.pages.find((y) => y.id === page.id) ?? page), ...part })); };
  if (!book) return null;

  const body = (part: B.Part) => B.shownFields(part, page).map((f) => {
    const v = page.values[f.id];
    const text = typeof v === 'string' ? v : '';
    const taken = p.rules.list.some((r) => r.page === page.id && r.text === text.trim());
    let el: ReactNode = null;
    if (f.kind === 'lang' || f.kind === 'kurz') el = <GrowText label={f.name} hint={f.hint} rows={f.kind === 'lang' ? 2 : 1} value={text} onChange={(t) => set(f, t)} />;
    else if (f.kind === 'liste') el = <GrowText label={f.name} hint={f.hint ?? 'Jede Zeile ist ein Punkt'} rows={3} value={Array.isArray(v) ? v.join('\n') : ''} onChange={(t) => set(f, t.split('\n'))} />;
    else if (f.kind === 'skala') el = <div className="scale"><p className="qname">{f.name}</p>{f.hint && <p className="hint hint--left">{f.hint}</p>}<Wheel guard short label={f.name} values={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} value={typeof v === 'number' ? v : 0} format={(n) => (n ? String(n) : 'noch offen')} onChange={(n) => set(f, n || undefined)} /></div>;
    else if (f.kind === 'auswahl') el = <Chips label={f.name} options={[...new Set([...(f.options ?? []), ...(text ? [text] : [])])].filter((o) => o.trim())} value={text} onChange={(t) => set(f, t || undefined)} />;
    else if (f.kind === 'zeit') el = <label className="field">{f.name}<input type="datetime-local" value={text} onChange={(e) => set(f, e.target.value || undefined)} /></label>;
    else if (f.kind === 'kritzeln') el = <div className="scale"><p className="qname">{f.name}</p>{B.isInk(v) && v.s.length > 0 && <button type="button" className="inkbtn" aria-label={`${f.name} öffnen`} onClick={() => setInk(f)}><InkView ink={v} /></button>}<button type="button" className="btn btn--wide" onClick={() => setInk(f)}><Icon name="pen" size={18} /> {B.filled(v) ? 'Weiterkritzeln' : 'Kritzeln'}{f.hint && !B.filled(v) ? <small className="soft">{f.hint}</small> : null}</button></div>;
    else {
      const to = linkTarget(p, text);
      el = <div className="scale"><p className="qname">{f.name}</p>{text && <div className="linked"><span>{to ? linkText(p, to, today) : 'Der verbundene Eintrag ist gelöscht.'}</span>{to?.page && <button type="button" className="btn" onClick={() => props.onOpen(to.page!)}>Öffnen</button>}<button type="button" className="round" aria-label={`${f.name}: Verbindung lösen`} title="Verbindung lösen" onClick={() => set(f, undefined)}><Icon name="close" size={16} /></button></div>}<button type="button" className="btn btn--wide" onClick={() => setLink(f)}><Icon name="noteLink" size={18} /> {text ? 'Anderen Eintrag wählen' : 'Eintrag wählen'}{f.hint && !text ? <small className="soft">{f.hint}</small> : null}</button></div>;
    }
    return (
      <div key={f.id} data-fb="Frage im Workbook">
        {el}
        {f.off && <p className="hint hint--left">Diese Frage ist im Workbook inzwischen entfernt.</p>}
        {f.rule && B.filled(text) && <button type="button" className="btn btn--wide btn--rule" aria-disabled={taken} onClick={() => !taken && edit((x) => B.takeRule(x, x.pages.find((y) => y.id === page.id) ?? page, text))}><Icon name={taken ? 'check' : 'rules'} size={18} /> {taken ? `Steht in „${p.rules.name}“` : `In „${p.rules.name}“ übernehmen`}</button>}
      </div>
    );
  });
  return (
    <Sheet place="Eintrag im Workbook" title={book.name} sub={started ? `Eintrag · ${when(page, today)}` : 'Neuer Eintrag'} onClose={props.onClose} onBack={props.onBack} foot={<><p className="hint foot__say" role="status">{saved ? 'Alles gespeichert ✓' : 'Wird gespeichert, sobald du schreibst'}</p><button type="button" className="go" onClick={props.onClose}>Fertig</button></>}>
      {!started && book.about && <p className="hint hint--left">{book.about}</p>}
      {book.parts.some((x) => B.shownFields(x, page).some((f) => f.kind === 'skala')) && <p className="hint hint--left">{GUARD_HINT}</p>}
      <div className="nutri">
        <label className="field">Tag<input type="date" value={page.undated ? '' : page.day} max={today} onChange={(e) => e.target.value && stamp({ day: e.target.value, undated: undefined })} /></label>
        <label className="field">Uhrzeit<input type="time" value={page.time} onChange={(e) => stamp({ time: e.target.value })} /></label>
      </div>
      {book.parts.map((part) => {
        const n = B.shownFields(part, page);
        if (!n.length) return null;
        return part.later
          ? <Later key={part.id} part={part} open={started && (page.status !== 'neu' || n.some((f) => B.filled(page.values[f.id])))}>{body(part)}</Later>
          : <section key={part.id} aria-label={part.name}><h3 className="partname">{part.name}{part.hint && <small>{part.hint}</small>}</h3>{body(part)}</section>;
      })}
      {saved && (
        <>
          <h3>Stand</h3>
          <ModeDial small label="Stand" options={B.STATUS} value={page.status} onChange={(status) => edit((x) => B.putPage(x, { ...x.pages.find((y) => y.id === page.id)!, status }))} />
          <PdfButton label="Diesen Eintrag als PDF" make={(m) => m.pagesPdf(p, [page], book.name)} />
          <button data-del="" type="button" className="link link--wide" onClick={() => { update((s) => D.dropPage(s, p.id, page.id)); props.onGone(); }}>Eintrag löschen</button>
        </>
      )}
      {ink && <ScribbleSheet title={ink.name} hint={ink.hint} value={B.isInk(page.values[ink.id]) ? (page.values[ink.id] as B.Ink) : undefined} onChange={(v) => set(ink, v)} onClose={() => setInk(null)} />}
      {link && <LinkSheet profile={p} today={today} self={page.id} onClose={() => setLink(null)} onPick={(v) => { set(link, v); setLink(null); }} />}
    </Sheet>
  );
}
function Later(props: { part: B.Part; open: boolean; children: ReactNode }) {
  const [open] = useState(props.open); // nur beim Öffnen bestimmt – danach klappt nur die Person selbst
  return <details className="later" open={open}><summary><b>{props.part.name}</b>{props.part.hint && <small>{props.part.hint}</small>}</summary>{props.children}</details>;
}

// ---------------------------------------------------------------- Verbindung zu einem anderen Eintrag
interface Target { entry?: D.Entry; page?: B.Page }
function linkTarget(p: D.Profile, v: string): Target | null {
  const [k, id] = v.split(':');
  const entry = k === 'e' ? p.entries.find((x) => x.id === id) : undefined;
  const page = k === 'p' ? p.pages.find((x) => x.id === id) : undefined;
  return entry ? { entry } : page ? { page } : null;
}
export function linkText(p: D.Profile, t: Target, today: string): string {
  if (t.page) return `${when(t.page, today)} · ${B.bookOf(p, t.page.book)?.name ?? 'Workbook'}`;
  const e = t.entry!;
  return `${D.dayName(e.day, today, false)}${e.time || e.label ? `, ${e.time || e.label}` : ''} · ${e.name}, ${e.sleep ? D.hours(D.sleepMinutes(e.sleep)) : qty(e.amount, e.unit)}`;
}
function LinkSheet(props: { profile: D.Profile; today: string; self: string; onClose: () => void; onPick: (v: string) => void }) {
  const { profile: p } = props;
  const [q, setQ] = useState('');
  const all = [
    ...p.entries.map((e) => ({ v: `e:${e.id}`, key: e.day + (e.time || e.sort || ''), text: linkText(p, { entry: e }, props.today) })),
    ...p.pages.filter((x) => x.id !== props.self).map((x) => ({ v: `p:${x.id}`, key: x.day + x.time, text: `${linkText(p, { page: x }, props.today)}${B.excerpt(p, x, 40) ? ` – ${B.excerpt(p, x, 40)}` : ''}` })),
  ].sort((a, b) => b.key.localeCompare(a.key)).filter((x) => q.toLowerCase().split(/\s+/).every((w) => x.text.toLowerCase().includes(w)));
  return (
    <Sheet title="Eintrag wählen" onClose={props.onClose}>
      <label className="field">Suchen<input type="search" data-first="" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      {all.slice(0, 40).map((x) => <button key={x.v} type="button" className="pick pick--full" data-fb="Eintrag zum Verbinden" onClick={() => props.onPick(x.v)}><span>{x.text}</span></button>)}
      {!all.length && <p className="hint hint--left">{q ? 'Nichts gefunden.' : 'Es gibt noch keinen anderen Eintrag.'}</p>}
      {all.length > 40 && <p className="hint hint--left">Es gibt noch mehr – grenze oben mit einem Wort ein.</p>}
    </Sheet>
  );
}

// ================================================================ Baukasten (W3)
function BuildSheet(props: { profile: D.Profile; book: B.Book; onClose: () => void; onBack: () => void }) {
  const { profile: p, book: b } = props;
  const [openId, setOpenId] = useState('');
  const [drag, setDrag] = useState('');
  const dragging = useRef('');
  const edit = (f: (b: B.Book) => B.Book) => update((s) => D.editProfile(s, p.id, (x) => B.editBook(x, b.id, f)));
  const hidden = B.fieldsOf(b).filter((f) => f.off);
  // Ziehen am Griff (Finger und Maus): das Feld springt an die Stelle, über der der Finger steht
  const over = (e: PointerEvent) => {
    if (!dragging.current) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-field],[data-part]');
    const part = hit?.closest<HTMLElement>('[data-part]')?.dataset.part;
    const field = hit?.dataset.field;
    if (!part || field === dragging.current) return;
    const r = hit!.getBoundingClientRect();
    const low = field && e.clientY > r.top + r.height / 2;
    const next = field ? (low ? (hit!.nextElementSibling as HTMLElement | null)?.dataset.field : field) : undefined;
    if (!field && b.parts.find((x) => x.id === part)?.fields.some((f) => f.id === dragging.current)) return;
    edit((x) => B.placeField(x, dragging.current, part, next));
  };
  const drop = () => { dragging.current = ''; setDrag(''); };
  return (
    <Sheet place="Baukasten" title={b.name || 'Workbook'} sub="Name, Teile und Fragen" onClose={props.onClose} onBack={props.onBack} foot={<><p className="hint foot__say">Wird beim Ändern gespeichert</p><button type="button" className="go" onClick={props.onBack}>Fertig</button></>}>
      <label className="field">Name<TextIn value={b.name} must onChange={(name) => edit((x) => ({ ...x, name }))} /></label>
      <GrowText label="Wofür ist es? (wenn du magst)" rows={1} value={b.about} onChange={(about) => edit((x) => ({ ...x, about }))} />
      {b.parts.map((part, pi) => (
        <section key={part.id} className="bpart" data-part={part.id} aria-label={`Teil ${pi + 1}`}>
          <div className="bpart__head">
            <label className="field">Teil {pi + 1}<TextIn value={part.name} must onChange={(name) => edit((x) => B.editPart(x, part.id, (y) => ({ ...y, name })))} /></label>
            <button type="button" className="round" aria-label={`Teil ${pi + 1} nach oben`} title="Teil nach oben" aria-disabled={pi === 0} onClick={() => edit((x) => B.movePart(x, part.id, -1))}><Icon name="chevronUp" size={18} /></button>
            <button type="button" className="round" aria-label={`Teil ${pi + 1} nach unten`} title="Teil nach unten" aria-disabled={pi === b.parts.length - 1} onClick={() => edit((x) => B.movePart(x, part.id, 1))}><Icon name="chevronDown" size={18} /></button>
            <button type="button" className="round" aria-label={`Teil ${pi + 1} mit seinen Fragen entfernen`} title="Teil mit seinen Fragen entfernen" aria-disabled={b.parts.length < 2} onClick={() => update((s) => D.editProfile(s, p.id, (x) => B.dropPart(x, b.id, part.id)))}><Icon name="trash" size={18} /></button>
          </div>
          <label className="check"><input type="checkbox" checked={!!part.later} onChange={(e) => edit((x) => B.editPart(x, part.id, ({ later: _l, ...y }) => (e.target.checked ? { ...y, later: true } : y)))} /> Erst später ausfüllen (bleibt zugeklappt, bis du so weit bist)</label>
          <ul className="bfields">
            {part.fields.filter((f) => !f.off).map((f) => (
              <li key={f.id} data-field={f.id} className={drag === f.id ? 'is-drag' : undefined}>
                <div className="bfield">
                  <span className="grip" aria-hidden="true" title="Ziehen" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); dragging.current = f.id; setDrag(f.id); }} onPointerMove={over} onPointerUp={drop} onPointerCancel={drop}>⠿</span>
                  <button type="button" className="bfield__name" data-fb="Frage im Baukasten" aria-expanded={openId === f.id} onClick={() => setOpenId(openId === f.id ? '' : f.id)}>{f.name || 'Ohne Namen'}<small>{B.KINDS.find((k) => k.id === f.kind)!.name}</small></button>
                  <button type="button" className="round" aria-label={`${f.name || 'Frage'} nach oben`} title="Nach oben" onClick={() => edit((x) => B.moveField(x, f.id, -1))}><Icon name="chevronUp" size={18} /></button>
                  <button type="button" className="round" aria-label={`${f.name || 'Frage'} nach unten`} title="Nach unten" onClick={() => edit((x) => B.moveField(x, f.id, 1))}><Icon name="chevronDown" size={18} /></button>
                </div>
                {openId === f.id && <FieldEdit field={f} used={B.usesField(p, b.id, f.id)} onChange={(n) => edit((x) => B.editField(x, f.id, () => n))} onDrop={() => update((s) => D.editProfile(s, p.id, (x) => B.dropField(x, b.id, f.id)))} />}
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn--wide" onClick={() => { const f = B.newField(); edit((x) => B.editPart(x, part.id, (y) => ({ ...y, fields: [...y.fields, f] }))); setOpenId(f.id); }}><Icon name="plus" size={18} /> Frage hinzufügen</button>
        </section>
      ))}
      <button type="button" className="btn btn--wide" onClick={() => edit((x) => ({ ...x, parts: [...x.parts, B.newPart()] }))}><Icon name="plus" size={18} /> Teil hinzufügen</button>
      {hidden.length > 0 && <details className="more"><summary>Entfernte Fragen mit Antworten ({hidden.length})</summary><p className="hint hint--left">In alten Einträgen stehen sie weiter. Hier holst du sie zurück.</p>{hidden.map((f) => <button key={f.id} type="button" className="btn btn--wide" data-fb="Entfernte Frage zurückholen" onClick={() => edit((x) => B.editField(x, f.id, ({ off: _o, ...y }) => y))}><Icon name="undo" size={18} /> „{f.name}“ zurückholen</button>)}</details>}
    </Sheet>
  );
}
/** Einzeiliges Feld, das beim Tippen speichert; `must` = leer wird nicht übernommen */
function TextIn(props: { value: string; must?: boolean; first?: boolean; onChange: (t: string) => void }) {
  const [t, setT] = useState(props.value);
  useEffect(() => { setT((x) => (x.trim() === props.value ? x : props.value)); }, [props.value]);
  return <input value={t} data-first={props.first ? '' : undefined} autoFocus={props.first} autoComplete="off" onChange={(e) => { setT(e.target.value); if (!props.must || e.target.value.trim()) props.onChange(e.target.value.trim()); }} onBlur={() => setT(props.value)} />;
}
function FieldEdit(props: { field: B.Field; used: boolean; onChange: (f: B.Field) => void; onDrop: () => void }) {
  const { field: f } = props;
  return (
    <div className="bedit">
      <label className="field">Frage<TextIn first={!f.name} value={f.name} onChange={(name) => props.onChange({ ...f, name })} /></label>
      <label className="field">Hilfetext dazu (wenn du magst)<TextIn value={f.hint ?? ''} onChange={(hint) => props.onChange({ ...f, hint: hint || undefined })} /></label>
      {f.kind === 'auswahl' && <GrowText label="Möglichkeiten, je Zeile eine" rows={3} value={(f.options ?? []).join('\n')} onChange={(t) => props.onChange({ ...f, options: t.split('\n') })} />}
      {(f.kind === 'lang' || f.kind === 'kurz') && <label className="check"><input type="checkbox" checked={!!f.rule} onChange={(e) => props.onChange({ ...f, rule: e.target.checked || undefined })} /> Antwort lässt sich in die Spielregeln übernehmen</label>}
      {props.used ? <p className="hint hint--left">Die Art der Antwort steht fest, weil es hier schon Einträge gibt.</p> : <details className="more"><summary>Art der Antwort: {B.KINDS.find((k) => k.id === f.kind)!.name}</summary><Choices label="Womit antwortest du?" options={B.KINDS} value={f.kind} onChange={(kind) => kind && props.onChange({ ...f, kind, ...(kind === 'auswahl' && !f.options ? { options: ['Ja', 'Nein'] } : {}), rule: kind === 'lang' || kind === 'kurz' ? f.rule : undefined })} /></details>}
      <button type="button" className="btn" onClick={props.onDrop}><Icon name="trash" size={18} /> Frage entfernen{props.used ? ' – Antworten bleiben' : ''}</button>
    </div>
  );
}

// ================================================================ Spielregeln (W5)
function RulesSheet(props: { state: D.State; profile: D.Profile; today: string; onClose: () => void; onOpen: (p: B.Page) => void }) {
  const { profile: p } = props;
  const [text, setText] = useState('');
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(-1);
  const wait = useRef(0);
  const edit = (f: (x: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const undo = gone >= 0 && props.state.bin?.rule && <li key="gone" className="row row--gone" role="status"><span>Satz gelöscht</span><button type="button" className="btn" onClick={() => { update(D.undoBin); setGone(-1); }}><Icon name="undo" size={16} /> Rückgängig</button></li>;
  return (
    <Sheet place="Spielregeln" title={p.rules.name} sub="Sätze, die ich mir merken will" onClose={props.onClose}>
      <GrowText key={round} instant label="Neuer Satz" rows={1} value={text} onChange={setText} />
      <button type="button" className="btn btn--wide" aria-disabled={!text.trim()} onClick={() => { if (!text.trim()) return; edit((x) => B.putRule(x, B.newRule(text.trim()))); setText(''); setRound(round + 1); }}><Icon name="plus" size={18} /> Dazunehmen</button>
      <ul className="rules">
        {p.rules.list.map((r, i) => {
          const from = r.page ? p.pages.find((x) => x.id === r.page) : undefined;
          return (
            <Fragment key={r.id}>{gone === i && undo}
              <li data-fb="Satz in den Spielregeln">
                <GrowText label={`Satz ${i + 1}`} rows={1} value={r.text} onChange={(t) => t.trim() && edit((x) => (x.rules.list.some((y) => y.id === r.id) ? B.putRule(x, { ...r, text: t }) : x))} />
                <div className="rules__foot">{from ? <button type="button" className="link" onClick={() => props.onOpen(from)}>Aus: {B.bookOf(p, from.book)?.name}, {when(from, props.today)}</button> : <span />}<button type="button" className="round" aria-label={`Satz ${i + 1} löschen`} title="Löschen" onClick={() => { update((s) => D.dropRule(s, p.id, r.id)); setGone(i); window.clearTimeout(wait.current); wait.current = window.setTimeout(() => setGone(-1), 2000); }}><Icon name="trash" size={18} /></button></div>
              </li>
            </Fragment>
          );
        })}
        {gone >= p.rules.list.length && undo}
      </ul>
      {!p.rules.list.length && gone < 0 && <p className="hint hint--left">Noch leer. In einem Eintrag steht unter „Erkenntnis“ der Knopf „Übernehmen“ – der Satz landet dann hier.</p>}
      {p.rules.list.length > 0 && <PdfButton label="Alle Sätze als PDF" make={(m) => m.rulesPdf(p)} />}
      <label className="field">Name dieser Sammlung<TextIn must value={p.rules.name} onChange={(name) => edit((x) => ({ ...x, rules: { ...x.rules, name } }))} /></label>
    </Sheet>
  );
}

/** Halteplan im Hilfe-Fenster: zeigt den neuesten ausgefüllten Plan, Telefonnummern zum Antippen */
export function HoldPlan(props: { profile: D.Profile; onOpen?: (p: B.Page) => void }) {
  const { profile: p } = props;
  const book = p.books.find((b) => b.from === 'halt');
  const page = book && B.pagesOf(p, book.id)[0];
  const go = props.onOpen;
  const open = () => {
    if (!go) return;
    if (page) return go(page);
    let id = book?.id;
    if (!id) { const b = B.copyBook(B.TEMPLATES.find((t) => t.id === 'halt')!); id = b.id; update((s) => D.editProfile(s, p.id, (x) => B.putBook(x, b))); }
    go(blankPage(id));
  };
  return (
    <section aria-label="Mein Halteplan" data-fb="Halteplan">
      <h3>Mein Halteplan</h3>
      {page && book ? B.fieldsOf(book).filter((f) => B.filled(page.values[f.id])).map((f) => { const v = page.values[f.id]; const l = Array.isArray(v) ? v.filter((x) => x.trim()) : B.isInk(v) ? [] : [String(v)]; return l.length > 0 && <div key={f.id}><p className="qname">{f.name}</p><ul className="plain">{l.map((t, i) => <li key={i}><Dialable text={t} /></li>)}</ul></div>; })
        : <p className="hint hint--left">In ruhigen Zeiten aufschreiben, was dir hilft und wen du anrufen kannst. Danach steht es hier.</p>}
      {go ? <button type="button" className="btn btn--wide" onClick={open}><Icon name="rename" size={18} /> {page ? 'Plan ändern' : 'Plan anlegen'}</button> : <p className="hint hint--left">{page ? 'Ändern' : 'Anlegen'} kannst du ihn im Menü unter „Wenn es zu viel wird“.</p>}
    </section>
  );
}
function Dialable({ text }: { text: string }) {
  const m = /\+?\d[\d\s/()-]{5,}\d/.exec(text);
  return m ? <>{text.slice(0, m.index)}<a href={`tel:${m[0].replace(/[^\d+]/g, '')}`}>{m[0]}</a>{text.slice(m.index + m[0].length)}</> : <>{text}</>;
}
