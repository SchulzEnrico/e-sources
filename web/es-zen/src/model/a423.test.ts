/** A423 (F-282, Enrico 20.12. 17:27 „Die Medikamente sollen sich nach Häufigkeit der Anwendung sortieren“) */
import { describe, expect, it } from 'vitest';
import page from '../ui/MedOnce.tsx?raw';
import entrySrc from '../ui/EntrySheet.tsx?raw';
import tileSrc from '../ui/TileSheet.tsx?raw';
import { richtOf } from './richt';
import * as D from './data';
import * as M from './meds';
import * as H from './habits';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return M.agreeMeds(H.agree(D.activeProfile(s0)!)); };
const once = (id: string, day: string, group: M.MedGroup, name: string, o: Partial<M.Once> = {}): M.Once => ({ id, day, time: '08:00', group, name, created: 1000, ...o });
const T0 = '2026-12-20';
const tile = (id: string, group: M.MedGroup, name: string, str?: string): M.OnceTile => ({ id, group, name, ...(str ? { str } : {}), created: 1 });

describe('A423 Medikamente nach Häufigkeit', () => {
  it('eigene Kacheln: mehr Einnahmen in 30 Tagen zuerst, Name nur bei Gleichstand', () => {
    let p = base();
    p = M.addOnceTile(p, tile('a', 'schmerz', 'Aspirin')); p = M.addOnceTile(p, tile('b', 'benzo', 'Zopiclon')); p = M.addOnceTile(p, tile('c', 'erg', 'Magnesium'));
    p = M.putOnce(p, once('1', T0, 'benzo', 'Zopiclon')); p = M.putOnce(p, once('2', '2026-12-19', 'benzo', 'Zopiclon'));
    p = M.putOnce(p, once('3', '2026-12-18', 'erg', 'magnesium '));
    expect(M.byUse(p, M.tilesOfMeds(p), T0).map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });
  it('nur die letzten 30 Tage zählen vorn; ältere entscheiden erst bei Gleichstand', () => {
    let p = base();
    p = M.addOnceTile(p, tile('alt', 'schmerz', 'Ibuprofen')); p = M.addOnceTile(p, tile('neu', 'nase', 'Nasenspray'));
    for (let i = 0; i < 5; i++) p = M.putOnce(p, once(`x${i}`, `2026-10-0${i + 1}`, 'schmerz', 'Ibuprofen'));
    p = M.putOnce(p, once('y', '2026-12-10', 'nase', 'Nasenspray'));
    expect(M.byUse(p, M.tilesOfMeds(p), T0).map((x) => x.id)).toEqual(['neu', 'alt']);
    expect(M.useOf(p, M.tilesOfMeds(p)[0], T0)).toMatchObject({ n: 0, all: 5 });
    expect(M.USE_DAYS).toBe(30);
  });
  it('gleicher Name mit anderer Stärke zählt getrennt; Einträge in der Zukunft zählen nicht', () => {
    let p = base();
    p = M.addOnceTile(p, tile('i4', 'schmerz', 'Ibuprofen', '400 mg')); p = M.addOnceTile(p, tile('i6', 'schmerz', 'Ibuprofen', '600 mg'));
    p = M.putOnce(p, once('1', T0, 'schmerz', 'Ibuprofen', { str: '600 mg' })); p = M.putOnce(p, once('2', '2026-12-25', 'schmerz', 'Ibuprofen', { str: '400 mg' })); p = M.putOnce(p, once('3', '2026-12-26', 'schmerz', 'Ibuprofen', { str: '400 mg' }));
    const twins = new Set(['ibuprofen']);
    expect(M.byUse(p, M.tilesOfMeds(p), T0, twins).map((x) => x.id)).toEqual(['i6', 'i4']);
  });
  it('Plan-Mittel zählen abgehakte Einnahmen und Einträge über die Kachel', () => {
    let p = base();
    p = M.putMed(p, { id: 'm1', name: 'Ramipril', dose: '1', times: ['08:00'], from: '2026-12-01', created: 1 } as M.Med);
    p = M.putMed(p, { id: 'm2', name: 'Pantoprazol', dose: '1', times: [], need: true, from: '2026-12-01', created: 1 } as M.Med);
    p = M.takeMed(p, { id: 't1', med: 'm2', day: T0, time: '08:00', created: 1 }); p = M.takeMed(p, { id: 't2', med: 'm2', day: '2026-12-19', time: '08:00', created: 1 });
    p = M.putOnce(p, once('o', T0, 'med', 'Ramipril'));
    const l = M.medsOf(p).map((m) => ({ ...m, group: m.group ?? 'med' }));
    expect(l.map((x) => x.id)).toEqual(['m2', 'm1']); // alphabetisch
    expect(M.byUse(p, l, T0).map((x) => x.id)).toEqual(['m2', 'm1']);
    p = M.putOnce(p, once('o2', '2026-12-19', 'med', 'Ramipril')); p = M.putOnce(p, once('o3', '2026-12-18', 'med', 'Ramipril'));
    expect(M.byUse(p, l, T0).map((x) => x.id)).toEqual(['m1', 'm2']);
  });
  it('ohne Einnahmen bleibt es alphabetisch; die Seite ordnet beide Gruppen so', () => {
    let p = base();
    p = M.addOnceTile(p, tile('z', 'erg', 'Zink')); p = M.addOnceTile(p, tile('a', 'erg', 'Arnica'));
    expect(M.byUse(p, M.tilesOfMeds(p), T0).map((x) => x.id)).toEqual(['a', 'z']);
    expect(page).toContain('planS.map'); expect(page).toContain('ownS.map');
  });
});

describe('A423 Richtgewichte beim normalen Eintragen von BLS-Kacheln', () => {
  it('selbst gewogenes Gewicht am Eintrag wird fürs nächste Mal gemerkt', () => {
    const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); let p = D.activeProfile(s0)!;
    expect(richtOf('bls-E112100', 'st')?.g).toBe(17);
    p = { ...p, entries: [{ id: 'e1', day: T0, cat: 'essen', name: 'Eigelb', ref: 'bls-E112100', unit: 'st', amount: 2, per: 19, time: '', created: 5 } as D.Entry] };
    expect(D.lastPer(s0, p, 'bls-E112100', 'st')).toBe(19);
    expect(D.lastPer(s0, p, 'bls-E112100', 'el')).toBeUndefined();
    expect(D.gramsOf(s0, { ref: 'bls-E112100', unit: 'st', amount: 2, per: 19 })).toBe(38);
  });
  it('Kachel aus dem BLS bekommt die Einheiten mit Richtgewicht; Eintragen zeigt Hinweis, „Selbst gewogen“ und „≈“', () => {
    expect(tileSrc).toContain('richtUnits(b.id)');
    expect(entrySrc).toContain('<Weighed'); expect(entrySrc).toContain('richtText(tile.ref');
    expect(entrySrc).toContain("approx ? '≈ ' : ''");
  });
});

