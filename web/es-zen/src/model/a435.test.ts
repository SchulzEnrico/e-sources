/** A435 (F-282, Lehren 302/303): Enrico 21.12. 07:31–07:36 – Neumorph überall: Werte eingesenkt, Knöpfe hervorstehend, Orange dunkler,
 * Rad und „Oft genutzt“ links- und rechtsbündig; dazu Nachfrage vor dem Löschen der Fragebögen und lesbare gefüllte Knöpfe. */
import { describe, expect, it } from 'vitest';
import { accentVars } from '../../../src/workspace/look';
import app from '../App.tsx?raw';
import live from '../ui/LiveScan.tsx?raw';
import meds from '../ui/Meds.tsx?raw';
import mind from '../ui/Mind.tsx?raw';
import often from '../ui/Often.tsx?raw';
import { squareOf } from '../ui/scan';
import scan from '../ui/VitalScan.tsx?raw';
import { ACCENTS, fillStyle, fillVars, ratio } from '../ui/accents';

const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL, e: string) => string };
const css = readFileSync(new URL('../zen.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** alle Regeln, deren Selektorliste `sel` genau enthält */
const last = (sel: string, prop: string): string | undefined => {
  let out: string | undefined;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const list = m[1]!.replace(/\([^)]*\)/g, (x) => x.replace(/,/g, ';')).split(',').map((x) => x.trim().replace(/;/g, ','));
    if (!list.includes(sel)) continue;
    for (const d of m[2]!.split(';')) { const [k, ...v] = d.split(':'); if (k!.trim() === prop) out = v.join(':').trim(); }
  }
  return out;
};
const nums = (s: string) => (s.startsWith('#') ? [1, 3, 5].map((i) => parseInt((s.length === 4 ? `#${[...s.slice(1)].map((x) => x + x).join('')}` : s).slice(i, i + 2), 16)) : s.replace(/[^\d,]/g, '').split(',').map(Number));

