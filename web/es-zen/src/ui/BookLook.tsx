/** A367 (F-282, Enrico 17.12. 06:52): Überblick über alle Einträge eines Workbooks – nach Fragen oder nach Einträgen, nur lesen. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as B from '../model/books';
import * as L from '../model/bookLook';
import * as D from '../model/data';
import { update } from '../model/store';
import { IN_COL } from '../model/bands';
import { BandChart, DayChart } from './Charts';
import { InkView } from './Scribble';
import { Sheet } from './Sheet';
import { ModeDial } from './Wheel';

const TEN = { lo: 0, hi: 10, marks: [0, 5, 10] };
const VIEWS = [{ id: 'frage' as const, name: 'Nach Fragen' }, { id: 'eintrag' as const, name: 'Nach Einträgen' }];
const STANDS = [{ id: 'alle' as const, name: 'Alle' }, { id: 'neu' as const, name: 'Neu' }, { id: 'abstand' as const, name: 'Mit Abstand' }, { id: 'fertig' as const, name: 'Übernommen' }];
const ORDER = [{ id: 'neu' as const, name: 'Neueste oben' }, { id: 'alt' as const, name: 'Älteste oben' }];
const entries = (n: number) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`;

const Said = ({ a }: { a: L.Answer }) => (a.ink ? <InkView ink={a.ink} /> : a.list ? <ul className="look__list">{a.list.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p className="look__text">{a.text}</p>);

export function BookLook(props: { state: D.State; profile: D.Profile; book: B.Book; today: string; /** Eintrag, der gerade darüber offen ist */ open?: string; onClose: () => void; onBack: () => void; onOpen: (p: B.Page) => void }) {
  const { profile: p, book: b, today } = props;
  const [view, setView] = useState<'frage' | 'eintrag'>('frage');
  const [stand, setStand] = useState<'alle' | B.Status>('alle');
  const [order, setOrder] = useState<'neu' | 'alt'>('neu');
  const [q, setQ] = useState('');
  const [max, setMax] = useState(20); const [more, setMore] = useState<Record<string, number>>({}); // A446: auch je Frage zuerst 20, sonst waren es bei täglichen Einträgen Hunderte untereinander
  const all = useMemo(() => B.pagesOf(p, b.id), [p, b.id]);
  const list = useMemo(() => { const l = all.filter((x) => stand === 'alle' || x.status === stand); return order === 'neu' ? l : B.inOrder(l); }, [all, stand, order]);
  const asked = useMemo(() => L.byQuestion(p, b, list, q), [p, b, list, q]);
  const found = useMemo(() => B.findPages(p, list, q), [p, list, q]);
  const find = !!q.trim();
  // Aufgeklappt: zuerst nur die erste Frage, damit man sieht, welche Fragen es gibt; beim Suchen alles
  const [openQ, setOpenQ] = useState<string[]>(() => L.byQuestion(p, b, all).filter((x) => x.field.kind !== 'skala' && x.field.kind !== 'auswahl').slice(0, 1).map((x) => x.field.id));
  const every = asked.length > 0 && asked.every((x) => openQ.includes(x.field.id));
  // Im Eintrag gelöscht: Die Meldung steht hier, wo der Eintrag gerade noch stand
  const had = useRef(props.open); const spot = useRef({ q: '', i: 0 }); const [gone, setGone] = useState(false); const t = useRef(0);
  useEffect(() => {
    const was = had.current; had.current = props.open;
    if (was && !props.open && !p.pages.some((x) => x.id === was) && props.state.bin?.pages?.some((x) => x.id === was)) { setGone(true); window.clearTimeout(t.current); t.current = window.setTimeout(() => setGone(false), 2000); }
  }, [props.open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(t.current), []);
  const when = (x: B.Page, q: string, i: number, s?: boolean) => <p className="look__head"><button type="button" className="link look__when" data-fb="Überblick im Workbook: Tag" aria-label={`${L.whenText(x, today)}: Eintrag öffnen`} onClick={() => { spot.current = { q, i }; props.onOpen(x); }}>{L.whenText(x, today)}<Icon name="chevronRight" size={16} /></button>{s && <small>{B.STATUS.find((y) => y.id === x.status)!.name}</small>}</p>;
  const undo = <div className="row row--gone" role="status"><span>Eintrag gelöscht</span><button type="button" className="btn" onClick={() => { update(D.undoBin); setGone(false); }}><Icon name="undo" size={16} /> Rückgängig</button></div>;
  // Gibt es die Stelle noch? Die einzige Antwort einer Frage nimmt ihre Frage mit, dann steht die Meldung oben
  const placed = gone && (spot.current.q ? view === 'frage' && asked.some((x) => x.field.id === spot.current.q) : view === 'eintrag');
  const here = (q: string, i: number) => placed && spot.current.q === q && spot.current.i === i;
  let part = '';
  return (
    <Sheet wide place="Überblick im Workbook" title={b.name} sub={[entries(all.length), L.spanText(all, today)].filter(Boolean).join(' · ')} onClose={props.onClose} onBack={props.onBack}>
      <div className="look__view"><ModeDial small label="Ansicht" options={VIEWS} value={view} onChange={setView} /></div>
      {all.length > 4 && <label className="field">Suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Wort aus einer Antwort" /></label>}
      {all.length > 1 && <details className="more look__pick"><summary>Eingrenzen und ordnen{stand !== 'alle' && ` · ${STANDS.find((x) => x.id === stand)!.name}`}{order === 'alt' && ' · Älteste oben'}</summary>
        <p className="qname">Stand</p><ModeDial small label="Stand" options={STANDS} value={stand} onChange={setStand} />
        <p className="qname look__gap">Reihenfolge</p><ModeDial small label="Reihenfolge" options={ORDER} value={order} onChange={setOrder} />
      </details>}
      <p className="sr" role="status">{find ? (view === 'frage' ? `Treffer bei ${asked.length} ${asked.length === 1 ? 'Frage' : 'Fragen'}` : entries(found.length)) : ''}</p>
      {gone && !placed && <div className="look__gone">{undo}</div>}

      {view === 'frage' && <>
        {asked.length > 1 && !find && <button type="button" className="link link--wide" onClick={() => setOpenQ(every ? [] : asked.map((x) => x.field.id))}>{every ? 'Alles zuklappen' : 'Alles aufklappen'}</button>}
        {asked.map((x) => {
          const head = x.part !== part && b.parts.length > 1; part = x.part;
          const c = L.scaleChart(x, today); const w = L.scaleBands(x); const top = more[x.field.id] ?? 20; const pick = L.picks(x);
          const n = x.answers.length;
          return (
            <div key={x.field.id}>
              {head && <h3 className="partname">{x.part}</h3>}
              <section className="look__q c-books" aria-label={x.field.name}>
                {c && <>{w ? <BandChart name={x.field.name} sub={`${w.n} Einträge`} hint={`Je größer der Punkt, desto öfter dieser Wert ${IN_COL[w.bands.unit]}.`} bands={w.bands} unit="von 10" one="Eintrag" many="Einträge" range={[0, 10]} /> : <DayChart chart={c.chart} cols={c.cols} range={TEN} each="Eintrag für Eintrag" />}
                  {x.field.hint && <p className="hint hint--left">{x.field.hint}</p>}
                  {c.undated > 0 && <p className="hint hint--left">{c.undated === 1 ? '1 Eintrag ohne Datum fehlt' : `${c.undated} Einträge ohne Datum fehlen`} in der Grafik.</p>}</>}
                {pick.length > 0 && <><p className="qname">{x.field.name}</p><dl className="vals">{pick.map((y) => <div key={y.name}><dt>{y.name}</dt><dd>{y.n}×</dd></div>)}</dl></>}
                <details open={find || openQ.includes(x.field.id)} onToggle={(e) => { const on = e.currentTarget.open; if (!find) setOpenQ((l) => (on === l.includes(x.field.id) ? l : on ? [...l, x.field.id] : l.filter((y) => y !== x.field.id))); }}>
                  <summary>{c || pick.length ? 'Alle Antworten' : <b>{x.field.name}</b>} ({n}){x.field.off && <small>Diese Frage ist im Workbook inzwischen entfernt.</small>}</summary>
                  <ul className="look__all">{x.answers.slice(0, top).map((a, i) => <Fragment key={a.page.id}>{here(x.field.id, i) && <li>{undo}</li>}<li>{when(a.page, x.field.id, i)}<Said a={a} /></li></Fragment>)}{here(x.field.id, n) && <li>{undo}</li>}</ul>
                  {n > top && <button type="button" className="link link--wide" onClick={(e) => { const ul = e.currentTarget.previousElementSibling; setMore({ ...more, [x.field.id]: top + 20 }); window.setTimeout(() => ul?.children[top]?.querySelector<HTMLElement>('button')?.focus(), 0); }}>Weitere zeigen ({n - top})</button>}
                </details>
              </section>
            </div>
          );
        })}
        {!asked.length && <p className="hint hint--left">{find ? 'Nichts gefunden.' : 'Hier steht gerade nichts.'}</p>}
      </>}

      {view === 'eintrag' && <>
        {found.slice(0, max).map((x, i) => <Fragment key={x.id}>{here('', i) && undo}<article className="look__page" aria-label={L.whenText(x, today)}>{when(x, '', i, true)}{L.readPage(p, b, x).map(({ field, answer }) => <div key={field.id}><p className="qname">{field.name}</p><Said a={answer} /></div>)}</article></Fragment>)}{here('', found.length) && undo}
        {found.length > max && <button type="button" className="link link--wide" onClick={() => setMax(max + 20)}>Weitere zeigen ({found.length - max})</button>}
        {!found.length && <p className="hint hint--left">{find ? 'Nichts gefunden.' : 'Hier steht gerade nichts.'}</p>}
      </>}
    </Sheet>
  );
}
