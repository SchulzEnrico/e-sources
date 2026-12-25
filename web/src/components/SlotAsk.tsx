/**
 * A523 (F-290, Doc A521 M3, M4; Enrico 25.12. 12:50): Auswahl am + eines Slots und an einem neuen Slot. „Neues Portal“ ist markiert,
 * ein Enter genügt. Ohne Collection erscheint sie nicht (`askAdd` in App.tsx).
 */
import { type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { pageCount, whereIs } from '../workspace/portalPlace';
import type { ScreenSetup } from '../workspace/screen';
import { SLOT_ASK_TEXT as T } from '../workspace/terms';
import type { Workspace } from '../workspace/types';
import { Icon } from './Icon';

/** Ab so vielen Collections steht oben ein Suchfeld */
export const ASK_FIND = 8;

export function SlotAsk(p: { ws: Workspace; setup: ScreenSetup; area: string; slotName: string; anchor: () => Element | null; deskName: (win: string) => string; onNew: () => void; onPick: (id: string) => void; onCreate: (name: string) => void; onClose: (focus: boolean) => void }) {
  const { ws } = p; const sets = ws.portalSets ?? []; const box = useRef<HTMLDivElement>(null); const [at, setAt] = useState({ left: 8, top: 40 });
  const [query, setQuery] = useState(''); const [making, setMaking] = useState(false); const [name, setName] = useState('');
  const low = (t: string) => t.trim().toLocaleLowerCase('de'); const hits = sets.filter((s) => low(s.name).includes(low(query))); const taken = sets.some((s) => low(s.name) === low(name));
  const place = () => {
    const el = box.current; const r = p.anchor()?.getBoundingClientRect(); if (!el || !r) return;
    const w = el.offsetWidth, h = el.offsetHeight; const under = r.bottom + 6; const over = r.top - h - 6;
    const top = under + h <= innerHeight - 8 ? under : over >= 8 ? over : Math.max(8, innerHeight - h - 8);
    const left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)); setAt((o) => (o.top === top && o.left === left ? o : { left, top }));
  };
  useLayoutEffect(place, [making, query, sets.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current?.querySelector<HTMLElement>('.slotask__new')?.focus(); }, []);
  useEffect(() => {
    const out = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !p.anchor()?.contains(t)) p.onClose(false); };
    // Klick in eine fremde Seite: Hier kommt nur an, dass der Fokus dort ist
    const away = () => window.setTimeout(() => { if (/^(IFRAME|WEBVIEW)$/.test(document.activeElement?.tagName ?? '')) p.onClose(false); }, 0);
    document.addEventListener('pointerdown', out, true); window.addEventListener('blur', away); window.addEventListener('resize', place);
    return () => { document.removeEventListener('pointerdown', out, true); window.removeEventListener('blur', away); window.removeEventListener('resize', place); };
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (making) { setMaking(false); window.setTimeout(() => box.current?.querySelector<HTMLElement>('.slotask__make')?.focus(), 0); } else p.onClose(true); return; }
    const typing = (e.target as HTMLElement).tagName === 'INPUT'; if (typing && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const all = [...(box.current?.querySelectorAll<HTMLElement>('.slotask__item, .slotask__find') ?? [])]; const i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (to === undefined || !all.length) return;
    e.preventDefault(); e.stopPropagation(); all[(to + all.length) % all.length]!.focus();
  };
  const note = (id: string) => { const w = whereIs(ws, id, p.setup, p.area); const s = sets.find((x) => x.id === id)!; return w.at === 'here' ? T.here : w.at === 'slot' ? T.inSlot(w.slot ?? '') : w.at === 'desk' ? T.onDesk(p.deskName(w.win ?? '')) : T.pages(pageCount(ws, s)); };
  const make = (e: FormEvent) => { e.preventDefault(); if (name.trim() && !taken) p.onCreate(name.trim()); };
  return createPortal(
    <div ref={box} className="devpop slotask" role="dialog" aria-label={T.head(p.slotName)} style={at} onKeyDown={onKey}>
      <button type="button" className="devpop__x" aria-label={T.close} title={T.close} onClick={() => p.onClose(true)}><Icon name="close" size={12} /></button>
      <h3>{T.head(p.slotName)}</h3>
      {sets.length >= ASK_FIND && <input className="slotask__find" type="search" value={query} placeholder={T.find} aria-label={T.find} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && query.trim() && hits[0]) { e.preventDefault(); p.onPick(hits[0].id); } }} />}
      <button type="button" className="slotask__item slotask__new" onClick={p.onNew}><Icon name="portal" size={15} /> <span className="slotask__name">{T.fresh}</span><span className="slotask__note" aria-hidden="true">{T.enter}</span></button>
      <p className="slotask__cap" id="slotask-cap">{T.open}</p>
      <ul className="slotask__list" aria-labelledby="slotask-cap">
        {hits.map((s) => { const n = note(s.id); return (
          <li key={s.id}><button type="button" className="slotask__item" data-ask={s.id} aria-label={`${s.name}, ${n}`} onClick={() => p.onPick(s.id)}><Icon name="collection" size={15} /> <span className="slotask__name">{s.name}</span><span className="slotask__note">{n}</span></button></li>
        ); })}
        {!hits.length && <li className="slotask__cap" role="status">{T.none}</li>}
      </ul>
      {making ? (
        <form onSubmit={make}>
          <label><span>{T.nameLabel}</span><input autoFocus value={name} maxLength={60} placeholder={T.nameHint} onChange={(e) => setName(e.target.value)} /></label>
          <button type="submit" aria-disabled={!name.trim() || taken}>{T.add}</button>
          {taken && <span className="slotask__taken" role="status">{T.taken}</span>}
        </form>
      ) : <button type="button" className="slotask__item slotask__make" onClick={() => setMaking(true)}><Icon name="plus" size={15} /> <span className="slotask__name">{T.make}</span></button>}
    </div>,
    document.body,
  );
}
