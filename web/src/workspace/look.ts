/**
 * F-60, F-61, F-69, F-130, F-131, F-175: Darstellung – Hell, Dunkel, wie das System, Windows 2000/XP oder
 * Mac OS 9/Aqua (nur nachempfunden, ohne Logos und Originalgrafiken), dazu eine Akzentfarbe.
 * Die Akzentfarbe färbt alles Hervorgehobene (Panelnamen, Zurück/Vor, Knöpfe, aktiver Rahmen).
 */
import { REST_TEXT as R } from './terms';
import type { Workspace } from './types';
import { LOOK_TEXT } from './terms';

export type Theme = 'dark' | 'light' | 'system' | 'win2000' | 'winxp' | 'macos9' | 'aqua' | 'beos' | 'next' | 'amiga' | 'aero' | 'ubuntu' | 'snowleopard' | 'system7' | 'atari' | 'terminal';
/** Tatsächlich gezeigtes Design. */
export type Shown = Exclude<Theme, 'system'>;

/** F-176: Gruppen im Dialog „Design anpassen“. */
export type ThemeGroup = 'Modern' | 'Retro';

export const THEMES: { id: Theme; label: string; group: ThemeGroup }[] = [
  { id: 'dark', label: LOOK_TEXT.themes.dark, group: 'Modern' },
  { id: 'light', label: LOOK_TEXT.themes.light, group: 'Modern' },
  { id: 'system', label: LOOK_TEXT.themes.system, group: 'Modern' },
  { id: 'win2000', label: 'Windows 2000', group: 'Retro' },
  { id: 'winxp', label: 'Windows XP', group: 'Retro' },
  { id: 'aero', label: 'Windows 7 Aero', group: 'Retro' },
  { id: 'system7', label: 'Mac System 7', group: 'Retro' },
  { id: 'macos9', label: 'Mac OS 9', group: 'Retro' },
  { id: 'aqua', label: 'Mac OS X Aqua', group: 'Retro' },
  { id: 'snowleopard', label: 'Snow Leopard', group: 'Retro' },
  { id: 'next', label: 'NeXTSTEP', group: 'Retro' },
  { id: 'beos', label: 'BeOS', group: 'Retro' },
  { id: 'amiga', label: 'Amiga Workbench', group: 'Retro' },
  { id: 'atari', label: 'Atari GEM', group: 'Retro' },
  { id: 'ubuntu', label: 'Ubuntu Ambiance', group: 'Retro' },
  { id: 'terminal', label: 'Terminal', group: 'Retro' },
];

export interface Look {
  theme: Theme;
  /** Akzentfarbe als #rrggbb. */
  accent: string;
}

/** Zur Wahl stehende Akzentfarben. Die Chakren-Farben stammen aus „Die 7 Chakren – Übersicht“; V188: mit ihren Originalnamen (Sanskrit). */
/** theme: Design, zu dem die Farbe gehört (F-175/F-176) – ihr Kontrast dort ist geprüft. */
export const ACCENTS: { name: string; hex: string; theme?: Shown }[] = [
  { name: LOOK_TEXT.accents.red, hex: '#e4522c' },
  { name: LOOK_TEXT.accents.silver, hex: '#c8ccd6' },
  { name: '1. Muladhara', hex: '#d3514a' },
  { name: '2. Svadhisthana', hex: '#e28a5b' },
  { name: '3. Manipura', hex: '#ecb85c' },
  { name: '4. Anahata', hex: '#64a970' },
  { name: '5. Vishuddha', hex: '#66afe1' },
  { name: '6. Ajna', hex: '#7f8fd0' },
  { name: '7. Sahasrara', hex: '#b064a6' },
  { name: LOOK_TEXT.accents.win2000, hex: '#0a246a', theme: 'win2000' },
  { name: LOOK_TEXT.accents.winxp, hex: '#0054e3', theme: 'winxp' },
  { name: LOOK_TEXT.accents.macos9, hex: '#3e3e94', theme: 'macos9' },
  { name: LOOK_TEXT.accents.aqua, hex: '#1a5fd0', theme: 'aqua' },
  { name: LOOK_TEXT.accents.aero, hex: '#1c5fa8', theme: 'aero' },
  { name: LOOK_TEXT.accents.snowleopard, hex: '#2a5bb0', theme: 'snowleopard' },
  { name: LOOK_TEXT.accents.next, hex: '#1a1a1a', theme: 'next' },
  { name: LOOK_TEXT.accents.beos, hex: '#24507f', theme: 'beos' },
  { name: LOOK_TEXT.accents.amiga, hex: '#ffc27a', theme: 'amiga' },
  { name: LOOK_TEXT.accents.atari, hex: '#006b00', theme: 'atari' },
  { name: LOOK_TEXT.accents.ubuntu, hex: '#b8400f', theme: 'ubuntu' },
  { name: LOOK_TEXT.accents.system7, hex: '#000000', theme: 'system7' },
  { name: LOOK_TEXT.accents.terminal, hex: '#33ff66', theme: 'terminal' },
  { name: LOOK_TEXT.accents.amber, hex: '#ffb000' },
];

