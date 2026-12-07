/**
 * V153 (F-232 P13): Ansicht „Inhalt“ ganz vorn im Rad „Ansicht“ – alle Dokumente des Projekts in Report-Reihenfolge
 * mit Kapitel, Zahl der Einträge und leeren Pflichtfeldern. Enter/Klick öffnet das Dokument (Formular-Kapitel bzw.
 * Ansicht), ↑/↓ wandern, Pos1/Ende springen. Gleiche Reihenfolge wie das Inhaltsverzeichnis im Bericht.
 */
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Project, Workspace } from '../workspace/types';
import { type ContentsEntry, contentsOf } from '../workspace/contents';
import { CONTENTS_TEXT as T } from '../workspace/terms';

export function ProjectContents({ ws, p, onOpen }: { ws: Workspace; p: Project; onOpen: (e: ContentsEntry) => void }) {
  const list = contentsOf(ws, p);
  const ref = useRef<HTMLDivElement>(null);
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const all = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button[data-entry]') ?? [])];
    const i = all.indexOf(e.currentTarget);
    const go = (j: number) => (e.preventDefault(), all[Math.max(0, Math.min(all.length - 1, j))]?.focus());
    if (e.key === 'ArrowDown') return go(i + 1);
    if (e.key === 'ArrowUp') return go(i - 1);
    if (e.key === 'Home') return go(0);
    if (e.key === 'End') return go(all.length - 1);
  };
  const groups = (['forms', 'annex', 'views'] as const).map((g) => ({ g, items: list.filter((x) => x.group === g) })).filter((x) => x.items.length);
  return (
    <div className="toc" ref={ref}>
      <h3 className="toc__head">{T.head(p.name)}</h3>
      <p className="lc__muted">{T.lead}</p>
      {groups.map(({ g, items }) => (
        <section key={g} className="toc__group" aria-labelledby={`toc-${g}`}>
          <h4 id={`toc-${g}`}>{T.groups[g]}</h4>
          <ol className="toc__list">
            {items.map((x) => (
              <li key={x.id}>
                <button type="button" data-entry={x.id} className="toc__row" aria-label={`${T.open(`${x.chapter ? `${x.chapter} ` : ''}${x.name}`)}${x.count !== undefined ? `, ${x.count ? T.count(x.count) : T.empty}` : ''}${x.missing ? `, ${T.missing(x.missing)}` : ''}`} onClick={() => onOpen(x)} onKeyDown={key}>
                  <span className="toc__ch">{x.chapter}</span>
                  <span className="toc__name">{x.name}</span>
                  {x.icb && <span className="toc__icb">ICB4 {x.icb}</span>}
                  <span className="toc__info">
                    {x.count !== undefined && <span>{x.count ? T.count(x.count) : T.empty}</span>}
                    {x.missing > 0 && <span className="toc__miss">{T.missing(x.missing)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

const RAIL_KEY = 'esource.tocRail.v1';
const loadRail = (): boolean => {
  try {
    return localStorage.getItem(RAIL_KEY) !== '0';
  } catch {
    return true;
  }
};

/**
 * V154 (F-232 P13 Rest): schmale, zuklappbare Inhalts-Seitenleiste neben jedem Blatt (Formulare, Steckbrief,
 * Problemstellung, Entscheidungsvorlage) – dieselbe Liste wie die Ansicht „Inhalt“, das gezeigte Dokument ist
 * markiert. Auf/zu je Gerät gemerkt. ↑/↓, Pos1/Ende wandern, Enter/Klick öffnet.
 */
/** Unter dieser Breite neben dem Blatt steht „Inhalt“ darüber statt daneben. */
const NARROW_PX = 760;

export function ContentsRail({ ws, p, current, onOpen }: { ws: Workspace; p: Project; current: string; onOpen: (e: ContentsEntry) => void }) {
  const [open, setOpenState] = useState(loadRail);
  const ref = useRef<HTMLOListElement>(null);
  // V202 (Offen V201): schmal richtet sich nach der Breite neben dem Blatt, nicht nach dem Fenster (Pad, Portal, ≈ 690 px) –
  // dann steht „Inhalt“ über dem Blatt, aufgeklappt ohne es zu verdecken, und klappt nach der Wahl eines Kapitels zu
  const nav = useRef<HTMLElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [shut, setShut] = useState(false);
  useEffect(() => {
    const side = nav.current?.parentElement;
    if (!side || typeof ResizeObserver === 'undefined') return;
    // V254 (Beobachtung V249): schmal beginnt „Inhalt“ zugeklappt (das aktuelle Kapitel steht daneben) – sonst beginnen
    // die Blätter zweier Seiten verschieden hoch; wer es braucht, klappt es auf
    let was = false;
    const ro = new ResizeObserver(() => {
      const n = side.clientWidth < NARROW_PX;
      side.classList.toggle('is-narrow', n);
      if (n && !was) setShut(true);
      was = n;
      setNarrow(n);
    });
    ro.observe(side);
    return () => (ro.disconnect(), side.classList.remove('is-narrow'));
  }, []);
  const shown = open && !(narrow && shut);
  const setOpen = (v: boolean) => {
    setShut(false);
    if (narrow) return setOpenState(v); // schmal: nur für jetzt, die Wahl für breite Blätter bleibt
    setOpenState(v);
    try {
      localStorage.setItem(RAIL_KEY, v ? '1' : '0');
    } catch {
      /* bis zum Neuladen */
    }
  };
  const list = contentsOf(ws, p);
  // V159 (Enrico 14:39 „Auswahlleiste … immer an dem Punkt stehen bleiben, wo man sich gerade befindet“): der aktive
  // Eintrag bleibt in der Liste sichtbar – nur die Liste rollt, nicht die Seite
  useEffect(() => {
    const ol = ref.current;
    const b = ol?.querySelector<HTMLElement>('.tocrail__row.is-here');
    if (!ol || !b) return;
    const top = b.offsetTop - ol.offsetTop;
    if (top < ol.scrollTop + 4 || top + b.offsetHeight > ol.scrollTop + ol.clientHeight - 4) ol.scrollTop = Math.max(0, top - ol.clientHeight / 2 + b.offsetHeight / 2);
  }, [current, open]);
  const here = list.find((x) => x.id === current);
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const all = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button[data-entry]') ?? [])];
    const i = all.indexOf(e.currentTarget);
    const go = (j: number) => (e.preventDefault(), all[Math.max(0, Math.min(all.length - 1, j))]?.focus());
    if (e.key === 'ArrowDown') return go(i + 1);
    if (e.key === 'ArrowUp') return go(i - 1);
    if (e.key === 'Home') return go(0);
    if (e.key === 'End') return go(all.length - 1);
  };
  const id = `tocrail-${p.id}`;
  return (
    <nav ref={nav} className={`tocrail${shown ? ' is-open' : ''}${narrow ? ' is-narrow' : ''}`} aria-label={T.rail}>
      <button type="button" className="tocrail__toggle" aria-expanded={shown} aria-controls={shown ? id : undefined} onClick={() => setOpen(!shown)} title={shown ? T.railClose : T.railOpen}>
        <span aria-hidden="true">{shown ? (narrow ? '\u25BE\uFE0E' : '◂') : '▸'}</span> {T.railName}
        {/* V159: zugeklappt steht das aktuelle Kapitel daneben (schmale Geräte) */}
        {!shown && here && <span className="tocrail__cur"> · {here.chapter} {here.name}</span>}
      </button>
      {shown && (
        <ol id={id} className="tocrail__list" ref={ref}>
          {list.map((x, i) => {
            const groupStart = i === 0 || list[i - 1].group !== x.group;
            const here = x.id === current;
            return (
              <li key={x.id} className={groupStart && i > 0 ? 'tocrail__gap' : undefined}>
                <button
                  type="button"
                  data-entry={x.id}
                  className={`tocrail__row${here ? ' is-here' : ''}`}
                  aria-current={here ? 'page' : undefined}
                  aria-label={`${x.chapter ? `${x.chapter} ` : ''}${x.name}${x.missing ? `, ${T.missing(x.missing)}` : ''}`}
                  title={`${x.chapter ? `${x.chapter} ` : ''}${x.name}`}
                  onClick={() => {
                    onOpen(x);
                    // schmal: Liste zu, damit das Blatt frei ist; Fokus bleibt am Knopf „Inhalt“ (NF-03)
                    if (narrow) {
                      setShut(true);
                      window.setTimeout(() => nav.current?.querySelector<HTMLElement>('.tocrail__toggle')?.focus({ preventScroll: true }), 0);
                    }
                  }}
                  onKeyDown={key}
                >
                  <span className="tocrail__ch">{x.chapter}</span>
                  <span className="tocrail__name">{x.name}</span>
                  {x.missing > 0 && <span className="tocrail__miss" aria-hidden="true">{x.missing}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </nav>
  );
}
