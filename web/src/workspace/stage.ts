/**
 * F-207 Main Stage (V96, Entscheidungs-Doc „F-206 V96 – Main Stage, Library-Umschalter …“, Antworten: alle Vorschläge).
 * S1/M2: genau eine Main Stage je Desk ('' = Main Desk); eine neue löst die alte ab (Rückgängig am Ort).
 * M3/M6: fest im Layout (nicht verschieben, tauschen, schließen), Mindestgröße in px; „auf allen Desks“ ist Stufe 2.
 * M4: Pads liegen nie über der Stage – ein Platz, der sie überdeckt, rückt an den nächsten freien Rand daneben.
 * M9: nur im Source Desk (im Notes & Docs Desk gibt es keine Stage).
 * Stufe 2 (V202, Doc „V202 – Main Stage auf allen Desks“, Option C, M1–M13): eine Stage darf „auf allen Desks“ stehen –
 * dort an derselben Seite mit demselben Anteil, die Slots des anderen Desks rücken in den Rest; dessen eigene Stage ruht.
 */
import type { DeskNotes, PadPlace, StageShare, Workspace } from './types';
import { type FRect, type Min, type Node, rects, setLeafSize } from './tree';

export type Stage = NonNullable<DeskNotes['stage']>;

const EPS = 1e-6;

export const stageOf = (ws: Workspace, desk: string): Stage | undefined => ws.deskNotes?.[desk]?.stage;
export const isStage = (ws: Workspace, desk: string, area: string): boolean => stageOf(ws, desk)?.area === area;

function withStage(ws: Workspace, desk: string, stage: Stage | undefined): Workspace {
  const dn: DeskNotes = { ...ws.deskNotes?.[desk] };
  if (stage) dn.stage = stage;
  else delete dn.stage;
  const all = { ...ws.deskNotes };
  if (Object.keys(dn).length) all[desk] = dn;
  else delete all[desk];
  const out: Workspace = { ...ws, deskNotes: all };
  if (!Object.keys(all).length) delete out.deskNotes;
  return out;
}

/** M1/M2: Slot auf die Main Stage (bzw. `null` = Stage lösen). Gibt den alten Stand für „Rückgängig“ zurück. */
export function setStage(ws: Workspace, desk: string, area: string | null): { ws: Workspace; undo: Stage | undefined } {
  const prev = stageOf(ws, desk);
  if (!area) return { ws: withStage(ws, desk, undefined), undo: prev };
  if (prev?.area === area) return { ws, undo: prev };
  // neue Stage: „fest“ bleibt als Wahl des Anwenders, die Mindestgröße gehörte zum alten Slot
  // V202: „auf allen Desks“ und „auch in Insides“ bleiben ebenso Wahl des Anwenders
  const keep = { ...(prev?.fixed ? { fixed: true } : {}), ...(prev?.allDesks ? { allDesks: true } : {}), ...(prev?.insides === false ? { insides: false as const } : {}) };
  return { ws: withStage(ws, desk, { area, ...keep }), undo: prev };
}

/** Rückgängig: alten Stand zurück (auch „keine Stage“). */
export const restoreStage = (ws: Workspace, desk: string, undo: Stage | undefined): Workspace => withStage(ws, desk, undo);

/** M3: Verhalten ändern (fest, Mindestgröße; V202: „auch in Insides“ M10, Anteil M2/M3). „Auf allen Desks“ → `setAllDesks`. */
export function editStage(ws: Workspace, desk: string, patch: Partial<Pick<Stage, 'fixed' | 'minW' | 'minH' | 'share'>> & { insides?: boolean }): Workspace {
  const cur = stageOf(ws, desk);
  if (!cur) return ws;
  const next: Stage = { ...cur };
  if ('insides' in patch) {
    if (patch.insides === false) next.insides = false;
    else delete next.insides;
  }
  if ('share' in patch) {
    const sh = patch.share && cleanShare(patch.share);
    if (sh) next.share = sh;
    else delete next.share;
  }
  if ('fixed' in patch) {
    if (patch.fixed) next.fixed = true;
    else delete next.fixed;
  }
  for (const k of ['minW', 'minH'] as const) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (v && v > 0) next[k] = Math.round(v);
    else delete next[k];
  }
  return withStage(ws, desk, next);
}

/** Stage auf einen gelöschten Slot? Dann lösen (beim Laden bzw. nach Schließen). */
export function dropStaleStage(ws: Workspace, desk: string, areas: ReadonlySet<string>): Workspace {
  const st = stageOf(ws, desk);
  return st && !areas.has(st.area) ? withStage(ws, desk, undefined) : ws;
}

/** M6: Was sperrt „fest im Layout“? */
export type StageLock = 'move' | 'swap' | 'close';
export const stageLocks = (ws: Workspace, desk: string, area: string): boolean => !!stageOf(ws, desk)?.fixed && isStage(ws, desk, area);

