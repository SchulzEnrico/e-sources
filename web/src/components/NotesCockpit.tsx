import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { Pad, Workspace } from '../workspace/types';
import type { RadarWindow } from '../workspace/focus';
import { placeText } from '../workspace/focus';
import { DOCK_TAB_W, dockOf, dockedOn, padTitle, padUndoOf, sheetTitle, padsOn, placeOf as floatOf, sheetUndoOf } from '../workspace/pads';
import { loadModes, modeOf } from '../workspace/deskMode';
import { noteTreeOf, syncNoteTree } from '../workspace/noteTree';
import { rects as treeRects } from '../workspace/tree';
import type { PadDropUndo } from '../workspace/padDrag';
import { focusSoon } from '../workspace/focusSoon';
import * as Plan from '../workspace/sitePlan';
import type { PadPlace } from '../workspace/types';
import { idsIn, viewById } from '../workspace/notes';
import { windowName } from '../workspace/windows';
import { noticeLater } from '../workspace/flash';
import { PAD_FILE_TEXT as PF, INBOX_TEXT, DIALOG_TEXT, NOTES_COCKPIT_TEXT as NC, NOTES_TREE_TEXT, PAD_TEXT, RADAR_TEXT } from '../workspace/terms';
import * as In from '../workspace/inbox';
import { readPart, withPics } from '../workspace/filePics';
import { padFileName, padToFile } from '../workspace/padFile';
import { download } from './docSave';
import type { Action } from '../workspace/useWorkspace';
import { StarMark } from './StarMark';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { DocsList } from './NoteDocs';
import { NOTE_DOCS_TEXT as NDT } from '../workspace/terms';
import * as Sh from '../workspace/sheets';
import { padWith } from '../workspace/pads';
import { padOpenResult } from '../workspace/useWorkspace';
import { tiledPlace, newId } from '../workspace/workspace';
import { COL_STATE_ICON, focusColLater } from './KanbanSheet';
import { OpacitySlider, PAD_STEP, PAD_STEP_HOLD } from './Pad';
import { tagHex } from '../workspace/tags';
import { FIXED_TEXT } from '../workspace/terms';

/**
 * F-206 Schritt 5 (V85, N8–N10): Cockpit-Ansicht „Notizen“ – weitestgehend wie „Portale“ (NF-08).
 * Links je Desk ein Radar: Slots blass als Lage, Pads als Rahmen an ihrem Platz, das Dock als Streifen
 * am rechten Rand. Rechts die Liste: Pad → Sheets mit denselben Werkzeugen an denselben Stellen wie
 * bei den Portalen (Verschieben, Holen, Umbenennen, Schließen mit Rückgängig), dazu nur für Pads
 * Ins Dock / Aus dem Dock lösen und die Deckkraft.
 * Tastatur (NF-03, wie Portale): Pfeile wandern im Radar, Enter in die Liste; dort ↑/↓, ← zurück,
 * Enter zeigt, V verschiebt, H holt her, D Dock, Entf schließt, F2 benennt das Sheet um.
 * A513 (Option C2): Rahmen oder Pad-Zeile ziehen legt das Pad wie im Lageplan auf einen Slot, eine Hälfte, den
 * Desk-Rand, ins Dock oder auf einen anderen Desk. Alt + Pfeil und Alt + Umschalt + Pfeil wie am Pad selbst.
 */
export interface NotesCockpitProps {
  ws: Workspace;
  /** Dieser Desk ('' = Main Desk). */
  win: string;
  /** Radar der Portale – liefert Desks, Seitenverhältnis und Slot-Lage. */
  wins: RadarWindow[];
  query: string;
  dispatch: (a: Action) => void;
  say: (text: string) => void;
  /** Pad (und Sheet) zeigen – auch auf einem anderen Desk; schließt das Cockpit. */
  onShowPad: (id: string, sheet?: string) => void;
  /** N10: Pad auf einen anderen Desk – schwebend über dem aktiven Slot, wenn das der Desk hier ist. */
  onToDesk: (id: string, desk: string) => void;
  /** A513: Pad an eine Stelle im Lageplan; null = geht nicht oder liegt schon dort. */
  onSpot: (id: string, desk: string, at: PadAim) => PadDropUndo | null;
  /** A514 (N9): Pad-Datei auf diesen Desk laden. */
  onLoad?: (text: string) => PadLoaded;
  /** Filterfeld im Kopf (Pfeil hoch aus der ersten Zeile). */
  filterRef: MutableRefObject<HTMLInputElement | null>;
  /** Pfeil runter im Filterfeld → erste Zeile. */
  firstRef: MutableRefObject<(() => void) | null>;
  /** Deckkraft Pads/Dock (F-212). */
  opacity?: { pads: number; dock: number; setPads: (v: number) => void; setDock: (v: number) => void };
}

/** Ergebnis von „Pad laden …“. */
export type PadLoaded = { id: string; name: string } | { error: string };
/** Ziel im Lageplan: das Dock oder eine Stelle (`rect` = Anteile des Desks; `tile` ist im Notes & Docs Desk ein Pad). */
export type PadAim = 'dock' | { pick: Plan.PlanPick; rect: PadPlace };
type Aim = { desk: string; at: PadAim; label: string };
/** So nah am Kartenrand (Pixel) gilt der Rand des ganzen Desks. */
const EDGE_PX = 9;

