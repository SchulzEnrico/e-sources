/**
 * F-200 Stufe 1: Entwickler-Modus – echte Größe der Seite in CSS-Pixeln und die passende Geräteklasse.
 * Media Queries der Seite richten sich nach dieser Größe, nicht nach dem Slot auf dem Bildschirm.
 */
import { INSPECT_W, type InspectView, clampInspectW, isInspectView } from './inspect';

/** Gängige Breakpoints (Breite in CSS-Pixeln, ab der die Klasse gilt). */
export const DEV_BREAKPOINTS = [
  { min: 0, name: 'Smartphone' },
  { min: 480, name: 'Smartphone quer' },
  { min: 768, name: 'Tablet' },
  { min: 1024, name: 'Laptop' },
  { min: 1280, name: 'Desktop' },
  { min: 1920, name: 'Großer Bildschirm' },
] as const;

export function breakpointOf(width: number): string {
  let name: string = DEV_BREAKPOINTS[0].name;
  for (const b of DEV_BREAKPOINTS) if (width >= b.min) name = b.name;
  return name;
}

/** Größe, die die Seite sieht: Anzeigefläche geteilt durch den Zoom. */
export function pageSize(shownW: number, shownH: number, zoom: number): { w: number; h: number } {
  const f = zoom > 0 ? 100 / zoom : 1;
  return { w: Math.round(shownW * f), h: Math.round(shownH * f) };
}

// ---------------------------------------------------------------- F-200 Stufe 2: Werkbank

/** Geräte zur Wahl (Größe hochkant in CSS-Pixeln; „Drehen“ tauscht Breite und Höhe). */
export const DEV_DEVICES = [
  { id: 'phone', name: 'Smartphone', w: 390, h: 844 },
  { id: 'phoneXL', name: 'Smartphone groß', w: 430, h: 932 },
  { id: 'tablet', name: 'Tablet', w: 768, h: 1024 },
  { id: 'laptop', name: 'Laptop', w: 1280, h: 800 },
  { id: 'desktop', name: 'Desktop', w: 1440, h: 900 },
  { id: 'fullhd', name: 'Full HD', w: 1920, h: 1080 },
  // V210 (Enrico arbeitet jetzt auch an 27" und 49"): große Bildschirme
  { id: 'wqhd', name: 'WQHD (27")', w: 2560, h: 1440 },
  { id: 'uhd', name: '4K UHD', w: 3840, h: 2160 },
  { id: 'ultrawide', name: 'Ultrawide (49")', w: 5120, h: 1440 },
] as const;

/** Zoom-Test wie Browser-Zoom (WCAG 1.4.4 Text vergrößern, 1.4.10 Reflow). */
export const DEV_SCALES = [100, 200, 400] as const;

export type DevDevice = (typeof DEV_DEVICES)[number];

export const devDeviceOf = (id?: string): DevDevice | undefined => DEV_DEVICES.find((d) => d.id === id);

/**
 * A468 (Enrico 22.12. 14:22 „für die Akzentfarbe, da geht Grün nicht immer“): Akzentfarben des Entwickler-Modus. Alle hell genug
 * für Schwarz: Schrift mindestens 6 : 1, Nebenschrift mindestens 4,5 : 1 (Test a468). Namen in DEV_TEXT.colors.
 * A469 (Enrico 22.12. 14:46 „fehlen weitere Farben, z. B. Rot“): Rot, Orange, Gelb, Blau, Violett, gereiht wie der Farbkreis.
 * `soft` = Anteil der Farbe in der Nebenschrift (sonst 78 %): Ein sattes Rot ist dunkler und braucht mehr davon.
 */
