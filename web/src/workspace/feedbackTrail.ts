/**
 * V293 (Enrico 05.12.: „etwas anklicken wie in der Tour … den Fehler reproduzieren und wissen immer direkt, worum es
 * geht“): Die letzten Bedienschritte für eine Meldung – nur Namen von Knöpfen, Rädern, Reitern und Tasten wie Esc
 * oder Enter, nie Getipptes und nie Inhalte von Feldern. Der Anwender sieht die Schritte im Formular und kann sie
 * abwählen; übernommen landen sie in „Schritte zum Nachstellen“. Rein, ohne Browser-Objekte (testbar).
 */
export type TrailStep = { k: 'click' | 'key'; name: string; where?: string; at: number; n?: number };

/** Höchstens so viele Schritte, und nur aus den letzten Minuten. */
export const TRAIL_MAX = 10;
export const TRAIL_MS = 3 * 60 * 1000;

/** Neuer Schritt: gleicher Schritt direkt nacheinander zählt hoch („3 ×“), älteste fallen hinten weg. */
export function pushStep(list: readonly TrailStep[], s: TrailStep, max = TRAIL_MAX): TrailStep[] {
  const name = s.name.trim().slice(0, 80);
  if (!name) return [...list];
  const last = list[list.length - 1];
  if (last && last.k === s.k && last.name === name && last.where === s.where) {
    return [...list.slice(0, -1), { ...last, at: s.at, n: (last.n ?? 1) + 1 }];
  }
  return [...list, { ...s, name }].slice(-max);
}

/** Nur die Schritte der letzten `TRAIL_MS` vor `now`. */
export const recentSteps = (list: readonly TrailStep[], now: number, ms = TRAIL_MS): TrailStep[] => list.filter((s) => now - s.at <= ms);

/**
 * Tasten, die als Schritt zählen: Esc, Enter und Kürzel mit Alt/Strg/⌘ (z. B. „Alt+F“). Einfache Buchstaben,
 * Ziffern, Tab und Pfeile nicht – das wäre Getipptes bzw. bloßes Wandern.
 */
export function keyStep(key: string, mods: { alt?: boolean; ctrl?: boolean; meta?: boolean; shift?: boolean }): string {
  if (key === 'Escape') return 'Esc';
  if (key === 'Enter') return mods.ctrl || mods.meta ? `${mods.meta ? '⌘' : 'Strg'}+Enter` : 'Enter';
  if (!(mods.alt || mods.ctrl || mods.meta) || ['Alt', 'Control', 'Meta', 'Shift'].includes(key)) return '';
  const k = key.length === 1 ? key.toUpperCase() : key;
  return [mods.ctrl && 'Strg', mods.meta && '⌘', mods.alt && 'Alt', mods.shift && 'Umschalt', k].filter(Boolean).join('+');
}

/** Als nummerierte Schritte für „Schritte zum Nachstellen“. */
export function trailText(list: readonly TrailStep[], t: { click: (name: string, where?: string) => string; key: (name: string) => string; times: (n: number) => string }): string {
  return list.map((s, i) => `${i + 1}. ${s.k === 'click' ? t.click(s.name, s.where) : t.key(s.name)}${s.n && s.n > 1 ? ` ${t.times(s.n)}` : ''}`).join('\n');
}