/** F-161: Neue Nutzer starten mit „wie das System“. */
/** V188 (Enrico 10:40): Standard-Akzentfarbe ist Silber. */
export const LOOK_DEFAULT: Look = { theme: 'system', accent: ACCENTS.find((a) => a.name === LOOK_TEXT.accents.silver)!.hex };

/** Hintergrund je Modus (wie --bg im Stylesheet); daran misst sich der Kontrast. */
export const BACKGROUND: Record<Shown, string> = { dark: '#0c0c0f', light: '#eceef2', win2000: '#d4d0c8', winxp: '#ece9d8', macos9: '#dddddd', aqua: '#ececec', beos: '#d8d8d8', next: '#aaaaaa', amiga: '#0055aa', aero: '#f0f0f0', ubuntu: '#f2f1f0', snowleopard: '#e8e8e8', system7: '#ffffff', atari: '#ffffff', terminal: '#000000' };

/** Wo die Schrift steht – für den Kontrasthinweis. */
const DESIGN_NAME: Record<Exclude<Shown, 'dark' | 'light'>, string> = { win2000: 'Windows 2000', winxp: 'Windows XP', macos9: 'Mac OS 9', aqua: 'Aqua', beos: 'BeOS', next: 'NeXTSTEP', amiga: 'Amiga', aero: 'Aero', ubuntu: 'Ubuntu', snowleopard: 'Snow Leopard', system7: 'System 7', atari: 'Atari', terminal: 'Terminal' };
/** V242 (NF-04): „im dunklen Modus“, „im Windows-2000-Design“ … bzw. englisch „in dark mode“, „in the Windows 2000 design“. */
const WHERE = { dark: R.contrastWhere.dark, light: R.contrastWhere.light, ...Object.fromEntries(Object.entries(DESIGN_NAME).map(([k, v]) => [k, R.contrastWhere.other(v)])) } as Record<Shown, string>;

/** Kontrast, ab dem Schrift gut lesbar ist (WCAG AA für normale Schrift). */
export const CONTRAST_MIN = 4.5;

export function isHex(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
}