export const DEV_COLORS = [
  { id: 'green', hex: '#3ee07a' },
  { id: 'white', hex: '#e6e6e6' },
  { id: 'red', hex: '#ff4242', soft: 90 },
  { id: 'orange', hex: '#ff8534' },
  { id: 'amber', hex: '#ffb02e' },
  { id: 'yellow', hex: '#ffe83d' },
  { id: 'cyan', hex: '#3fd0f5' },
  { id: 'blue', hex: '#5c9dff' },
  { id: 'violet', hex: '#a986ff' },
  { id: 'magenta', hex: '#ff6ad5' },
] as const satisfies readonly { id: string; hex: string; soft?: number }[];
export const DEV_SOFT = 78;
export type DevColor = (typeof DEV_COLORS)[number]['id'];
export const isDevColor = (v: unknown): v is DevColor => DEV_COLORS.some((c) => c.id === v);
/** Ohne eigene Wahl: Grün, auf einem Desk im Design „Terminal“ Weiß (steht ebenso im Stylesheet bei --devc) */
export const devColorAuto = (theme: string): DevColor => (theme === 'terminal' ? 'white' : 'green');
/** Variablen für das Portal; ohne eigene Wahl leer, dann gilt das Stylesheet. */
export function devColorVars(id?: string): Record<string, string> {
  const c: { id: string; hex: string; soft?: number } | undefined = DEV_COLORS.find((x) => x.id === id);
  if (!c) return {};
  return { '--devc': c.hex, '--devc-rgb': [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16)).join(', '), '--devc-soft': `${c.soft ?? DEV_SOFT}%` };
}
/**
 * A469 (Enrico 22.12. 14:47 „die letzte eingestellte Farbe sollte auch wieder an sein“): zuletzt gewählte Farbe dieses Geräts,
 * für Portale ohne eigene Wahl beim Einschalten. Im Testmodus wird nichts gespeichert.
 */
