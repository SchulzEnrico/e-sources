/** A438 (F-282, Lehren 309–310): graue Knöpfe mit doppelter Kante, Plan ohne Verrutschen, Fokus in „Oft genutzt“, Praxis erst nach Nachfrage weg. */
import { describe, expect, it } from 'vitest';
import meds from '../ui/Meds.tsx?raw';
import often from '../ui/Often.tsx?raw';
import overview from '../ui/Overview.tsx?raw';
import report from '../ui/ReportSheet.tsx?raw';
import show from '../ui/Show.tsx?raw';

const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL, e: string) => string };
const css = readFileSync(new URL('../zen.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('A438 graue Knöpfe und Kacheln (Enrico 09:55 „Die grauen müssen noch edler“)', () => {
  it('doppelte Kante innen, hell und dunkel, auch am Hauptknopf', () => {
    expect(css.match(/--key-lift: var\(--key-drop\), inset 0 0 0 2px [^,]+, inset 0 0 0 3px /g)).toHaveLength(2);
    expect(css.match(/--main-lift: var\(--key-drop\), inset 0 0 0 2px /g)).toHaveLength(2);
    expect(css).toMatch(/\.go \{ color: #fff; background: var\(--main\);[^}]*box-shadow: var\(--main-lift\)/);
  });
});
describe('A438 Plan in „Oft genutzt“', () => {
  const day = meds.slice(meds.indexOf('export function MedDay'), meds.indexOf('export function MedDay') + 6000);
  it('der Stand hat immer eine eigene Zeile, bei Bedarf steht die Zeile für die Einnahmen von Anfang an', () => {
    expect(day).toContain("'nicht abgehakt' : 'noch offen'}</small>}"); expect(css).toMatch(/\.medday__state \{ min-height: 1\.35em/);
    expect(day).toContain('!r.slot && !r.takes?.length && <small className="medday__takes medday__none">');
    expect(css).toMatch(/\.medday__takes \.chip \{ min-height: 28px/); expect(css).toMatch(/\.medday__none \{[^}]*min-height: 28px/);
  });
  it('nach Lösen und „Rückgängig“ liegt der Fokus auf der Kachel', () => { expect(often.match(/toTile\(x\.key\)/g)).toHaveLength(5); expect(often).not.toContain("head('often-pinned-h')"); });
});
describe('A438 Bericht je Praxis', () => {
  it('Praxis entfernen fragt nach, „Behalten“ hat den Fokus', () => { expect(meds).toMatch(/aria-label="Praxis entfernen\?"[\s\S]{0,300}autoFocus onClick=\{\(\) => setSure\(false\)\}>Behalten/); });
  it('„PDF gesichert“ gilt nur für die Praxis, für die es erstellt wurde', () => { expect(report).toContain('<PdfButton key={who}'); });
  it('Arztansicht ohne Lücken, derselbe Baustein wie im Überblick', () => { expect(show).toContain('className="cards" ref={mason}'); expect(overview).toContain("from './useMason'"); });
});