describe('A423 Suche mit echten BLS-Namen (Lehre 284)', () => {
  it('„Salz“ → Speisesalz zuerst; „…, mit Salz“ und „mit Kümmel und Salz“ sind kein Grundwort', async () => {
    const { searchPool } = await import('./pool');
    const { parseBls } = await import('./bls');
    const raw = (await import('./blsData.json')).default;
    const l = parseBls(raw as never);
    const top = searchPool(l, 'Salz').slice(0, 6).map((x) => x.name);
    expect(top[0]).toBe('Speisesalz/Siedesalz/Tafelsalz');
    for (const n of top) expect(n).not.toMatch(/mit .*Salz|, mit Salz/);
    expect(searchPool(l, 'Mehl')[0]!.name).toBe('Weizen Mehl, Type 405');
    expect(searchPool(l, 'Milch').slice(0, 3).some((x) => /^Milch|^Kuhmilch|^Trinkmilch/i.test(x.name))).toBe(true);
  });
});

describe('A423 „Nährwerte berechnen“ in der Karte Nährwerte (Enrico 17:34)', () => {
  it('letztes Feld im Ring-Raster, Akzentfarbe, öffnet den Rechner ohne „Zurück“ ins Menü; Hilfe dazu', async () => {
    const over = (await import('../ui/Overview.tsx?raw')).default; const soll = (await import('../ui/Soll.tsx?raw')).default; const app = (await import('../App.tsx?raw')).default;
    expect(over).toContain("x.id === 'naehr' && props.onCalc ? <CalcButton"); expect(over).toContain('soll soll--go');
    expect(soll).toContain('{props.more}');
    expect(app).toContain("setOpen({ kind: 'calc', from: 'card' })"); expect(app).toContain("open.from === 'card' ? undefined");
    const { TOPICS } = await import('./guide'); const t = TOPICS.find((x) => x.id === 'ov-calc')!;
    expect(t.at).toBe('.soll--go'); expect(`${t.what} ${t.how ?? ''}`).not.toMatch(/–/);
    expect(TOPICS.findIndex((x) => x.id === 'ov-calc')).toBeLessThan(TOPICS.findIndex((x) => x.id === 'ov-soll'));
  });
  it('„Rezept übernehmen“: „Salz“ schlägt zuerst Speisesalz vor (PLAIN vor allen Quellen)', async () => {
    const src = (await import('../ui/RecipeTake.tsx?raw')).default; const { PLAIN } = await import('./pool');
    expect(PLAIN.salz).toBe('Speisesalz/Siedesalz/Tafelsalz'); expect(src).toContain('PLAIN[q.trim()');
  });
});

describe('A423 Kurve der Fragebögen: Achse genau 0 bis Höchstwert', () => {
  it('Teilstriche treffen den Höchstwert', async () => {
    const { fixedScale } = await import('./report');
    expect(fixedScale(0, 25)).toEqual({ lo: 0, hi: 25, marks: [0, 5, 10, 15, 20, 25] });
    expect(fixedScale(0, 27).marks).toEqual([0, 9, 18, 27]);
    expect(fixedScale(0, 21).marks).toEqual([0, 7, 14, 21]);
    expect(fixedScale(0, 6).marks.at(-1)).toBe(6);
    const charts = (await import('../ui/Charts.tsx?raw')).default; expect(charts).toContain('c.range ? fixedScale(');
  });
});

describe('A423 Einzelne Antworten im Bericht ohne doppelte Auslassungspunkte', () => {
  it('WHO-5: Einleitung und Aussage mit einem „…“', async () => {
    const Mi = await import('./mind'); const S = await import('./stats');
    let p = Mi.agreeMind(D.cleanProfile({ id: 'x', name: 'P', entries: [], pages: [], books: [] })!);
    p = Mi.putMindTest(p, { id: 'a', kind: 'who5', day: '2026-12-18', a: [3, 3, 3, 3, 3] }); void S;
    const rows = JSON.stringify(Mi.mindRows(p, ['2026-12-18'], true));
    expect(rows).toContain('1. In den letzten zwei Wochen … war ich froh und guter Laune');
    expect(rows).not.toContain('… …');
  });
});
