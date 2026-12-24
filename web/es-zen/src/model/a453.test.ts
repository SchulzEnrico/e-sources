/** A453 (F-282): Räder in langen Einstell-Fenstern und Skalen im Workbook sind gesperrt, bis man sie antippt */
import { describe, expect, it } from 'vitest';

const src = import.meta.glob('../ui/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const of = (n: string) => src[`../ui/${n}.tsx`]!;
const count = (s: string, r: RegExp) => (s.match(r) ?? []).length;

describe('A453 Räder in langen Fenstern', () => {
  it.each([['Aims', 2], ['Move', 4], ['Energy', 2], ['Books', 1]])('%s: alle %i Räder gesperrt', (n, k) => {
    expect(count(of(n), /<Wheel /g)).toBe(k); expect(count(of(n), /<Wheel guard /g)).toBe(k);
  });
  it('der Hinweis dazu steht in jedem dieser Fenster (Bewegung gehört zu „Tagesziele“)', () => {
    for (const n of ['Aims', 'Energy', 'Books']) expect(of(n)).toContain('{GUARD_HINT}');
  });
  it('kurze Eintragsfenster bleiben ohne Sperre – dort ist das Rad die Eingabe selbst', () => {
    for (const n of ['WeightSheet', 'Body', 'Habits']) expect(of(n)).not.toMatch(/<Wheel guard/);
    // A503: Die Frage am Morgen ist lang, und ihre Zeiten stehen schon fest – nur dort gesperrt
    expect(count(of('EntrySheet'), /<Wheel guard=\{props\.guard\}/g)).toBe(2); expect(count(of('EntrySheet'), /<Clock guard=\{!!night\}/g)).toBe(2); expect(of('EntrySheet')).not.toMatch(/<Wheel guard /);
  });
});
