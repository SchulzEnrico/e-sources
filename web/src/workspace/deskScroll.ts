/**
 * A541 (F-290, Doc A531, P17): Wohin mit Portalen ohne Slot? Ins Dock (ab Werk) oder rechts neben den Desk, dann scrollt der Desk.
 *
 * Gewählt wird es einmal für alles (Cockpit „Regeln“, Schalter `overflow`), ein Case darf abweichen (`Case.over`). Gespeichert liegen die
 * Portale in beiden Fällen in `Arrangement.dock`, nur die Anzeige ist anders. So bleibt jeder Stand auch auf älteren Geräten lesbar, und
 * Umstellen verliert nichts. Beim Scrollen bleibt die Main Stage stehen, alles andere läuft dahinter durch.
 */
import { caseIdOf } from './caseDeskId';
import { switchOf } from './ruleSet';
import type { FRect } from './tree';
import type { Case, Workspace } from './types';
import type { View } from './workspace';

export type Over = 'dock' | 'scroll';
export const isOver = (v: unknown): v is Over => v === 'dock' || v === 'scroll';

/** Was auf diesem Desk gilt: die Wahl des Case, sonst die für alles */
export function deskOver(ws: Workspace, win = ''): Over {
  const id = caseIdOf(win); const own = id ? ws.scenarios.find((c) => c.id === id)?.over : undefined;
  return own ?? switchOf(ws, 'overflow');
}
export const setOver = (c: Case, over: Over | null): Case => { const { over: _o, ...rest } = c; return over ? { ...rest, over } : rest; }; // eslint-disable-line @typescript-eslint/no-unused-vars

const EPS = 1e-6;
export interface Room {
  /** Lage der Portale rechts vom Desk, ungescrollt; Anteile der Fläche, x über 1 liegt außerhalb */
  rects: FRect[];
  /** Haltepunkte: 0 = Anfang, danach je Portal die Stelle, an der es ganz zu sehen ist */
  stops: number[];
  max: number;
  /** Slot der Main Stage, wenn sie stehen bleibt; füllt sie den ganzen Desk, läuft sie mit */
  still?: string;
}

/** Plätze für `count` Portale rechts neben dem Desk. `perLine` = Slots nebeneinander, die dieser Bildschirm verträgt */
export function roomFor(view: Pick<View, 'slots' | 'pads'>, count: number, stage: string | undefined, perLine: number): Room {
  const st = view.slots.find((s) => s.id === stage); const s = st?.rect;
  // Freie Streifen neben der Main Stage, im größten davon laufen die Portale
  const bands: FRect[] = s ? [
    { x: 0, y: 0, w: s.x, h: 1 }, { x: s.x + s.w, y: 0, w: 1 - s.x - s.w, h: 1 }, { x: 0, y: 0, w: 1, h: s.y }, { x: 0, y: s.y + s.h, w: 1, h: 1 - s.y - s.h },
  ].filter((b) => b.w > 0.1 && b.h > 0.1).sort((a, b) => b.w * b.h - a.w * a.h) : [];
  const band = bands[0] ?? { x: 0, y: 0, w: 1, h: 1 };
  const w = band.w / Math.max(1, Math.round(band.w * Math.max(1, perLine)));
  const end = band.x + band.w;
  // Steht die Main Stage rechts, schließen die Portale gleich links von ihr an, außer darunter liegt noch ein Slot
  const others = [...view.slots.filter((x) => x.id !== st?.id), ...view.pads];
  const from = end < 1 - EPS && !others.some((x) => x.rect.x + x.rect.w > end + EPS) ? end : 1;
  const rects = Array.from({ length: count }, (_, i) => ({ x: from + i * w, y: band.y, w, h: band.h }));
  const stops = [0, ...rects.map((r) => r.x + r.w - end)];
  return { rects, stops, max: stops[stops.length - 1]!, ...(st && bands.length ? { still: st.id } : {}) };
}

export const clampX = (x: number, room: Room | null): number => (room ? Math.min(room.max, Math.max(0, x)) : 0);
/** Nächster Haltepunkt in dieser Richtung */
export function stepX(x: number, dir: -1 | 1, room: Room): number {
  return dir > 0 ? (room.stops.find((s) => s > x + 0.01) ?? room.max) : ([...room.stops].reverse().find((s) => s < x - 0.01) ?? 0);
}
const moved = <R extends { rect: FRect }>(r: R, x: number): R => ({ ...r, rect: { ...r.rect, x: r.rect.x - x } });
/** Der Desk, um `x` nach rechts gescrollt. Die Main Stage steht vorn in der Liste, sie nimmt Ziehen und Ablegen zuerst an */
export function scrolled(view: View, x: number, still: string | undefined): View {
  if (x <= EPS) return view;
  const slots = view.slots.map((s) => (s.id === still ? s : moved(s, x)));
  return { ...view, slots: [...slots.filter((s) => s.id === still), ...slots.filter((s) => s.id !== still)], pads: view.pads.map((p) => moved(p, x)) };
}

/** Wie viel ist zu sehen? `out` = ganz weg (außerhalb oder hinter der Main Stage), `part` = angeschnitten */
export function seenAt(r: FRect, stage: FRect | undefined): 'all' | 'part' | 'out' {
  const l = Math.max(0, r.x), e = Math.min(1, r.x + r.w); if (e - l < 0.01) return 'out';
  const cut = r.x < -EPS || r.x + r.w > 1 + EPS;
  if (!stage || r.y + r.h <= stage.y + EPS || r.y >= stage.y + stage.h - EPS) return cut ? 'part' : 'all';
  const tall = r.y >= stage.y - EPS && r.y + r.h <= stage.y + stage.h + EPS;
  const hid = Math.min(e, stage.x + stage.w) - Math.max(l, stage.x);
  if (tall && hid >= e - l - 0.01) return 'out';
  return cut || hid > EPS ? 'part' : 'all';
}
/**
 * Beschnitt in Pixeln, damit in der Lücke neben der Main Stage nichts vorbeiläuft: links ab ihrer rechten Kante, wenn sie am linken Rand
 * steht, rechts ab ihrer linken Kante, wenn sie am rechten steht. Steht sie in der Mitte, genügt es, dass sie darüber liegt.
 */
export function clipAt(r: FRect, stage: FRect | undefined, width: number): string | undefined {
  if (!stage || r.y + r.h <= stage.y + EPS || r.y >= stage.y + stage.h - EPS) return undefined;
  const left = stage.x < EPS ? (stage.x + stage.w - r.x) * width : 0; const right = stage.x + stage.w > 1 - EPS ? (r.x + r.w - stage.x) * width : 0;
  if (left <= 0.5 && right <= 0.5) return undefined;
  const px = (v: number) => (v > 0.5 ? `${Math.round(v * 10) / 10}px` : '-9999px');
  return `inset(-9999px ${px(right)} -9999px ${px(left)})`;
}
