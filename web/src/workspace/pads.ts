/**
 * F-206 Schritt 3 (V66): Pads – Logik ohne Oberfläche. Ein Pad liegt auf einem Desk und zeigt bis
 * PAD_SHEETS_MAX Sheets; jedes Sheet liegt höchstens in einem Pad (Antwort 20). Plätze gelten je
 * Gerät und Desk (Workspace.padDesks, DEVICE_FIELDS). Entscheidungen: Claude Doc „Pads mit
 * Notizblock und Lageplan“ (P1–P9). Reine Funktionen.
 */
import { isCaseDesk, sheetRealm } from './caseDeskId';
import { switchOf } from './ruleSet';
import type { FRect } from './tree';
import type { NoteView, Pad, PadDesk, PadPlace, Workspace } from './types';
import { createView, deleteView, idsIn, noteById, placeNote, viewById, viewsOf } from './notes';
import { PAD_SHEETS_MAX } from './noteObjects';
import { newId } from './workspace';
import { ZEN_SHEET, docById, isZenSheet, sheetDoc } from './docs';

/** Mindestgröße eines Pads in Pixeln (Doc: 260 × 200). */
export const PAD_MIN = { w: 260, h: 200 } as const;
/** A464: Mindestbreite je Inhalt – ES-zen braucht 320 px, dazu Abstand (8) und Rahmen (6) des Pads; schmaler schnitt das Pad die App rechts ab. */
export const padMinW = (active?: string): number => (isZenSheet(active ?? '') ? 334 : PAD_MIN.w);
/** V74 (Enrico: „schlechte Standardgröße“): Startgröße eines neuen Pads – mindestens so groß, höchstens die Desk-Fläche. */
export const PAD_START = { w: 520, h: 720 } as const;
/** Lageplan: Zonen je Slot (P1, Weg C). */
export type PadZone = 'top' | 'bottom' | 'left' | 'right' | 'full';
export const PAD_ZONES: readonly PadZone[] = ['top', 'bottom', 'left', 'right', 'full'];

export const padsOf = (ws: Workspace): Pad[] => ws.pads ?? [];
export const padById = (ws: Workspace, id: string): Pad | undefined => padsOf(ws).find((p) => p.id === id);
/** Pads eines Desks ('' = Main Desk), in Reihenfolge (zuletzt benutztes zuletzt = oben). */
export const padsOn = (ws: Workspace, desk: string): Pad[] => padsOf(ws).filter((p) => p.desk === desk);
/**
 * Pad, in dem das Sheet liegt. A533 (F-290, P6): Der Desk eines Case darf dasselbe Sheet noch einmal zeigen. Mit `desk` zählt deshalb nur
 * dessen Bereich (alle freien Desks bzw. genau dieser Case), ohne `desk` gehen die freien Desks vor.
 */
export function padWith(ws: Workspace, sheetId: string, desk?: string): Pad | undefined {
  const all = padsOf(ws).filter((p) => p.sheets.includes(sheetId));
  return desk === undefined ? all.find((p) => !isCaseDesk(p.desk)) ?? all[0] : all.find((p) => sheetRealm(p.desk) === sheetRealm(desk));
}

/**
 * A463 (allgemeine Regel): Reiter gibt es noch – Sheet, Dokument (`doc:<Id>`) oder ES-zen. Vorher fragten Herausziehen und
 * „Rückgängig“ nur nach Sheets: Ein herausgezogenes Dokument ergab ein leeres Pad, ein geschlossenes kam nicht zurück.
 */
export const tabAlive = (ws: Workspace, s: string): boolean => {
  const d = sheetDoc(s);
  return isZenSheet(s) || (d ? !!docById(ws, d) : !!viewById(ws, s));
};
/** Steht die Note in diesem Reiter? Dokumente und ES-zen haben keine Notizen. */
const holdsNote = (ws: Workspace, s: string, note: string): boolean => {
  const v = viewById(ws, s);
  return !!v && idsIn(v).includes(note);
};

function withPads(ws: Workspace, pads: Pad[]): Workspace {
  const out: Workspace = { ...ws, pads };
  if (!pads.length) delete out.pads;
  return out;
}

function patchPad(ws: Workspace, id: string, fn: (p: Pad) => Pad): Workspace {
  return withPads(ws, padsOf(ws).map((p) => (p.id === id ? fn(p) : p)));
}

/** Platz des Pads in einer Zone eines Slots (Anteile der Desk-Fläche). */
export function zonePlace(slot: FRect, zone: PadZone): PadPlace {
  const { x, y, w, h } = slot;
  switch (zone) {
    case 'left':
      return { x, y, w: w / 2, h };
    case 'right':
      return { x: x + w / 2, y, w: w / 2, h };
    case 'top':
      return { x, y, w, h: h / 2 };
    case 'bottom':
      return { x, y: y + h / 2, w, h: h / 2 };
    default:
      return { x, y, w, h };
  }
}

/** Platz auf diesem Gerät, falls schon gesetzt. */
export const placeOf = (ws: Workspace, desk: string, padId: string): PadPlace | undefined => ws.padDesks?.[desk]?.places[padId];

