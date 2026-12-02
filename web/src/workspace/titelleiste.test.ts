import { describe, expect, it } from 'vitest';
import { ACCENTS, BACKGROUND, CHIP_TONE_ALPHAS, CONTRAST_MIN, LOOK_DEFAULT, accentInk, chipButtonGrounds, contrast, cssHex, inkGrounds, mix, shownAccent } from './look';
import { RETRO } from './knopfschrift.test';

// V262 (Lesbarkeit nachgemessen: Sources-Desk, Cockpit, Kartenfenster, Matrix, To-do, Einstellungsmenü in allen 15
// Darstellungen). Allgemeine Regeln:
// (1) Titelleisten – aktiv und inaktiv – tragen ihre Schrift auf JEDER Verlaufsstufe mit ≥ 4,5 : 1; inaktiv gedämpft,
//     aber lesbar (vorher Aqua 2,7, Mac OS 9 3,5, Snow Leopard 2,9, Ubuntu 3,8, Windows 2000 1,7–1,8, XP 2,0–3,0 : 1).
// (2) Jede Retro-Knopfregel mit eigener Schrift – auch verschachtelt (Titelleiste, Menüzeile bei Maus) – setzt --btn-ink
//     (Überlauf-Zähler in der Titelleiste Terminal/Ubuntu vorher 1,0–1,7 : 1).
// (3) Akzent-Tinte in Retro-Designs reicht auch auf den etwas dunkleren Fensterflächen (Überschrift „Cockpit“ 4,0–4,5 : 1).
// (4) Chip-Ton (Kartenfenster, offene Notiz) drückt die Hauptschrift nie unter 4,5 : 1 (Amiga vorher 3,8–4,2 : 1).
// (5) Menüzeile bei Maus: Schrift auf jeder Stufe ≥ 4,5 : 1 (Aqua, Snow Leopard, Ubuntu vorher 2,8–3,1 : 1).

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
}

/** Variablen eines Designs aus seinem Block :root[data-theme='x'] { … } (nur #rrggbb/#rgb). */
export function themeVars(src: string, theme: string): Record<string, string> {
  const m = new RegExp(`:root\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`).exec(src);
  const out: Record<string, string> = {};
  if (!m) return out;
  for (const v of m[1].matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g)) out[v[1]] = cssHex(v[2]);
  return out;
}

