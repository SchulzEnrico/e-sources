/** A436 (F-282, Lehren 304–306): Räder mit Schwung, Umschalt-Räder mit der Maus, Knöpfe wie „Oft genutzt“, „Oft genutzt“ ohne Farbe, Meldung zum Haken. */
import { describe, expect, it } from 'vitest';
import meds from '../ui/Meds.tsx?raw';
import mind from '../ui/Mind.tsx?raw';
import often from '../ui/Often.tsx?raw';
import wheel from '../ui/Wheel.tsx?raw';
import { carry, isNotch, restAt, roundTrip, slowDown, stepper } from './spin';

const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL, e: string) => string };
const css = readFileSync(new URL('../zen.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const day = meds.slice(meds.indexOf('export function MedDay'));
const range = (a: number, b: number, d = 1) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);

describe('A436 Haken im Plan', () => {
  it('Meldung steht in der Zeile der Überschrift, nie unter der Liste', () => {
    expect(day).toMatch(/className="medday__head"><h3>Medikamente<\/h3><p className="medday__said" role="status">/);
    expect(day).not.toContain('className="took"');
    expect(day).toContain('`Abgehakt: ${r.med.name}`'); expect(day).toContain('`Haken entfernt: ${r.med.name}`'); // lange Namen kürzen sich hinten, die Auskunft bleibt lesbar
  });
  it('bei Bedarf sagt der Knopf, was er tut – nicht, dass schon genommen wurde', () => {
    expect(day).toContain("'noch eine Einnahme eintragen' : 'Einnahme eintragen'");
  });
  it('Zustimmung zu den Fragebögen sieht aus wie die anderen Zustimmungen', () => { expect(mind).not.toContain('btn--go btn--wide'); });
});

describe('A436 Räder für Mengen und Uhrzeiten (Enrico 08:18 „wie bei Apple“)', () => {
  it('Stunden und Minuten laufen rund, Mengen nicht', () => {
    expect([range(0, 23), range(0, 59), range(0, 55, 5)].map(roundTrip)).toEqual([true, true, true]);
    expect([range(1, 60), range(0, 240, 5), range(5, 500, 5), range(0, 9), [0, 1]].map(roundTrip)).toEqual([false, false, false, false, false]);
  });
  it('sachte ein paar Rasten, kräftig einmal durch alle Minuten und weiter; Ende immer auf einer Raste', () => {
    const rows = (v: number) => restAt(0, v, 44) / 44;
    expect(rows(0.3)).toBeLessThanOrEqual(4); expect(rows(2)).toBeGreaterThan(50); expect(rows(-2)).toBe(-rows(2)); expect(Number.isInteger(rows(1.37))).toBe(true);
    expect(restAt(100, 9, 44, 440)).toBe(440); expect(Math.abs(restAt(100, -9, 44, 440))).toBe(0);
    expect(carry(9)).toBe(2400);
  });
  it('kräftig gewischt läuft es mehrere Sekunden, wird stetig langsamer und kommt an', () => {
    let rem = restAt(0, 2, 44); let t = 0; let step = Infinity;
    while (rem > 0.5 && t < 20000) { const next = slowDown(rem, 16, carry(2), 44); expect(rem - next).toBeLessThanOrEqual(step + 1e-9); step = rem - next; rem = next; t += 16; }
    expect(t).toBeGreaterThan(2500); expect(t).toBeLessThan(7000);
  });
  it('Antippen hält an und wählt nichts anderes; Tippen anderswo übernimmt den Wert sofort', () => {
    expect(wheel).toContain('if (rolling) { halt(); flush(); }'); expect(wheel).toContain("window.addEventListener('pointerdown', elsewhere, true)");
  });
});

describe('A436 Umschalt-Räder mit der Maus (Enrico 08:22 „nur einen oder zwei weiter … läuft er zu weit“)', () => {
  const play = (l: [d: number, gap: number][]) => { const s = stepper(); let t = 1000; let n = 0; for (const [d, gap] of l) { t += gap; n += s(d, t); } return n; };
  it('ein vorsichtiger Klick (am Mac nur 4 Punkte) schaltet genau eins weiter, zwei Klicks zwei', () => {
    expect(play([[4, 500]])).toBe(1); expect(play([[4, 500], [4, 180]])).toBe(2); expect(play([[-4, 500]])).toBe(-1); expect(play([[120, 500]])).toBe(1);
  });
  it('ein kräftiger Ruck mit Nachlauf läuft nicht davon', () => {
    const jerk = [6, 20, 45, 60, 50, 38, 28, 20, 14, 9, 6, 4, 2, 1].map((d, i): [number, number] => [d, i ? 14 : 500]);
    expect(play(jerk)).toBe(1);
  });
  it('sanft auf dem Trackpad gesammelt: eins; wer dranbleibt, kommt in ruhigem Takt weiter', () => {
    expect(play(Array.from({ length: 10 }, (_, i): [number, number] => [1, i ? 16 : 500]))).toBe(1);
    const on = play(Array.from({ length: 60 }, (_, i): [number, number] => [12, i ? 16 : 500])); expect(on).toBeGreaterThanOrEqual(3); expect(on).toBeLessThanOrEqual(6);
  });
  it('gemessen wird mit der Zeit der Maus, nicht mit der Uhr beim Verarbeiten', () => {
    expect(isNotch(4, 80)).toBe(true); expect(isNotch(4, 16)).toBe(false);
    expect(wheel).toMatch(/step\([^;]*e\.timeStamp\)/); expect(wheel).toContain('const gap = e.timeStamp - wheelTs;');
  });
});

describe('A436 Gestaltung (Enrico 08:13 und 08:23)', () => {
  it('Knöpfe und Kacheln nehmen die Oberfläche von „Oft genutzt“ in neutraler Farbe; Kacheln behalten ihre Form', () => {
    expect(css).toMatch(/\.btn, \.round, \.tile, \.chip, \.pick \{ background: var\(--key\);[^}]*box-shadow: var\(--key-lift\)/);
    expect(css).toMatch(/\.btn, \.chip, \.pick \{ border-radius: 26px; \}/);
    expect([...css.matchAll(/(?:^|[\s,}])\.tile \{[^}]*border-radius: (\d+)px/g)].map((m) => m[1])).toEqual(expect.arrayContaining(['18']));
  });
  it('„Oft genutzt“: Farbe nur als Streifen links bei Medikamenten', () => {
    expect(often).not.toContain('AREA_COLOR'); expect(often).not.toContain('tile--red');
    expect(css).toMatch(/\.tile--med::before, \.often__tile--med::before \{[^}]*background: var\(--med\)/); expect(css).not.toContain('tile--red'); /* A449: derselbe Balken auf beiden */ expect(css).not.toContain('var(--area)');
  });
});