/** M6: Größe nicht unter die Mindestgröße (px). */
export function clampToMin(st: Stage | undefined, w: number, h: number): { w: number; h: number } {
  return { w: Math.max(w, st?.minW ?? 0), h: Math.max(h, st?.minH ?? 0) };
}

export const overlaps = (a: FRect, b: FRect): boolean =>
  a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

/**
 * M4: Pad-Platz, der die Stage überdeckt, rückt an den nächsten freien Rand daneben (links, rechts, oben, unten –
 * kürzester Weg). Passt das Pad nirgends ganz daneben, nimmt es den größten freien Streifen neben der Stage.
 * Alles in Anteilen der Desk-Fläche (0–1).
 */
export function avoidStage(p: PadPlace, st: FRect): PadPlace {
  if (!overlaps(p, st)) return p;
  const clampX = (x: number, w: number) => Math.min(Math.max(0, x), 1 - w);
  const clampY = (y: number, h: number) => Math.min(Math.max(0, y), 1 - h);
  const cands: PadPlace[] = [];
  if (st.x >= p.w - EPS) cands.push({ ...p, x: st.x - p.w, y: clampY(p.y, p.h) });
  if (1 - (st.x + st.w) >= p.w - EPS) cands.push({ ...p, x: st.x + st.w, y: clampY(p.y, p.h) });
  if (st.y >= p.h - EPS) cands.push({ ...p, y: st.y - p.h, x: clampX(p.x, p.w) });
  if (1 - (st.y + st.h) >= p.h - EPS) cands.push({ ...p, y: st.y + st.h, x: clampX(p.x, p.w) });
  const ok = cands.filter((c) => !overlaps(c, st));
  if (ok.length) {
    const d = (c: PadPlace) => Math.hypot(c.x - p.x, c.y - p.y);
    return round(ok.sort((a, b) => d(a) - d(b))[0]);
  }
  // größter freier Streifen
  const bands: PadPlace[] = [
    { x: 0, y: 0, w: st.x, h: 1 },
    { x: st.x + st.w, y: 0, w: 1 - st.x - st.w, h: 1 },
    { x: 0, y: 0, w: 1, h: st.y },
    { x: 0, y: st.y + st.h, w: 1, h: 1 - st.y - st.h },
  ].filter((b) => b.w > EPS && b.h > EPS);
  if (!bands.length) return p; // Stage füllt den Desk – Pads bleiben, wie sie sind (z. B. Smartphone: nur Dock, M8)
  const best = bands.sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const w = Math.min(p.w, best.w);
  const h = Math.min(p.h, best.h);
  const within = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  return round({ x: within(p.x, best.x, best.x + best.w - w), y: within(p.y, best.y, best.y + best.h - h), w, h });
}

/**
 * M5: Das Dock drängt nur die anderen Slots zurück. `frac` = heutige Breite der Desk-Fläche ÷ Breite ohne Dock
 * (0–1). Die Stage bekommt so viel Anteil, dass sie in px so breit bleibt wie ohne Dock – soweit die Nachbarn es
 * zulassen (Mindestgröße `min`). Nur für die Anzeige; gespeichert bleibt die Anordnung ohne Dock.
 */
export function keepStageWidth(tree: Node | null, area: string, frac: number, min: Min): Node | null {
  if (!tree || !(frac > 0) || frac >= 1 - EPS) return tree;
  const r = rects(tree).get(area);
  if (!r || r.w >= 1 - EPS) return tree;
  return setLeafSize(tree, area, Math.min(1, r.w / frac), null, min);
}

const r4 = (x: number) => Math.round(x * 10000) / 10000;
const round = (p: PadPlace): PadPlace => ({ x: r4(p.x), y: r4(p.y), w: r4(p.w), h: r4(p.h) });

// ---------- Stufe 2 (V202): Main Stage auf allen Desks ----------

const SIDES: readonly StageShare['side'][] = ['left', 'right', 'top', 'bottom'];
/** Anteil der Stage auf anderen Desks: nie ganz und nie verschwindend (Rest bleibt für die eigenen Slots). */
export const SHARE_MIN = 0.15;
export const SHARE_MAX = 0.85;
const cleanShare = (s: StageShare): StageShare | undefined =>
  SIDES.includes(s.side) && Number.isFinite(s.f) ? { side: s.side, f: r4(Math.min(SHARE_MAX, Math.max(SHARE_MIN, s.f))) } : undefined;