/** Farbe eines Ausdrucks: #hex, var(--x) aus `vars`, color-mix(in srgb, A p%, B) – sonst null. */
export function farbe(expr: string, vars: Record<string, string>): string | null {
  const t = expr.trim();
  if (/^#[0-9a-fA-F]{3,6}$/.test(t)) return cssHex(t);
  const v = /^var\((--[\w-]+)\)$/.exec(t);
  if (v) return vars[v[1]] ?? null;
  const c = /^color-mix\(in srgb,\s*(.+?)\s+(\d+)%,\s*(.+)\)$/.exec(t);
  if (c) {
    const a = farbe(c[1], vars);
    const b = farbe(c[3], vars);
    return a && b ? mix(b, a, Number(c[2]) / 100) : null;
  }
  return null;
}

/** Stufen eines background-Werts (Verlauf oder einzelne Farbe); Stufen mit Position werden ohne Position gelesen. */
export function stufen(bg: string, vars: Record<string, string>): (string | null)[] {
  const g = /gradient\(\s*(?:[\d.]+deg|to [a-z ]+)?\s*,?(.*)\)\s*$/.exec(bg.trim());
  const teile = g ? g[1].split(/,(?![^(]*\))/).map((x) => x.trim().replace(/\s+[\d.]+(%|px)(\s+[\d.]+(%|px))?$/, '')) : [bg.trim()];
  return teile.filter(Boolean).map((x) => farbe(x, vars));
}

function regel(src: string, sel: string): string | null {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^}]*)\\}`).exec(src);
  return m ? m[1] : null;
}
function prop(body: string | null, p: string): string | null {
  if (!body) return null;
  const m = new RegExp(`(?<![-\\w])${p}:\\s*([^;]+);`).exec(body);
  return m ? m[1].trim() : null;
}

/** Titelleisten mit Schrift unter 4,5 : 1 auf einer auflösbaren Stufe. */
export function schwacheTitelleisten(src: string): string[] {
  const out: string[] = [];
  for (const t of RETRO) {
    const vars = themeVars(src, t);
    const inaktiv = regel(src, `:root[data-theme='${t}'] .win__bar`);
    const aktiv = regel(src, `:root[data-theme='${t}'] .win--active .win__bar`);
    // Name auf eigenem Feld (System 7, Atari, Mac OS 9, BeOS): dessen Fläche und Schrift zählen
    const feld = new RegExp(`:root\\[data-theme='${t}'\\] \\.win__area\\s*\\{([^}]*)\\}`).exec(src)?.[1] ?? null;
    const feldGrund = prop(feld, 'background');
    const feldSchrift = prop(feld, 'color');
    for (const [name, body, basis] of [['inaktiv', inaktiv, null], ['aktiv', aktiv, inaktiv]] as const) {
      if (!body) continue;
      const bg = feldGrund ?? prop(body, 'background') ?? prop(basis, 'background');
      const own = prop(body, 'color') ?? prop(basis, 'color');
      const col = feldSchrift && feldSchrift !== 'inherit' ? feldSchrift : own;
      if (!bg || !col) continue;
      const fg = farbe(col, vars);
      if (!fg) continue;
      for (const st of stufen(bg, vars)) if (st && contrast(fg, st) < CONTRAST_MIN) out.push(`${t} ${name} ${fg}/${st}`);
    }
  }
  return out;
}

/** Menüzeilen bei Maus mit Schrift unter 4,5 : 1. */
export function schwacheMenuezeilen(src: string): string[] {
  const out: string[] = [];
  for (const t of RETRO) {
    const vars = themeVars(src, t);
    const body = regel(src, `:root[data-theme='${t}'] .menu__list button:hover:not(:disabled)`) ?? regel(src, `:root[data-theme='${t}'] .menu__list button:hover`);
    const bg = prop(body, 'background');
    const col = prop(body, 'color');
    if (!bg || !col) continue;
    const fg = farbe(col, vars);
    if (!fg) continue;
    for (const st of stufen(bg, vars)) if (st && contrast(fg, st) < CONTRAST_MIN) out.push(`${t} ${fg}/${st}`);
  }
  return out;
}

/** Verschachtelte Retro-Knopfregeln (z. B. „.win__bar button“) mit eigener Schrift ohne gleiches --btn-ink. */
export function verschachtelteOhneKnopfschrift(src: string): string[] {
  const re = new RegExp(`(:root\\[data-theme='(?:${RETRO.join('|')})'\\][^{}]*?\\bbutton(?:[:.\\[][^{},]*)?)\\s*\\{([^{}]*)\\}`, 'g');
  const out: string[] = [];
  for (const m of src.matchAll(re)) {
    const sel = m[1].trim();
    if (sel.includes(',') || /button:disabled/.test(sel) || /^:root\[data-theme='\w+'\] button/.test(sel)) continue;
    const farben = [...m[2].matchAll(/(?<![-\w])color:\s*([^;]+);/g)].map((x) => x[1].trim());
    if (!farben.length) continue;
    const ink = /--btn-ink:\s*([^;]+);/.exec(m[2]);
    if (!ink || ink[1].trim() !== farben[farben.length - 1]) out.push(sel);
  }
  return out;
}

describe('V262: Titelleisten, Knöpfe, Akzent-Tinte, Chip-Ton und Menüs in allen Darstellungen lesbar', () => {
  it('liest Farben, Mischungen und Verlaufsstufen', () => {
    expect(cssHex('rgb(255, 0, 16)')).toBe('#ff0010');
    expect(cssHex('color(srgb 1 0.5 0)')).toBe('#ff8000');
    expect(cssHex('#abc')).toBe('#aabbcc');
    expect(farbe('color-mix(in srgb, #000000 50%, #ffffff)', {})).toBe('#808080');
    expect(farbe('var(--title)', { '--title': '#0a246a' })).toBe('#0a246a');
    expect(stufen('linear-gradient(180deg, #eeeeee 0%, var(--t) 12%, #000)', { '--t': '#123456' })).toEqual(['#eeeeee', '#123456', '#000000']);
  });

  it('erkennt eine zu blasse Titelleiste', () => {
    const probe = ":root[data-theme='aqua'] .win__bar { background: linear-gradient(180deg, #f7f7f7, #e2e2e2); color: #8a8a8a; }";
    expect(schwacheTitelleisten(probe)).toHaveLength(2);
    expect(schwacheTitelleisten(probe + " :root[data-theme='aqua'] .win__name, :root[data-theme='aqua'] .win__area { color: #000; background: #fff; }")).toEqual([]);
  });

  it('jede Titelleiste (aktiv und inaktiv) trägt ihre Schrift auf jeder Stufe', async () => {
    expect(schwacheTitelleisten(await css())).toEqual([]);
  });

  it('jede verschachtelte Retro-Knopfregel mit eigener Schrift setzt --btn-ink gleich', async () => {
    expect(verschachtelteOhneKnopfschrift(":root[data-theme='ubuntu'] .win__bar button { color: #dfdbd2; }")).toHaveLength(1);
    expect(verschachtelteOhneKnopfschrift(await css())).toEqual([]);
  });

  it('Namen in Retro-Knöpfen nehmen die Knopfschrift (--name-accent)', async () => {
    expect(await css()).toMatch(/button:not\(:disabled\)\s*\{[^}]*--name-accent:\s*var\(--btn-ink\)/);
  });

  it('Akzent-Tinte reicht in jedem Retro-Design auf Schreibtisch und dunklerer Fensterfläche', () => {
    for (const t of RETRO) {
      const g = inkGrounds(t as any);
      expect(g).toHaveLength(2);
      expect(g[0]).toBe(BACKGROUND[t as keyof typeof BACKGROUND]);
      for (const a of [LOOK_DEFAULT.accent, ...ACCENTS.map((x) => x.hex)]) {
        const ink = accentInk(a, t as any);
        if (g.every((x) => contrast('#000000', x) < CONTRAST_MIN && contrast('#ffffff', x) < CONTRAST_MIN)) continue;
        for (const x of g) expect(contrast(ink, x)).toBeGreaterThanOrEqual(CONTRAST_MIN - 0.005);
      }
    }
  });

  it('der Chip-Ton drückt die Hauptschrift keines Designs unter 4,5 : 1 (Silber ab Werk)', async () => {
    const src = await css();
    for (const t of RETRO) {
      const v = themeVars(src, t);
      const text = v['--text'];
      const neu = [v['--neu-top'], v['--neu-bottom']].filter(Boolean);
      if (!text || !neu.length) continue;
      const tone = Number(/--chip-tone:\s*([\d.]+)/.exec(new RegExp(`:root\\[data-theme='${t}'\\]\\s*\\{([^}]*)\\}`).exec(src)?.[1] ?? '')?.[1] ?? 1);
      const acc = shownAccent(LOOK_DEFAULT.accent, t as any);
      for (const n of neu) for (const a of CHIP_TONE_ALPHAS) {
        const g = mix(n, acc, a * tone);
        expect(`${t} ${contrast(text, g).toFixed(2)}`).toBe(`${t} ${Math.max(contrast(text, g), CONTRAST_MIN).toFixed(2)}`);
      }
    }
  });

  it('Knopf-Flächen über dem Chip-Ton gehen in die Rechnung der Chip-Schrift ein', () => {
    expect(chipButtonGrounds('#c8ccd6', '#ffffff', '#000000', ['#17171c', '#0d0d10'])).toHaveLength(2 * CHIP_TONE_ALPHAS.length * 2);
    expect(chipButtonGrounds('#c8ccd6', '#ffffff', '#000000', ['var(--x)'])).toEqual([]);
  });

  it('Menüzeile bei Maus: Schrift auf jeder Stufe ≥ 4,5 : 1', async () => {
    expect(schwacheMenuezeilen(":root[data-theme='ubuntu'] .menu__list button:hover:not(:disabled) { background: #f07746; color: #fff; }")).toHaveLength(1);
    expect(schwacheMenuezeilen(await css())).toEqual([]);
  });
});