describe('A435 Neumorph', () => {
  it('Knöpfe und Kacheln stehen hervor', () => {
    for (const s of ['.add', '.soll.soll--free', '.ratday', '.moodbox__item', '.inkbtn', '.phones a', '.shoot']) expect(last(s, 'box-shadow'), s).toBe('var(--raised-sm)');
    for (const s of ['.often-open', '.soll.soll--go', '.btn.btn--go']) { expect(last(s, 'box-shadow'), s).toBe('var(--lift)'); expect(last(s, 'background'), s).toMatch(/^linear-gradient\(145deg/); }
  });
  it('Anzeigen von Werten und Kästen sind eingesenkt', () => {
    expect(last('.soll:not(.soll--go, .soll--free)', 'box-shadow')).toBe('var(--pressed)');
    for (const s of ['.addrow', '.ask', '.aimset', '.energy__lack', '.look__q', '.ttable__wrap']) expect(last(s, 'box-shadow'), s).toBe('var(--tray)');
    expect(css).toMatch(/--tray: inset [^;]+, inset [^;]+;/);
  });
  it('gefüllte Knöpfe sind in jeder Akzentfarbe an beiden Enden des Verlaufs lesbar (≥ 4,5 : 1)', () => {
    for (const shown of ['dark', 'light'] as const) for (const a of ACCENTS) {
      const v = accentVars(a.hex, shown); const f = fillStyle(v); const on = nums(v['--on-accent']!);
      expect(ratio(nums(f['--fill-a']!), on), `${a.name} ${shown} a`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(nums(f['--fill-b']!), on), `${a.name} ${shown} b`).toBeGreaterThanOrEqual(4.5);
    }
    expect(fillVars([200, 204, 214], [22, 24, 28]).a).toEqual([200, 204, 214]); // helle Akzente mit dunkler Schrift bleiben
    expect(app).toContain('...fillStyle(vars)');
  });
  it('Orange der Knöpfe ist dunkler und mit seiner Schrift lesbar', () => {
    const go = [...css.matchAll(/--go-a: (#\w{6}); --go-b: (#\w{6}); --on-go: (#\w{3,6});/g)]; expect(go).toHaveLength(2);
    for (const m of go) for (const c of [m[1]!, m[2]!]) { expect(ratio(nums(c), nums(m[3]!))).toBeGreaterThanOrEqual(4.5); expect(ratio(nums(c), [0, 0, 0])).toBeLessThan(ratio(nums('#d95926'), [0, 0, 0])); }
  });
  it('Fokusrahmen und Linien nehmen die lesbare Akzentfarbe (`--accent-ink`), nie die rohe – „Silber“ war hell kaum zu sehen', () => {
    expect(css).not.toMatch(/(outline|border[a-z-]*): (\d+px solid )?rgb\(var\(--accent-rgb\)\)/);
  });
  it('Rad links-, „Oft genutzt“ rechtsbündig', () => { expect(last('.arearow', 'justify-content')).toBe('space-between'); });
});

describe('A435 beim Prüfen gefunden', () => {
  it('Fragebögen: erst nach der Nachfrage löschen, „Behalten“ hat den Fokus, Gäste löschen nicht', () => {
    expect(mind).toMatch(/onClick=\{\(\) => setSure\(true\)\}>.*Zurücknehmen und alles löschen …/);
    expect(mind).toMatch(/autoFocus aria-disabled=\{wiping\}[^>]*>/); expect(mind).toMatch(/>Behalten<\/button>/);
    expect(mind.indexOf('wipeMindAll(p.id)')).toBeGreaterThan(mind.indexOf('Fragebögen wirklich löschen?'));
    expect(mind).toMatch(/isGuest\(\) \? <p/);
  });
  it('Freunde: Knopf steht unter dem Hinweis; „Einfügen“ gebaut wie „Werte aus Health holen“', () => {
    expect(last('div.sharenote', 'display')).toBe('block'); expect(scan).toMatch(/`add vitread__short/);
  });
});

describe('A435 QR-Code lesen (Enrico 07:40)', () => {
  it('quadratischer Ausschnitt, mittig und in voller Auflösung', () => {
    const r = squareOf(1920, 1080); expect(r.sw).toBe(r.sh); expect(r.w).toBe(r.h); expect(r.w).toBe(1000);
    expect(Math.abs(r.sx + r.sw / 2 - 960)).toBeLessThan(1); expect(Math.abs(r.sy + r.sh / 2 - 540)).toBeLessThan(1);
    expect(r.w / r.sw).toBeGreaterThan(1.9 * (900 / 1920)); // je Kästchen gut doppelt so viele Punkte wie vorher
    expect(squareOf(480, 640)).toMatchObject({ sw: 451, w: 451 });
    expect(last('.live--qr .live__view', 'aspect-ratio')).toBe('1');
  });
  it('nur wo allein ein QR-Code erwartet wird; eigener Hinweis ohne Striche und Ziffern', () => {
    expect(live).toMatch(/if \(!cb\.current\.qr \|\| shot\+\+ % 8 === 7\) codes = await readFrame/);
    const tip = /QR_TIP = '([^']+)'/.exec(live)![1]!; expect(tip).toMatch(/Quadrat/); expect(tip).not.toMatch(/Strich|Ziffer/);
  });
});

describe('A435 „Oft genutzt“ (Enrico 07:47–07:50)', () => {
  it('Plan: nur ein Haken, genommen orange; zwei Spalten wie die Kacheln', () => {
    const row = meds.slice(meds.indexOf('export function MedDay')); expect(row).not.toMatch(/\/> Genommen/);
    expect(row).toMatch(/aria-label=\{`\$\{r\.med\.name\} \$\{r\.slot\}: genommen/); // vorgelesen wird es weiter
    expect(last('.btn--take.is-done', 'background')).toBe('linear-gradient(145deg, var(--go-b), var(--go-a))');
    for (const s of ['.medday__list', '.often__list--two']) expect(last(s, 'grid-template-columns')).toBe('repeat(2, minmax(0, 1fr))');
  });
  it('Angeheftete ohne Griff – die Reihenfolge kommt aus der Häufigkeit', () => { expect(often).not.toMatch(/Grip|useDragSort/); expect(often).toContain("'Anheften oder lösen'"); });
});