/** M2: Seite und Anteil aus der Lage der Stage im Heimat-Desk – die Seite, an der sie ganz anliegt; sonst die nächste. */
export function shareOf(r: FRect): StageShare {
  const full = (a: number) => a >= 1 - 1e-3;
  const at0 = (a: number) => a <= 1e-3;
  let side: StageShare['side'];
  if (full(r.h) && at0(r.x) && !full(r.w)) side = 'left';
  else if (full(r.h) && full(r.x + r.w) && !full(r.w)) side = 'right';
  else if (full(r.w) && at0(r.y)) side = 'top';
  else if (full(r.w) && full(r.y + r.h)) side = 'bottom';
  else if (r.w >= r.h) side = r.y + r.h / 2 < 0.5 ? 'top' : 'bottom';
  else side = r.x + r.w / 2 < 0.5 ? 'left' : 'right';
  const f = side === 'left' || side === 'right' ? r.w : r.h;
  return cleanShare({ side, f }) ?? { side: 'left', f: 0.6 };
}

/** M6: die eine Stage „auf allen Desks“ (Heimat-Desk und Stage), falls es eine gibt. */
export function globalStage(ws: Workspace): { home: string; stage: Stage } | undefined {
  for (const [home, dn] of Object.entries(ws.deskNotes ?? {})) if (dn.stage?.allDesks) return { home, stage: dn.stage };
  return undefined;
}

/**
 * Stage eines anderen Desks, die auf diesem Desk zu Gast ist (M2/M10). `inside` = dieser Desk ist ein Inside
 * (an ein Projekt gebunden). Im Heimat-Desk selbst: keine.
 */
export function guestStage(ws: Workspace, desk: string, inside: boolean): { home: string; stage: Stage } | undefined {
  const g = globalStage(ws);
  if (!g || g.home === desk) return undefined;
  if (inside && g.stage.insides === false) return undefined;
  return g;
}

/** M7: eigene Stage dieses Desks – ruht, solange eine Stage eines anderen Desks hier zu Gast ist. */
export const ownStage = (ws: Workspace, desk: string, inside: boolean): Stage | undefined =>
  guestStage(ws, desk, inside) ? undefined : stageOf(ws, desk);

/** M7: ruht die eigene Stage dieses Desks gerade? */
export const stageRests = (ws: Workspace, desk: string, inside: boolean): boolean => !!stageOf(ws, desk) && !!guestStage(ws, desk, inside);

/** Rückgängig für „auf allen Desks“: alter Stand je betroffenem Desk. */
export type AllDesksUndo = Record<string, Stage | undefined>;

/**
 * M6/M13: „Auf allen Desks“ ein- oder ausschalten. Eine andere Stage, die schon auf allen Desks stand, steht danach nur
 * noch in ihrem Heimat-Desk. `share` = Seite und Anteil aus der heutigen Lage (M2).
 */
export function setAllDesks(ws: Workspace, desk: string, on: boolean, share?: StageShare): { ws: Workspace; undo: AllDesksUndo; replaced?: string } {
  const cur = stageOf(ws, desk);
  if (!cur) return { ws, undo: {} };
  const undo: AllDesksUndo = { [desk]: cur };
  let out = ws;
  let replaced: string | undefined;
  if (on) {
    for (const [d, dn] of Object.entries(ws.deskNotes ?? {})) {
      if (d === desk || !dn.stage?.allDesks) continue;
      undo[d] = dn.stage;
      replaced = d;
      const { allDesks: _a, ...rest } = dn.stage;
      out = withStage(out, d, rest);
    }
    const sh = share ? cleanShare(share) : cur.share;
    out = withStage(out, desk, { ...cur, allDesks: true, ...(sh ? { share: sh } : {}) });
  } else {
    const { allDesks: _a, ...rest } = cur;
    out = withStage(out, desk, rest);
  }
  return { ws: out, undo, replaced };
}

/** Rückgängig zu `setAllDesks`. */
export function restoreAllDesks(ws: Workspace, undo: AllDesksUndo): Workspace {
  let out = ws;
  for (const [d, st] of Object.entries(undo)) out = withStage(out, d, st);
  return out;
}

/**
 * Vorderstes Portal der Stage im Heimat-Desk (für die Gast-Stage auf anderen Desks). `prefer` = Layout-Schlüssel des
 * Heimat-Desks für die heutige Bildschirm-Einstellung; sonst jede Anordnung dieses Desks, die den Slot kennt.
 */
export function stageFrontId(ws: Workspace, home: string, area: string, prefer?: string): string | undefined {
  const winOf = (k: string) => (k.includes('/') ? k.slice(0, k.indexOf('/')) : '');
  const keys = [...(prefer ? [prefer] : []), ...Object.keys(ws.layouts)];
  for (const k of keys) {
    if (winOf(k) !== home) continue;
    const a = ws.layouts[k]?.areas[area];
    const id = a && (a.panels.includes(a.front) ? a.front : a.panels[0]);
    if (id && ws.panels.some((p) => p.id === id && (p.win ?? '') === home)) return id;
  }
  return undefined;
}

/** M3: Anteil per Tastatur bzw. Ziehen ändern – in Grenzen. */
export const nudgeShare = (s: StageShare, d: number): StageShare => cleanShare({ side: s.side, f: s.f + d }) ?? s;