/** Platz setzen (Anteile werden in den Desk gerückt). */
export function setPlace(ws: Workspace, desk: string, padId: string, place: PadPlace): Workspace {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const w = Math.min(1, Math.max(0.01, place.w));
  const h = Math.min(1, Math.max(0.01, place.h));
  const p: PadPlace = { x: clamp(Math.min(place.x, 1 - w)), y: clamp(Math.min(place.y, 1 - h)), w, h };
  const d = ws.padDesks?.[desk] ?? { places: {} };
  return { ...ws, padDesks: { ...ws.padDesks, [desk]: { ...d, places: { ...d.places, [padId]: p } } } };
}

function dropPlace(ws: Workspace, padId: string): Workspace {
  if (!ws.padDesks) return ws;
  const out: Record<string, NonNullable<Workspace['padDesks']>[string]> = {};
  for (const [desk, d] of Object.entries(ws.padDesks)) {
    const { [padId]: _gone, ...places } = d.places;
    if (Object.keys(places).length || d.dock || d.dockOff || d.notes) out[desk] = { ...d, places };
  }
  const next: Workspace = { ...ws, padDesks: out };
  if (!Object.keys(out).length) delete next.padDesks;
  return next;
}

/** Neues Pad auf einem Desk mit diesen Sheets (Sheets aus anderen Pads werden dort herausgenommen). */
export function createPad(ws: Workspace, desk: string, sheets: string[], opts: { id?: string; from?: string; place?: PadPlace } = {}): { ws: Workspace; id: string } {
  const id = opts.id ?? newId();
  const list = [...new Set(sheets.filter((s) => tabAlive(ws, s)))].slice(0, PAD_SHEETS_MAX);
  let next = ws;
  for (const s of list) {
    const other = padWith(next, s, desk);
    if (other) next = takeOut(next, other.id, s);
  }
  const pad: Pad = { id, desk, sheets: list, active: list[0] ?? '', ...(opts.from ? { from: opts.from } : {}) };
  next = withPads(next, [...padsOf(next), pad]);
  if (opts.place) next = setPlace(next, desk, id, opts.place);
  return { ws: next, id };
}

/**
 * V162 (Enrico 15:43): Reiter herausziehen – das Sheet verlässt sein Pad und wird ein eigenes Pad (oben, an `place`;
 * im Notes & Docs Desk `notes`). Ein Pad mit nur diesem Reiter bleibt, wie es ist – dann versetzt man das Pad selbst.
 */
export function tearOut(ws: Workspace, desk: string, sheetId: string, opts: { id: string; place?: PadPlace; notes?: boolean }): Workspace {
  const from = padWith(ws, sheetId, desk);
  if (!from || from.sheets.length < 2) return ws;
  const r = createPad(ws, desk, [sheetId], { id: opts.id, place: opts.place, ...(from.from ? { from: from.from } : {}) });
  return opts.notes ? setNotesOnly(r.ws, [r.id], true) : r.ws;
}

/** Sheet aus einem Pad nehmen, ohne es zu löschen; ein leeres Pad verschwindet. */
function takeOut(ws: Workspace, padId: string, sheetId: string): Workspace {
  const p = padById(ws, padId);
  if (!p?.sheets.includes(sheetId)) return ws;
  const sheets = p.sheets.filter((s) => s !== sheetId);
  if (!sheets.length) return dropPlace(withPads(ws, padsOf(ws).filter((x) => x.id !== padId)), padId);
  const i = p.sheets.indexOf(sheetId);
  const active = p.active === sheetId ? sheets[Math.min(i, sheets.length - 1)] : p.active;
  return patchPad(ws, padId, (x) => ({ ...x, sheets, active }));
}

/** Sheet ist leer (keine Notes) – wird beim Schließen still verworfen. */
export const isEmptySheet = (v: NoteView | undefined) => !!v && idsIn(v).length === 0;
/** F-218 A7 (V92): leeres Sheet beim Schließen verwerfen (Werk) oder behalten. */
const dropEmpty = (ws: Workspace, v: NoteView | undefined) => isEmptySheet(v) && !padWith(ws, v!.id) && switchOf(ws, 'emptySheet') === 'drop';

export type AddSheetResult = { ok: true; ws: Workspace } | { ok: false; reason: 'missing' | 'full' };

/** Sheet als Reiter in ein Pad legen (aus einem anderen Pad wird es geholt – „Hierher holen“) und zeigen. */
export function addSheet(ws: Workspace, padId: string, sheetId: string, index?: number): AddSheetResult {
  const p = padById(ws, padId);
  // V193 (W8): auch ein Dokument-Reiter `doc:<Id>`
  if (!p || !tabAlive(ws, sheetId)) return { ok: false, reason: 'missing' };
  if (p.sheets.includes(sheetId)) return { ok: true, ws: patchPad(ws, padId, (x) => ({ ...x, active: sheetId })) };
  if (p.sheets.length >= PAD_SHEETS_MAX) return { ok: false, reason: 'full' };
  const other = padWith(ws, sheetId, p.desk);
  let next = other ? takeOut(ws, other.id, sheetId) : ws;
  next = patchPad(next, padId, (x) => {
    const sheets = [...x.sheets];
    sheets.splice(index === undefined ? sheets.length : Math.max(0, Math.min(index, sheets.length)), 0, sheetId);
    return { ...x, sheets, active: sheetId };
  });
  return { ok: true, ws: next };
}

