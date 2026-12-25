/**
 * F-51/F-187: Layouts eines Desks im Cockpit (Modus „Layouts“) und der Dialog „Standard-Layout“.
 *
 * Aufbau (V56, Skizze V55): oben „Layouts“ – Karten, darunter in einer Zeile die Aktionen des
 * gewählten Layouts (wechseln, umbenennen, kopieren, löschen). Mit Cases hat ein Layout nichts zu tun (A507). Ein Klick auf eine
 * Karte zeigt das Layout nur an – erst „Wechseln“ baut die Arbeitsfläche um. Darunter „Vorschau für:
 * Gerät · Ausrichtung · Reihen“ mit der Anordnung groß (Slots über der Empfehlung schraffiert) und
 * gleich daneben die Werkzeuge für Slots und den gewählten Slot.
 * Tastatur (NF-03): Pfeile zwischen Karten bzw. Slots, Enter wählt, Esc bricht Tauschen ab.
 */
import { GroupManager } from './PortalGroups';
import { type KeyboardEvent, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { BoardTemplateGroup } from './BoardTemplates';
import { NotesLayoutGroup } from './NotesLayouts';
import { linesKey } from '../workspace/screen';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import * as DL from '../workspace/deskLayouts';
import * as DF from '../workspace/deskLayoutFile';
import { readPart, withPics } from '../workspace/filePics';
import { wrongFile } from '../workspace/fileKind';
import { noticeLater } from '../workspace/flash';
import { focusSoon } from '../workspace/focusSoon';
import { download } from './docSave';
import { SCREEN_CLASSES, allowsTwoLines, screenClass, specOf, type Lines, type Orientation, type ScreenClassId, type ScreenSetup } from '../workspace/screen';
import { setupFor, DEFAULT_MIN } from '../workspace/workspace';
import { arrangeText } from '../workspace/focus';
import { DOCK_BAND, MAP_BAND_PX, arrangeStep, nearestSide, sameTree } from '../workspace/arrange';
import * as T from '../workspace/tree';
import { ARRANGE_TEXT as AT, DESK_LAYOUT_TEXT as LT, DIALOG_TEXT, NOTES_LAYOUT_TEXT } from '../workspace/terms';
import { DialogFoot } from './DialogFoot';
import type { Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { backdropClose } from '../workspace/backdrop';

/** Bedienung der Layouts, die App bereitstellt (Hinweise, Rückgängig, Gerätemerker). */
export interface LayoutOps {
  /** Portale der Vorlage „Gleichmäßig“ auf diesem Bildschirm. */
  evenCount: number;
  onSwitch: (id: string) => void;
  onAdd: (from: 'current' | 'even', name: string) => void;
  onRename: (id: string, name: string) => void;
  onCopy: (id: string) => void;
  onDelete: (id: string) => void;
  /** Name des zuletzt gelöschten Layouts, solange Rückgängig geht. */
  undoName: string | null;
  onUndo: () => void;
  /** F-52: Standard-Layout dieses Geräts (nur gültige Verweise); null = „Gleichmäßig“. */
  standard: { win: string; id: string } | null;
  onStandard: (id: string | null) => void;
  /** F-191: Verweis direkt setzen (Zurücksetzen auf den Stand beim Öffnen, auch Standard eines anderen Desks). */
  onStandardRef: (ref: { win: string; id: string } | null) => void;
  onReset: () => void;
  resetUndoName: string | null;
  onResetUndo: () => void;
}

interface Props {
  ws: Workspace;
  win: string;
  desk: string;
  setup: ScreenSetup;
  ops: LayoutOps;
  dispatch: (a: Action) => void;
  say: (text: string) => void;
  /** V88 (BL): neues Kanban-Board aus einer Vorlage anlegen und zeigen; fehlt = ohne Notizen. */
  onNewBoard?: (tpl: string) => void;
  /** V91 (F-210 Schritt 5): nach Wechsel/Anlegen eines Notizen-Layouts in den Notes & Docs Desk; fehlt = ohne Notizen. */
  onNotesApplied?: () => void;
  /** V191 (F-250, L1/L4): Aufgaben-Layouts – nach Wechseln/Anlegen in den Task Desk. */
  onTasksApplied?: () => void;
}

/** Kleine Anordnung als Kästchen (nur Bild; Zahlen stehen daneben als Text). */
function Mini({ slots, ar }: { slots: DL.LayoutSlot[]; ar: number }) {
  return (
    <span className="lc__mini" style={{ ['--ar' as string]: ar }} aria-hidden="true">
      {slots.map((s) => (
        <span
          key={s.id}
          className={s.over ? 'lc__mini-slot is-over' : 'lc__mini-slot'}
          style={{ left: `calc(${s.rect.x * 100}% + 1px)`, top: `calc(${s.rect.y * 100}% + 1px)`, width: `calc(${s.rect.w * 100}% - 2px)`, height: `calc(${s.rect.h * 100}% - 2px)` }}
        />
      ))}
    </span>
  );
}

/** Gerät in Worten, z. B. „Monitor, quer, 2 Reihen“. */
const deviceText = (s: ScreenSetup) => {
  const spec = specOf(s);
  return `${screenClass(s.cls).label}, ${s.orientation === 'landscape' ? LT.landscape : LT.portrait}${allowsTwoLines(s.cls) ? `, ${LT.lines(spec.lines)}` : ''}`;
};

export function LayoutCockpit({ ws, win, desk, setup: real, ops, dispatch, say, onNewBoard, onNotesApplied, onTasksApplied }: Props) {
  const d = DL.layoutsOf(ws, win);
  /** F-187 Stufe 2: gewählte Einstellung; null = dieses Gerät. */
  const [dev, setDev] = useState<{ cls: ScreenClassId; orientation: Orientation; lines: Lines } | null>(null);
  const setup: ScreenSetup = useMemo(() => (dev ? { ...dev, ...(real.win ? { win: real.win } : {}) } : real), [dev, real]);
  const foreign = !!dev;
  /** Vorschau beim Ziehen einer Kante (erst beim Loslassen wird gespeichert). */
  const [live, setLive] = useState<{ tree: T.Node; key: string } | null>(null);
  const [askAdd, setAskAdd] = useState<'right' | 'bottom' | null>(null);
  const [viewed, setViewed] = useState(d.active);
  const [sel, setSel] = useState<string | null>(null);
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [asking, setAsking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [from, setFrom] = useState<'current' | 'even'>('even');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [stdOpen, setStdOpen] = useState(false);
  const [slotUndo, setSlotUndo] = useState<{ id: string; content: DL.LayoutContent; text: string } | null>(null);
  /** A516: Meldung nach Speichern und Laden, am Ort und mit „Rückgängig“ */
  const [fileNote, setFileNote] = useState<{ text: string; run?: () => void } | null>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!fileNote) return;
    const t = noticeLater(() => setFileNote(null));
    return () => window.clearTimeout(t);
  }, [fileNote]);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const stdBtn = useRef<HTMLButtonElement>(null);
  /** Ziehen einer Slot-Kachel auf eine andere = Platz tauschen (Maus; Tastatur: „Platz tauschen …“). */
  const [drag, setDrag] = useState<{ from: string; over: string | null; zone: T.Zone; map: boolean } | null>(null);
  const dragged = useRef(false);
  const focusLater = (f: () => void) => window.setTimeout(f, 0);

  // Beim Öffnen: Fokus auf die Karte des aktiven Layouts.
  useEffect(() => {
    focusLater(() => cards.current.get(d.active)?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Nach Wechseln, Anlegen oder Löschen: das aktive Layout anzeigen.
  const first = useRef(true);
  useEffect(() => {
    setViewed(d.active);
    if (first.current) first.current = false;
    else focusLater(() => cards.current.get(d.active)?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.active]);
  const shown = d.list.find((l) => l.id === viewed) ?? d.list.find((l) => l.id === d.active)!;
  const views = useMemo(() => new Map(d.list.map((l) => [l.id, DL.layoutView(ws, win, l.id, setup)])), [ws, win, setup, d.list]);
  const v = views.get(shown.id)!;
  const spec = specOf(setup);
  const ar = spec.aspect;
  const isActive = shown.id === d.active;
  const isStd = (id: string) => !!ops.standard && ops.standard.win === win && ops.standard.id === id;
  const over = v.slots.filter((s) => s.over).length;
  const selSlot = v.slots.find((s) => s.id === sel) ?? null;
  const full = d.list.length >= DL.LAYOUT_MAX;
  const taken = (n: string, except?: string) => d.list.some((l) => l.id !== except && l.name === n.trim());
  const std = ops.standard ? DL.layoutView(ws, ops.standard.win, ops.standard.id, setup) : null;
  const stdSlots = std ? std.slots.length : ops.evenCount;
  const liveRects = live ? T.rects(live.tree) : null;
  const rectOf = (s: DL.LayoutSlot) => liveRects?.get(s.id) ?? s.rect;
  const max = DL.slotsMax(setup);

  /** Gerät wählen: Klasse, Ausrichtung, Reihen; gleich wie dieses Gerät = wieder „dieses Gerät“. */
  const pickDevice = (next: { cls: ScreenClassId; orientation: Orientation; lines?: Lines }) => {
    const lines: Lines = next.lines ?? setupFor(ws, next.cls, next.orientation).lines;
    const fixed = { cls: next.cls, orientation: next.orientation, lines: allowsTwoLines(next.cls) ? lines : (1 as Lines) };
    const same = fixed.cls === real.cls && fixed.orientation === real.orientation && fixed.lines === specOf(real).lines;
    setDev(same ? null : fixed);
    setSel(null);
    setSwapFrom(null);
    setAskAdd(null);
    say(LT.deviceSet(deviceText({ ...fixed }), screenClass(fixed.cls).capacity));
  };
  /** Fertigen Baum übernehmen und die neue Lage ansagen. */
  const applyTree = (next: T.Node, leaf: string, title: string, none: string) => {
    if (!v.tree || sameTree(next, v.tree)) return say(none);
    dispatch({ type: 'layoutArrange', win, id: shown.id, setup, op: { kind: 'tree', tree: next } });
    const r = T.rects(next).get(leaf);
    if (r) say(arrangeText(title, r));
  };
  const addSlot = (side: 'right' | 'bottom', confirmed = false) => {
    const n = v.slots.length;
    if (n >= max) return say(LT.maxSlots(max));
    const more = n >= v.recommended;
    if (more && !confirmed) {
      setAskAdd(side);
      focusLater(() => document.getElementById('lc-add-more')?.focus());
      return;
    }
    setAskAdd(null);
    dispatch({ type: 'layoutArrange', win, id: shown.id, setup, op: { kind: 'add', side, even: more } });
    say(more ? LT.addedSlotMore(side) : LT.addedSlot(side));
    focusLater(() => document.getElementById(side === 'right' ? 'lc-add-right' : 'lc-add-bottom')?.focus());
  };
  const evenOut = () => {
    if (!v.tree || sameTree(T.equalize(v.tree), v.tree)) return say(LT.evenAlready);
    dispatch({ type: 'layoutArrange', win, id: shown.id, setup, op: { kind: 'even' } });
    say(LT.evened);
  };
  /** F-153 Maus im Layout-Modus: Kante zwischen zwei Slots ziehen = Größe. */
  const startResize = (e: ReactPointerEvent, leaf: string, title: string, side: 'right' | 'bottom', key: string) => {
    const base = v.tree;
    const mapEl = (e.currentTarget as HTMLElement).parentElement;
    if (!base || !mapEl || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const b = mapEl.getBoundingClientRect();
    const x0 = e.clientX;
    const y0 = e.clientY;
    let last = base;
    const move = (ev: PointerEvent) => {
      last = T.resizeEdges(base, leaf, side === 'right' ? { x: 'right', dx: (ev.clientX - x0) / b.width } : { y: 'bottom', dy: (ev.clientY - y0) / b.height }, DEFAULT_MIN);
      setLive({ tree: last, key });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('gesture');
      document.body.style.cursor = '';
      setLive(null);
      if (last !== base) applyTree(last, leaf, title, '');
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    document.body.classList.add('gesture');
    document.body.style.cursor = side === 'right' ? 'col-resize' : 'row-resize';
    setLive({ tree: base, key });
  };

  const show = (id: string) => {
    setViewed(id);
    setSel(null);
    setSwapFrom(null);
    setEditing(false);
    setAsking(false);
    setError('');
  };
  // A516 (F-51): als Datei speichern und laden, wie Notizen-Layouts und Board-Vorlagen
  const saveFile = async () => {
    const f = DF.deskLayoutToFile(ws, win, shown.id);
    if (!f) return setError(LT.noPortals);
    const full = await withPics(f);
    const file = DF.deskLayoutFileName(shown.name);
    download(new Blob([JSON.stringify(full.file, null, 2)], { type: 'application/json' }), file);
    const text = LT.fileSaved(shown.name, file, full.missing);
    setError('');
    setFileNote({ text });
    say(text);
  };
  const loadFile = async (chosen: File) => {
    const { text: raw, missing } = await readPart(chosen);
    const read = DF.readDeskLayoutFile(raw);
    if (!read.ok) return setError((read.error === 'format' && wrongFile(raw)) || LT.fileError[read.error]);
    const r = DF.loadDeskLayout(ws, win, read.file);
    if (!r) return setError(LT.full(DL.LAYOUT_MAX));
    dispatch({ type: 'replace', ws: r.ws });
    const text = LT.loaded(r.name, missing);
    const before = shown.id;
    show(r.undo.id);
    say(text);
    setFileNote({
      text,
      run: () => {
        dispatch({ type: 'layoutUnload', undo: r.undo });
        show(before);
        setFileNote({ text: LT.unloaded });
        say(LT.unloaded);
        focusSoon(() => cards.current.get(before));
      },
    });
    focusSoon(() => cards.current.get(r.undo.id));
  };
  const onCardKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = d.list[(i + step + d.list.length) % d.list.length];
    cards.current.get(next.id)?.focus();
  };
  const onTileKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'Escape' && swapFrom) {
      e.preventDefault();
      e.stopPropagation();
      setSwapFrom(null);
      say(LT.swapCancel);
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.startsWith('Arrow')) {
      // F-187 Stufe 2: Alt+Pfeil einsetzen, Alt+Umschalt+Pfeil Größe – wie im Radar (F-153).
      e.preventDefault();
      e.stopPropagation();
      const s = v.slots[i];
      if (!s || !v.tree) return;
      const { next, none } = arrangeStep(v.tree, s.id, e.key, e.shiftKey, DEFAULT_MIN, s.title);
      applyTree(next, s.id, s.title, none);
      focusLater(() => tiles.current.get(s.id)?.focus());
      return;
    }
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step || v.slots.length === 0) return;
    e.preventDefault();
    const next = v.slots[(i + step + v.slots.length) % v.slots.length];
    tiles.current.get(next.id)?.focus();
  };
  const startDrag = (e: ReactPointerEvent, from: string) => {
    if (e.button !== 0 || swapFrom) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let started = false;
    let over: string | null = null;
    let zone: T.Zone = 'center';
    let onMap = false;
    dragged.current = false;
    const move = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      started = true;
      dragged.current = true;
      const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const tile = el?.closest<HTMLElement>('.lc__tile');
      const mapEl = el?.closest<HTMLElement>('.lc__map');
      const id = tile?.dataset.id ?? null;
      over = id && id !== from ? id : null;
      zone = 'center';
      onMap = false;
      // Rand der ganzen Karte = an den Rand der Fläche; Rand einer anderen Kachel = dort einsetzen.
      const edge = mapEl ? nearestSide(ev.clientX, ev.clientY, mapEl.getBoundingClientRect()) : null;
      if (edge && edge[1] < MAP_BAND_PX) {
        onMap = true;
        over = null;
        zone = edge[0];
      } else if (over && tile) {
        const near = nearestSide(ev.clientX, ev.clientY, tile.getBoundingClientRect(), true);
        if (near[1] < DOCK_BAND) zone = near[0];
      }
      setDrag({ from, over, zone, map: onMap });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setDrag(null);
      const a = v.slots.find((s) => s.id === from);
      if (started && (onMap || (over && zone !== 'center')) && v.tree && a) {
        applyTree(T.drop(v.tree, from, onMap ? T.AREA : over!, zone), from, a.title, AT.already(a.title));
        setSel(from);
        return;
      }
      if (!started) return;
      // V305 (Andock-Anzeige überall): losgelassen ohne Ziel – Ansage statt Stille
      if (!over) return say(AT.noDrop);
      const b = v.slots.find((s) => s.id === over);
      dispatch({ type: 'layoutSlotSwap', win, id: shown.id, setup, a: from, b: over });
      setSel(from);
      say(LT.swapped(a?.title ?? '', b?.title ?? ''));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const pickTile = (id: string) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (swapFrom && swapFrom !== id) {
      const a = v.slots.find((s) => s.id === swapFrom);
      const b = v.slots.find((s) => s.id === id);
      dispatch({ type: 'layoutSlotSwap', win, id: shown.id, setup, a: swapFrom, b: id });
      setSwapFrom(null);
      say(LT.swapped(a?.title ?? '', b?.title ?? ''));
      setSel(swapFrom);
      focusLater(() => tiles.current.get(swapFrom)?.focus());
      return;
    }
    setSwapFrom(null);
    setSel(id);
  };
  const closeSel = () => {
    if (!selSlot) return;
    const before = DL.contentOf(ws, win, shown.id);
    if (!before || !DL.closeLayoutSlot(ws, win, shown.id, setup, selSlot.id)) return say(v.slots.length < 2 ? LT.slotLast : LT.slotNoRoom);
    dispatch({ type: 'layoutSlotClose', win, id: shown.id, setup, area: selSlot.id });
    const text = LT.slotClosed(selSlot.title, selSlot.count);
    setSlotUndo({ id: shown.id, content: before, text });
    say(text);
    setSel(null);
    focusLater(() => document.getElementById('lc-slot-undo')?.focus());
  };

  /** Name des gezeigten Layouts mit Kennzeichen – steht vor den Layout-Aktionen. */
  const nameLine = (
    <span id="lc-name" className="lc__name">
      {shown.name}
      {isActive ? <span className="layouts__badge"> · {LT.active}</span> : <span className="lc__muted"> · {LT.notActive}</span>}
      {isStd(shown.id) && <span className="layouts__badge"> · {LT.standardBadge}</span>}
      <span aria-hidden="true">:</span>
    </span>
  );

  return (
    <div className="lc">
      {/* V56: oben alles zum Layout – Karten, darunter die Aktionen des gewählten Layouts */}
      <section className="lc__group lc__layouts" aria-labelledby="lc-layouts-h">
        <header className="lc__head lc__band">
          <Icon name="layouts" size={15} className="icon icon--inline" />
          <h3 id="lc-layouts-h" className="lc__head-title">
            {LT.layoutsHead}
          </h3>
          <span className="lc__head-tools">
            <button type="button" ref={stdBtn} className="help__run lc__std" onClick={() => setStdOpen(true)} title={`${LT.standardTerm} – ${LT.stdSlots(stdSlots)}`}>
              <Icon name="star" size={13} className="icon icon--inline" /> {LT.standardMenu}
            </button>
            <button type="button" id="lc-load" className="help__run" disabled={full} title={full ? LT.full(DL.LAYOUT_MAX) : LT.loadHint} onClick={() => fileIn.current?.click()}>
              <Icon name="import" size={13} className="icon icon--inline" /> {LT.load}
            </button>
            <input
              ref={fileIn}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void loadFile(f);
              }}
            />
          </span>
        </header>

        <ul className="lc__cards" aria-label={LT.title(desk)}>
          {d.list.map((l, i) => {
            const lv = views.get(l.id)!;
            const on = l.id === shown.id;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) cards.current.set(l.id, el);
                    else cards.current.delete(l.id);
                  }}
                  className={`lc__card${on ? ' is-sel' : ''}${l.id === d.active ? ' is-active' : ''}`}
                  aria-pressed={on}
                  aria-label={`${l.name}${l.id === d.active ? `, ${LT.active}` : ''}${isStd(l.id) ? `, ${LT.standardBadge}` : ''}, ${LT.counts(lv.slots.length, lv.portals)}`}
                  onClick={() => show(l.id)}
                  onKeyDown={(e) => onCardKey(e, i)}
                >
                  <Mini slots={lv.slots} ar={ar} />
                  <span className="lc__card-name">{l.name}</span>
                  <span className="lc__card-meta">
                    {l.id === d.active && <b>{LT.active}</b>}
                    {isStd(l.id) && <b>{LT.standardBadge}</b>}
                    {LT.counts(lv.slots.length, lv.portals)}
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" id="lc-add" className="lc__card lc__card--add" aria-expanded={adding} disabled={full} title={full ? LT.full(DL.LAYOUT_MAX) : undefined} onClick={() => setAdding(!adding)}>
              <Icon name="plus" size={14} className="icon icon--inline" /> {LT.add}
            </button>
          </li>
        </ul>

        {adding && (
          <form
            className="layouts__new lc__new"
            aria-label={LT.add}
            title={DIALOG_TEXT.createHint}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return;
              e.preventDefault();
              e.stopPropagation();
              setAdding(false);
              focusLater(() => document.getElementById('lc-add')?.focus());
            }}
            onSubmit={(e) => {
              e.preventDefault();
              if (full) return setError(LT.full(DL.LAYOUT_MAX));
              if (name.trim() && taken(name)) return setError(LT.nameTaken);
              ops.onAdd(from, name);
              setAdding(false);
              setName('');
            }}
          >
            <label className="layouts__label">
              {LT.name}
              <input autoFocus value={name} maxLength={40} placeholder={`${LT.defaultName} ${d.list.length + 1}`} onChange={(e) => { setName(e.target.value); setError(''); }} />
            </label>
            <fieldset className="layouts__from">
              <legend>{LT.addFrom}</legend>
              <label>
                <input type="radio" name="lc-from" checked={from === 'even'} onChange={() => setFrom('even')} /> {LT.even}
                <span className="help__text"> – {LT.evenHint(ops.evenCount)}</span>
              </label>
              <label>
                <input type="radio" name="lc-from" checked={from === 'current'} onChange={() => setFrom('current')} /> {LT.current}
              </label>
            </fieldset>
            {/* F-191 (a): wie überall – links Abbrechen, rechts Anlegen; Enter legt an, Esc bricht ab */}
            <div className="layouts__tools">
              <button type="button" className="help__run" onClick={() => { setAdding(false); focusLater(() => document.getElementById('lc-add')?.focus()); }}>
                {LT.cancel}
              </button>
              <button type="submit" className="help__run lc__primary">
                <Icon name="plus" size={13} className="icon icon--inline" /> {LT.create}
              </button>
            </div>
          </form>
        )}

        {/* Aktionen des gewählten Layouts direkt unter den Karten */}
        <div className="lc__actions" role="group" aria-labelledby="lc-name">
          {editing ? (
            <form
              className="help__row lc__rename"
              onSubmit={(e) => {
                e.preventDefault();
                if (taken(draft, shown.id)) return setError(LT.nameTaken);
                if (draft.trim()) ops.onRename(shown.id, draft);
                setEditing(false);
                setError('');
                focusLater(() => document.getElementById('lc-rename')?.focus());
              }}
            >
              <label className="layouts__label">
                <span id="lc-name">{LT.name}</span>
                <input autoFocus value={draft} maxLength={40} aria-invalid={!!error} title={DIALOG_TEXT.renameHint} onChange={(e) => { setDraft(e.target.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); setEditing(false); } }} />
              </label>
              {/* F-191 (a): statt „OK“ klar beschriftet, dazu Abbrechen */}
              <button type="button" className="help__run" onClick={() => { setEditing(false); setError(''); focusLater(() => document.getElementById('lc-rename')?.focus()); }}>{DIALOG_TEXT.cancel}</button>
              <button type="submit" className="help__run lc__primary">{DIALOG_TEXT.apply}</button>
            </form>
          ) : asking ? (
            <div className="layouts__ask" role="group" aria-labelledby="lc-ask">
              {nameLine}
              <span id="lc-ask">{LT.askRemove(shown.name, v.portals)}</span>
              <button type="button" className="help__run" autoFocus onClick={() => { setAsking(false); ops.onDelete(shown.id); focusLater(() => document.getElementById('lc-undo')?.focus()); }}>
                {LT.remove}
              </button>
              <button type="button" className="help__run" onClick={() => { setAsking(false); focusLater(() => document.getElementById('lc-del')?.focus()); }}>
                {LT.cancel}
              </button>
            </div>
          ) : (
            <>
              {nameLine}
              {!isActive && (
                <button type="button" className="help__run lc__switch lc__primary" onClick={() => ops.onSwitch(shown.id)}>
                  <Icon name="layouts" size={13} className="icon icon--inline" /> {LT.switchTo}
                </button>
              )}
              <button type="button" id="lc-rename" className="help__run" onClick={() => { setEditing(true); setDraft(shown.name); setError(''); }}>
                <Icon name="rename" size={13} className="icon icon--inline" /> {LT.rename}
              </button>
              <button type="button" className="help__run" aria-disabled={full} title={full ? LT.full(DL.LAYOUT_MAX) : undefined} onClick={() => (full ? setError(LT.full(DL.LAYOUT_MAX)) : ops.onCopy(shown.id))}>
                <Icon name="copy" size={13} className="icon icon--inline" /> {LT.copy}
              </button>
              <button type="button" id="lc-del" className="help__run" aria-disabled={d.list.length < 2} title={d.list.length < 2 ? LT.last : undefined} onClick={() => (d.list.length < 2 ? setError(LT.last) : setAsking(true))}>
                <Icon name="remove" size={13} className="icon icon--inline" /> {LT.remove}
              </button>
              <button type="button" id="lc-file" className="help__run" title={LT.saveFileHint} onClick={() => void saveFile()}>
                <Icon name="download" size={13} className="icon icon--inline" /> {LT.saveFile}
              </button>
            </>
          )}
        </div>
        {ops.undoName && (
          <p className="layouts__undo" role="status">
            {LT.removed(ops.undoName)}{' '}
            <button type="button" id="lc-undo" className="help__run" onClick={ops.onUndo}>
              {LT.undo}
            </button>
          </p>
        )}
        {fileNote && (
          <p className="layouts__undo" role="status">
            {fileNote.text}
            {fileNote.run && (
              <>
                {' '}
                <button type="button" id="lc-file-undo" className="help__run" onClick={fileNote.run}>
                  {LT.undo}
                </button>
              </>
            )}
          </p>
        )}
        {error && (
          <p className="layouts__error" role="alert">
            {error}
          </p>
        )}
        {/* V209 (F-64 G3): Portal-Gruppen dieses Desks – nur im Source Desk mit Portalen sinnvoll */}
        <GroupManager ws={ws} win={win} dispatch={dispatch} say={say} />
      </section>

      {/* V56: darunter die Vorschau – Gerät steht direkt darüber, Slot-Aktionen gleich daneben */}
      <section className="lc__group lc__preview" aria-labelledby="lc-prev-h">
        <header className="lc__head lc__prevhead" title={LT.deviceTerm}>
          <h3 id="lc-prev-h" className="lc__head-title">
            {LT.previewHead}
          </h3>
          {/* F-187 Stufe 2: Gerät wählbar – Anordnung festlegen, ohne das Gerät zu haben */}
          <span className="lc__device" role="group" aria-label={LT.deviceTerm}>
            {/* V84 (F-216, U6): Gerät · Ausrichtung · Reihen als Umschalt-Räder (Anschlag – die Geräte stehen der Größe nach) */}
            <ModeWheel
              className="lc__wheel"
              label={LT.deviceLabel}
              wrap={false}
              value={setup.cls}
              onChange={(id) => pickDevice({ cls: id as ScreenClassId, orientation: setup.orientation })}
              options={SCREEN_CLASSES.map((c) => ({ id: c.id, name: c.id === real.cls ? `${c.label} · ${LT.device}` : c.label }))}
            />
            <span aria-hidden="true">·</span>
            <ModeWheel
              className="lc__wheel"
              label={LT.orientLabel}
              value={setup.orientation}
              onChange={(id) => pickDevice({ cls: setup.cls, orientation: id as Orientation })}
              options={[
                { id: 'landscape', name: LT.landscape },
                { id: 'portrait', name: LT.portrait },
              ]}
            />
            {allowsTwoLines(setup.cls) && (
              <>
                <span aria-hidden="true">·</span>
                <ModeWheel
                  className="lc__wheel"
                  label={LT.linesLabel}
                  value={String(spec.lines)}
                  onChange={(id) => pickDevice({ cls: setup.cls, orientation: setup.orientation, lines: Number(id) as Lines })}
                  options={[
                    { id: '1', name: LT.lines(1), hint: LT.linesTerm },
                    { id: '2', name: LT.lines(2), hint: LT.linesTerm },
                  ]}
                />
              </>
            )}
            {foreign && (
              <button type="button" className="help__run" onClick={() => pickDevice({ cls: real.cls, orientation: real.orientation, lines: specOf(real).lines })}>
                {LT.thisDevice}
              </button>
            )}
          </span>
          <span className="lc__facts">
            {LT.counts(v.slots.length, v.portals)} ·{' '}
            <span className={over ? 'is-over' : undefined} title={LT.moreTerm}>
              {over ? LT.overCount(over) : LT.withinRec(v.recommended)}
            </span>
          </span>
        </header>

        <div className="lc__body">
          <div className="lc__view" role="group" aria-label={`${shown.name}: ${LT.arrangement}`}>
            <div
              className={`lc__map radar__map${ar < 1 ? ' is-tall' : ''}${foreign ? ' is-foreign' : ''}${drag?.map ? ` is-dock is-dock-${drag.zone}` : ''}`}
              data-droplabel={AT.dockEdge}
              style={{ ['--ar' as string]: ar }}
            >
              {v.slots.map((s, i) => {
                const r = rectOf(s);
                const docking = drag?.over === s.id && drag.zone !== 'center';
                const cls = ['radar__tile', 'lc__tile', s.id === sel && 'is-sel', s.over && 'is-over', swapFrom === s.id && 'is-from', swapFrom && swapFrom !== s.id && 'is-target', drag?.from === s.id && 'is-from', drag?.over === s.id && !docking && 'is-drop', docking && `is-dock is-dock-${drag!.zone}`].filter(Boolean).join(' ');
                return (
                  <button
                    key={s.id}
                    type="button"
                    ref={(el) => {
                      if (el) tiles.current.set(s.id, el);
                      else tiles.current.delete(s.id);
                    }}
                    className={cls}
                    style={{ left: `calc(${r.x * 100}% + 2px)`, top: `calc(${r.y * 100}% + 2px)`, width: `calc(${r.w * 100}% - 4px)`, height: `calc(${r.h * 100}% - 4px)` }}
                    tabIndex={s.id === (sel ?? v.slots[0]?.id) ? 0 : -1}
                    aria-pressed={s.id === sel}
                    aria-label={`${s.title}, ${LT.portalsOf(s.count)}${s.over ? `, ${LT.overMark}` : ''}${swapFrom && swapFrom !== s.id ? `, ${LT.swapHere}` : ''}`}
                    onFocus={() => !swapFrom && setSel(s.id)}
                    data-id={s.id}
                    title={LT.dragTitle}
                    onPointerDown={(e) => startDrag(e, s.id)}
                    onClick={() => pickTile(s.id)}
                    onKeyDown={(e) => onTileKey(e, i)}
                  >
                    <span className="radar__title">{s.title}</span>
                    <span className="lc__tile-meta">{LT.portalsOf(s.count)}</span>
                    {s.over && <span className="lc__over">{LT.overMark}</span>}
                    {drag?.over === s.id && (
                      <span className="radar__droplabel" aria-hidden="true">
                        {docking ? AT.dockHere : LT.dropHere}
                      </span>
                    )}
                  </button>
                );
              })}
              {/* F-187 Stufe 2: Griffe an den Kanten zwischen Slots (Tastatur: Alt+Umschalt+Pfeil) */}
              {v.tree &&
                !drag &&
                !swapFrom &&
                v.slots.flatMap((s) => {
                  const r = rectOf(s);
                  return (['right', 'bottom'] as const)
                    .filter((side) => T.canResize(v.tree, s.id, side))
                    .map((side) => {
                      const key = `${s.id}/${side}`;
                      if (live && live.key !== key) return null;
                      const style =
                        side === 'right'
                          ? { left: `calc(${(r.x + r.w) * 100}% - 4px)`, top: `${r.y * 100}%`, height: `${r.h * 100}%` }
                          : { top: `calc(${(r.y + r.h) * 100}% - 4px)`, left: `${r.x * 100}%`, width: `${r.w * 100}%` };
                      return (
                        <div
                          key={key}
                          className={`radar__edge radar__edge--${side === 'right' ? 'v' : 'h'}${live?.key === key ? ' is-on' : ''}`}
                          style={style}
                          aria-hidden="true"
                          title={AT.edgeTitle}
                          onPointerDown={(e) => startResize(e, s.id, s.title, side, key)}
                        />
                      );
                    });
                })}
            </div>
            <p className="lc__keys">{LT.keysHint}</p>
            {swapFrom && (
              <p className="lc__hint" role="status">
                {LT.swapPick(v.slots.find((s) => s.id === swapFrom)?.title ?? '')}{' '}
                <button type="button" className="help__run" onClick={() => { setSwapFrom(null); focusLater(() => tiles.current.get(swapFrom)?.focus()); }}>
                  {LT.cancel}
                </button>
              </p>
            )}
          </div>

          <div className="lc__side">
            <h4 className="lc__sub" id="lc-slots-h">{LT.slotsHead}</h4>
            <div className="layouts__tools" role="group" aria-labelledby="lc-slots-h">
              <button type="button" id="lc-add-right" className="help__run" aria-disabled={v.slots.length >= max} title={v.slots.length >= max ? LT.maxSlots(max) : undefined} onClick={() => addSlot('right')}>
                <Icon name="plus" size={13} className="icon icon--inline" /> {LT.addRight}
              </button>
              <button type="button" id="lc-add-bottom" className="help__run" aria-disabled={v.slots.length >= max} title={v.slots.length >= max ? LT.maxSlots(max) : undefined} onClick={() => addSlot('bottom')}>
                <Icon name="plus" size={13} className="icon icon--inline" /> {LT.addBottom}
              </button>
              <button type="button" className="help__run" onClick={evenOut}>
                <Icon name="distribute" size={13} className="icon icon--inline" /> {LT.evenOut}
              </button>
            </div>
            {askAdd && (
              <div className="layouts__ask" role="alertdialog" aria-labelledby="lc-ask-more">
                <span id="lc-ask-more">{LT.askMore(v.slots.length, v.recommended, max)}</span>
                <button type="button" id="lc-add-more" className="help__run" onClick={() => addSlot(askAdd, true)}>
                  {LT.more}
                </button>
                <button type="button" className="help__run" onClick={() => { const side = askAdd; setAskAdd(null); focusLater(() => document.getElementById(side === 'right' ? 'lc-add-right' : 'lc-add-bottom')?.focus()); }}>
                  {LT.cancel}
                </button>
              </div>
            )}

            <h4 className="lc__sub" id="lc-sel-h">
              {LT.selHead}: <span className="lc__sel-name">{selSlot ? selSlot.title : LT.selNone}</span>
            </h4>
            <div className="layouts__tools" role="group" aria-labelledby="lc-sel-h">
              <button type="button" className="help__run" aria-disabled={!selSlot || v.slots.length < 2} onClick={() => {
                if (!selSlot || v.slots.length < 2) return say(LT.slotNone);
                setSwapFrom(selSlot.id);
                say(LT.swapPick(selSlot.title));
                const other = v.slots.find((s) => s.id !== selSlot.id);
                focusLater(() => other && tiles.current.get(other.id)?.focus());
              }}>
                <Icon name="swap" size={13} className="icon icon--inline" /> {LT.swap}
              </button>
              <button type="button" className="help__run" aria-disabled={!selSlot} onClick={() => (selSlot ? closeSel() : say(LT.slotNone))}>
                <Icon name="close" size={13} className="icon icon--inline" /> {LT.slotClose}
              </button>
            </div>
            {!selSlot && <p className="lc__keys">{LT.selLocked}</p>}
            {slotUndo && (
              <p className="layouts__undo" role="status">
                {slotUndo.text}{' '}
                <button type="button" id="lc-slot-undo" className="help__run" onClick={() => { dispatch({ type: 'layoutContent', win, id: slotUndo.id, content: slotUndo.content }); say(LT.slotUndone); setSlotUndo(null); focusLater(() => (tiles.current.values().next().value as HTMLButtonElement | undefined)?.focus()); }}>
                  {LT.undo}
                </button>
              </p>
            )}
          </div>
        </div>
      </section>
      {/* V91 (F-210 Schritt 5, Z3): Notizen-Layouts zwischen Desk-Layouts und Board-Vorlagen – Anordnung für die oben gewählte Einstellung */}
      {onNotesApplied && (
        <NotesLayoutGroup
          ws={ws}
          win={win}
          screenKey={linesKey(setup.cls, setup.orientation)}
          screenName={`${screenClass(setup.cls).label}, ${setup.orientation === 'landscape' ? LT.landscape : LT.portrait}${foreign ? '' : ` (${NOTES_LAYOUT_TEXT.thisScreen})`}`}
          dispatch={dispatch}
          say={say}
          onApplied={onNotesApplied}
        />
      )}
      {/* V191 (F-250, L1/L4): Aufgaben-Layouts des Task Desks gleich darunter – dieselben Werkzeuge an denselben Stellen */}
      {onTasksApplied && (
        <NotesLayoutGroup
          realm="tasks"
          ws={ws}
          win={win}
          screenKey={linesKey(setup.cls, setup.orientation)}
          screenName={`${screenClass(setup.cls).label}, ${setup.orientation === 'landscape' ? LT.landscape : LT.portrait}${foreign ? '' : ` (${NOTES_LAYOUT_TEXT.thisScreen})`}`}
          dispatch={dispatch}
          say={say}
          onApplied={onTasksApplied}
        />
      )}
      {/* V88 (BL1): Board-Vorlagen als eigene Gruppe unter den Desk-Layouts – dieselben Werkzeuge an denselben Stellen */}
      <BoardTemplateGroup ws={ws} win={win} dispatch={dispatch} say={say} onNewBoard={onNewBoard} />
      {stdOpen && (
        <StandardLayout
          ws={ws}
          win={win}
          desk={desk}
          setup={real}
          ops={ops}
          say={say}
          onClose={() => {
            setStdOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * F-187: Dialog „Standard-Layout“ – getrennt vom Wechseln. Wählt, womit auf diesem Gerät neue Desks
 * starten, und setzt das aktive Layout auf den Standard zurück (mit Rückfrage und Rückgängig).
 */
export function StandardLayout({ ws, win, desk, setup, ops, say, onClose }: { ws: Workspace; win: string; desk: string; setup: ScreenSetup; ops: LayoutOps; say: (text: string) => void; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const d = DL.layoutsOf(ws, win);
  const [askReset, setAskReset] = useState(false);
  const std = ops.standard;
  // F-191: Stand beim Öffnen; „Auf Standard zurücksetzen“ hier im Dialog zählt mit, solange Rückgängig geht
  const [start] = useState(std);
  const [didReset, setDidReset] = useState(false);
  const resetHere = didReset && !!ops.resetUndoName;
  const changed = JSON.stringify(start) !== JSON.stringify(std) || resetHere;
  const stdName = std ? (DL.layoutsOf(ws, std.win).list.find((l) => l.id === std.id)?.name ?? LT.even) : LT.even;
  const stdDesk = std && std.win !== win ? (std.win ? (ws.windows.find((w) => w.id === std.win)?.name ?? '') : 'Main Desk') : '';
  const activeName = DL.activeLayout(ws, win).name;
  const choice = std && std.win === win ? std.id : std ? 'other' : 'even';
  /** Knopf, der den Dialog geöffnet hat – schon beim ersten Zeichnen gemerkt (Effekte laufen im Test doppelt). */
  const [back] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const el = dlg.current;
    if (!el) return;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('input:checked')?.focus();
    // Fokus zurück auf den Knopf, der den Dialog geöffnet hat (NF-03).
    return () => {
      window.setTimeout(() => back?.isConnected && back.focus(), 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <dialog
      ref={dlg}
      className="help layouts"
      aria-labelledby="std-title"
      aria-describedby="std-intro"
      onClose={onClose}
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        if (askReset) return setAskReset(false);
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={DIALOG_TEXT.closeEsc} aria-label={DIALOG_TEXT.closeOf(LT.standardTitle)}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="std-title">
          <Icon name="star" size={16} className="icon icon--inline" /> {LT.standardTitle}
        </h2>
      </header>
      <p className="help__intro" id="std-intro">
        {LT.standardTerm}.
      </p>
      <div className="help__body">
        <p className="help__text" id="std-is">
          {LT.standardIs(stdName, stdDesk)}
        </p>
        <fieldset className="layouts__from">
          <legend>{LT.standardPick(desk)}</legend>
          <label>
            <input type="radio" name="std-pick" checked={choice === 'even'} onChange={() => ops.onStandard(null)} /> {LT.even}
            <span className="help__text"> – {LT.evenHint(ops.evenCount)}</span>
          </label>
          {d.list.map((l) => (
            <label key={l.id}>
              <input type="radio" name="std-pick" checked={choice === l.id} onChange={() => ops.onStandard(l.id)} /> {l.name}
              <span className="help__text"> – {((v) => LT.counts(v.slots.length, v.portals))(DL.layoutView(ws, win, l.id, setup))}</span>
            </label>
          ))}
          {choice === 'other' && (
            <label>
              <input type="radio" name="std-pick" checked readOnly /> {stdName} ({stdDesk})
            </label>
          )}
        </fieldset>
        <div className="layouts__std lc__reset">
          <p className="help__text">{LT.resetHint(activeName)}</p>
          {askReset ? (
            <div className="layouts__ask" role="group" aria-labelledby="std-ask">
              <span id="std-ask">{LT.askReset(activeName, stdName)}</span>
              <button type="button" className="help__run" onClick={() => { setAskReset(false); ops.onReset(); setDidReset(true); window.setTimeout(() => document.getElementById('std-reset-undo')?.focus(), 0); }}>
                {LT.reset}
              </button>
              <button type="button" className="help__run" autoFocus onClick={() => { setAskReset(false); window.setTimeout(() => document.getElementById('std-reset')?.focus(), 0); }}>
                {LT.cancel}
              </button>
            </div>
          ) : (
            <button type="button" id="std-reset" className="help__run" aria-describedby="std-is" onClick={() => setAskReset(true)}>
              <Icon name="restore" size={13} className="icon icon--inline" /> {LT.reset}
            </button>
          )}
          {ops.resetUndoName && (
            <p className="layouts__undo" role="status">
              {LT.resetDone(ops.resetUndoName, stdName)}{' '}
              <button type="button" id="std-reset-undo" className="help__run" onClick={() => { ops.onResetUndo(); setDidReset(false); window.setTimeout(() => document.getElementById('std-reset')?.focus(), 0); }}>
                {LT.undo}
              </button>
            </p>
          )}
        </div>
      </div>
      <DialogFoot
        changed={changed}
        onReset={() => {
          if (resetHere) ops.onResetUndo();
          setDidReset(false);
          setAskReset(false);
          ops.onStandardRef(start);
          say(DIALOG_TEXT.resetDone);
          dlg.current?.querySelector<HTMLButtonElement>('.dialog-foot__done')?.focus();
        }}
        onDone={onClose}
      />
    </dialog>
  );
}