/** #rrggbb → [r, g, b]. */
export function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = rgbOf(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrastverhältnis zweier Farben (1 bis 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * V258 (Lesbarkeitsprüfung): ungünstigste Fläche, auf der Schrift in Akzentfarbe steht – hell der Seitengrund
 * (--bg), dunkel eine Karte (rgba-Tönung über --panel). Sonst der Hintergrund des Designs.
 */
export const INK_GROUND: Partial<Record<Shown, string[]>> = { light: ['#d9dce3', '#ffffff'], dark: ['#2e2e34', '#0c0c0f'] };

/**
 * V262 (Lesbarkeitsprüfung Cockpit): In den Retro-Designs stand die Akzent-Tinte nur gegen den Schreibtisch
 * (BACKGROUND) geprüft; Fenster- und Kopfflächen sind dort etwas dunkler getönt (Überschrift „Cockpit“ 4,0–4,5 : 1).
 * Allgemeine Regel: Außer dem Schreibtisch zählt eine um RETRO_SHADE zu Schwarz gemischte Stufe als Fläche.
 */
export const RETRO_SHADE = 0.08;
export function inkGrounds(shown: Shown): string[] {
  return INK_GROUND[shown] ?? [BACKGROUND[shown], mix(BACKGROUND[shown], '#000000', RETRO_SHADE)];
}

/** Mischt zwei #rrggbb-Farben (t = Anteil von b, 0 bis 1). */
export function mix(a: string, b: string, t: number): string {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return '#' + x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, '0')).join('');
}

/**
 * V258 Allgemeine Regel: Schrift in Akzentfarbe ist in jeder Darstellung ≥ 4,5 : 1 lesbar. Die „Akzent-Tinte“ ist
 * die gezeigte Akzentfarbe, so weit zu Schwarz (heller Grund) bzw. Weiß (dunkler Grund) gemischt, bis sie auf jeder
 * Fläche aus INK_GROUND reicht. Rahmen und Flächen behalten die echte Akzentfarbe (z. B. Silber ab Werk: 1,5 : 1 auf Hell).
 */
export function accentInk(accent: string, shown: Shown): string {
  return inkFor(shownAccent(accent, shown), shown);
}

/**
 * V267 Allgemeine Regel: jede Schriftfarbe `base` (Akzent, Signalfarben) so weit zu Schwarz bzw. Weiß gemischt, bis sie
 * auf jeder Fläche aus INK_GROUND ≥ 4,5 : 1 hat; reicht sie, bleibt sie.
 */
export function inkFor(base: string, shown: Shown): string {
  if (!isHex(base)) return base;
  const grounds = inkGrounds(shown);
  const enough = (c: string) => grounds.every((g) => contrast(c, g) >= CONTRAST_MIN);
  if (enough(base)) return base;
  const to = luminance(grounds[0]) > 0.18 ? '#000000' : '#ffffff';
  for (let i = 1; i <= 50; i++) {
    const c = mix(base, to, i / 50);
    if (enough(c)) return c;
  }
  return to;
}

/**
 * V260 Allgemeine Regel (Lesbarkeitsprüfung Kartenfenster): Auf dem „Chip-Ton“ (Kartenfenster, offene Notiz im Pad,
 * V131 – Akzentfarbe zu 22–42 % über --neu-top/--neu-bottom) stand die Nebenschrift dunkel mit Silber bei 3,4 : 1,
 * zurückgenommene Schrift bei 2,5 : 1. Die Farbe wird hier so weit zur Hauptschrift (und darüber hinaus zu Weiß bzw.
 * Schwarz) gemischt, bis sie auf jeder Stufe des Chip-Tons ≥ 4,5 : 1 hat; reicht sie schon, bleibt sie.
 */
export const CHIP_TONE_ALPHAS = [0.22, 0.36, 0.3, 0.42];
export function chipToneInk(color: string, text: string, accent: string, neu: string[], extra: string[] = []): string {
  if (![color, text, accent, ...neu, ...extra].every(isHex)) return color;
  const grounds = [...neu.flatMap((n) => CHIP_TONE_ALPHAS.map((a) => mix(n, accent, a))), ...extra];
  const enough = (c: string) => grounds.every((g) => contrast(c, g) >= CONTRAST_MIN);
  if (enough(color)) return color;
  const end = luminance(grounds[0]) > 0.18 ? '#000000' : '#ffffff';
  for (let i = 1; i <= 50; i++) {
    const c = i <= 25 ? mix(color, text, i / 25) : mix(text, end, (i - 25) / 25);
    if (enough(c)) return c;
  }
  return end;
}

