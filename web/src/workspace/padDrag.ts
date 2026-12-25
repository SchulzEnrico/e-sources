import * as NL from './notesLayouts';
import * as NT from './noteTree';
import { type PadArea, addSheet, dockPad, movePadToDesk, padById, padsOf, placeOf, raisePad, setNotesOnly, setPlace, setTasksOnly, tearOut } from './pads';
import type * as T from './tree';
import type { Pad, PadPlace, Workspace } from './types';

/** A485 (F-286, Schritt 3): Pads und Sheets zwischen Desks ziehen. Nur Regeln, ohne Browser. Z4: alle Sheets, gleiche Größe. */
export interface PadDrop {
  pad: string;
  /** Nur dieses Sheet; fehlt = das ganze Pad. */
  sheet?: string;
  desk: string;
  /** Als Reiter in dieses Pad. */
  into?: string;
  place?: PadPlace;
  /** Kennung, falls ein neues Pad entsteht – vom Aufrufer, damit „Rückgängig“ dasselbe Pad meint. */
  id: string;
  /** Bereich, der im Ziel gerade zu sehen ist: Dort muss das Pad erscheinen. */
  area: PadArea;
  /** Gekachelter Bereich: Baum mit dem Pad an seiner Stelle. */
  tree?: { tree: T.Node; key: string };
}
export interface PadDropUndo {
  pads: { pad: Pad; index: number }[];
  made: string[];
  desks: { desk: string; places?: NonNullable<Workspace['padDesks']>[string]; notes?: NonNullable<Workspace['deskNotes']>[string] }[];
}

const inPadArea = (ws: Workspace, id: string, area: PadArea): Workspace =>
  area === 'notes' ? setNotesOnly(setTasksOnly(ws, [id], false), [id], true) : area === 'tasks' ? setTasksOnly(setNotesOnly(ws, [id], false), [id], true) : setTasksOnly(setNotesOnly(ws, [id], false), [id], false);

/** Ablegen. null = geht nicht, dann bleibt alles. Ein Pad mit nur einem Sheet wandert als Ganzes. */
export function dropPad(ws: Workspace, d: PadDrop): { ws: Workspace; undo: PadDropUndo; id: string } | null {
  const from = padById(ws, d.pad);
  if (!from || (d.sheet && !from.sheets.includes(d.sheet))) return null;
  const all = padsOf(ws);
  const undo: PadDropUndo = {
    pads: all.flatMap((pad, index) => (pad.id === d.pad || pad.id === d.into ? [{ pad, index }] : [])),
    made: [],
    desks: [...new Set([from.desk, d.desk])].map((desk) => ({ desk, places: ws.padDesks?.[desk], notes: ws.deskNotes?.[desk] })),
  };
  const sheet = d.sheet ?? (from.sheets.length === 1 ? from.sheets[0] : undefined);
  if (d.into) {
    if (!sheet || d.into === d.pad || padById(ws, d.into)?.desk !== d.desk) return null;
    const r = addSheet(ws, d.into, sheet);
    return r.ok ? { ws: raisePad(r.ws, d.into), undo, id: d.into } : null;
  }
  const whole = !d.sheet || from.sheets.length === 1;
  if (whole && from.desk === d.desk) return null;
  const id = whole ? d.pad : d.id;
  let next = whole ? movePadToDesk(ws, d.pad, d.desk, d.place) : tearOut(ws, d.desk, d.sheet!, { id, place: d.place });
  if (next === ws) return null;
  if (!whole) undo.made.push(id);
  next = raisePad(inPadArea(next, id, d.area), id);
  if (d.tree) {
    const { tree, key } = d.tree;
    next = d.area === 'tasks' ? NL.inRealm(next, d.desk, 'tasks', (w) => NT.setNoteTree(w, d.desk, tree, key)) : NT.setNoteTree(next, d.desk, tree, key);
  }
  return { ws: next, undo, id };
}

