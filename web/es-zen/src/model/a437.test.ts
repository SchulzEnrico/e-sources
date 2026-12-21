/** A437 (F-282, Lehren 307–308): Zeitraum-Rad und Seite bleiben gleich, Meldungen in „Oft genutzt“, graue Knöpfe aus einem Guss, X mit Abstand. */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import keep from '../ui/focusKeep.ts?raw';
import meds from '../ui/Meds.tsx?raw';
import often from '../ui/Often.tsx?raw';
import wheel from '../ui/Wheel.tsx?raw';

const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL, e: string) => string };
const css = readFileSync(new URL('../zen.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('A437 Zeitraum-Rad', () => {
  it('„Tag“ führt immer zum Tag, auch ohne gemerkte Seite', () => { expect(app).toMatch(/if \(via\.current\) \{ setMain\(via\.current\); via\.current = null; \} else goMain\('tag'\); return;/); });
  it('nimmt die Seite eine Stellung nicht an, dreht das Rad zurück', () => { expect(wheel).toContain('if (at.current === want.current || !box.current) return; at.current = want.current;'); expect(wheel).toContain('window.clearTimeout(check.current); size.disconnect()'); });
});

describe('A437 „Oft genutzt“', () => {
  it('Meldungen stehen neben der Überschrift oder in der Kachel, nie darunter', () => {
    expect(often).not.toContain('{note(x.key)}'); expect(often).not.toContain('className="took');
    expect(often.match(/className="often__head"/g)).toHaveLength(2); expect(often).toContain('often__area is-said');
    expect(css).toMatch(/\.often__said \.link \{[^}]*white-space: nowrap/);
  });
  it('der Hinweis zum Beipackzettel bleibt bis zum Schließen stehen', () => { expect(meds).toContain('if (open) missed.current = true;'); expect(meds).toContain('{missed.current && <p'); });
});

describe('A437 graue Knöpfe und Kacheln (Enrico 09:05 „noch edler“)', () => {
  it('alle nehmen --key und --key-lift; die alte Fläche steht nur noch in --key', () => {
    expect(css).toMatch(/\.btn, \.round, \.tile, \.chip, \.pick \{ background: var\(--key\); border: 1px solid transparent; box-shadow: var\(--key-lift\)/);
    expect(css.match(/linear-gradient\([^()]*var\(--key-a\)/g)).toHaveLength(1);
    expect(css).toMatch(/\.go \{ color: #fff; background: var\(--main\)/);
  });
  it('die Chromkante liegt im durchsichtigen Rahmen, hell und dunkel', () => { expect(css.match(/--key-rim: linear-gradient/g)).toHaveLength(2); expect(css).toContain('var(--key-rim) border-box'); });
});

describe('A437 X im Fenster (Enrico 09:06)', () => {
  it('steht mindestens 12 px vom Rand', () => { for (const m of css.matchAll(/\.sheet \.pad__head \{ padding(?:-inline)?: ([^;]+);/g)) expect(parseInt(m[1]!.split(' ').at(m[1]!.split(' ').length === 4 ? 3 : 0)!, 10)).toBeGreaterThanOrEqual(12); });
  it('ohne Rahmen nur, wenn mit dem Finger geöffnet', () => { expect(css).toContain(':root[data-touch] .sheet .pad__head .round:focus-visible { outline: none;'); expect(keep).toContain("if (e.pointerType === 'touch') root.dataset.touch = '';"); expect(keep).toContain('delete root.dataset.touch; };'); });
});

describe('A437 Bericht je Arzt, Praxis oder Institut (Enrico 09:24 und 09:25)', async () => {
  const D = await import('./data'); const M = await import('./meds'); const R = await import('./praxisReport'); const S = await import('./stats'); const Rep = await import('./report');
  const p = { ...D.activeProfile(D.addProfile(D.EMPTY, 'Test', { kenn: { color: 1 }, accent: '#64a970' }, []))!, view: { on: ['notizen'], off: ['essen'] } } as import('./data').Profile;
  it('Auswahl der Praxis gilt statt der allgemeinen und lässt diese unberührt', () => {
    const q = R.withReport(p, { cats: ['gewicht', 'medikation'], off: [S.DAY_LIST] });
    expect(S.reportCats(q).filter((c) => S.inReport(q, c.id)).map((c) => c.id)).toEqual(['medikation', 'gewicht']);
    expect(S.dayListOn(q)).toBe(false); expect(S.dayListOn(p)).toBe(true); expect(p.view).toEqual({ on: ['notizen'], off: ['essen'] });
  });
  it('hin und zurück bleibt gleich; neu angelegt ist nichts gewählt und der Bericht kurz', () => {
    const r = { cats: ['medikation', 'koerper'], on: ['mind:a'], off: ['k:puls', S.DAY_LIST], days: 90 };
    expect(R.sameReport(R.readReport(R.withReport(p, r), 90), r)).toBe(true); expect(R.sameReport(R.readReport(R.withReport(p, R.NO_REPORT)), R.NO_REPORT)).toBe(true);
    expect(S.reportCats(p).some((c) => S.inReport(R.withReport(p, R.NO_REPORT), c.id))).toBe(false);
  });
  it('eigener Zeitraum endet heute', () => { const d = R.reportDays({ cats: [], days: 7 }, '2026-12-21', []); expect([d.length, d[0], d.at(-1)]).toEqual([7, '2026-12-15', '2026-12-21']); expect(R.reportDays({ cats: [] }, '2026-12-21', ['x'])).toEqual(['x']); });
  it('übersteht Sichern und Laden, Unsinn fällt weg', () => {
    const l = M.cleanPraxen([{ id: 'a', name: 'Dr. A', created: 1, report: { cats: ['gewicht', 3, 'gewicht'], off: [S.DAY_LIST, '<x>'], days: 30 } }, { id: 'b', name: 'B', created: 1, report: { cats: [], days: 5 } }])!;
    expect(l[0]!.report).toEqual({ cats: ['gewicht'], off: [S.DAY_LIST], days: 30 }); expect(l[1]!.report).toBeUndefined();
  });
  it('Leeres steht in einer Zeile, „nicht eingerichtet“ behält seinen Abschnitt; der Kopf nennt die Praxis', () => {
    const days = ['2026-12-20', '2026-12-21']; const q = R.withReport(p, { cats: ['medikation', 'essen', 'gewicht'] }); const want = (c: import('./stats').CatId) => S.inReport(q, c);
    const f = Rep.focus(S.sections({ foods: [] }, q, days, want, true), days);
    expect(f.none).toBe('In diesem Zeitraum nichts eingetragen: Essen, Gewicht.'); expect(f.list.map((x) => x.id)).toEqual(['medikation']);
    expect(Rep.reportHead(q, days, want, 'Dr. A (Hausarzt)').span).toMatch(/ · für Dr\. A \(Hausarzt\)$/); expect(Rep.medSplit('Lasea, 1, bei Bedarf')).toEqual(['Lasea', '1, bei Bedarf']);
  });
});