/** Reiter wählen. */
export function showSheet(ws: Workspace, padId: string, sheetId: string): Workspace {
  const p = padById(ws, padId);
  return p?.sheets.includes(sheetId) && p.active !== sheetId ? patchPad(ws, padId, (x) => ({ ...x, active: sheetId })) : ws;
}

/** Reiter verschieben. */
export function moveSheet(ws: Workspace, padId: string, sheetId: string, index: number): Workspace {
  const p = padById(ws, padId);
  if (!p?.sheets.includes(sheetId)) return ws;
  const sheets = p.sheets.filter((s) => s !== sheetId);
  sheets.splice(Math.max(0, Math.min(index, sheets.length)), 0, sheetId);
  return patchPad(ws, padId, (x) => ({ ...x, sheets }));
}

/** Sheet schließen: aus dem Pad nehmen; ein leeres Sheet wird still verworfen, ein leeres Pad verschwindet. */
export function closeSheet(ws: Workspace, padId: string, sheetId: string): Workspace {
  const next = takeOut(ws, padId, sheetId);
  return dropEmpty(next, viewById(next, sheetId)) ? (deleteView(next, sheetId)?.ws ?? next) : next;
}

/** Pad schließen: nichts wird gelöscht außer leeren Sheets. */
export function closePad(ws: Workspace, padId: string): Workspace {
  const p = padById(ws, padId);
  if (!p) return ws;
  let next = dropPlace(withPads(ws, padsOf(ws).filter((x) => x.id !== padId)), padId);
  for (const s of p.sheets) if (dropEmpty(next, viewById(next, s))) next = deleteView(next, s)?.ws ?? next;
  return next;
}

/**
 * A486 (Enrico 23.12. 19:12 „jetzt ist im Main Desk ein Notizblock 8 offen“): Zieht ein Pad auf einen Desk, macht der
 * Lückenfüller dort Platz – aber nur, solange er unberührt ist. Umbenannt, befüllt oder mit einem zweiten Sheet bleibt er.
 */
export function dropFillers(ws: Workspace, desks: readonly string[]): Workspace {
  let next = ws;
  for (const p of padsOf(ws)) {
    if (!p.filler || !desks.includes(p.desk) || p.sheets.length !== 1 || !isEmptySheet(viewById(next, p.sheets[0]))) continue;
    if (!padsOn(next, p.desk).some((x) => x.id !== p.id && !x.tasks)) continue;
    next = dropPlace(withPads(next, padsOf(next).filter((x) => x.id !== p.id)), p.id);
    next = deleteView(next, p.sheets[0])?.ws ?? next;
  }
  return next;
}
/** Der Notizblock gehört ab jetzt Enrico (z. B. umbenannt) und macht keinen Platz mehr. */
export const keepFiller = (ws: Workspace, sheetId: string): Workspace =>
  padsOf(ws).some((p) => p.filler && p.sheets.includes(sheetId))
    ? withPads(ws, padsOf(ws).map((p) => { if (!p.filler || !p.sheets.includes(sheetId)) return p; const { filler: _x, ...rest } = p; return rest; })) // eslint-disable-line @typescript-eslint/no-unused-vars
    : ws;

/** Pad nach oben holen (zuletzt in der Liste = oben, aktiv). */
export function raisePad(ws: Workspace, padId: string): Workspace {
  const pads = padsOf(ws);
  const p = pads.find((x) => x.id === padId);
  if (!p || pads[pads.length - 1] === p) return ws;
  return withPads(ws, [...pads.filter((x) => x !== p), p]);
}

/** Oberstes (aktives) Pad eines Desks. */
export const topPad = (ws: Workspace, desk: string): Pad | undefined => padsOn(ws, desk).at(-1);
/**
 * V271 (Regel: Neues erscheint dort, wo man gerade ist): Bereich, in dem ein Pad sichtbar ist. „float“ = frei über den
 * Portalen (Source Desk, Project Desk) – ohne Kennzeichen „notes“ bzw. „tasks“; ins Dock gelegte zählen überall.
 */
export type PadArea = 'float' | 'notes' | 'tasks';
export const inArea = (p: Pad, area: PadArea): boolean => !!p.docked || (area === 'notes' ? !!p.notes : area === 'tasks' ? !!p.tasks : !p.notes && !p.tasks);
/** Oberstes Pad des Desks, das im Bereich sichtbar ist (ohne Bereich: wie `topPad`). */
export const topPadIn = (ws: Workspace, desk: string, area?: PadArea): Pad | undefined => (area ? padsOn(ws, desk).filter((p) => inArea(p, area)).at(-1) : topPad(ws, desk));

/** Pad und Sheet, in denen eine Note bzw. ein Sheet gerade offen ist (Suche: „schon offen“). */
export function padShowing(ws: Workspace, ref: { note?: string; view?: string }): { pad: Pad; sheet: string } | null {
  for (const p of [...padsOf(ws)].reverse()) {
    const s = ref.view ? p.sheets.find((id) => id === ref.view) : p.sheets.find((id) => holdsNote(ws, id, ref.note ?? ''));
    if (s) return { pad: p, sheet: s };
  }
  return null;
}

export type OpenInPadResult =
  | { result: 'shown' | 'opened'; ws: Workspace; pad: string; sheet: string }
  | { result: 'missing'; ws: Workspace };