/** A513 (F-206, Doc V82 Option C2): ein ganzes Pad im Lageplan des Cockpits an einen Platz, ins Dock oder auf einen anderen Desk legen. */
export interface PadSpotAt {
  pad: string;
  desk: string;
  /** Ins Dock dieses Desks; Platz und Bereich zählen dann nicht. */
  dock?: true;
  area: PadArea;
  /** Fehlt der Platz, folgt er beim ersten Zeigen. */
  place?: PadPlace;
  tree?: { tree: T.Node; key: string };
}

/** null = das Pad gibt es nicht oder es liegt schon genau dort. */
export function placePad(ws: Workspace, d: PadSpotAt): { ws: Workspace; undo: PadDropUndo } | null {
  const from = padById(ws, d.pad);
  if (!from) return null;
  const moved = from.desk !== d.desk;
  if (d.dock ? !moved && from.docked : !moved && !d.place && !d.tree) return null;
  const undo: PadDropUndo = {
    pads: [{ pad: from, index: padsOf(ws).indexOf(from) }],
    made: [],
    desks: [...new Set([from.desk, d.desk])].map((desk) => ({ desk, places: ws.padDesks?.[desk], notes: ws.deskNotes?.[desk] })),
  };
  let next = moved ? movePadToDesk(ws, d.pad, d.desk, d.dock ? undefined : d.place) : ws;
  if (d.dock) return { ws: dockPad(next, d.pad, true), undo };
  next = inPadArea(dockPad(next, d.pad, false), d.pad, d.area);
  if (d.place) next = setPlace(next, d.desk, d.pad, d.place);
  if (d.tree) next = NT.setNoteTree(next, d.desk, d.tree.tree, d.tree.key);
  const now = padById(next, d.pad);
  const same = !moved && !from.docked && !!now && !!now.notes === !!from.notes && !!now.tasks === !!from.tasks;
  if (same && (!d.place || JSON.stringify(placeOf(ws, d.desk, d.pad)) === JSON.stringify(placeOf(next, d.desk, d.pad))) && (!d.tree || JSON.stringify(d.tree.tree) === JSON.stringify(NT.noteTreeOf(ws, d.desk, d.tree.key)))) return null;
  return { ws: raisePad(next, d.pad), undo };
}

/** „Rückgängig“: beteiligte Pads, ihre Plätze und die Kacheln beider Desks wie vorher; andere Pads bleiben, wie sie sind. */
export function undoPadDrop(ws: Workspace, u: PadDropUndo): Workspace {
  const ids = new Set([...u.made, ...u.pads.map((x) => x.pad.id)]);
  const pads = padsOf(ws).filter((p) => !ids.has(p.id));
  for (const { pad, index } of u.pads) pads.splice(Math.min(index, pads.length), 0, pad);
  const padDesks = { ...ws.padDesks };
  const deskNotes = { ...ws.deskNotes };
  for (const d of u.desks) {
    if (d.places) padDesks[d.desk] = d.places;
    else delete padDesks[d.desk];
    if (d.notes) deskNotes[d.desk] = d.notes;
    else delete deskNotes[d.desk];
  }
  const next: Workspace = { ...ws, pads, padDesks, deskNotes };
  if (!Object.keys(padDesks).length) delete next.padDesks;
  if (!Object.keys(deskNotes).length) delete next.deskNotes;
  return next;
}

/** Platz im Ziel: gleiche Größe in Pixeln, an der Mausstelle; passt das Pad nicht, wird es kleiner (Z4). */
export function padSpot(size: { w: number; h: number; gx: number; gy: number }, at: { x: number; y: number }, box: { w: number; h: number; gap: number }, min: { w: number; h: number }): PadPlace {
  const w = Math.min(1, Math.max(min.w, size.w + box.gap) / box.w);
  const h = Math.min(1, Math.max(min.h, size.h + box.gap) / box.h);
  const lim = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
  return { x: lim((at.x - box.gap - size.gx) / box.w, 1 - w), y: lim((at.y - box.gap - size.gy) / box.h, 1 - h), w, h };
}
