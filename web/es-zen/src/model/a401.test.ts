/** A401 (F-282, Doc A399 MB2–MB10): Medikamente als eigener Bereich – Einordnung, Umzug mit Vorschau, Bericht und Tabellen */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import over from '../ui/Overview.tsx?raw';
import mason from '../ui/useMason.ts?raw';
import * as D from './data';
import * as M from './meds';
import * as R from './habitRate';
import * as H from './habits';
import * as S from './stats';
import { tables } from './table';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return { s: s0, p: D.activeProfile(s0)! }; };
const both = (p: D.Profile) => M.agreeMeds(H.agree(p));
const habit = (id: string, day: string, group: H.GroupId, name: string, o: Partial<H.Habit> = {}): H.Habit => ({ id, day, time: '22:00', group, name, created: 1000, ...o });
const once = (id: string, day: string, group: M.MedGroup, name: string, o: Partial<M.Once> = {}): M.Once => ({ id, day, time: '22:00', group, name, created: 1000, ...o });
const T0 = '2026-12-19';

describe('A401 Medikamente (Doc A399)', () => {
  it('Rad: „Medikamente“ direkt nach „Trinken“ (Enrico 19.12. 18:56)', () => {
    expect(M.MEDS_PAGE).toBe(true);
    expect(app).toContain("CATS.flatMap((c) => (c.id === 'trinken' ? [c, ...MEDS_AREA] : [c]))");
  });
  it('MED_CONSENT 4: der ergänzte Text wird neu erfragt, die Einträge bleiben', () => {
    expect(M.MED_CONSENT).toBe(4);
    const { p } = base(); const old = { ...p, meds: { ok: { at: 5, v: 3 }, once: [once('o1', T0, 'benzo', 'Zopiclon')] } };
    expect(M.medsOk(old)).toBe(false); expect(M.onceOf(M.agreeMeds(old)).length).toBe(1);
  });
  it('MB4: Einordnung liest einmal Genommenes, nie doppelt, nie bei Verordnetem', () => {
    const { s, p } = base(); let q = both(p);
    for (let i = 0; i < 15; i++) q = M.putOnce(q, once(`o${i}`, D.addDays(T0, -i), 'benzo', 'Zopiclon', { str: '7,5 mg' }));
    const l = R.medUses(s, q); expect(l.length).toBe(15); expect(new Set(l.map((x) => x.id)).size).toBe(15);
    expect(R.rateOf(q, l, 'benzo', T0)?.word).toBe('Gewöhnung möglich');
    expect(R.hintsOf(q, R.usesOf(s, q), T0).some((h) => h.group === 'benzo' && h.at === 'o0')).toBe(true);
    const rx = M.putOnce(q, once('o0', T0, 'benzo', 'Zopiclon', { rx: true }));
    expect(R.rateOf(rx, R.medUses(s, rx), 'benzo', T0)?.text).toMatch(/^Ärztlich verordnet/);
    expect(R.MED_RATED).toEqual(expect.arrayContaining(['benzo', 'opi', 'kombi']));
  });
  it('MB4: ohne Medikamenten-Einwilligung zählt nichts aus dem Bereich', () => {
    const { s, p } = base(); const q = { ...H.agree(p), meds: { once: [once('o1', T0, 'opi', 'Tilidin')] } };
    expect(R.medUses(s, q)).toEqual([]);
  });
  it('MB6/MB7: Umzug erst auf Antippen, alles mitgenommen, Warnung beim Mischen lückenlos und ohne Doppel', () => {
    const { s, p } = base(); let q = both(p);
    q = { ...q, habits: [habit('h1', T0, 'benzo', 'Zopiclon 7,5 mg', { dose: '1 Tablette', rx: true, note: 'nachts' }), habit('h2', T0, 'alk', 'Bier', { ml: 500, vol: 5, n: 1 }), habit('h3', T0, 'ghb', 'GHB')] };
    q = { ...q, habitSet: { ...q.habitSet, tiles: [{ id: 'own1', group: 'benzo', name: 'Zopiclon 7,5 mg' }, { id: 'benzo', group: 'benzo', name: 'Schlaf- und Beruhigungsmittel' }] } } as D.Profile;
    const mv = M.movableOf(q, H.isPresetTile); expect(mv.habits.map((h) => h.id)).toEqual(['h1']); expect(mv.tiles.map((x) => x.id)).toEqual(['own1']);
    const before = R.mixUses(s, q).map((x) => x.id).sort();
    const after = M.moveFromHabits(q, H.isPresetTile);
    expect(R.mixUses(s, after).map((x) => x.id).sort()).toEqual(before);
    expect((after.habits ?? []).map((h) => h.id)).toEqual(['h2', 'h3']); // GHB und Alkohol bleiben
    const o = M.onceOf(after)[0]!; expect(o).toMatchObject({ id: 'h1', day: T0, time: '22:00', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', dose: '1 Tablette', rx: true, note: 'nachts' });
    expect(M.tilesOfMeds(after).map((x) => [x.name, x.str])).toEqual([['Zopiclon', '7,5 mg']]);
    expect(after.habitSet?.tiles?.map((x) => x.id)).toEqual(['benzo']);
    expect(after.meds?.asked).toBeGreaterThan(0);
    expect(R.mixOf(R.mixUses(s, after), T0)?.names.length).toBeGreaterThan(1); // Bier und Schlafmittel am selben Tag
    expect(M.moveFromHabits({ ...q, meds: undefined }, H.isPresetTile)).toEqual({ ...q, meds: undefined }); // ohne Einwilligung: nichts
  });
  it('MB6: Umzug übersteht Abgleich und Bereinigung', () => {
    const { p } = base(); const q = M.moveFromHabits({ ...both(p), habits: [habit('h1', T0, 'nase', 'Nasic')] }, H.isPresetTile);
    const c = M.cleanMeds(JSON.parse(JSON.stringify(q.meds)))!; expect(c.once?.[0]?.id).toBe('h1'); expect(c.asked).toBe(q.meds!.asked);
    const m = M.mergeMeds(c, { ...c, tiles: [{ id: 't', group: 'nase', name: 'Nasic', created: 2000 }] }); expect(m.tiles?.length).toBe(1);
  });
  it('MB8: Bericht und Tabellen – eigener Abschnitt, unter Gewohnheiten nur Genuss- und Suchtmittel', () => {
    const { s, p } = base(); let q = both(p); q = { ...q, view: { on: ['medikation', 'gewohn'] } } as D.Profile;
    q = M.putOnce(q, once('o1', T0, 'schmerz', 'Ibuprofen', { str: '400 mg', dose: '1 Tablette' }));
    q = { ...q, habits: [habit('h1', T0, 'benzo', 'Zopiclon'), habit('h2', T0, 'alk', 'Bier', { ml: 500, vol: 5, n: 1 })] };
    const sec = S.sections(s, q, [D.addDays(T0, -1), T0], () => true);
    const med = sec.find((x) => x.id === 'medikation')!; const lines = med.rows.flatMap((r) => r.lines).join('\n');
    expect(lines).toContain('Ibuprofen 400 mg (Schmerzmittel), 1 Tablette'); expect(lines).toContain('Zopiclon (Schlaf- und Beruhigungsmittel)');
    expect(med.facts.join('\n')).toContain('Ibuprofen 400 mg (Schmerzmittel), 1 Tablette: an 1 von 2 Tagen');
    expect(med.facts.join(' ')).not.toMatch(/riskant|Gewöhnung|häufig/);
    const gew = sec.find((x) => x.id === 'gewohn')!.rows.flatMap((r) => r.lines).join('\n');
    expect(gew).toContain('Bier'); expect(gew).not.toContain('Zopiclon'); expect(gew).not.toContain('Ibuprofen');
    const t = tables(s, q, [T0], () => true); const f = t.find((x) => x.name === 'Medikamente_ohne_Plan.csv')!.text;
    expect(f).toContain('Ibuprofen 400 mg'); expect(f).toContain('Zopiclon'); expect(t.find((x) => x.name === 'Gewohnheiten.csv')!.text).not.toContain('Zopiclon');
  });
  it('Überblick ohne Lücken (Enrico 19.12. 19:03): Mauerwerk', () => {
    expect(over).toContain('<div className="cards cards--mason" ref={mason}>');
    expect(mason).toContain('c.style.gridRowEnd = cols > 1 ?'); // A438: eigener Baustein
  });
});
import guide from './guide.ts?raw';
describe('A401 Tagesablauf (Enrico 19.12. 19:07/19:08)', () => {
  it('auf der Seite nur die letzten sechs, alles im Fenster zum Scrollen', () => {
    expect(app).toContain('const DAY_SHORT = 6;');
    expect(app).toContain('(all ? rows : rows.slice(-DAY_SHORT)).slice().reverse().map((r) =>');
    expect(app).toContain('<Sheet place="Tagesablauf" title="Tagesablauf"');
    expect(guide).toContain("id: 'tag-all'");
  });
});