/** Name für einen neuen Notizblock (eindeutig unter den Sheets). */
function blockName(ws: Workspace, base = 'Notizblock'): string {
  const names = new Set(viewsOf(ws).map((v) => v.name));
  if (!names.has(base)) return base;
  let i = 2;
  while (names.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}

/**
 * P3: Note öffnen. Liegt sie in einem Sheet eines Pads: dorthin („shown“). Sonst kommt sie in den
 * Notizblock des obersten Pads auf dem Desk (aktives Sheet, wenn es ein Notizblock ist, sonst der
 * erste Notizblock, sonst ein neuer Reiter); ohne Pad oder bei vollem Pad: neues Pad mit Notizblock.
 */
export function openNoteInPad(ws: Workspace, desk: string, noteId: string, opts: { makeId?: () => string; area?: PadArea } = {}): OpenInPadResult {
  if (!noteById(ws, noteId)) return { result: 'missing', ws };
  // V274 (F-267, Regel „Geöffnetes ist sichtbar“): mit Bereich zählen nur Pads, die dort zu sehen sind. Liegt die Notiz
  // schon in einem Pad aus Notes & Docs, dem Task Desk oder einem anderen Desk, kommt sie hier in ein sichtbares Pad –
  // sonst würde sie nur „gezeigt“, ohne dass man sie sieht.
  const pool = opts.area ? padsOn(ws, desk).filter((p) => inArea(p, opts.area!)).reverse() : [...padsOn(ws, desk).reverse(), ...padsOf(ws).filter((x) => x.desk !== desk)];
  for (const p of pool) {
    const s = p.sheets.find((id) => holdsNote(ws, id, noteId));
    if (s) return { result: 'shown', ws: raisePad(showSheet(ws, p.id, s), p.id), pad: p.id, sheet: s };
  }
  const make = opts.makeId ?? newId;
  const top = topPadIn(ws, desk, opts.area);
  // V67: lieber den eigenen (geschlossenen) Notizblock der Note wieder öffnen als einen neuen anlegen.
  // V278 (F-267, allgemeine Regel „Ansehen verändert nichts“): auch wenn schon ein Pad offen ist – vorher wurde die Notiz
  // zusätzlich in das gerade sichtbare Sheet eingetragen (Portal-Kopf „Notizen zu dieser Seite“ › vorhandene Notiz).
  // Eingetragen wird sie nur noch, wenn sie in keinem freien Notizblock steht.
  const own = viewsOf(ws).find((v) => v.kind === 'block' && !padWith(ws, v.id, desk) && idsIn(v).includes(noteId));
  if (own) return openSheetInPad(ws, desk, own.id, { makeId: make, area: opts.area });
  let next = ws;
  let pad = top?.id;
  let sheet: string | undefined;
  if (top) {
    const blocks = top.sheets.filter((s) => viewById(ws, s)?.kind === 'block');
    sheet = blocks.includes(top.active) ? top.active : blocks[0];
    if (!sheet && top.sheets.length < PAD_SHEETS_MAX) {
      const v = createView(next, 'block', blockName(next), { makeId: make });
      next = (addSheet(v.ws, top.id, v.id) as { ws: Workspace }).ws;
      sheet = v.id;
    }
  }
  if (!sheet || !pad) {
    const v = createView(next, 'block', blockName(next), { makeId: make });
    const c = createPad(v.ws, desk, [v.id], { id: make() });
    next = opts.area === 'notes' ? setNotesOnly(c.ws, [c.id], true) : c.ws;
    pad = c.id;
    sheet = v.id;
  }
  const placed = placeNote(next, noteId, { view: sheet });
  if (!placed.ok) return { result: 'missing', ws };
  next = raisePad(showSheet(placed.ws, pad, sheet), pad);
  return { result: 'opened', ws: next, pad, sheet };
}

/** P3: Sheet öffnen – offen: dorthin; sonst Reiter im obersten Pad (bei 9 Sheets oder ohne Pad: neues Pad). */
export function openSheetInPad(ws: Workspace, desk: string, sheetId: string, opts: { makeId?: () => string; own?: boolean; area?: PadArea } = {}): OpenInPadResult {
  if (!viewById(ws, sheetId)) return { result: 'missing', ws };
  const there = padWith(ws, sheetId, desk);
  if (there) return { result: 'shown', ws: raisePad(showSheet(ws, there.id, sheetId), there.id), pad: there.id, sheet: sheetId };
  // V191 (F-250, L1): im Task Desk bekommt jedes neu geöffnete Sheet eine eigene Kachel (eigenes Pad)
  const top = opts.own ? undefined : topPadIn(ws, desk, opts.area);
  if (top) {
    const r = addSheet(ws, top.id, sheetId);
    if (r.ok) return { result: 'opened', ws: raisePad(r.ws, top.id), pad: top.id, sheet: sheetId };
  }
  const c = createPad(ws, desk, [sheetId], { id: (opts.makeId ?? newId)() });
  return { result: 'opened', ws: c.ws, pad: c.id, sheet: sheetId };
}

/**
 * P5: Umstieg der Notiz-Tabs (einmalig). Je Portal mit Notiz- oder Sheet-Tabs entsteht ein Pad auf
 * seinem Desk; Sheet-Tabs werden Reiter, einzelne Notes kommen in „Notizblock (Portalname)“. Die
 * Tabs verschwinden; war es der letzte, bleibt ein leerer Tab. `from` am Pad merkt das Portal für
 * den ersten Platz (rechte Hälfte seines Slots).
 */
export function migrateNoteTabs(ws: Workspace, opts: { makeId?: () => string } = {}): { ws: Workspace; pads: number } {
  const make = opts.makeId ?? newId;
  let next = ws;
  let count = 0;
  for (const panel of ws.panels) {
    const noteTabs = panel.tabs.filter((t) => !t.url && (t.note || t.view));
    if (!noteTabs.length) continue;
    const sheets: string[] = [];
    const notes = noteTabs.map((t) => t.note).filter((n): n is string => !!n && !!noteById(next, n));
    if (notes.length) {
      const v = createView(next, 'block', `Notizblock (${panel.name})`, { makeId: make });
      next = v.ws;
      for (const n of notes) {
        const r = placeNote(next, n, { view: v.id });
        if (r.ok) next = r.ws;
      }
      sheets.push(v.id);
    }
    for (const t of noteTabs) if (t.view && viewById(next, t.view) && !sheets.includes(t.view) && !padWith(next, t.view)) sheets.push(t.view);
    // überzählige Sheets (mehr als 9) bekommen ein weiteres Pad
    for (let i = 0; i < sheets.length; i += PAD_SHEETS_MAX) {
      next = createPad(next, panel.win ?? '', sheets.slice(i, i + PAD_SHEETS_MAX), { id: make(), from: panel.id }).ws;
      count++;
    }
    const keep = panel.tabs.filter((t) => !noteTabs.includes(t));
    const tabs = keep.length ? keep : [{ id: noteTabs[0].id }];
    const activeTab = tabs.some((t) => t.id === panel.activeTab) ? panel.activeTab : tabs[0].id;
    next = { ...next, panels: next.panels.map((p) => (p.id === panel.id ? { ...p, tabs, activeTab } : p)) };
  }
  return { ws: next, pads: count };
}

// ---------------------------------------------------------------- F-215 (V70): Zuletzt genutzt je Pad
export const RECENT_MAX = 5;
export type RecentRef = { kind: 'note'; id: string; sheet: string } | { kind: 'sheet'; id: string };

/** Note bzw. Sheet als zuletzt genutzt vermerken (neueste zuerst, ohne Doppel, höchstens 5). */
export function touchRecent(ws: Workspace, padId: string, ref: { note?: string; sheet?: string }): Workspace {
  const key = ref.note ? `n:${ref.note}` : ref.sheet ? `s:${ref.sheet}` : '';
  const p = padById(ws, padId);
  if (!key || !p || p.recent?.[0] === key) return ws;
  const recent = [key, ...(p.recent ?? []).filter((k) => k !== key)].slice(0, RECENT_MAX);
  return patchPad(ws, padId, (x) => ({ ...x, recent }));
}

/** Zuletzt genutzt, soweit noch in diesem Pad vorhanden; ohne das gerade Sichtbare. */
export function recentIn(ws: Workspace, padId: string, now: { note?: string; sheet?: string } = {}): RecentRef[] {
  const p = padById(ws, padId);
  if (!p) return [];
  const out: RecentRef[] = [];
  for (const k of p.recent ?? []) {
    const id = k.slice(2);
    if (k.startsWith('s:')) {
      if (p.sheets.includes(id) && viewById(ws, id) && !(id === now.sheet && !now.note)) out.push({ kind: 'sheet', id });
    } else {
      const sheet = p.sheets.find((s) => idsIn(viewById(ws, s)!).includes(id));
      if (sheet && noteById(ws, id) && id !== now.note) out.push({ kind: 'note', id, sheet });
    }
  }
  return out;
}

// ---------------------------------------------------------------- F-206 Schritt 4 (V81): Dock
// Entscheidungen: Claude Doc „F-206 V81 – Dock (Schritt 4) mit Steuerknopf (K5)“, D1–D12.
/** D4: Breite des Docks in px – ab Werk 360, 260 bis halbe Desk-Breite. */
export const DOCK_W = { min: 260, start: 360 } as const;
/** D1: eingeklappt zur Lasche. */
export const DOCK_TAB_W = 40;

/** Pads im Dock dieses Desks (Reihenfolge = Stapel, zuletzt = gezeigt). */
/**
 * V190 (Enrico 11:52: „Die Aufgaben-Pads aus Tasks bleiben alle in den anderen Bereichen bestehen. Die müssen da in einem
 * Dock abgelegt werden“): mit `tasks` (true = Task Desk, false = Source/Project Desk) stehen die Pads des jeweils
 * anderen Bereichs zusätzlich im Dock – ohne dass sie dafür verändert werden.
 */
export const dockedOn = (ws: Workspace, desk: string, tasks?: boolean): Pad[] => padsOn(ws, desk).filter((p) => p.docked || (tasks !== undefined && !p.notes && !!p.tasks !== tasks));
/** V103 (Enrico): Pads für Desk- und Project Desk – ohne die aus dem Notes & Docs Desk; V190: `tasks` = nur die des Task Desks bzw. nur die anderen. */
export const deskPadsOn = (ws: Workspace, desk: string, tasks = false): Pad[] => padsOn(ws, desk).filter((p) => !p.notes && !!p.tasks === tasks);
/** V190: Pads als „aus dem Task Desk“ markieren bzw. lösen (ins Dock gelegte gehören allen Bereichen). */
export function setTasksOnly(ws: Workspace, ids: readonly string[], on: boolean): Workspace {
  const set = new Set(ids);
  let changed = false;
  const pads = padsOf(ws).map((p) => {
    if (!set.has(p.id) || !!p.tasks === on || (on && (p.docked || p.notes))) return p;
    changed = true;
    if (on) return { ...p, tasks: true as const };
    const { tasks: _t, ...rest } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
    return rest;
  });
  return changed ? withPads(ws, pads) : ws;
}
/** V103: Pads als „aus dem Notes & Docs Desk“ markieren bzw. in den Desk holen (ins Dock gelegte gehören immer zum Desk). */
export function setNotesOnly(ws: Workspace, ids: readonly string[], on: boolean): Workspace {
  const set = new Set(ids);
  let changed = false;
  const pads = padsOf(ws).map((p) => {
    if (!set.has(p.id) || !!p.notes === on || (on && p.docked)) return p;
    changed = true;
    if (on) return { ...p, notes: true as const };
    const { notes: _n, ...rest } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
    return rest;
  });
  return changed ? withPads(ws, pads) : ws;
}
/** D1: Das Dock zeigt ein Pad – das zuletzt nach oben geholte. */
export const dockFront = (ws: Workspace, desk: string): Pad | undefined => dockedOn(ws, desk).at(-1);

export interface DockState {
  edge: 'right';
  w: number;
  folded: boolean;
  off: boolean;
}

/** Zustand des Docks auf diesem Gerät (D3: vorerst immer rechts). */
export function dockOf(ws: Workspace, desk: string): DockState {
  const d = ws.padDesks?.[desk];
  return { edge: 'right', w: d?.dock?.w ?? DOCK_W.start, folded: d?.dock?.folded !== false, off: d?.dockOff === true };
}

/** D4: Breite in die Grenzen rücken (260 px bis halbe Desk-Breite; ist der Desk zu schmal, gilt die Hälfte). */
export function clampDockW(w: number, deskW: number): number {
  const max = Math.max(DOCK_TAB_W, Math.floor(deskW / 2));
  return Math.round(Math.min(max, Math.max(Math.min(DOCK_W.min, max), w)));
}

/** D2: Streifen, den das Dock vom Desk nimmt (px): weg/leer 0, eingeklappt 40, sonst die Breite. */
export function dockBand(ws: Workspace, desk: string, deskW: number): number {
  const s = dockOf(ws, desk);
  if (s.off || !dockedOn(ws, desk).length || deskW <= 0) return 0;
  return s.folded ? Math.min(DOCK_TAB_W, deskW) : clampDockW(s.w, deskW);
}

function patchDesk(ws: Workspace, desk: string, fn: (d: PadDesk) => PadDesk): Workspace {
  const d = fn(ws.padDesks?.[desk] ?? { places: {} });
  return { ...ws, padDesks: { ...ws.padDesks, [desk]: d } };
}

/** Breite bzw. eingeklappt setzen (geräteeigen). */
export function setDock(ws: Workspace, desk: string, patch: { w?: number; folded?: boolean }): Workspace {
  return patchDesk(ws, desk, (d) => {
    const cur = d.dock ?? { edge: 'right' as const, at: 0 };
    const next = { ...cur, ...(patch.w !== undefined ? { w: Math.round(patch.w) } : {}) };
    if (patch.folded !== undefined) {
      // V103 (Enrico): eingeklappt ist der Normalzustand (fehlt = eingeklappt), ausgeklappt wird gemerkt
      if (patch.folded) delete next.folded;
      else next.folded = false;
    }
    return { ...d, dock: next };
  });
}

/** D8: Dock ein- bzw. wegschalten (die Pads bleiben im Dock). */
export function setDockOff(ws: Workspace, desk: string, off: boolean): Workspace {
  return patchDesk(ws, desk, (d) => {
    const { dockOff: _o, ...rest } = d;
    return off ? { ...rest, dockOff: true } : rest;
  });
}

/**
 * D5/D6: Pad ins Dock bzw. heraus. Der Platz auf dem Desk bleibt gespeichert – so kommt ein gelöstes
 * Pad an seinen letzten Platz zurück. Ins Dock: das Pad wird gezeigt, das Dock eingeschaltet und
 * ausgeklappt. Heraus: es kommt nach oben.
 */
export function dockPad(ws: Workspace, padId: string, on: boolean): Workspace {
  const p = padById(ws, padId);
  // V190: ein Pad des anderen Bereichs steht nur im Dock – „heraus“ holt es in diesen Bereich (Markierung weg)
  if (p && !on && !p.docked && p.tasks) return raisePad(patchPad(ws, padId, ({ tasks: _t, ...rest }) => rest), padId); // eslint-disable-line @typescript-eslint/no-unused-vars
  if (!p || !!p.docked === on) return ws;
  let next = patchPad(ws, padId, (x) => {
    const { docked: _d, notes: _n, tasks: _t, ...rest } = x; // eslint-disable-line @typescript-eslint/no-unused-vars
    // V103: ins Dock gelegt = gehört zum Desk
    return on ? { ...rest, docked: true } : x.notes ? { ...rest, notes: true } : rest;
  });
  next = raisePad(next, padId);
  // V103 (Enrico): Das Dock bleibt im Normalzustand eingeklappt – ins Dock legen klappt es nicht mehr auf
  if (on) next = setDockOff(next, p.desk, false);
  return next;
}

/** D5/D6: alle Pads eines Desks ins Dock bzw. alle verteilen. Ins Dock: das bisher oberste bleibt vorn. */
export function dockAll(ws: Workspace, desk: string, on: boolean): Workspace {
  // V103: Pads aus dem Notes & Docs Desk bleiben dort
  const list = padsOn(ws, desk).filter((p) => !!p.docked !== on && !p.notes);
  if (!list.length) return ws;
  const ids = new Set(list.map((p) => p.id));
  let next = withPads(
    ws,
    padsOf(ws).map((p) => {
      if (!ids.has(p.id)) return p;
      const { docked: _d, ...rest } = p;
      return on ? { ...rest, docked: true } : rest;
    }),
  );
  if (on) next = setDockOff(next, desk, false);
  return next;
}

/** V83 (F-206 Schritt 5, N4): Lage der Pads eines Desks für das Rad „Pads“ (Verteilt · Im Dock · Ausgeblendet). */
export type PadsShow = 'spread' | 'dock' | 'hidden' | 'mixed' | 'none';
/**
 * `loose` = schwebende Pads, `docked` = Pads im Dock, `hidden` = schwebende ausgeblendet, `dockOff` = Dock weggeschaltet.
 * Verteilt: nichts im Dock, schwebende sichtbar. Im Dock: alle im Dock, Dock da. Ausgeblendet: nichts sichtbar.
 * Alles andere (z. B. einige verteilt, andere im Dock) = Gemischt – das Rad steht dann zwischen den Rasten.
 */
export function padsShow(loose: number, docked: number, hidden: boolean, dockOff: boolean): PadsShow {
  if (loose + docked === 0) return 'none';
  const looseSeen = loose > 0 && !hidden;
  const dockSeen = docked > 0 && !dockOff;
  if (!looseSeen && !dockSeen) return 'hidden';
  if (docked === 0) return 'spread';
  if (loose === 0 && dockSeen) return 'dock';
  return 'mixed';
}

// ---------------------------------------------------------------- F-206 Schritt 5 (V85): Cockpit „Notizen“
// Entscheidungen: Claude Doc „F-206 V82 – Knopf „Notes & Tasks“ und Cockpit (Schritt 5)“, N8–N10.

/**
 * N10: Pad auf einen anderen Desk verschieben. Es kommt schwebend (nicht im Dock) oben auf den Ziel-Desk;
 * `place` = Platz dort (über dem aktiven Slot, wenn der Aufrufer ihn kennt), sonst bekommt es beim
 * ersten Zeigen seinen Platz. Der alte Platz entfällt, `from` (Umstieg) gilt nicht mehr.
 */
export function movePadToDesk(ws: Workspace, padId: string, desk: string, place?: PadPlace): Workspace {
  const p = padById(ws, padId);
  if (!p || p.desk === desk) return ws;
  const { docked: _d, from: _f, ...rest } = p;
  const moved: Pad = { ...rest, desk };
  let next = dropPlace(withPads(ws, [...padsOf(ws).filter((x) => x.id !== padId), moved]), padId);
  if (place) next = setPlace(next, desk, padId, place);
  return next;
}

/** N8: Zustand eines Pads zum Wiederherstellen nach „Schließen“ (Rückgängig) – Pad, Stapelplatz, Plätze, leere Sheets. */
export interface PadUndo {
  pad: Pad;
  index: number;
  places: Record<string, PadPlace>;
  views: { view: NoteView; index: number }[];
}

export function padUndoOf(ws: Workspace, padId: string): PadUndo | null {
  const pads = padsOf(ws);
  const index = pads.findIndex((p) => p.id === padId);
  if (index < 0) return null;
  const pad = pads[index];
  const places: Record<string, PadPlace> = {};
  for (const [desk, d] of Object.entries(ws.padDesks ?? {})) if (d.places[padId]) places[desk] = d.places[padId];
  const all = viewsOf(ws);
  const views = pad.sheets.flatMap((s) => {
    const i = all.findIndex((v) => v.id === s);
    return i >= 0 && isEmptySheet(all[i]) ? [{ view: all[i], index: i }] : [];
  });
  return { pad, index, places, views };
}

/** Rückgängig für „Pad schließen“: leere Sheets, Pad (an seinem Stapelplatz) und Plätze kommen zurück. */
export function restorePad(ws: Workspace, u: PadUndo): Workspace {
  const still = padById(ws, u.pad.id);
  if (still) {
    // V266 (allgemeine Regel): gibt es das Pad noch (z. B. weil im Feierabend nur die sichtbaren Sheets geschlossen
    // wurden), kommen die Sheets an ihre alte Stelle zurück
    const back = u.pad.sheets.filter((s) => !still.sheets.includes(s) && tabAlive(ws, s) && !padWith(ws, s, u.pad.desk));
    if (!back.length) return ws;
    const sheets = [...still.sheets];
    for (const s of back) sheets.splice(Math.min(u.pad.sheets.indexOf(s), sheets.length), 0, s);
    return patchPad(ws, still.id, (x) => ({ ...x, sheets, active: back.includes(u.pad.active) ? u.pad.active : x.active }));
  }
  const views = [...viewsOf(ws)];
  for (const { view, index } of u.views) if (!views.some((v) => v.id === view.id)) views.splice(Math.min(index, views.length), 0, view);
  // Sheets, die es inzwischen nicht mehr gibt oder die in einem anderen Pad liegen, bleiben weg
  const sheets = u.pad.sheets.filter((s) => (views.some((v) => v.id === s) || tabAlive(ws, s)) && !padWith(ws, s, u.pad.desk));
  if (!sheets.length) return ws;
  const pad: Pad = { ...u.pad, sheets, active: sheets.includes(u.pad.active) ? u.pad.active : sheets[0] };
  const pads = [...padsOf(ws)];
  pads.splice(Math.min(u.index, pads.length), 0, pad);
  let next: Workspace = { ...withPads(ws, pads), noteViews: views };
  for (const [desk, place] of Object.entries(u.places)) next = setPlace(next, desk, pad.id, place);
  return next;
}

/** Name des Reiters mit ES-zen – ein Eigenname, in jeder Sprache gleich. */
export const ZEN_NAME = 'ES-zen';
/** A463: ES-zen als Reiter in ein vorhandenes Pad (`pad`) oder in ein neues (`id`, `place`) legen; ein volles Pad ändert nichts. */
export function openZenPad(ws: Workspace, desk: string, o: { pad?: string; id: string; place?: PadPlace }): Workspace {
  if (o.pad) {
    const r = addSheet(ws, o.pad, ZEN_SHEET);
    return r.ok ? raisePad(r.ws, o.pad) : ws;
  }
  return createPad(ws, desk, [ZEN_SHEET], { id: o.id, place: o.place }).ws;
}

/** Name eines Pads für Listen und Ansagen: Name des sichtbaren Sheets. */
export const padTitle = (ws: Workspace, p: Pad): string => sheetTitle(ws, p.active) ?? sheetTitle(ws, p.sheets[0] ?? '') ?? 'Pad';

/** V193 (W8): Name eines Reiters – Sheet oder Dokument (`doc:<Id>`). */
export function sheetTitle(ws: Workspace, s: string): string | undefined {
  if (isZenSheet(s)) return ZEN_NAME;
  const d = sheetDoc(s);
  return d ? docById(ws, d)?.name : viewById(ws, s)?.name;
}

/**
 * V167 (Enrico: Rad „Sheet“ im Portal nach Pad gruppieren): alle Sheets in der Reihenfolge der Pads
 * (je Pad in Reiter-Reihenfolge), Sheets ohne Pad zuletzt. `pad` = Name des Pads (`padTitle`), fehlt ohne Pad.
 */
export function sheetsByPad(ws: Workspace): { view: NoteView; pad?: string }[] {
  const out: { view: NoteView; pad?: string }[] = [];
  const seen = new Set<string>();
  for (const p of padsOf(ws)) {
    const title = padTitle(ws, p);
    for (const id of p.sheets) {
      const v = viewById(ws, id);
      if (v && !seen.has(id)) (seen.add(id), out.push({ view: v, pad: title }));
    }
  }
  for (const v of viewsOf(ws)) if (!seen.has(v.id)) out.push({ view: v });
  return out;
}

/** N8: Rückgängig für „Sheet schließen“ – letztes Sheet: wie „Pad schließen“; sonst Reiter an seinen Platz zurück. */
export type SheetUndo = { pad: PadUndo } | { padId: string; sheet: string; index: number; active: boolean; view?: { view: NoteView; index: number } };

export function sheetUndoOf(ws: Workspace, padId: string, sheetId: string): SheetUndo | null {
  const p = padById(ws, padId);
  if (!p?.sheets.includes(sheetId)) return null;
  if (p.sheets.length === 1) {
    const u = padUndoOf(ws, padId);
    return u ? { pad: u } : null;
  }
  const all = viewsOf(ws);
  const vi = all.findIndex((v) => v.id === sheetId);
  return { padId, sheet: sheetId, index: p.sheets.indexOf(sheetId), active: p.active === sheetId, ...(vi >= 0 && isEmptySheet(all[vi]) ? { view: { view: all[vi], index: vi } } : {}) };
}

export function restoreSheet(ws: Workspace, u: SheetUndo): Workspace {
  if ('pad' in u) return restorePad(ws, u.pad);
  let next = ws;
  if (u.view && !viewById(next, u.view.view.id)) {
    const views = [...viewsOf(next)];
    views.splice(Math.min(u.view.index, views.length), 0, u.view.view);
    next = { ...next, noteViews: views };
  }
  const r = addSheet(next, u.padId, u.sheet, u.index);
  if (!r.ok) return ws;
  const p = padById(ws, u.padId);
  return u.active || !p ? r.ws : patchPad(r.ws, u.padId, (x) => ({ ...x, active: p.active }));
}

/**
 * V87 (Enrico): Im Notes & Docs Desk liegen alle Pads des Desks verteilt im Raster (wie „Gleich verteilen“ bei Slots)
 * statt nur das oberste als Vollbild. Spalten = ⌈√n⌉, Reihen = ⌈n / Spalten⌉; die letzte Reihe wird breiter.
 * Freie Anordnung kommt mit dem Lageplan (F-210).
 */
export function noteTiles(n: number): { x: number; y: number; w: number; h: number }[] {
  if (n <= 0) return [];
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    for (let c = 0; c < inRow; c++) out.push({ x: c / inRow, y: r / rows, w: 1 / inRow, h: 1 / rows });
  }
  return out;
}