const LAST_KEY = 'esource.devcolor.v1';
export function lastDevColor(): DevColor | undefined {
  try {
    const v = localStorage.getItem(LAST_KEY);
    return isDevColor(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
export function saveLastDevColor(c: DevColor): void {
  try {
    if (new URLSearchParams(location.search).has('test')) return;
    localStorage.setItem(LAST_KEY, c);
  } catch {
    /* Speicher gesperrt – dann merkt sich nur das Portal die Farbe */
  }
}

/** Gültige gespeicherte Einstellung? Unbekanntes fällt weg; leer = undefined. */
export function parseDevView(v: unknown): { device?: string; turned?: boolean; scale?: number; grid?: boolean; inspect?: InspectView; inspectW?: number; color?: DevColor } | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const device = typeof o.device === 'string' && devDeviceOf(o.device) ? o.device : undefined;
  const turned = device && o.turned === true ? true : undefined;
  const scale = typeof o.scale === 'number' && o.scale !== 100 && (DEV_SCALES as readonly number[]).includes(o.scale) ? o.scale : undefined;
  const grid = o.grid === true ? true : undefined;
  // V210: Untersuchen-Slot (Ansicht und Breite); Breite nur, wenn sie vom Start abweicht
  const inspect = isInspectView(o.inspect) ? o.inspect : undefined;
  const w = typeof o.inspectW === 'number' ? clampInspectW(o.inspectW) : undefined;
  const inspectW = w !== undefined && w !== INSPECT_W.start ? w : undefined;
  const out = { ...(device ? { device } : {}), ...(turned ? { turned } : {}), ...(scale ? { scale } : {}), ...(grid ? { grid } : {}), ...(inspect ? { inspect } : {}), ...(inspectW ? { inspectW } : {}), ...(isDevColor(o.color) ? { color: o.color } : {}) };
  return Object.keys(out).length ? out : undefined;
}

/** Größe des Geräts in der gewählten Lage (oder undefined = Slot frei). */
export function devSizeOf(v?: { device?: string; turned?: boolean }): { w: number; h: number } | undefined {
  const d = devDeviceOf(v?.device);
  if (!d) return undefined;
  return v?.turned ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

/**
 * Was das Portal zeigt: `page` = Größe, die die Seite sieht (CSS-Pixel), `shown` = Fläche im Slot,
 * `scale` = Faktor, mit dem das iframe gezeigt wird. Ohne Gerät füllt die Seite den Slot; mit Gerät
 * wird das ganze Gerät eingepasst. Der Zoom-Test teilt die Seitengröße durch den Faktor.
 */
export function devFrame(v: { device?: string; turned?: boolean; scale?: number } | undefined, boxW: number, boxH: number) {
  const z = (v?.scale ?? 100) / 100;
  const dev = devSizeOf(v);
  if (!dev || boxW <= 0 || boxH <= 0) {
    return { page: { w: Math.round(boxW / z), h: Math.round(boxH / z) }, shown: { w: boxW, h: boxH }, scale: z, device: false };
  }
  const fit = Math.min(boxW / dev.w, boxH / dev.h);
  const shown = { w: Math.round(dev.w * fit), h: Math.round(dev.h * fit) };
  const page = { w: Math.round(dev.w / z), h: Math.round(dev.h / z) };
  return { page, shown, scale: shown.w / page.w, device: true };
}

/**
 * V199 (F-115): Rasterweite in Seiten-Pixeln – 8 px, bei starker Verkleinerung 16/32/64 px, damit die Linien
 * auf dem Bildschirm mindestens 4 Punkte auseinanderliegen. Jede 8. Linie ist kräftiger (`major`).
 */
export function devGridStep(scale: number): { step: number; major: number; px: number } {
  const s = scale > 0 && Number.isFinite(scale) ? scale : 1;
  const step = [8, 16, 32, 64].find((n) => n * s >= 4) ?? 64;
  return { step, major: step * 8, px: step * s };
}

/** V199 (F-115): Text für „Maße kopieren“ – Seite in CSS-Pixeln, Geräteklasse, gewähltes Gerät und Zoom-Test. */
export function devMeasure(v: { device?: string; turned?: boolean; scale?: number } | undefined, page: { w: number; h: number }): string {
  const d = devDeviceOf(v?.device);
  const z = v?.scale ?? 100;
  const parts = [`${page.w} × ${page.h} px`, breakpointOf(page.w)];
  // Heißt das Gerät wie die Klasse (Smartphone), nicht doppelt nennen – nur die Lage
  if (d) parts.push(d.name === parts[1] ? (v?.turned ? 'quer' : '') : `${d.name}${v?.turned ? ' quer' : ''}`);
  if (parts[parts.length - 1] === '') parts.pop();
  if (z !== 100) parts.push(`Zoom-Test ${z} %`);
  return parts.join(' · ');
}

/**
 * V55: Abstände der Lineal-Striche in Seiten-Pixeln, passend zum Faktor (Bildschirm ÷ Seite).
 * Kurze Striche liegen mindestens 8 Bildschirmpunkte auseinander, Zahlen mindestens 50.
 * Mittel = 5 × kurz, lang = 10 × kurz. Werte aus 1, 2, 5 × 10^n.
 * A467 (Enrico 22.12. 13:33 „Normalerweise sollten doch die Maßstriche am Raster ausgerichtet sein“): Liegt das Raster über
 * der Seite, hat das Lineal dessen Schritte – jeder Strich steht auf einer Linie, jede Zahl auf einer kräftigen.
 */
export function rulerSteps(scale: number, grid = false): { minor: number; mid: number; major: number; label: number } {
  const s = scale > 0 && Number.isFinite(scale) ? scale : 1;
  if (grid) {
    const { step, major } = devGridStep(s);
    const label = [1, 2, 4, 8, 16].map((n) => n * major).find((n) => n * s >= 50) ?? major;
    return { minor: step, mid: step * 4, major, label };
  }
  const nice: number[] = [];
  for (let k = 0; k <= 5; k++) for (const m of [1, 2, 5]) nice.push(m * 10 ** k);
  const minor = nice.find((n) => n * s >= 8) ?? nice[nice.length - 1];
  const major = minor * 10;
  const label = nice.find((n) => n >= major && n * s >= 50 && n % major === 0) ?? major;
  return { minor, mid: minor * 5, major, label };
}