/** Deckendes Mischen: Farbe `top` mit Deckkraft `a` über `base` (#rrggbb). */
function over(top: [number, number, number], a: number, base: string): string {
  const b = rgbOf(base);
  return '#' + top.map((c, i) => Math.round(c * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
}

/**
 * V260: Flächen einer Kanban-/Matrix-Karte (.kcard) über den Pad-Gründen `bases` – beide Verlaufsstufen
 * color-mix(Akzent 14 %, rgba(--hi, 0.14)) und color-mix(Akzent 6 %, rgba(--lo, 0.2)) wie im Stylesheet gerechnet.
 * `hi`/`lo` als #rrggbb.
 */
export function cardGrounds(accent: string, hi: string, lo: string, bases: string[], top: [number, number] = [0.14, 0.14]): string[] {
  if (![accent, hi, lo, ...bases].every(isHex)) return [];
  const stop = (p: number, other: string, a: number): [[number, number, number], number] => {
    const A = rgbOf(accent);
    const O = rgbOf(other);
    const alpha = p + (1 - p) * a;
    return [A.map((c, i) => (p * c + (1 - p) * a * O[i]) / alpha) as [number, number, number], alpha];
  };
  const stops = [stop(top[0], hi, top[1]), stop(0.06, lo, 0.2)];
  return bases.flatMap((b) => stops.map(([c, a]) => over(c, a, b)));
}

/**
 * V262 (Lesbarkeit Kartenfenster): Knöpfe in Kartenfenster und offener Notiz liegen über dem Chip-Ton – ihre Stufen
 * color-mix(Akzent 6 %, rgba(--hi, 0.08)) und color-mix(Akzent 6 %, rgba(--lo, 0.2)) über jeder Stufe des Chip-Tons.
 * Gehört zu den Flächen, auf denen --muted-chip/--faded-chip reichen müssen (leere Schilder „Aufwand“/„Projekt“ vorher 4,0 : 1).
 */
export function chipButtonGrounds(accent: string, hi: string, lo: string, neu: string[]): string[] {
  if (![accent, ...neu].every(isHex)) return [];
  const chip = neu.flatMap((n) => CHIP_TONE_ALPHAS.map((a) => mix(n, accent, a)));
  return cardGrounds(accent, hi, lo, chip, [0.06, 0.08]);
}

/** V267: Farben des gezeigten Designs, gegen die die Akzent-Schriften gerechnet werden (aus dem Stylesheet gelesen). */
export interface InkBase {
  neu: string[];
  muted: string;
  faded: string;
  text: string;
  hi: string;
  lo: string;
}

/**
 * V267 Allgemeine Regel: Alle Variablen, die von der Akzentfarbe abhängen, an einer Stelle – für den Desk (Wurzel) und
 * jede eigene Akzentfarbe (Portal, Slot, Kategorie, F-162). Vorher setzte ein Portal mit eigener Farbe nur
 * --accent-rgb/--on-accent; Akzent-Schrift und Chip-Töne blieben auf die Desk-Farbe gerechnet. Ohne `base` (Design noch
 * nicht gelesen) nur die Variablen ohne Designfarben.
 */
export function accentVars(accent: string, shown: Shown, base?: InkBase): Record<string, string> {
  const a = shownAccent(accent, shown);
  const ink = accentInk(accent, shown);
  const out: Record<string, string> = { '--accent-rgb': rgbOf(a).join(', '), '--on-accent': inkOn(a), '--accent-ink': ink };
  if (!base) return out;
  const grounds = [...cardGrounds(a, base.hi, base.lo, base.neu), ...chipButtonGrounds(a, base.hi, base.lo, base.neu)];
  out['--muted-chip'] = chipToneInk(base.muted, base.text, a, base.neu, grounds);
  out['--faded-chip'] = chipToneInk(base.faded, base.text, a, base.neu, grounds);
  out['--accent-ink-chip'] = chipToneInk(ink, base.text, a, base.neu, grounds);
  return out;
}

/**
 * V267 Allgemeine Regel (Stechuhr „da …“ in elf hellen Retro-Designs 1,1–2,9 : 1): Schrift in Signalfarbe nimmt immer
 * --ok-text, --warn-text bzw. --danger-text – nie --ok/--warn/--danger, die nur für Flächen, Punkte und Rahmen gelten.
 * Die App rechnet die drei aus den Farben des gezeigten Designs nach (`inkFor`): --ok-text aus --ok, die beiden anderen
 * aus ihrem im Design gesetzten Wert, der bleibt, wenn er schon reicht.
 */
export function signalVars(shown: Shown, s: { ok: string; warn: string; danger: string }): Record<string, string> {
  return { '--ok-text': inkFor(s.ok, shown), '--warn-text': inkFor(s.warn, shown), '--danger-text': inkFor(s.danger, shown) };
}

/**
 * V262: Farbe aus getComputedStyle (rgb(…), rgba(…) oder color(srgb …)) als #rrggbb – damit auch Designvariablen, die
 * als color-mix() oder var() angegeben sind (Terminal: --text = --term, --muted gemischt), in die Rechnung eingehen.
 * Vorher blieben sie ungerechnet (Terminal „Gespeichert“ auf der Speicherleiste 4,0 : 1). Unbekanntes bleibt, wie es ist.
 */
export function cssHex(v: string): string {
  const t = v.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(t)) return t;
  if (/^#[0-9a-f]{3}$/.test(t)) return '#' + [...t.slice(1)].map((c) => c + c).join('');
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  let m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(t);
  if (m) return '#' + [m[1], m[2], m[3]].map((x) => h(Number(x))).join('');
  m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(t);
  if (m) return '#' + [m[1], m[2], m[3]].map((x) => h(Number(x) * 255)).join('');
  return t;
}

/** Tatsächlich gezeigter Modus; „wie System“ folgt der Einstellung des Geräts. */
export function resolveTheme(theme: Theme, systemDark: boolean): Shown {
  return theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
}

/** F-61: Hinweis, wenn die Akzentfarbe auf dem Hintergrund zu schwach ist; sonst null. */
/** F-178: Leuchtfarbe im Terminal – Akzentfarbe zu 60 % mit Weiß gemischt (wie color-mix im Stylesheet). */
export function phosphor(hex: string): string {
  return '#' + rgbOf(hex).map((c) => Math.round(c * 0.6 + 255 * 0.4).toString(16).padStart(2, '0')).join('');
}

export function contrastWarning(accent: string, shown: Shown): string | null {
  // im Terminal zählt die aufgehellte Farbe, die tatsächlich leuchtet
  const r = contrast(shown === 'terminal' ? phosphor(accent) : accent, BACKGROUND[shown]);
  return r < CONTRAST_MIN
    ? R.contrastWeak(r, WHERE[shown])
    : null;
}

export function setLook(ws: Workspace, change: Partial<Look>): Workspace {
  const theme = change.theme ?? ws.look.theme;
  const accent = change.accent !== undefined && isHex(change.accent) ? change.accent.toLowerCase() : ws.look.accent;
  return theme === ws.look.theme && accent === ws.look.accent ? ws : { ...ws, look: { theme, accent } };
}

/** Gespeicherte Darstellung prüfen; Fehlendes kommt aus der Voreinstellung. */
export function parseLook(v: unknown): Look {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    theme: THEMES.some((t) => t.id === o.theme) ? (o.theme as Theme) : LOOK_DEFAULT.theme,
    accent: isHex(o.accent) ? o.accent.toLowerCase() : LOOK_DEFAULT.accent,
  };
}

/** F-178: eigene Akzentfarbe eines Designs (z. B. Terminal-Grün), sonst undefined. */
export const themeAccent = (shown: Shown): string | undefined => ACCENTS.find((a) => a.theme === shown)?.hex;

/**
 * F-178: Designwechsel – ist die bisherige Akzentfarbe im neuen Design schlecht lesbar, kommt die
 * Farbe des Designs mit (sonst die Grundfarbe). Gibt die Änderung zurück, die gespeichert wird.
 */
export function pickLook(current: Look, change: Partial<Look>, systemDark: boolean): Partial<Look> {
  if (!change.theme || change.accent) return change;
  const shown = resolveTheme(change.theme, systemDark);
  if (!contrastWarning(current.accent, shown)) return change;
  const accent = themeAccent(shown) ?? LOOK_DEFAULT.accent;
  return contrastWarning(accent, shown) ? change : { ...change, accent };
}

/** F-178: Im Terminal ist die Schrift die Akzentfarbe – eine zu dunkle Farbe wird dort durch Terminal-Grün ersetzt. */
export function shownAccent(accent: string, shown: Shown): string {
  return shown === 'terminal' && contrastWarning(accent, shown) ? (themeAccent('terminal') ?? accent) : accent;
}

/** F-161: Farben eines Desks ('' = Main Desk). Ein Desk ohne eigene Farben folgt dem Main Desk. */
export function lookOf(ws: Workspace, win: string): Look {
  const base = (win && ws.deskLooks?.[win]) || ws.look;
  // V117 (Inside, PD3): ein gebundener Desk nimmt die Farbe seines Projekts
  const pid = ws.deskProjects?.[win]?.project;
  const accent = pid ? ws.projects?.find((p) => p.id === pid)?.accent : undefined;
  return accent ? { ...base, accent } : base;
}

/** F-161: Hat der Desk eigene Farben? Der Main Desk zählt nie als „eigen“ – er gibt sie vor. */
export const hasOwnLook = (ws: Workspace, win: string): boolean => !!win && !!ws.deskLooks?.[win];

/**
 * F-161: Darstellung oder Farbe eines Desks ändern. Auf dem Main Desk ändert das ws.look (und damit
 * alle Desks, die ihm folgen); auf einem Zusatz-Desk bekommt dieser ab jetzt eigene Farben.
 */
export function setDeskLook(ws: Workspace, win: string, change: Partial<Look>): Workspace {
  if (!win) return setLook(ws, change);
  const base = lookOf(ws, win);
  const theme = change.theme ?? base.theme;
  const accent = change.accent !== undefined && isHex(change.accent) ? change.accent.toLowerCase() : base.accent;
  const own = ws.deskLooks?.[win];
  if (own && own.theme === theme && own.accent === accent) return ws;
  return { ...ws, deskLooks: { ...ws.deskLooks, [win]: { theme, accent } } };
}

/** F-161: Desk folgt wieder dem Main Desk. */
export function followMainLook(ws: Workspace, win: string): Workspace {
  if (!hasOwnLook(ws, win)) return ws;
  const { [win]: _gone, ...rest } = ws.deskLooks!;
  return { ...ws, deskLooks: Object.keys(rest).length ? rest : undefined };
}

/** F-161: gespeicherte Desk-Farben prüfen; nur bekannte Desks, Unbrauchbares fällt weg. */
export function parseDeskLooks(v: unknown, ids: ReadonlySet<string>): Record<string, Look> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, Look> = {};
  for (const [k, o] of Object.entries(v as Record<string, unknown>)) {
    if (!k || !ids.has(k) || !o || typeof o !== 'object') continue;
    const l = o as Record<string, unknown>;
    if (THEMES.some((t) => t.id === l.theme) && isHex(l.accent)) out[k] = { theme: l.theme as Theme, accent: l.accent.toLowerCase() };
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * V70 (Wunsch Enrico: „Schrift so, dass man sie lesen kann“): Schriftfarbe auf einer Fläche in Akzentfarbe –
 * dunkel auf hellen Akzenten (z. B. Grau, Weiß, Gelb), sonst weiß.
 */
export function inkOn(hex: string): '#16181c' | '#ffffff' {
  // ab mittlerer Helligkeit dunkel; kräftige Farben (Orange, Blau, Grün) behalten weiße Schrift wie bei iOS
  return luminance(hex) > 0.36 ? '#16181c' : '#ffffff';
}