type Row = { kind: 'pad'; pad: Pad } | { kind: 'sheet'; pad: Pad; sheet: string };
type Tile = { desk: string; wi: number; id: string; pad?: Pad; dock?: boolean; rect: { x: number; y: number; w: number; h: number } };
const rowKey = (r: Row) => (r.kind === 'pad' ? `p:${r.pad.id}` : `s:${r.pad.id}:${r.sheet}`);
const lower = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function NotesCockpit(p: NotesCockpitProps) {
  const [show, setShow] = useState<'pads' | 'docs'>('pads');
  const { ws } = p;
  // V90 (F-210 Schritt 4): Desks im Notes & Docs Desk zeigen die Pads lückenlos wie auf dem Desk (Baum), ohne Dock
  const modes = loadModes();
  const notesOn = (desk: string) => modeOf(modes, desk) === 'notes';
  const treeOf = (desk: string) => {
    const ids = padsOn(ws, desk).map((x) => x.id).sort();
    return treeRects(syncNoteTree(noteTreeOf(ws, desk, ''), ids, { min: { w: 0, h: 0 }, aspect: 16 / 10 }).tree);
  };
  const placeOf = (w: Workspace, desk: string, id: string): PadPlace | undefined => (notesOn(desk) ? treeOf(desk).get(id) : tiledPlace(w, desk, id) ?? floatOf(w, desk, id));
  // Desks: alle aus dem Radar, dazu Desks, auf denen nur Pads liegen (ohne Portale fallen sie dort weg)
  const deskIds = [...new Set([...p.wins.map((w) => w.win), ...(ws.pads ?? []).map((x) => x.desk)])];
  const desks = deskIds.map((id) => {
    const w = p.wins.find((x) => x.win === id);
    return { id, here: id === p.win, title: w?.title ?? windowName(ws, id), aspect: w?.aspect ?? 16 / 10, areas: w?.areas ?? [] };
  });
  desks.sort((a, b) => (a.here ? -1 : b.here ? 1 : 0));
  /** Anteil des Dock-Streifens an der Desk-Breite (hier gemessen, sonst ungefähr). */
  const bandOf = (desk: string) => {
    const s = dockOf(ws, desk);
    if (s.off || !dockedOn(ws, desk).length) return 0;
    const deskW = typeof window !== 'undefined' ? window.innerWidth : 1600;
    return Math.min(0.5, (s.folded ? DOCK_TAB_W : s.w) / deskW);
  };
  const tiles: Tile[] = desks.flatMap((d, wi) => {
    const tree = notesOn(d.id);
    const band = tree ? 0 : bandOf(d.id);
    const loose = padsOn(ws, d.id).filter((x) => tree || !x.docked);
    // Pads am selben Platz liegen im Radar leicht versetzt (wie ein Stapel), damit jedes zu sehen und zu wählen ist
    const seen = new Map<string, number>();
    const out: Tile[] = loose.map((pad) => {
      const pl = placeOf(ws, d.id, pad.id) ?? { x: 0.5, y: 0, w: 0.5, h: 1 };
      const key = [pl.x, pl.y, pl.w, pl.h].map((v) => v.toFixed(3)).join();
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      // waagerecht wenig, senkrecht eine Titelzeile weit – so bleibt der Name des Pads darunter lesbar
      const dx = Math.min(n * 0.02, 0.08);
      const dy = Math.min(n * 0.09, 0.36);
      return { desk: d.id, wi, id: pad.id, pad, rect: { x: Math.min(pl.x + dx, 1) * (1 - band), y: Math.min(pl.y + dy, 0.9), w: pl.w * (1 - band), h: Math.max(0.1, pl.h - dy) } };
    });
    if (!tree && dockedOn(ws, d.id).length) out.push({ desk: d.id, wi, id: `dock:${d.id}`, dock: true, rect: { x: 1 - Math.max(band, 0.06), y: 0, w: Math.max(band, 0.06), h: 1 } });
    return out;
  });

  const topOf = (desk: string) => padsOn(ws, desk).at(-1);
  const startTile = () => {
    const t = topOf(p.win);
    return t ? (t.docked ? `dock:${p.win}` : t.id) : (tiles[0]?.id ?? null);
  };
  const [sel, setSel] = useState<string | null>(startTile);
  const [cur, setCur] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [moving, setMoving] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ text: string; run?: () => void } | null>(null);
  const [drag, setDrag] = useState<{ id: string; name: string; x: number; y: number; aim: Aim | null } | null>(null);
  const dragged = useRef(false);
  const fileIn = useRef<HTMLInputElement>(null);
  const rowBtns = useRef(new Map<string, HTMLButtonElement>());
  const tileBtns = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!undo) return;
    const t = noticeLater(() => setUndo(null));
    return () => window.clearTimeout(t);
  }, [undo]);
  useEffect(() => {
    if (sel) tileBtns.current.get(sel)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selTile = tiles.find((t) => t.id === sel) ?? tiles[0];
  const q = lower(p.query.trim());
  const padsOfTile = (t: Tile | undefined): Pad[] => (!t ? [] : t.dock ? [...dockedOn(ws, t.desk)].reverse() : t.pad ? [t.pad] : []);
  const sheetName = (id: string) => sheetTitle(ws, id) ?? '–';
  const deskTitle = (id: string) => desks.find((d) => d.id === id)?.title ?? windowName(ws, id);
  const padMatches = (pad: Pad) => !q || [padTitle(ws, pad), deskTitle(pad.desk), ...pad.sheets.map(sheetName)].some((s) => lower(s).includes(q));
  const visiblePads = q ? (ws.pads ?? []).filter(padMatches) : padsOfTile(selTile);
  const rows: Row[] = visiblePads.flatMap((pad) => [{ kind: 'pad' as const, pad }, ...pad.sheets.map((sheet) => ({ kind: 'sheet' as const, pad, sheet }))]);
  const order = rows.map(rowKey);
  const focusKey = cur && order.includes(cur) ? cur : (order[0] ?? null);

  const toRow = (key: string | null | undefined) => {
    if (!key) return;
    setCur(key);
    focusSoon(() => rowBtns.current.get(key));
  };
  const toTile = (id: string | undefined) => {
    if (!id) return;
    setSel(id);
    setCur(null);
    focusSoon(() => tileBtns.current.get(id));
  };
  p.firstRef.current = () => toRow(order[0]);

  const tileOfPad = (pad: Pad) => (pad.docked ? `dock:${pad.desk}` : pad.id);
  const afterRemove = (key: string) => {
    const i = order.indexOf(key);
    const next = order.filter((k, j) => j !== i && !k.startsWith(`s:${key.slice(2)}:`))[Math.max(0, i - 1)];
    if (next) toRow(next);
    else toTile(tiles.find((t) => t.id !== sel)?.id);
  };
  /** BC3: Matrix zeigen – offen in einem Pad: dorthin; sonst im obersten Pad dieses Desks öffnen. */
  const showMatrix = (id: string) => {
    const there = padWith(ws, id);
    if (there) return p.onShowPad(there.id, id);
    const ids = [newId(), newId(), newId()];
    const r = padOpenResult(ws, { desk: p.win, ref: { view: id }, ids });
    p.dispatch({ type: 'padOpen', desk: p.win, ref: { view: id }, ids });
    if (r.result !== 'missing' && r.pad) window.setTimeout(() => p.onShowPad(r.pad!, id), 0);
  };
  const closePad = (pad: Pad) => {
    const u = padUndoOf(ws, pad.id);
    const title = padTitle(ws, pad);
    p.dispatch({ type: 'padClose', id: pad.id });
    const text = NC.closedPad(title);
    p.say(`${text}. ${PAD_TEXT.closePadHint}`);
    if (u) setUndo({ text, run: () => (p.dispatch({ type: 'padRestore', undo: u }), p.say(NC.undone), setSel(tileOfPad(pad))) });
    afterRemove(`p:${pad.id}`);
  };
  const closeSheet = (pad: Pad, sheet: string) => {
    const u = sheetUndoOf(ws, pad.id, sheet);
    const name = sheetName(sheet);
    p.dispatch({ type: 'padCloseSheet', id: pad.id, sheet });
    const text = NC.closedSheet(name);
    p.say(`${text}. ${PAD_TEXT.closeSheetHint}`);
    if (u) setUndo({ text, run: () => (p.dispatch({ type: 'padRestoreSheet', undo: u }), p.say(NC.undone), setSel(tileOfPad(pad))) });
    afterRemove(`s:${pad.id}:${sheet}`);
  };
  const dock = (pad: Pad) => {
    const on = !pad.docked;
    p.dispatch({ type: 'padDock', id: pad.id, on });
    p.say(on ? NC.docked(padTitle(ws, pad)) : NC.undocked(padTitle(ws, pad)));
    setSel(on ? `dock:${pad.desk}` : pad.id);
    toRow(`p:${pad.id}`);
  };
  const fetch = (pad: Pad) => {
    p.onToDesk(pad.id, p.win);
    p.say(NC.fetched(padTitle(ws, pad)));
    setSel(pad.id);
    toRow(`p:${pad.id}`);
  };
  // ---------------------------------------------------------------- A514 (N9): Pad als Datei, wie „Slot als Datei“
  const savePad = async (pad: Pad) => {
    const f = padToFile(ws, pad.id);
    const full = f && (await withPics(f));
    const title = padTitle(ws, pad);
    const rest = pad.sheets.length - (f?.sheets.length ?? 0);
    const text = !f ? PF.noSheets : PF.saved(title, padFileName(title), rest, full!.missing);
    if (full) download(new Blob([JSON.stringify(full.file, null, 2)], { type: 'application/json' }), padFileName(title));
    p.say(text);
    setUndo({ text });
  };
  const loadPad = async (f: File) => {
    const { text: raw, missing } = await readPart(f);
    const r = p.onLoad!(raw);
    if ('error' in r) return p.say(r.error), setUndo({ text: r.error });
    const text = PF.loaded(r.name, missing);
    p.say(text);
    setUndo({ text, run: () => (p.dispatch({ type: 'padUnload', id: r.id }), p.say(PF.undone), toTile(tiles[0]?.id)) });
    setSel(r.id);
    toRow(`p:${r.id}`);
  };
  /** Unter der Liste: gewähltes Pad speichern, Pad-Datei laden – dieselbe Stelle wie bei „Portale“. */
  const fileBar = (pad?: Pad) => (
    <div className="radar__slotfile" role="group" aria-label={PF.group}>
      <span className="muted" aria-hidden="true">{PF.group}:</span>
      {pad && (
        <button type="button" title={PF.saveTitle(padTitle(ws, pad))} aria-label={PF.saveOf(padTitle(ws, pad))} onClick={() => void savePad(pad)}>
          <Icon name="transfer" size={13} className="icon icon--inline" /> {PF.save}
        </button>
      )}
      {p.onLoad && (
        <button type="button" title={PF.loadTitle} onClick={() => fileIn.current?.click()}>
          <Icon name="import" size={13} className="icon icon--inline" /> {PF.load}
        </button>
      )}
      <input
        ref={fileIn}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void loadPad(f);
        }}
      />
    </div>
  );
  /** Meldung am Ort (F-214): 2 s, mit Rückgängig. */
  const undoLine = undo && (
    <p className="ncp__undo" role="status">
      {undo.text}
      {undo.run && (
        <>
          {' ·'}
          <button
            type="button"
            onClick={() => {
              undo.run!();
              setUndo(null);
            }}
          >
            {NC.undo}
          </button>
        </>
      )}
    </p>
  );
  // ---------------------------------------------------------------- A513: Ziehen im Lageplan
  /** Kacheln eines Desks zum Ablegen: Slots, im Notes & Docs Desk die Pads. */
  const planOf = (desk: string): Plan.PlanTile[] =>
    notesOn(desk)
      ? [...treeOf(desk)].map(([id, rect]) => ({ id, name: padTitle(ws, (ws.pads ?? []).find((x) => x.id === id)!), rect }))
      : (desks.find((d) => d.id === desk)?.areas ?? []).flatMap((a) => (a.rect ? [{ id: a.id, name: a.title, rect: a.rect }] : []));
  const aimAt = (pad: Pad, cx: number, cy: number): Aim | null => {
    const el = document.elementFromPoint(cx, cy);
    const mapEl = el?.closest<HTMLElement>('.ncp__map');
    if (!mapEl) return null;
    const desk = mapEl.dataset.win ?? '';
    const other = desk !== pad.desk;
    const at = (what: string) => (other ? `${deskTitle(desk)} · ${what}` : what);
    if (el?.closest('.ncp__dock')) return pad.docked && !other ? null : { desk, at: 'dock', label: at(NC.dock) };
    const tiled = notesOn(desk);
    // Kacheln eines fremden Notes & Docs Desk ordnet er selbst – dort zählt nur der Desk
    if (tiled && desk !== p.win) return other ? { desk, at: { pick: { tile: null, zone: 'full' }, rect: { x: 0, y: 0, w: 1, h: 1 } }, label: deskTitle(desk) } : null;
    const box = mapEl.getBoundingClientRect();
    const band = tiled ? 0 : bandOf(desk);
    const x = (cx - box.left) / box.width;
    const y = (cy - box.top) / box.height;
    const near: Record<Plan.PlanSide, number> = { left: cx - box.left, right: box.right - cx, top: cy - box.top, bottom: box.bottom - cy };
    const edge = Plan.PLAN_SIDES.find((s) => near[s] < EDGE_PX);
    const tiles = planOf(desk);
    // der Plan rechnet mit einem Außenrand, die Karte hat keinen
    const inner = (v: number) => Plan.PLAN_RIM + (1 - 2 * Plan.PLAN_RIM) * Math.min(0.9999, Math.max(0.0001, v));
    const pick: Plan.PlanPick = edge ? { tile: null, zone: edge } : Plan.pickAt(tiles, inner(x / (1 - band)), inner(y));
    if (tiled) {
      if (pick.tile === pad.id || (!pick.tile && (pick.zone === 'full' || tiles.length < 2))) return null;
      // von einem anderen Desk gibt es nichts zu tauschen: daneben legen (wie beim Ziehen zwischen Desks, A485)
      if (other && pick.zone === 'full') pick.zone = 'right';
    }
    return { desk, at: { pick, rect: Plan.pickRect(tiles, pick) }, label: at(Plan.pickName(tiles, pick, tiled ? 'notesMove' : 'pad')) };
  };
  const put = (pad: Pad, aim: Aim) => {
    const name = padTitle(ws, pad);
    const u = p.onSpot(pad.id, aim.desk, aim.at);
    if (!u) {
      const text = NC.already(name);
      p.say(text);
      return setUndo({ text });
    }
    const text = NC.placed(name, aim.label);
    p.say(text);
    const to = aim.at === 'dock' ? `dock:${aim.desk}` : pad.id;
    setUndo({ text, run: () => (p.dispatch({ type: 'padDropUndo', undo: u }), p.say(NC.undone), toTile(tileOfPad(pad))) });
    toTile(to);
  };
  const startDrag = (e: ReactPointerEvent, pad: Pad) => {
    if (e.button !== 0 || editing) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const name = padTitle(ws, pad);
    let started = false;
    let aim: Aim | null = null;
    const move = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!started) document.body.classList.add('gesture');
      started = dragged.current = true;
      aim = aimAt(pad, ev.clientX, ev.clientY);
      setDrag({ id: pad.id, name, x: ev.clientX, y: ev.clientY, aim });
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('keydown', esc, true);
      document.body.classList.remove('gesture');
      setDrag(null);
      setTimeout(() => (dragged.current = false), 0);
    };
    const up = () => {
      stop();
      if (!started) return;
      if (aim) return put(pad, aim);
      p.say(NC.noDrop);
      setUndo({ text: NC.noDrop });
    };
    const esc = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== 'Escape' || !started) return;
      ev.preventDefault();
      ev.stopPropagation();
      stop();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('keydown', esc, true);
  };
  /** Alt + Pfeil = verschieben, mit Umschalt = Größe – wie am Pad; im Notes & Docs Desk mit dem Nachbarn tauschen. */
  const nudge = (e: KeyboardEvent, pad: Pad | undefined): boolean => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow')) return false;
    e.preventDefault();
    e.stopPropagation();
    if (!pad || pad.docked) return p.say(NC.nudgeDock), true;
    const side = e.key.slice(5).toLowerCase();
    if (notesOn(pad.desk)) {
      const tiles = planOf(pad.desk);
      const to = Plan.neighbour(tiles, pad.id, side === 'up' ? 'top' : side === 'down' ? 'bottom' : (side as 'left' | 'right'));
      if (pad.desk !== p.win || e.shiftKey) p.say(NC.nudgeThere);
      else if (!to) p.say(NOTES_TREE_TEXT.noNeighbour);
      else if (!e.repeat && p.onSpot(pad.id, pad.desk, { pick: { tile: to, zone: 'full' }, rect: Plan.pickRect(tiles, { tile: to, zone: 'full' }) })) p.say(NOTES_TREE_TEXT.swapped(padTitle(ws, pad), tiles.find((t) => t.id === to)!.name));
      return true;
    }
    const at = placeOf(ws, pad.desk, pad.id);
    if (!at) return p.say(NC.noPlace), true;
    const step = e.repeat ? PAD_STEP_HOLD : PAD_STEP;
    const dx = side === 'left' ? -step : side === 'right' ? step : 0;
    const dy = side === 'up' ? -step : side === 'down' ? step : 0;
    const lim = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const next = e.shiftKey ? { ...at, w: lim(at.w + dx, 0.1, 1 - at.x), h: lim(at.h + dy, 0.1, 1 - at.y) } : { ...at, x: lim(at.x + dx, 0, 1 - at.w), y: lim(at.y + dy, 0, 1 - at.h) };
    p.dispatch({ type: 'padPlace', desk: pad.desk, id: pad.id, place: next });
    p.say(e.shiftKey ? NC.sized(Math.round(next.w * 100), Math.round(next.h * 100)) : PAD_TEXT.moved(PAD_TEXT.where(next.x + next.w / 2, next.y + next.h / 2)));
    return true;
  };

  const startRename = (pad: Pad, sheet: string) => {
    setDraft(sheetName(sheet));
    setEditing(`s:${pad.id}:${sheet}`);
  };
  const commit = (sheet: string, key: string) => {
    if (draft.trim()) p.dispatch({ type: 'padRenameSheet', sheet, name: draft.trim() });
    setEditing(null);
    toRow(key);
  };

  /** Nächste Kachel in einer Richtung – Desks stehen untereinander (wie im Radar der Portale). */
  const neighbour = (from: Tile, dx: number, dy: number) => {
    const c = (t: Tile) => ({ x: t.rect.x + t.rect.w / 2, y: t.wi * 1.2 + t.rect.y + t.rect.h / 2 });
    const o = c(from);
    let best: Tile | undefined;
    let score = Infinity;
    for (const t of tiles) {
      if (t === from) continue;
      const v = c(t);
      const along = (v.x - o.x) * dx + (v.y - o.y) * dy;
      if (along <= 0.001) continue;
      const s = along + 2 * (Math.abs((v.x - o.x) * dy) + Math.abs((v.y - o.y) * dx));
      if (s < score) {
        score = s;
        best = t;
      }
    }
    return best;
  };

  const onTileKey = (e: KeyboardEvent, t: Tile) => {
    if (nudge(e, t.pad)) return;
    const first = padsOfTile(t)[0];
    const keys: Record<string, () => void> = {
      ArrowRight: () => toTile(neighbour(t, 1, 0)?.id),
      ArrowLeft: () => toTile(neighbour(t, -1, 0)?.id),
      ArrowDown: () => toTile(neighbour(t, 0, 1)?.id),
      ArrowUp: () => toTile(neighbour(t, 0, -1)?.id),
      Home: () => toTile(tiles[0]?.id),
      End: () => toTile(tiles[tiles.length - 1]?.id),
      Enter: () => first && toRow(`p:${first.id}`),
      ' ': () => first && toRow(`p:${first.id}`),
      v: () => first && setMoving(first.id),
      V: () => first && setMoving(first.id),
    };
    const f = keys[e.key];
    if (!f) return;
    e.preventDefault();
    e.stopPropagation();
    f();
  };

  const onRowKey = (e: KeyboardEvent, r: Row) => {
    if (nudge(e, r.pad)) return;
    const key = rowKey(r);
    const i = order.indexOf(key);
    const n = order.length;
    const other = r.pad.desk !== p.win;
    const keys: Record<string, () => void> = {
      ArrowDown: () => toRow(order[(i + 1) % n]),
      ArrowUp: () => (q && i === 0 ? p.filterRef.current?.focus() : toRow(order[(i - 1 + n) % n])),
      ArrowLeft: () => toTile(tileOfPad(r.pad)),
      Home: () => toRow(order[0]),
      End: () => toRow(order[n - 1]),
      F2: () => startRename(r.pad, r.kind === 'sheet' ? r.sheet : r.pad.active),
      v: () => setMoving(r.pad.id),
      V: () => setMoving(r.pad.id),
      h: () => other && fetch(r.pad),
      H: () => other && fetch(r.pad),
      d: () => dock(r.pad),
      D: () => dock(r.pad),
      Delete: () => (r.kind === 'sheet' ? closeSheet(r.pad, r.sheet) : closePad(r.pad)),
      Backspace: () => (r.kind === 'sheet' ? closeSheet(r.pad, r.sheet) : closePad(r.pad)),
    };
    const f = keys[e.key];
    if (!f) return;
    e.preventDefault();
    e.stopPropagation();
    f();
  };

  const tool = (icon: Parameters<typeof Icon>[0]['name'], title: string, label: string, run: () => void, extra = '') => (
    <button type="button" className={`overview__tool${extra}`} tabIndex={-1} title={title} aria-label={label} onClick={run}>
      <Icon name={icon} size={14} />
    </button>
  );

  const row = (r: Row) => {
    const key = rowKey(r);
    const pad = r.pad;
    const title = padTitle(ws, pad);
    const other = pad.desk !== p.win;
    const ref = (el: HTMLButtonElement | null) => {
      if (el) rowBtns.current.set(key, el);
      else rowBtns.current.delete(key);
    };
    if (r.kind === 'sheet' && editing === key)
      return (
        <li key={key} className="overview__row ncp__sheet is-edit">
          <input
            className="overview__input"
            title={DIALOG_TEXT.renameHint}
            value={draft}
            autoFocus
            aria-label={NC.renameLabel}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit(r.sheet, key)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') {
                e.preventDefault();
                commit(r.sheet, key);
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                setEditing(null);
                toRow(key);
              }
            }}
          />
        </li>
      );
    if (r.kind === 'pad') {
      const where = q || other ? deskTitle(pad.desk) : pad.docked && !notesOn(pad.desk) ? NC.dock : placeText(placeOf(ws, pad.desk, pad.id) ?? { x: 0.5, y: 0, w: 0.5, h: 1 });
      return (
        <li key={key} className={`overview__row ncp__pad${pad.docked ? ' is-docked' : ''}`}>
          <button
            ref={ref}
            type="button"
            className="overview__go"
            tabIndex={key === focusKey ? 0 : -1}
            aria-label={NC.padRow(title, pad.sheets.length, !!pad.docked, q || other ? deskTitle(pad.desk) : '')}
            title={NC.showDrag}
            onFocus={() => setCur(key)}
            onKeyDown={(e) => onRowKey(e, r)}
            onPointerDown={(e) => startDrag(e, pad)}
            onClick={() => !dragged.current && p.onShowPad(pad.id)}
          >
            <Icon name={pad.docked ? 'dock' : 'note'} size={14} className="icon ncp__kind" />
            <span className="overview__name">{title}</span>
            <span className="overview__host">{where}</span>
            <span className="overview__tabs">{pad.sheets.length}</span>
            <span className="overview__back">{pad.docked && (q || other) ? NC.dock : ''}</span>
          </button>
          {tool('swap', NC.move, NC.toolOf(title, NC.move), () => setMoving(pad.id))}
          {other && tool('import', NC.fetch, NC.toolOf(title, NC.fetch), () => fetch(pad))}
          {tool(pad.docked ? 'spread' : 'dock', pad.docked ? NC.dockOut : NC.dockIn, NC.dockOf(title, pad.docked ? NC.dockOut : NC.dockIn), () => dock(pad))}
          {tool('close', NC.closePad, NC.closePadOf(title), () => closePad(pad), ' overview__tool--x')}
        </li>
      );
    }
    const name = sheetName(r.sheet);
    const n = idsIn(viewById(ws, r.sheet) ?? { id: '', name: '', kind: 'block' } as never).length;
    const front = pad.active === r.sheet;
    const main = (
      <li key={key} className={`overview__row ncp__sheet${front ? ' is-front' : ''}`}>
        <button
          ref={ref}
          type="button"
          className="overview__go"
          tabIndex={key === focusKey ? 0 : -1}
          aria-label={NC.sheetRow(name, n, front)}
          title={NC.show}
          onFocus={() => setCur(key)}
          onKeyDown={(e) => onRowKey(e, r)}
          onClick={() => p.onShowPad(pad.id, r.sheet)}
        >
          <span className="ncp__indent" aria-hidden="true" />
          <span className="overview__name">{name}</span>
          <StarMark on={viewById(ws, r.sheet)?.star} />
          <span className="overview__host">{NC.notes(n)}</span>
          <span className="overview__tabs" />
          <span className="overview__back">{front && pad.sheets.length > 1 ? NC.front : ''}</span>
        </button>
        {tool('rename', NC.rename, NC.renameOf(name), () => startRename(pad, r.sheet))}
        {tool('close', NC.closeSheet, NC.closeSheetOf(name), () => closeSheet(pad, r.sheet), ' overview__tool--x')}
      </li>
    );
    // V87 (BC1–BC3): Abbild des gewählten Sheets direkt darunter – Kanban als Mini-Board, To-do als Fortschritt
    const v = viewById(ws, r.sheet);
    const glance =
      key === focusKey && v?.kind === 'kanban' ? (
        <li key={`${key}:glance`} className="ncp__glance" aria-label={NC.miniBoard(name)}>
          <ul className="ncp__mini" role="list">
            {Sh.boardSummary(ws, v).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={`ncp__minicol${c.over ? ' is-over' : ''}`}
                  style={c.color ? { boxShadow: `inset 0 3px 0 ${tagHex(c.color)}, inset 0 1px 3px rgba(0, 0, 0, 0.3)` } : undefined}
                  title={NC.miniCol(c.name, c.count, c.wip)}
                  aria-label={`${NC.miniCol(c.name, c.count, c.wip)}${c.over ? `, ${NC.over}` : ''}${c.review ? `, ${NC.review(c.review)}` : ''}`}
                  onClick={() => (p.onShowPad(pad.id, r.sheet), focusColLater(r.sheet, c.id))}
                >
                  <span className="ncp__minihead">
                    <Icon name={COL_STATE_ICON[c.state]} size={10} /> {c.name}
                  </span>
                  <span className="ncp__minicards" aria-hidden="true">
                    {Array.from({ length: Math.min(c.count, 8) }, (_, i) => (
                      <i key={i} />
                    ))}
                    {c.count > 8 && <b>+{c.count - 8}</b>}
                  </span>
                  <span className="ncp__mininum">
                    {c.wip ? `${c.count} / ${c.wip}` : c.count}
                    {c.over && ` · ! ${NC.over}`}
                    {c.review > 0 && ` · ${NC.review(c.review)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </li>
      ) : key === focusKey && v?.kind === 'todo' ? (
        (() => {
          const t = Sh.todoSummary(ws, v);
          return (
            <li key={`${key}:glance`} className="ncp__glance">
              <span className="ncp__bar" role="meter" aria-valuemin={0} aria-valuemax={t.all || 1} aria-valuenow={t.done} aria-label={NC.todoBar(t.done, t.all)} title={NC.todoBar(t.done, t.all)}>
                <span style={{ width: `${t.all ? (t.done / t.all) * 100 : 0}%` }} />
              </span>
              <span className="ncp__mininum">{NC.todoBar(t.done, t.all)}</span>
            </li>
          );
        })()
      ) : null;
    return (
      <Fragment key={key}>
        {main}
        {glance}
      </Fragment>
    );
  };

  const map = (d: (typeof desks)[number]) => {
    const pads = padsOn(ws, d.id);
    const ds = dockOf(ws, d.id);
    return (
      <section key={d.id || 'main'} className={d.here ? 'radar__win' : 'radar__win is-other'} aria-label={d.here ? RADAR_TEXT.thisDeskOf(d.title) : d.title}>
        <div className="radar__win-head">
          <strong>
            <Icon name="desk" className="icon radar__win-icon" />
            {d.here ? RADAR_TEXT.thisDeskOf(d.title) : d.title}
          </strong>
          <span className="muted">{NC.pads(pads.length)}</span>
        </div>
        <div className="radar__map ncp__map" data-win={d.id} style={{ ['--ar' as string]: d.aspect }}>
          {/* A513: Vorschau beim Ziehen – genau die Stelle, an der das Pad landet */}
          {drag?.aim?.desk === d.id && drag.aim.at !== 'dock' && (
            <span className="plan__hit ncp__hit" aria-hidden="true" style={hitStyle(drag.aim.at.rect, notesOn(d.id) ? 0 : bandOf(d.id))} />
          )}
          {/* Slots nur blass als Lage – Pads verdecken Portale (P4) */}
          {d.areas.map((a) => {
            const r = a.rect ?? { x: 0, y: 0, w: 1, h: 1 };
            const band = bandOf(d.id);
            return (
              <span
                key={a.id}
                className="ncp__slot"
                aria-hidden="true"
                style={{ left: `calc(${r.x * (1 - band) * 100}% + 2px)`, top: `calc(${r.y * 100}% + 2px)`, width: `calc(${r.w * (1 - band) * 100}% - 4px)`, height: `calc(${r.h * 100}% - 4px)` }}
              >
                {a.title}
              </span>
            );
          })}
          {pads.length === 0 && <span className="ncp__none">{NC.emptyDesk}</span>}
          {tiles
            .filter((t) => t.desk === d.id)
            .map((t) => {
              const r = t.rect;
              const on = t.id === selTile?.id;
              const list = padsOfTile(t);
              const hit = q && list.some(padMatches);
              const title = t.pad ? padTitle(ws, t.pad) : NC.dock;
              const state = t.dock ? (ds.off ? NC.dockOff : ds.folded ? NC.dockFolded : '') : '';
              const isTop = !!t.pad && topOf(d.id)?.id === t.pad.id;
              const noPlace = !!t.pad && !placeOf(ws, d.id, t.pad.id);
              const cls = ['ncp__tile', t.dock ? 'ncp__dock' : 'ncp__frame', on && 'is-sel', isTop && 'is-top', q && (hit ? 'is-hit' : 'is-miss'), ds.off && t.dock && 'is-off', noPlace && 'is-noplace', drag && drag.id === t.pad?.id && 'is-drag', t.dock && drag?.aim?.desk === d.id && drag.aim.at === 'dock' && 'is-drop'].filter(Boolean).join(' ');
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    if (el) tileBtns.current.set(t.id, el);
                    else tileBtns.current.delete(t.id);
                  }}
                  type="button"
                  className={cls}
                  style={{ ...(t.dock ? { right: '3px' } : { left: `calc(${r.x * 100}% + 3px)` }), top: `calc(${r.y * 100}% + 3px)`, width: `calc(${r.w * 100}% - 6px)`, height: `calc(${r.h * 100}% - 6px)` }}
                  tabIndex={on ? 0 : -1}
                  aria-pressed={on}
                  title={t.dock ? undefined : noPlace ? `${NC.noPlace}. ${NC.dragHint}` : NC.dragHint}
                  aria-label={t.dock ? NC.dockTile(list.length, state) : NC.tile(title, t.pad!.sheets.length, noPlace ? NC.noPlace : placeText(placeOf(ws, d.id, t.pad!.id)!))}
                  onFocus={() => setSel(t.id)}
                  onPointerDown={(e) => t.pad && startDrag(e, t.pad)}
                  onClick={() => setSel(t.id)}
                  onDoubleClick={() => list[0] && toRow(`p:${list[0].id}`)}
                  onKeyDown={(e) => onTileKey(e, t)}
                >
                  <span className="ncp__title">
                    <Icon name={t.dock ? 'dock' : 'note'} size={12} className="icon" /> {t.dock ? `${NC.dock} · ${list.length}` : title}
                  </span>
                  {t.pad && t.pad.sheets.length > 1 && <span className="radar__front">{NC.sheets(t.pad.sheets.length)}</span>}
                  {state && <span className="ncp__state">{state}</span>}
                </button>
              );
            })}
        </div>
      </section>
    );
  };

  const total = (ws.pads ?? []).length;
  const head = q ? NC.hits(visiblePads.length, p.query.trim()) : selTile ? NC.head(selTile.dock ? `${deskTitle(selTile.desk)} · ${NC.dock}` : deskTitle(selTile.desk), padsOfTile(selTile).length) : '';
  const movingPad = moving ? (ws.pads ?? []).find((x) => x.id === moving) : undefined;

  // V192 (F-148 D1-Reste, W13): Filter „Dokumente“ – Rad „Zeigen“ an derselben Stelle wie in Portalen
  const showBar = (
    <div className="ncp__show" role="group" aria-label={NDT.show}>
      <span className="ncp__showlabel">{NDT.show}</span>
      <ModeWheel label={NDT.showHint} value={show} onChange={(k) => setShow(k as 'pads' | 'docs')} options={(['pads', 'docs'] as const).map((k) => ({ id: k, name: NDT.kinds[k], hint: NDT.kindHint[k] }))} />
    </div>
  );
  if (show === 'docs')
    return (
      <div className="radar ncp ncp--docs">
        <div className="radar__maps">
          <DocsList ws={ws} query={p.query} dispatch={p.dispatch} say={p.say} />
        </div>
        <div className="radar__side">{showBar}</div>
      </div>
    );
  // ohne Pads: Hinweis, das Rad „Zeigen“ bleibt erreichbar (Dokumente gibt es auch ohne Pads)
  if (total === 0)
    return (
      <div className="radar ncp">
        <div className="radar__maps">
          <p className="overview__empty">{NC.empty}</p>
        </div>
        <div className="radar__side">
          {showBar}
          {fileBar()}
          {undoLine}
        </div>
      </div>
    );
  return (
    <div className="radar ncp">
      <p id="ncp-help" className="sr-only">
        {NC.help}
      </p>
      <div className="radar__maps">{desks.map(map)}</div>
      <div className="radar__side">
        {showBar}
        <section className="radar__detail" aria-label={head} aria-describedby="ncp-help">
          <h3 className="radar__detail-head">{head}</h3>
          {movingPad && (
            <DeskPicker
              title={NC.moveTitle(padTitle(ws, movingPad))}
              desks={desks.map((d) => ({ id: d.id, title: d.here ? `${d.title} (${NC.sameDesk})` : d.title, disabled: d.id === movingPad.desk }))}
              onCancel={() => {
                setMoving(null);
                toRow(`p:${movingPad.id}`);
              }}
              onPick={(desk) => {
                p.onToDesk(movingPad.id, desk);
                p.say(NC.movedTo(padTitle(ws, movingPad), deskTitle(desk)));
                setMoving(null);
                setSel(movingPad.id);
                toRow(`p:${movingPad.id}`);
              }}
            />
          )}
          {rows.length === 0 ? <p className="overview__empty">{q ? NC.none : NC.emptyDesk}</p> : <ul className="overview__list">{rows.map(row)}</ul>}
          {!q && fileBar(rows.find((r) => rowKey(r) === focusKey)?.pad)}
          {/* Meldung direkt unter Liste und Datei-Zeile */}
          {undoLine}
          {/* V141 (K14 I6): Eingang mit Zahl offener Einträge – Klick zeigt ihn (offen im Pad: dorthin, sonst im obersten Pad) */}
          {In.inboxOf(ws) && (
            <section className="ncp__matrices" aria-label={INBOX_TEXT.name}>
              <button type="button" className="ncp__matrix" aria-label={`${In.inboxOf(ws)!.name} – ${INBOX_TEXT.count(In.inboxCount(ws))}`} title={INBOX_TEXT.tabTitle(In.inboxCount(ws))} onClick={() => showMatrix(In.INBOX_ID)}>
                <Icon name="inbox" size={13} />
                <span className="ncp__matrixname">{In.inboxOf(ws)!.name}</span>
                <span className={`sign${In.inboxCount(ws) ? ' sign--urg' : ''}`}>{INBOX_TEXT.count(In.inboxCount(ws))}</span>
              </button>
            </section>
          )}
          {/* V87 (BC3, Enrico): Übersicht aller Matrizen mit offenen Karten je Feld */}
          {Sh.matricesOf(ws).length > 0 && (
            <section className="ncp__matrices" aria-label={NC.matrices}>
              <h4 className="ncp__subhead">
                <Icon name="matrix" size={13} /> {NC.matrices}
              </h4>
              <ul>
                {Sh.matricesOf(ws).map((m) => {
                  const s = Sh.matrixSummary(ws, m);
                  const label = NC.matrixRow(m.name, s.open, s.quads[1], s.quads[2], s.quads[3], s.quads[4], s.unsorted, s.done);
                  return (
                    <li key={m.id}>
                      <button type="button" className="ncp__matrix" aria-label={label} title={NC.show} onClick={() => showMatrix(m.id)}>
                        <span className="ncp__matrixname">{m.name}</span>
                        <span className="sign">{NC.openN(s.open)}</span>
                        {([1, 2, 3, 4] as Sh.Quad[]).map((q) => (
                          <span key={q} className={`sign${q === 1 ? ' sign--urg' : ''}`}>{Sh.QUAD_NAME[q]} {s.quads[q]}</span>
                        ))}
                        {s.unsorted > 0 && <span className="sign">{NC.unsortedN(s.unsorted)}</span>}
                        <span className="sign">{NC.doneN(s.done)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {p.opacity && (
            <ul className="ncp__opacity" role="group" aria-label={NC.opacity}>
              <OpacitySlider label={PAD_TEXT.opacityPads} hint={PAD_TEXT.opacityHint} value={p.opacity.pads} onChange={p.opacity.setPads} />
              <OpacitySlider label={PAD_TEXT.opacityDock} hint={PAD_TEXT.opacityDockHint} value={p.opacity.dock} onChange={p.opacity.setDock} />
            </ul>
          )}
        </section>
      </div>
      {drag && (
        <div className="ghost radar__ghost" style={{ left: drag.x + 14, top: drag.y + 14 }} aria-hidden="true">
          {drag.name}
          {drag.aim && ` → ${drag.aim.label}`}
        </div>
      )}
    </div>
  );
}

const hitStyle = (r: PadPlace, band: number) => ({ left: `${r.x * (1 - band) * 100}%`, top: `${r.y * 100}%`, width: `${r.w * (1 - band) * 100}%`, height: `${r.h * 100}%` });

/** N10: Ziel-Desk wählen – gleiche Bedienung wie „Verschieben nach …“ bei den Portalen. */
function DeskPicker(props: { title: string; desks: { id: string; title: string; disabled: boolean }[]; onPick: (desk: string) => void; onCancel: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>('button.overview__target:not(:disabled)')?.focus();
  }, []);
  const onKey = (e: KeyboardEvent) => {
    const all = [...(box.current?.querySelectorAll<HTMLButtonElement>('button.overview__target:not(:disabled)') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const go = (k: number) => all[(k + all.length) % all.length]?.focus();
    const keys: Record<string, () => void> = { ArrowDown: () => go(i + 1), ArrowUp: () => go(i - 1), Home: () => go(0), End: () => go(all.length - 1), Escape: props.onCancel };
    const f = keys[e.key];
    if (!f) return;
    e.preventDefault();
    e.stopPropagation();
    f();
  };
  const usable = props.desks.filter((d) => !d.disabled);
  return (
    <div ref={box} className="overview__pick" role="group" aria-label={props.title} onKeyDown={onKey}>
      <div className="overview__pick-head">
        <button type="button" className="overview__x" onClick={props.onCancel} title={FIXED_TEXT.cancelEsc} aria-label={FIXED_TEXT.cancelMove}>
          <Icon name="close" size={14} />
        </button>
        <strong>{props.title}</strong>
      </div>
      {usable.length === 0 && <p className="overview__empty">{FIXED_TEXT.noOtherDesk}</p>}
      <ul className="overview__pick-list">
        {props.desks.map((d) => (
          <li key={d.id || 'main'}>
            <button type="button" className="overview__target" disabled={d.disabled} onClick={() => props.onPick(d.id)}>
              {d.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
