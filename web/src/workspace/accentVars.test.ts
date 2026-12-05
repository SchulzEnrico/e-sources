import { describe, expect, it } from 'vitest';
import { ACCENTS, CHIP_TONE_ALPHAS, accentInk, accentVars, contrast, inkGrounds, mix, shownAccent, signalVars, THEMES, type InkBase } from './look';

// V267 Allgemeine Regel: Alle Akzent-Variablen kommen aus einer Rechnung (accentVars) – für den Desk und für jede
// eigene Akzentfarbe eines Portals (F-162). Vorher setzte ein Portal nur --accent-rgb/--on-accent; Nebenschrift auf dem
// Chip-Ton und Akzent-Schrift blieben auf die Desk-Farbe gerechnet.

const DARK: InkBase = { neu: ['#2b2e34', '#212429'], muted: '#9aa0aa', faded: '#6b717b', text: '#e6e8ec', hi: '#ffffff', lo: '#000000' };
const LIGHT: InkBase = { neu: ['#f4f5f7', '#e6e8ec'], muted: '#5d636d', faded: '#8a909a', text: '#1b1d21', hi: '#ffffff', lo: '#000000' };

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

describe('V267: Akzent-Variablen aus einer Regel', () => {
  it('ohne Designfarben nur Akzent, Schrift darauf und Akzent-Tinte', () => {
    const v = accentVars('#c8ccd6', 'dark');
    expect(Object.keys(v).sort()).toEqual(['--accent-ink', '--accent-rgb', '--on-accent']);
    expect(v['--accent-ink']).toBe(accentInk('#c8ccd6', 'dark'));
  });

  it('mit Designfarben: Neben-, zurückgenommene und Akzent-Schrift auf jeder Stufe des Chip-Tons ≥ 4,5 : 1', () => {
    for (const [shown, base] of [['dark', DARK], ['light', LIGHT]] as const) {
      for (const a of ACCENTS.filter((x) => !x.theme)) {
        const v = accentVars(a.hex, shown, base);
        const acc = shownAccent(a.hex, shown);
        const chip = base.neu.flatMap((n) => CHIP_TONE_ALPHAS.map((t) => mix(n, acc, t)));
        for (const k of ['--muted-chip', '--faded-chip', '--accent-ink-chip']) {
          for (const g of chip) expect(contrast(v[k], g) >= 4.5).toBe(true);
        }
      }
    }
  });

  it('Portal mit eigener Akzentfarbe nimmt dieselbe Regel (PanelFrame tintVars, App accentVars)', async () => {
    const pf = await src('components/PanelFrame.tsx');
    const app = await src('App.tsx');
    expect(pf.includes('p.tintVars?.(p.tint.accent)')).toBe(true);
    expect(/tintVars=\{\(t: string\) => accentVars\(t, shownTheme, inkBase\)\}/.test(app)).toBe(true);
    expect(app.includes("accentVars(look.accent, shownTheme, base)")).toBe(true);
  });
});

describe('V267: Schrift in Signalfarbe', () => {
  it('--ok-text, --warn-text, --danger-text in jeder Darstellung ≥ 4,5 : 1 (aus der dunklen Signalfarbe gerechnet)', () => {
    for (const t of THEMES.map((x: any) => (typeof x === 'string' ? x : x.id)).filter((x: string) => x !== 'system')) {
      const v = signalVars(t, { ok: '#3fb950', warn: '#d9b45a', danger: '#ff9c8a' });
      for (const k of Object.keys(v)) for (const g of inkGrounds(t)) expect(contrast(v[k], g) >= 4.5).toBe(true);
    }
  });

  it('ein Wert, der schon reicht, bleibt', () => {
    expect(signalVars('light', { ok: '#17692e', warn: '#7c5a0e', danger: '#9e1f18' })).toEqual({ '--ok-text': '#17692e', '--warn-text': '#7c5a0e', '--danger-text': '#9e1f18' });
  });

  it('keine Schrift nimmt die Flächenfarbe --ok, --warn oder --danger', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    const bad = [...css.matchAll(/(?:^|[;{\s])color\s*:\s*var\(--(?:ok|warn|danger)[,)]/g)].map((m) => css.slice(Math.max(0, (m.index ?? 0) - 60), (m.index ?? 0) + 30));
    expect(bad).toEqual([]);
  });
});

