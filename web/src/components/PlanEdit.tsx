/**
 * A535 (F-290, Doc A531, P2): Der Plan eines Case im kleinen Bild des Desks. Aufteilung wählen, dann Collections in die Slots ziehen oder
 * per Tastatur zuordnen. Jede Änderung gilt sofort, „Rückgängig“ geht Schritt für Schritt zurück. Gerechnet wird in `planEdit.ts`.
 */
import { type CSSProperties, type KeyboardEvent, type PointerEvent as RPointer, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { caseIsOpen } from '../workspace/caseOpen';
import { setsOfCase } from '../workspace/caseSets';
import { viewsOf } from '../workspace/notes';
import { PAD_SHEETS_MAX } from '../workspace/noteObjects';
import { docSheet, docsOf } from '../workspace/docs';
import { sheetTitle, tabAlive } from '../workspace/pads';
import * as E from '../workspace/planEdit';
import { CASE_SET_TEXT as ST, CASE_TEXT as CT, PLAN_EDIT_TEXT as T } from '../workspace/terms';
import * as Tr from '../workspace/tree';
import type { Case, NoteViewKind, PortalSet, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { STACK_MAX, newId } from '../workspace/workspace';
import { Icon } from './Icon';

const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
const at = (r: Tr.FRect): CSSProperties => ({ left: pc(r.x), top: pc(r.y), width: pc(r.w), height: pc(r.h) });
const tintOf = (s?: PortalSet) => s?.tint?.accent ?? s?.tint?.frame;
interface Step { draft: E.Draft; sets: string[]; plan: Case['plan']; /** A536: Sheet, das dieser Schritt neu angelegt hat */ made?: string }
interface Drag { set: string; x: number; y: number; slot?: string; zone?: E.PlanZone; tray?: boolean }

/** A536: Gibt es ein Sheet nicht mehr, steht es auch im Entwurf nicht */
const alive = (ws: Workspace, plan: Case['plan']): Case['plan'] => plan?.pads ? { ...plan, pads: plan.pads.flatMap((p) => { const sheets = p.sheets.filter((s) => tabAlive(ws, s)); return sheets.length ? [{ ...p, sheets, active: p.active && sheets.includes(p.active) ? p.active : sheets[0]! }] : []; }) } : plan;
const NEW: readonly NoteViewKind[] = ['block', 'todo', 'kanban'];

export function PlanEdit({ ws, c, dispatch, say, onClose }: { ws: Workspace; c: Case; dispatch: (a: Action) => void; say: (t: string) => void; onClose: () => void }) {
  const all = ws.portalSets ?? []; const setName = (id: string) => all.find((s) => s.id === id)?.name ?? ''; const sheetName = (id: string) => sheetTitle(ws, id) ?? ''; const mine = setsOfCase(ws, c); const ids = mine.map((s) => s.id);
  const root = useRef<HTMLDivElement>(null); const pic = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<E.Draft>(() => E.draftOf(alive(ws, c.plan), ids)); const padOf = (d: E.Draft, k: string) => d.pads?.[k];
  /** Collection oder Pad: Name für Bild und Ansagen */
  const name = (id: string, d: E.Draft = draft) => { const p = padOf(d, id); return p ? sheetName(p.active ?? p.sheets[0]!) : setName(id); };
  const [past, setPast] = useState<Step[]>([]);
  const [sel, setSel] = useState(''); const [drag, setDrag] = useState<Drag | null>(null); const dragged = useRef(false);
  // Hat jemand anders den Case geändert (Haken, „Vom Desk übernehmen“, ein anderes Gerät), beginnt der Entwurf neu
  const key = JSON.stringify([c.plan ?? null, c.sets ?? []]); const wrote = useRef(key);
  useEffect(() => { if (key === wrote.current) return; wrote.current = key; setDraft(E.draftOf(alive(ws, c.plan), ids)); setPast([]); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = E.slotIds(draft); const at0 = order.includes(sel) ? sel : order[0]!; const rects = Tr.rects(draft.tree); const num = (id: string) => order.indexOf(id) + 1;
  const focus = (sel: string) => window.setTimeout(() => root.current?.querySelector<HTMLElement>(sel)?.focus(), 0);
  type Make = { id: string; kind: NoteViewKind; name: string };
  const write = (plan: Case['plan'], sets: string[], make?: Make, drop?: string) => { wrote.current = JSON.stringify([plan ?? null, sets]); dispatch({ type: 'casePlanSet', caseId: c.id, plan, sets, ...(make ? { make } : {}), ...(drop ? { drop } : {}) }); };
  const commit = (next: E.Draft, text: string, add?: string, before = draft, make?: Make) => {
    if (next === before && !add) return; const sets = c.sets ?? [];
    setPast([...past.slice(-29), { draft: before, sets, plan: c.plan, ...(make ? { made: make.id } : {}) }]); setDraft(next);
    write(E.planOf(next), add && !E.isPad(add) && !sets.includes(add) ? [...sets, add] : sets, make); say(text);
  };
  const undo = () => { const l = past[past.length - 1]; if (!l) return; setPast(past.slice(0, -1)); setDraft(l.draft); write(l.plan, l.sets, undefined, l.made); say(T.undone); };
  const put = (set: string, slot: string, zone: E.PlanZone) => { if (!E.canPlace(draft, set, slot, zone)) return; const next = E.place(draft, set, slot, zone); const to = E.slotOf(next, set)!; commit(next, T.put(name(set), E.slotIds(next).indexOf(to) + 1), set); setSel(to); };
  const addSet = (set: string) => { const r = E.addTo(draft, set, at0); if (!r) return say(T.full(E.PLAN_SLOTS)); commit(r.draft, T.put(name(set), E.slotIds(r.draft).indexOf(r.slot) + 1), set); setSel(r.slot); };

  // ---- A536 (P11): Pads. Ein Sheet liegt je Case nur in einem Pad, vergebene stehen nicht zur Wahl
  const pads = E.padsIn(draft); const usedSheets = pads.flatMap(([, p]) => p.sheets); const views = viewsOf(ws).filter((v) => !usedSheets.includes(v.id)); const docs = docsOf(ws).filter((d) => !usedSheets.includes(docSheet(d.id)));
  /** `new:block` legt ein neues Sheet mit dem Namen des Case an, sonst ist es die Kennung eines vorhandenen */
  const sheetOf = (v: string): { sheet: string; label: string; make?: Make } => { const kind = NEW.find((k) => v === `new:${k}`); if (!kind) return { sheet: v, label: sheetName(v) }; const id = newId(); const made = T.newNames[kind](c.name); let label = made; for (let n = 2; viewsOf(ws).some((x) => x.name === label); n++) label = `${made} ${n}`; return { sheet: id, label, make: { id, kind, name: label } }; };
  const newPad = (v: string, slot?: string) => { const s = sheetOf(v); const r = E.addPad(draft, s.sheet, slot); if (!r) return say(pads.length >= E.PLAN_PADS ? T.fullPads(E.PLAN_PADS) : T.full(E.PLAN_SLOTS)); commit(r.draft, T.padPut(s.label, E.slotIds(r.draft).indexOf(r.slot) + 1), undefined, draft, s.make); setSel(r.slot); };
  const moreSheet = (k: string, v: string) => { const s = sheetOf(v); commit(E.addPadSheet(draft, k, s.sheet), T.sheetIn(s.label), undefined, draft, s.make); };
  const float = (k: string) => commit(E.floatOut(draft, k), T.floats(name(k)));
  const sheetChoices = <>
    <option value="">{T.choose}</option>
    <optgroup label={T.newSheet}>{NEW.map((k) => <option key={k} value={`new:${k}`}>{T.newKinds[k]}</option>)}</optgroup>
    {([['notes', views.filter((v) => v.kind === 'block')], ['tasks', views.filter((v) => v.kind !== 'block')]] as const).map(([g, l]) => l.length > 0 && <optgroup key={g} label={T.sheetGroups[g]}>{l.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</optgroup>)}
    {docs.length > 0 && <optgroup label={T.sheetGroups.docs}>{docs.map((d) => <option key={d.id} value={docSheet(d.id)}>{d.name}</option>)}</optgroup>}
  </>;

  // ---- Ziehen mit Maus, Finger oder Stift
  const aim = (x: number, y: number, set: string): Partial<Drag> => {
    const el = document.elementFromPoint(x, y); if (el?.closest('[data-plantray]') && root.current?.contains(el)) return { tray: !!E.slotOf(draft, set) };
    const b = pic.current?.getBoundingClientRect(); if (!b || x < b.left || x > b.right || y < b.top || y > b.bottom) return {};
    const fx = (x - b.left) / b.width, fy = (y - b.top) / b.height; const hit = [...rects].find(([, r]) => fx >= r.x && fx <= r.x + r.w && fy >= r.y && fy <= r.y + r.h); if (!hit) return {};
    const [slot, r] = hit; let zone = E.zoneAt((fx - r.x) / r.w, (fy - r.y) / r.h); if (!E.canPlace(draft, set, slot, zone)) zone = 'center';
    return E.canPlace(draft, set, slot, zone) ? { slot, zone } : {};
  };
  const grab = (set: string) => (e: RPointer<HTMLElement>) => {
    if (e.button !== 0 || !set) return; const sx = e.clientX, sy = e.clientY; const id = e.pointerId; dragged.current = false; let last: Drag | null = null;
    const move = (m: PointerEvent) => { if (m.pointerId !== id) return; if (!last && Math.hypot(m.clientX - sx, m.clientY - sy) < 6) return; m.preventDefault(); dragged.current = true; last = { set, x: m.clientX, y: m.clientY, ...aim(m.clientX, m.clientY, set) }; setDrag(last); };
    const stop = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', stop); window.removeEventListener('keydown', esc, true); setDrag(null); window.setTimeout(() => { dragged.current = false; }, 0); };
    const up = (u: PointerEvent) => { if (u.pointerId !== id) return; const d = last; stop(); if (d?.slot && d.zone) put(set, d.slot, d.zone); else if (d?.tray && E.isPad(set)) float(set); else if (d?.tray) commit(E.takeOut(draft, set), T.out(name(set))); };
    const esc = (k: globalThis.KeyboardEvent) => { if (k.key !== 'Escape' || !last) return; k.preventDefault(); k.stopPropagation(); stop(); };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', stop); window.addEventListener('keydown', esc, true);
  };
  const click = (run: () => void) => () => { if (!dragged.current) run(); };

  // ---- Trennlinien: ziehen oder Pfeiltasten
  const pull = (l: E.Line) => (e: RPointer<HTMLElement>) => {
    if (e.button !== 0) return; e.preventDefault(); e.currentTarget.focus(); const b = pic.current!.getBoundingClientRect(); const s = l.edge === 'right' ? e.clientX : e.clientY; const from = draft; let now = draft; const id = e.pointerId;
    const move = (m: PointerEvent) => { if (m.pointerId !== id) return; now = E.moveLine(from, l, l.edge === 'right' ? (m.clientX - s) / b.width : (m.clientY - s) / b.height); setDraft(now); };
    const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); };
    const up = (u: PointerEvent) => { if (u.pointerId !== id) return; off(); if (now !== from) commit(now, T.resized, undefined, from); }; const cancel = () => { off(); setDraft(from); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  };
  const lineKey = (l: E.Line) => (e: KeyboardEvent) => { const d: Record<string, number> = l.edge === 'right' ? { ArrowLeft: -0.05, ArrowRight: 0.05 } : { ArrowUp: -0.05, ArrowDown: 0.05 }; const v = d[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation(); commit(E.moveLine(draft, l, v), T.resized); };

  const list = (draft.slots[at0] ?? []).filter((s) => name(s)); const padKey = E.isPad(list[0]) ? list[0]! : ''; const pad = padKey ? padOf(draft, padKey) : undefined; const loose = pads.filter(([k]) => !E.slotOf(draft, k)); const n0 = num(at0); const inPlan = E.placed(draft); const rest = mine.filter((s) => !inPlan.includes(s.id)); const more = all.filter((s) => !ids.includes(s.id));
  const empty = E.emptySlots(draft).length; const tpl = E.templateOf(draft); const stage = draft.stage === at0; const others = order.filter((x) => x !== at0);
  const chip = (s: PortalSet) => <button key={s.id} type="button" className="planed__chip" data-set={s.id} title={T.chipHint} aria-label={T.chip(s.name)} onPointerDown={grab(s.id)} onClick={click(() => { addSet(s.id); focus('.planed__slot[aria-pressed=true]'); })}><i className="cases__dot" style={tintOf(s) ? { background: tintOf(s) } : undefined} aria-hidden="true" /> {s.name}</button>;
  const pickable = (l: PortalSet[]) => l.filter((s) => !list.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>);
  return (
    <div ref={root} className={`planed${drag ? ' is-dragging' : ''}`} role="group" aria-label={T.label(c.name)} onKeyDown={(e) => { if (e.key !== 'Escape' || drag) return; e.preventDefault(); e.stopPropagation(); onClose(); }}>
      <p className="planed__say">{T.intro}</p>
      {!all.length && <p className="help__text">{ST.none}</p>}
      <div className="planed__tpls" role="group" aria-label={T.layout}><span className="planed__cap">{T.layout}</span>
        {E.TEMPLATES.map((t) => <button key={t.id} type="button" className="planed__tpl" data-tpl={t.id} aria-pressed={tpl === t.id} title={T.templates[t.id]} aria-label={T.templates[t.id]} onClick={() => { if (tpl !== t.id) commit(E.applyTemplate(draft, t.id, ids), T.chosen(T.templates[t.id])); }}>
          {[...Tr.rects(t.tree)].map(([id, r]) => <i key={id} style={at(r)} aria-hidden="true" />)}</button>)}
      </div>
      <div className={`planed__tray${drag?.tray ? ' is-on' : ''}`} data-plantray="">
        <span className="planed__cap">{T.rest}</span>{rest.length ? rest.map(chip) : <span className="help__text">{T.restNone}</span>}
        {more.length > 0 && <><span className="planed__cap">{T.others}</span>{more.map(chip)}</>}
        {loose.length > 0 && <><span className="planed__cap">{T.loose}</span>{loose.map(([k, p]) => <button key={k} type="button" className="planed__chip is-pad" data-pad={k} title={T.padChipHint} aria-label={T.padChip(name(k))} onPointerDown={grab(k)} onClick={click(() => { addSet(k); focus('.planed__slot[aria-pressed=true]'); })}><Icon name="note" className="icon icon--inline" /> {name(k)}{p.sheets.length > 1 && ` +${p.sheets.length - 1}`}</button>)}</>}
        <label className="planed__newpad"><span className="planed__cap">{T.addPad}</span><select value="" onChange={(e) => { newPad(e.target.value, at0); focus('.planed__slot[aria-pressed=true]'); }}>{sheetChoices}</select></label>
      </div>
      <div className="planed__main">
        <div ref={pic} className="ccard__pic planed__pic">
          {order.map((id) => { const l = (draft.slots[id] ?? []).filter((s) => name(s)); const s = all.find((x) => x.id === l[0]); const tint = tintOf(s); const st = draft.stage === id; const pd = padOf(draft, l[0] ?? ''); return (
            <button key={id} type="button" className={`ccard__slot planed__slot${st ? ' is-stage' : ''}${pd ? ' is-pad' : ''}${l.length ? '' : ' is-free'}`} data-planslot={id} aria-pressed={id === at0} aria-label={pd ? T.pad(num(id), pd.sheets.map(sheetName)) : T.slot(num(id), l.map(setName), st)} style={{ ...at(rects.get(id)!), ...(tint ? { '--cc': tint } : {}) } as CSSProperties}
              onPointerDown={grab(l[0] ?? '')} onClick={click(() => setSel(id))}>
              <span>{pd ? <><Icon name="note" className="icon icon--inline" /> {name(l[0]!)}</> : s ? s.name : T.free}{(pd?.sheets ?? l).length > 1 && <b> +{(pd?.sheets ?? l).length - 1}</b>}</span>
            </button>
          ); })}
          {loose.filter(([, p]) => p.place && !p.docked).map(([k, p]) => <span key={k} className="ccard__pad planed__pad" style={at(p.place!)} aria-hidden="true"><span>{name(k)}</span></span>)}
          {E.lines(draft.tree).map((l) => { const r = rects.get(l.leaf)!; const v = l.edge === 'right'; return (
            <span key={`${l.leaf}-${l.edge}`} role="separator" tabIndex={0} className={`planed__line${v ? '' : ' is-flat'}`} aria-orientation={v ? 'vertical' : 'horizontal'} aria-label={T.line(num(l.leaf), v)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((v ? r.x + r.w : r.y + r.h) * 100)}
              style={v ? { left: pc(l.x), top: pc(l.y), height: pc(l.len) } : { left: pc(l.x), top: pc(l.y), width: pc(l.len) }} onPointerDown={pull(l)} onKeyDown={lineKey(l)} />
          ); })}
          {drag?.slot && drag.zone && <span className="planed__drop" style={at(E.zoneRect(rects.get(drag.slot)!, drag.zone))} aria-hidden="true"><b>{drag.zone !== 'center' ? T.dropNew : E.slotOf(draft, drag.set) === drag.slot ? T.front : draft.slots[drag.slot]?.length ? T.dropSwap(name(draft.slots[drag.slot]![0]!)) : T.dropIn}</b></span>}
        </div>
        <section className="planed__edit" aria-label={T.head(n0, !!pad)}>
          <h4>{T.head(n0, !!pad)}{stage && <span className="sset__tag">{T.stage}</span>}</h4>
          {pad ? <ul className="planed__sets">{pad.sheets.map((s) => (
            <li key={s}><span className="planed__setname">{sheetName(s)}</span>{pad.sheets.length > 1 && s === pad.active && <span className="sset__tag">{T.isFront}</span>}
              {s !== pad.active && <button type="button" className="help__run" aria-label={T.sheetFront(sheetName(s))} onClick={() => { commit(E.frontSheet(draft, padKey, s), T.sheetFrontSaid(sheetName(s))); focus('.planed__add'); }}>{T.front}</button>}
              <button type="button" className="sset__x" title={T.sheetOut(sheetName(s))} aria-label={T.sheetOut(sheetName(s))} onClick={() => { commit(E.dropPadSheet(draft, padKey, s), T.sheetOutSaid(sheetName(s))); setSel(at0); focus('.planed__add'); }}><Icon name="close" size={11} /></button></li>
          ))}</ul> : list.length ? <ul className="planed__sets">{list.map((s, i) => (
            <li key={s}><span className="planed__setname">{name(s)}</span>{list.length > 1 && i === 0 && <span className="sset__tag">{T.isFront}</span>}
              {i > 0 && <button type="button" className="help__run" aria-label={T.frontOf(name(s))} onClick={() => { put(s, at0, 'center'); focus('.planed__add'); }}>{T.front}</button>}
              <button type="button" className="sset__x" title={T.outOf(name(s))} aria-label={T.outOf(name(s))} onClick={() => { commit(E.takeOut(draft, s), T.out(name(s))); setSel(at0); focus('.planed__add'); }}><Icon name="close" size={11} /></button></li>
          ))}</ul> : <p className="help__text">{T.freeSay}</p>}
          {pad && pad.sheets.length < PAD_SHEETS_MAX && <label className="planed__field"><span>{T.moreSheet}</span><select className="planed__add" value="" onChange={(e) => { moreSheet(padKey, e.target.value); focus('.planed__add'); }}>{sheetChoices}</select></label>}
          {!pad && all.length > 0 && list.length < STACK_MAX && <label className="planed__field"><span>{list.length ? T.stack : T.into}</span>
            <select className="planed__add" value="" onChange={(e) => { put(e.target.value, at0, list.length ? 'stack' : 'center'); focus('.planed__add'); }}>
              <option value="">{T.choose}</option>{mine.some((s) => !list.includes(s.id)) && <optgroup label={T.inCase}>{pickable(mine)}</optgroup>}{more.length > 0 && <optgroup label={T.others}>{pickable(more)}</optgroup>}</select></label>}
          {!list.length && <label className="planed__field"><span>{T.intoPad}</span><select className="planed__addpad" value="" onChange={(e) => { newPad(e.target.value, at0); focus('.planed__add'); }}>{sheetChoices}</select></label>}
          {others.length > 0 && <label className="planed__field"><span>{T.swap}</span>
            <select className="planed__swap" value="" onChange={(e) => { commit(E.swapSlots(draft, at0, e.target.value), T.swapped(n0, num(e.target.value))); focus('.planed__swap'); }}>
              <option value="">{T.choose}</option>{others.map((id) => <option key={id} value={id}>{(() => { const p = padOf(draft, draft.slots[id]?.[0] ?? ''); return p ? T.pad(num(id), p.sheets.map(sheetName)) : T.slot(num(id), (draft.slots[id] ?? []).map(setName), draft.stage === id); })()}</option>)}</select></label>}
          <span className="kbar planed__bar" role="group" aria-label={T.head(n0, !!pad)}>
            <button type="button" disabled={!E.splitable(draft, at0, 'row')} onClick={() => { const r = E.split(draft, at0, 'row'); commit(r.draft, T.splitDone); setSel(r.slot); }}>{T.splitRow}</button>
            <button type="button" disabled={!E.splitable(draft, at0, 'col')} onClick={() => { const r = E.split(draft, at0, 'col'); commit(r.draft, T.splitDone); setSel(r.slot); }}>{T.splitCol}</button>
            {pad ? <>
              <button type="button" title={T.floatHint} onClick={() => { float(padKey); focus('.planed__add'); }}>{T.float}</button>
              <button type="button" data-del="" onClick={() => { const less = E.dropPad(draft, padKey); commit(others.length ? E.removeSlot(less, at0) : less, T.padGone(name(padKey))); setSel(''); focus('.planed__slot[aria-pressed=true]'); }}>{T.removePad}</button>
            </> : <>
            <button type="button" aria-pressed={stage} title={T.stageHint} onClick={() => commit(E.setStage(draft, at0), stage ? T.stageOff(n0) : T.stageOn(n0))}>{T.stage}</button>
            <button type="button" data-del="" disabled={!others.length} onClick={() => { commit(E.removeSlot(draft, at0), T.removed(n0)); setSel(''); focus('.planed__slot[aria-pressed=true]'); }}>{T.remove}</button></>}
          </span>
        </section>
      </div>
      <div className="planed__foot">
        <button type="button" className="planed__undo" aria-disabled={!past.length} onClick={undo}><Icon name="undo" className="icon icon--inline" /> {CT.undo}</button>
        <span className="help__text">{[!c.plan?.tree && T.noPlan, empty > 0 && T.emptySay(empty), caseIsOpen(ws, c.id) && T.isOpen].filter(Boolean).join(' ')}</span>
      </div>
      {drag && createPortal(<span className="planed__ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">{name(drag.set)}</span>, root.current?.closest('dialog') ?? document.body) /* ein modaler Dialog liegt über allem am body */}
    </div>
  );
}
