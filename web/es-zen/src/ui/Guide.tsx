/**
 * A366 (F-282, Enrico 17.12. 06:42): Hilfe, Rundgang und „Erklären durch Antippen“. Texte stehen in `model/guide.ts`.
 * Die Karte ist ein eigenes `dialog` über die ganze Fläche: So liegt sie auch über offenen Fenstern, und nichts dahinter löst aus.
 */
import { type CSSProperties, type KeyboardEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as G from '../model/guide';
import { useZen } from '../model/store';
import { HelpSheet } from './ProfileSheets';
import { Sheet } from './Sheet';
import { spotNow } from './fbTools';
import { GUIDE_EVENT, type Want, askGuide } from './guideTools';
import { usePickMode, useTopLayer } from './pickMode';

// ---------------------------------------------------------------- Stelle und Thema
const CONTROL = 'button, a[href], input, textarea, select, summary, [role="slider"], [role="spinbutton"]';
const textOf = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
export function labelOf(el: Element): string {
  const own = el.getAttribute('aria-label');
  if (own) return own;
  const part = el.matches('fieldset') ? el.querySelector('legend') : el.matches('details') ? el.querySelector('summary') : el.matches('.wheel') ? el.querySelector('.wheel__label') : el.matches('.grow') ? el.querySelector('label') : null;
  if (part) return textOf(part);
  if (el.matches('.dial')) return el.querySelector('[aria-label]')?.getAttribute('aria-label') ?? '';
  return (el.matches('input, textarea, select') ? textOf((el as HTMLInputElement).labels?.[0]) : textOf(el)).slice(0, 400);
}
const spot: G.Spot<Element> = { closest: (e, css) => e.closest(css), label: labelOf, inside: (a, b) => b.contains(a) };
const up = (e: Element) => e.parentElement;
interface Found { el: Element; name: string; what: string; how?: string; id?: string }
export function findAt(t: EventTarget | null, place: string): Found | null {
  if (!(t instanceof Element) || t.closest('.gd')) return null;
  const x = G.explain(t, place, spot, up);
  if (x) return { el: x.el, name: x.topic.name, what: x.topic.what, how: x.topic.how, id: x.topic.id };
  const c = t.closest(CONTROL);
  return c && { el: c, name: labelOf(c).slice(0, 70) || 'Diese Stelle', what: c.getAttribute('title') ?? (G.PLACES[place]?.about || 'Dazu gibt es noch keine eigene Erklärung.') };
}
const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (e.checkVisibility?.({ visibilityProperty: true }) ?? true); };
const firstOf = (t: G.Topic, root: ParentNode): Element | undefined => (t.at ? [...root.querySelectorAll(t.at)].find((e) => seen(e) && (!t.n || t.n.test(labelOf(e)))) : undefined);

/** Fläche, auf der gesucht wird: die Seite oder genau dieses Fenster, auch wenn die Hilfe schon darüber liegt */
const rootOf = (place: string): ParentNode => (G.isPage(place) ? document : [...document.querySelectorAll<HTMLElement>('dialog[open][data-place]')].filter((d) => d.dataset.place === place).at(-1) ?? document);
const hereNow = (place: string): string[] => { const root = rootOf(place); return G.topicsAt(place).filter((t) => firstOf(t, root)).map((t) => t.id); };
interface Step { name: string; what: string; how?: string; el?: Element }
export function tourOf(place: string): Step[] {
  const about = G.PLACES[place];
  const root = rootOf(place);
  const on = (t: G.Topic): Step[] => { const el = firstOf(t, root); return el ? [{ name: t.name, what: t.what, how: t.how, el }] : []; };
  const list = G.isPage(place)
    ? G.TOURS[place].flatMap((id) => on(G.topicOf(id)!))
    : [...G.topicsAt(place), G.topicOf('al-go')!].flatMap(on).filter((s, i, l) => l.findIndex((x) => x.el === s.el) === i).sort((a, b) => (a.el!.compareDocumentPosition(b.el!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const first: Step = { name: about?.name ?? 'Hier', what: about?.about ?? 'Hier gibt es nichts weiter zu erklären.', ...(list.length ? { how: 'Mit „Weiter“ gehst du Schritt für Schritt durch. Beenden geht jederzeit.' } : {}) };
  return place === 'p:tag' ? [first, ...list, { name: 'Das war es schon', what: 'Training, Workbooks und Überblick haben einen eigenen Rundgang, jedes Fenster auch. Tippe dort auf das Fragezeichen.' }] : [first, ...list];
}

// ---------------------------------------------------------------- Karte mit Rahmen
const GAP = 12;
/** Eine Karte neben der Stelle; mehrere Schritte sind der Rundgang */
function Cards(props: { steps: Step[]; onClose: () => void; /** nur beim Erklären */ onEnd?: () => void; onMore?: () => void }) {
  const { steps, onClose } = props;
  const [i, setI] = useState(0);
  const s = steps[i]!;
  const tour = !props.onEnd;
  const box = useRef<HTMLDialogElement>(null); const card = useRef<HTMLDivElement>(null);
  const [ring, setRing] = useState<DOMRect | null>(null);
  const [pos, setPos] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  useEffect(() => { card.current?.querySelector<HTMLElement>('.go')?.focus({ preventScroll: true }); }, [i]); // nach showModal, sonst nimmt der Browser die Karte selbst
  // Nach dem Rundgang steht alles wieder da, wo es war
  useLayoutEffect(() => {
    if (!tour) return;
    const y = window.scrollY; const inner = [...document.querySelectorAll<HTMLElement>('.sheet__body')].map((e) => [e, e.scrollTop] as const);
    return () => { window.scrollTo({ top: y, behavior: 'instant' }); for (const [e, t] of inner) e.scrollTop = t; };
  }, [tour]);
  useLayoutEffect(() => {
    const el = s.el;
    // Stelle so ins Bild holen, dass die Karte darunter oder darüber Platz hat; beim Erklären nur, wenn es sonst nicht reicht
    const room = () => { const r = el!.getBoundingClientRect(), h = card.current!.offsetHeight + GAP + 8; return r.top >= -1 && r.bottom <= innerHeight + 1 && (innerHeight - r.bottom >= h || r.top >= h); };
    if (el && (tour || !room())) for (const block of ['center', 'start', 'end', 'start'] as const) { el.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' }); if (room()) break; }
    let f = 0;
    const measure = () => {
      const c = card.current; if (!c) return;
      const r = el?.isConnected ? el.getBoundingClientRect() : null;
      const w = c.offsetWidth, h = c.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      setRing(r);
      if (!r) return setPos({ left: (vw - w) / 2, top: Math.max(8, (vh - h) / 2) });
      const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), Math.max(8, vw - w - 8));
      const mid = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), Math.max(8, vh - h - 8));
      if (r.bottom + GAP + h <= vh - 8) return setPos({ left, top: r.bottom + GAP });
      if (r.top - GAP - h >= 8) return setPos({ left, top: r.top - GAP - h });
      if (r.right + GAP + w <= vw - 8) return setPos({ left: r.right + GAP, top: mid });
      if (r.left - GAP - w >= 8) return setPos({ left: r.left - GAP - w, top: mid });
      setPos({ left, top: r.top + r.height / 2 > vh / 2 ? 8 : Math.max(8, vh - h - 8) }); // hohe Stelle auf dem Telefon: Karte an den Rand
    };
    const later = () => { cancelAnimationFrame(f); f = requestAnimationFrame(measure); };
    measure();
    const size = new ResizeObserver(later); size.observe(card.current!); if (el) size.observe(el);
    window.addEventListener('resize', later); window.addEventListener('scroll', later, true);
    return () => { cancelAnimationFrame(f); size.disconnect(); window.removeEventListener('resize', later); window.removeEventListener('scroll', later, true); };
  }, [s, tour]);
  const last = i === steps.length - 1;
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' && !last) { e.preventDefault(); setI(i + 1); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); setI(i - 1); }
  };
  return (
    <dialog ref={box} className="gd" aria-label={tour ? 'Rundgang' : 'Erklärung'} onKeyDown={key} onCancel={(e) => { if (e.target !== box.current) return; e.preventDefault(); onClose(); }} onClick={(e) => { if (!tour && !(e.target as Element).closest('.gd__card')) onClose(); }}>
      {ring ? <div className="gd__ring" aria-hidden="true" style={{ left: ring.left - 5, top: ring.top - 5, width: ring.width + 10, height: ring.height + 10 }} /> : <div className="gd__dim" aria-hidden="true" />}
      <div ref={card} className="gd__card" style={pos}>
        {/* neuer Schlüssel je Schritt: Der Fokus kommt neu auf „Weiter“, dann liest die Sprachausgabe Name und Text vor */}
        <div key={i} role="group" aria-labelledby="gd-n" aria-describedby="gd-t">
          {tour && steps.length > 1 && <p className="gd__at">Schritt {i + 1} von {steps.length}</p>}
          <h2 id="gd-n">{s.name}</h2>
          <div id="gd-t"><p>{s.what}</p>{s.how && <p className="soft">{s.how}</p>}</div>
          <div className="gd__foot">
            {tour ? (
              <>
                {!last && <button type="button" className="link" onClick={onClose}>Beenden</button>}<span className="grow1" />
                {i > 0 && <button type="button" className="btn" onClick={() => setI(i - 1)}>Zurück</button>}
                <button type="button" className="go" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Fertig' : 'Weiter'}</button>
              </>
            ) : (
              <>
                <button type="button" className="link" onClick={props.onEnd}>Beenden</button><span className="grow1" />
                {props.onMore && <button type="button" className="btn" onClick={props.onMore}>Mehr dazu</button>}
                <button type="button" className="go" onClick={onClose}>Weiter</button>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

// ---------------------------------------------------------------- Erklären durch Antippen
function Explain(props: { place: string; onEnd: () => void; onMore: (id: string) => void }) {
  const [hit, setHit] = useState<{ r: DOMRect; name: string; el: Element } | null>(null);
  const [card, setCard] = useState<Found | null>(null);
  const host = useTopLayer();
  usePickMode(!card, {
    own: '.gd-strip',
    show: (t) => { const f = findAt(t, props.place); if (f?.el !== hit?.el) setHit(f ? { r: f.el.getBoundingClientRect(), name: f.name, el: f.el } : null); },
    pick: (t) => { const f = findAt(t, props.place); if (f) { setHit(null); setCard(f); } },
    cancel: props.onEnd,
  });
  useEffect(() => { const f = () => setHit((h) => (h ? { ...h, r: h.el.getBoundingClientRect() } : h)); window.addEventListener('scroll', f, true); return () => window.removeEventListener('scroll', f, true); }, []);
  const inSheet = host !== document.body;
  return (
    <>
      {host && createPortal(
        <>
          <div className={`gd-strip${inSheet ? '' : ' gd-strip--low'}`} role="region" aria-label="Erklären durch Antippen" hidden={!!card}><span role="status">{hit ? hit.name : 'Tippe an, was du wissen möchtest. Es löst nichts aus.'}</span><button type="button" className="btn" onClick={props.onEnd}>Beenden</button></div>
          {hit && !card && <div className="fb-ring" aria-hidden="true" style={{ left: hit.r.left - 4, top: hit.r.top - 4, width: hit.r.width + 8, height: hit.r.height + 8 }} />}
        </>, host)}
      {card && <Cards steps={[card]} onClose={() => setCard(null)} onEnd={props.onEnd} onMore={card.id ? () => props.onMore(card.id!) : undefined} />}
    </>
  );
}

// ---------------------------------------------------------------- Hilfe-Fenster
const Item = ({ t, group }: { t: G.Topic; group?: boolean }) => <li data-topic={t.id} tabIndex={-1}><b>{t.name}</b>{group && <small>{G.GROUPS.find((g) => g.id === t.g)!.name}</small>}<p>{t.what}</p>{t.how && <p className="soft">{t.how}</p>}</li>;
function GuideSheet(props: { place: string; /** hier gerade zu sehen */ here: string[]; topic?: string; onClose: () => void; onTour: () => void; onExplain: () => void; onCrisis: () => void }) {
  const here = G.PLACES[props.place]; const group = props.topic ? G.topicOf(props.topic)?.g : undefined;
  const [q, setQ] = useState('');
  const hits = useMemo(() => G.findTopics(q), [q]);
  const mine = G.TOPICS.filter((t) => props.here.includes(t.id));
  useEffect(() => { const li = props.topic && document.querySelector<HTMLElement>(`.topics [data-topic="${props.topic}"]`); if (li) { li.scrollIntoView({ block: 'start' }); li.focus({ preventScroll: true }); } }, [props.topic]);
  return (
    <Sheet title="Hilfe" sub={here?.name} place="Hilfe" plain onClose={props.onClose}>
      {here && <p>{here.about}</p>}
      <button type="button" className="btn btn--wide" data-first="" onClick={props.onTour}><Icon name="play" size={18} /> <span>Rundgang starten<small className="soft">Zeigt Schritt für Schritt, was es hier gibt</small></span></button>
      <button type="button" className="btn btn--wide" onClick={props.onExplain}><Icon name="spotlight" size={18} /> <span>Erklären durch Antippen<small className="soft">Tippe auf eine Stelle, dann steht da, was sie tut</small></span></button>
      <button type="button" className="btn btn--wide" onClick={props.onCrisis}><Icon name="catHeart" size={18} /> <span>Wenn es zu viel wird<small className="soft">Hier erreichst du sofort einen Menschen</small></span></button>
      <label className="field">Suchen<input type="search" value={q} autoComplete="off" placeholder="z. B. Foto, Abgleich, Kachel" onChange={(e) => setQ(e.target.value)} /></label>
      <p className="sr" role="status">{q.trim() ? `${hits.length} $Treffer` : ''}</p>
      {q.trim() ? (hits.length ? <ul className="topics">{hits.map((t) => <Item key={t.id} t={t} group />)}</ul> : <p className="hint hint--left">Dazu steht hier nichts. Versuch ein anderes Wort oder schick deine Frage über „Feedback“.</p>) : (
        <>
          {mine.length > 0 && !props.topic && <details className="more" open><summary>{G.isPage(props.place) ? 'Auf dieser Seite' : 'In diesem Fenster'} ({mine.length})</summary><ul className="topics">{mine.map((t) => <Item key={t.id} t={t} />)}</ul></details>}
          <h3>Alle Themen</h3>
          {G.GROUPS.map((g) => <details key={g.id} className="more" open={g.id === group}><summary>{g.name}</summary><ul className="topics">{G.TOPICS.filter((t) => t.g === g.id).map((t) => <Item key={t.id} t={t} />)}</ul></details>)}
        </>
      )}
    </Sheet>
  );
}

type View = { k: 'help'; place: string; here: string[]; topic?: string } | { k: 'tour'; place: string; steps: Step[] } | { k: 'explain'; place: string } | { k: 'crisis'; place: string } | null;
/** Immer da: hört auf das Fragezeichen und Alt/⌥+H */
export function GuideHost() {
  const profile = D.activeProfile(useZen());
  const [view, setView] = useState<View>(null);
  const now = useRef(view); now.current = view;
  useEffect(() => {
    const open = (want: Want) => { if (now.current || document.querySelector('.fb-own dialog[open]')) return; const place = spotNow(); setView(want === 'tour' ? { k: 'tour', place, steps: tourOf(place) } : { k: 'help', place, here: hereNow(place) }); };
    const ask = (e: Event) => open((e as CustomEvent<Want>).detail);
    const key = (e: globalThis.KeyboardEvent) => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyH') { e.preventDefault(); open('help'); } };
    window.addEventListener(GUIDE_EVENT, ask); window.addEventListener('keydown', key);
    return () => { window.removeEventListener(GUIDE_EVENT, ask); window.removeEventListener('keydown', key); };
  }, []);
  // Erst wenn das Hilfe-Fenster zu ist, stehen die Stellen darunter wieder frei: Schritte danach sammeln
  const [wait, setWait] = useState('');
  useEffect(() => { if (!wait) return; setWait(''); setView({ k: 'tour', place: wait, steps: tourOf(wait) }); }, [wait]);
  const close = () => setView(null);
  if (!view) return null;
  const { place } = view;
  if (view.k === 'tour') return <Cards steps={view.steps} onClose={close} />;
  if (view.k === 'explain') return <Explain place={place} onEnd={close} onMore={(topic) => setView({ k: 'help', place, here: hereNow(place), topic })} />;
  if (view.k === 'crisis') return <HelpSheet plain profile={profile} onClose={close} onBack={() => setView({ k: 'help', place, here: hereNow(place) })} />;
  return <GuideSheet key={view.topic ?? ''} place={place} here={view.here} topic={view.topic} onClose={close} onTour={() => { close(); setWait(place); }} onExplain={() => setView({ k: 'explain', place })} onCrisis={() => setView({ k: 'crisis', place })} />;
}

/** Einmal je Gerät auf der Seite „Eintragen“: Angebot statt eines Rundgangs, der von selbst losläuft */
export function GuideInvite() {
  const [gone, setGone] = useState(G.wasInvited);
  if (gone) return null;
  const done = () => { G.setInvited(); setGone(true); };
  return (
    <section className="invite" aria-label="Rundgang">
      <p><b>Möchtest du einen kurzen Rundgang?</b> Er zeigt dir, was wo steht. Du findest ihn jederzeit über das Fragezeichen oben.</p>
      <div><button type="button" className="btn" onClick={() => { done(); requestAnimationFrame(() => askGuide('tour')); }}><Icon name="play" size={16} /> Rundgang starten</button><button type="button" className="link" onClick={done}>Nein danke</button></div>
    </section>
  );
}
