import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as D from './data';
import { outFile } from './folderData';
import * as R from './habitRate';
import * as H from './habits';
import { marksOf, mergeSides, toCells } from './merge';
import { readFont } from './pdf';
import { auditPdf, healthPdf } from './report';
import * as T from './screen';
import * as St from './stats';
import { tables } from './table';

const DAY = D.dayKey(new Date()); const ago = (n: number) => D.addDays(DAY, -n); let i = 0; const S = { foods: [] as D.Food[] };
const base = () => H.agree(D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }))!);
const t = (kind: H.TestId, points: number, o: Partial<H.Test> = {}): Omit<H.Test, 'created'> => ({ id: `t${++i}`, kind, points, day: DAY, ...o });
const bier = (day: string, n = 1): H.Habit => ({ id: `b${++i}`, day, time: '20:00', group: 'alk', name: 'Bier', n, ml: 330, vol: 5, created: Date.now() });
const again = (p: D.Profile) => D.cleanProfile(JSON.parse(JSON.stringify(p)))!;
const uses = (p: D.Profile) => R.usesOf(S, p);

describe('Fragebögen', () => {
  it('AUDIT: 10 Fragen, 0 bis 40 Punkte; „Niemals“ bei Frage 1 überspringt 2 bis 8', () => {
    expect(T.AUDIT).toHaveLength(10); expect(T.sumOf(T.AUDIT.map((q) => q.a.at(-1)![1]))).toBe(40); expect(T.AUDIT.slice(8).map((q) => q.a.map((x) => x[1]))).toEqual([[0, 2, 4], [0, 2, 4]]);
    expect(T.askedIn(0)).toEqual([0, 8, 9]); expect(T.sumOf([0, 4, null, null, null, null, null, null, 2, 0])).toBe(2); expect(T.sumOf([1, 0, 0, 0, 0, 0, 0, 0, 0, null])).toBeNull();
  });
  it('Grenzen: AUDIT 8 und 15, Fagerström 3, 6 und 8, ASSIST 4 und 27, Alkohol ab 11', () => {
    const l = (k: H.TestId, n: number, sub?: string) => T.resultOf({ kind: k, points: n, sub }).level;
    expect([0, 7, 8, 14, 15, 40].map((n) => l('audit', n))).toEqual([0, 0, 1, 1, 2, 2]); expect([2, 3, 5, 6, 8].map((n) => T.resultOf({ kind: 'fager', points: n }).word)).toEqual(['gering', 'mittel', 'mittel', 'stark', 'sehr stark'].map((x) => `Abhängigkeit ${x}`));
    expect([3, 4, 26, 27].map((n) => l('assist', n, 'cannabis'))).toEqual([0, 1, 1, 2]); expect([10, 11, 27].map((n) => l('assist', n, 'alkohol'))).toEqual([0, 1, 2]);
  });
  it('Schutzregeln: über der Grenze immer „nicht plötzlich“, darunter nie Lob, nie eine Diagnose', () => {
    for (const x of [{ kind: 'audit' as const, points: 8 }, { kind: 'audit' as const, points: 30 }, { kind: 'assist' as const, points: 12, sub: 'alkohol' }, ...['beruhigung', 'opioide', 'andere'].map((sub) => ({ kind: 'assist' as const, points: 5, sub }))]) expect(T.resultOf(x).safe).toMatch(/nicht plötzlich.*ärztlicher Begleitung/);
    for (const k of ['audit', 'fager', 'assist'] as const) for (let n = 0; n <= T.maxOf(k, 'alkohol'); n++) { const r = T.resultOf({ kind: k, points: n, sub: 'alkohol' }); expect(`${r.word} ${r.text}`).not.toMatch(/super|gut gemacht|prima|übrig|du bist abhängig|hör auf/i); }
  });
  it('gespeichert nur mit Einwilligung, nur Tag und Punkte; Zurücknehmen und Ordner', () => {
    const p = T.putTest(base(), t('audit', 9)); expect(T.testsOf(again(p))[0]).toMatchObject({ kind: 'audit', points: 9, day: DAY }); expect(T.putTest({ ...p, habitSet: undefined }, t('audit', 9)).habitSet).toBeUndefined();
    expect(JSON.stringify(again(H.wipe(p, true)))).not.toContain('audit'); expect(outFile({ ...D.EMPTY, profiles: [p], active: p.id }, p, true).text).not.toContain('audit');
    const s = { ...D.EMPTY, profiles: [base()], active: p.id }; const q = { ...s.profiles[0]!, id: p.id }; expect(T.testsOf(D.loadFile({ ...s, profiles: [q] }, D.fileOf(s, p), 'add').profiles[0]!)).toHaveLength(1);
  });
  it('zwei Geräte: beide Ergebnisse bleiben, ein gelöschtes kommt nicht zurück, ein abgewähltes Ziel auch nicht', () => {
    const p = again(H.editSet(T.putTest(base(), t('audit', 9, { id: 'alt' })), { free: 3 })); const m = marksOf(toCells(p, [])); const a = again(H.editSet(T.putTest(T.dropTest(p, 'alt'), t('fager', 4, { id: 'neu' })), { free: undefined, changed: undefined })); const b = again(T.putTest(p, t('assist', 5, { id: 'drei', sub: 'cannabis' })));
    const A1 = { ...a, habitSet: { ...a.habitSet, changed: Date.now() + 50 } };
    for (const r of [mergeSides({ profile: A1, foods: [], at: 2 }, { profile: b, foods: [], at: 1 }, m), mergeSides({ profile: b, foods: [], at: 1 }, { profile: A1, foods: [], at: 2 }, m)]) { expect(T.testsOf(r.profile).map((x) => x.id).sort()).toEqual(['drei', 'neu']); expect(r.profile.habitSet?.free).toBeUndefined(); }
  });
  it('Angebot höchstens alle drei Monate, auch nach einem Ergebnis; Vape und abgeschaltete Einordnung nie', () => {
    const p = base(); expect(T.offer(p, 'alk', DAY)).toEqual({ id: 'audit' }); expect(T.offer(p, 'opi', DAY)).toEqual({ id: 'assist', sub: 'opioide' }); expect(T.offer(p, 'vape', DAY)).toBeNull(); expect(T.offer(H.editSet(p, { plain: true }), 'alk', DAY)).toBeNull();
    const q = (d: number) => H.editSet(p, { seen: T.offered({}, 'alk', ago(d)) }); expect([91, 93].map((d) => !!T.offer(q(d), 'alk', DAY))).toEqual([false, true]); expect(T.offer(T.putTest(p, t('audit', 2, { day: ago(40) })), 'alk', DAY)).toBeNull(); expect(T.offer(q(1), 'can', DAY)).not.toBeNull();
  });
});
describe('Ziel: Tage ohne Alkohol', () => {
  it('zählt nur Tage mit Einträgen und nur bis gestern', () => {
    const notes = Object.fromEntries([0, 1, 2, 3].map((d) => [ago(d), 'da'])); const p = { ...H.editSet(base(), { free: 2 }), notes, habits: [bier(ago(2))] };
    expect(A.have(S, p, DAY, 'frei')).toBe(2); expect(A.steps(S, p, DAY)[0]).toMatchObject({ done: true, want: 2 }); expect(A.reached(S, p, [3, 2, 1, 0].map(ago), 'frei')).toMatchObject({ parts: [1, 0, 1, 0], days: 2 });
  });
  it('nicht, wenn ein Fragebogen für eine Abhängigkeit spricht, bei viel Alkohol erst nach dem AUDIT, nie ohne Einwilligung', () => {
    const p = H.editSet(base(), { free: 2 }); const g = (q: D.Profile) => T.freeGate(q, uses(q), DAY); expect(g(p)).toBe('ok'); expect(g(T.putTest(p, t('audit', 15)))).toBe('ask'); expect(g(T.putTest(p, t('assist', 27, { sub: 'alkohol' })))).toBe('ask'); expect(A.steps(S, T.putTest(p, t('audit', 15)), DAY)).toEqual([]);
    const viel = { ...p, habits: [bier(ago(9), 8)] }; expect(g(viel)).toBe('test'); expect(g(T.putTest(viel, t('audit', 9)))).toBe('ok'); expect(A.steps(S, { ...p, habitSet: { free: 2 } }, DAY)).toEqual([]);
    for (const x of [T.GATE.ask, T.GATE.test]) expect(x).toContain('nicht plötzlich');
  });
});
it('AUDIT als ausfüllbares PDF: alle Felder da, Antworten eingetragen', async () => {
  const fsName = 'node:fs'; const { readFileSync, writeFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL) => Uint8Array; writeFileSync: (n: string, b: Uint8Array) => void };
  const font = (n: string) => readFont(Uint8Array.from(readFileSync(new URL(`../../../src/assets/fonts/${n}.woff`, import.meta.url))).buffer); const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
  const kit = { fonts: [await font('OpenSans-Regular'), await font('OpenSans-Bold')] as [Awaited<ReturnType<typeof readFont>>, Awaited<ReturnType<typeof readFont>>], now: new Date('2026-12-17T12:00:00') };
  const leer = await auditPdf(kit); const voll = await auditPdf(kit, { name: 'Jörg Groß', day: '2026-12-17', answers: [3, 1, 1, 0, 0, 0, 1, 0, 0, 2] });
  const text = (b: Uint8Array) => new TextDecoder('latin1').decode(b); expect(text(leer.bytes).match(/\/FT \/Btn/g)).toHaveLength(10); expect(text(leer.bytes).match(/\/FT \/Tx/g)).toHaveLength(3); expect(text(leer.bytes).match(/\/AS \/Off/g)).toHaveLength(46); expect(text(voll.bytes).match(/\/AS \/Off/g)).toHaveLength(36);
  expect(leer.name).toBe('AUDIT_Fragebogen_leer.pdf'); const p = { ...T.putTest(base(), t('audit', 9)), habits: [bier(DAY, 2), bier(ago(3)), { ...bier(ago(2)), group: 'benzo' as const, name: 'Schlaf- und Beruhigungsmittel', ml: undefined, vol: undefined, n: undefined, rx: true as const }] };
  const b = await healthPdf(kit, S, p, [6, 5, 4, 3, 2, 1, 0].map(ago), () => true);
  if (env.PDF_OUT) for (const [n, x] of [['leer', leer], ['voll', voll], ['bericht', b]] as const) writeFileSync(`${env.PDF_OUT}/${n}.pdf`, x.bytes);
});

describe('Bericht und Tabellen', () => {
  const p = { ...T.putTest(base(), t('audit', 9)), habits: [{ ...bier(DAY, 2), note: 'geheim' }, { ...bier(ago(1)), group: 'nik' as const, name: 'Zigarette', n: 5, ml: undefined, vol: undefined }] }; const days = [ago(1), DAY];
  const on = (q: D.Profile) => St.sections(S, q, days).find((x) => x.id === 'gewohn'); const csv = (q: D.Profile) => tables(S, q, days, (c) => St.isOn(q, c));
  it('ab Werk nicht dabei; angetippt mit Summen, ohne Einwilligung nie', () => {
    expect(on(p)).toBeUndefined(); expect(csv(p)).toEqual([]); const q = St.toggleCat(p, 'gewohn'); const x = on(q)!; expect(x.charts.map((c) => c.name)).toEqual(['Reiner Alkohol am Tag, geschätzt', 'Zigaretten am Tag']); expect(x.charts[0]!.values).toEqual([null, 26]);
    expect(JSON.stringify(x)).toContain('9 von 40 Punkten'); expect(JSON.stringify(x)).not.toMatch(/geheim|riskant/); expect(csv(q).map((y) => y.name)).toEqual(['Gewohnheiten.csv', 'Frageboegen.csv']); expect(on({ ...q, habitSet: undefined })).toBeUndefined();
  });
  it('jeder Stoff einzeln abwählbar', () => { const q = St.toggleHabit(St.toggleHabit(St.toggleCat(p, 'gewohn'), 'alk'), 'tests'); expect(St.habitParts(S, p).map((x) => x.id)).toEqual(['alk', 'nik', 'tests']); expect(JSON.stringify(on(q))).not.toMatch(/Bier|AUDIT/); expect(csv(q)).toHaveLength(1); expect(csv(q)[0]!.text).not.toContain('Bier'); });
});
it('Cannabis: geraucht, vaporisiert oder gegessen bleibt erhalten, Unbekanntes und bei anderem fällt weg', () => {
  const c = (way: string, group: H.GroupId = 'can') => again({ ...base(), habits: [{ ...bier(DAY), group, name: 'Cannabis', way: way as H.Way }] }).habits![0]!.way; expect([...H.WAYS.map((w) => c(w)), c('x'), c('geraucht', 'alk')]).toEqual([...H.WAYS, undefined, undefined]);
});
it('Cannabis: Menge, THC und CBD samt üblichen Werten; 0 % ist eine Angabe', () => {
  const p = again({ ...H.editSet(base(), { weed: { gr: 0.3, thc: 18, cbd: 0 } }), habits: [{ ...bier(DAY), ml: undefined, vol: undefined, group: 'can', name: 'Cannabis', n: 2, gr: 0.3, thc: 18, cbd: 0 }, { ...bier(DAY), thc: 5 }] }); expect(p.habitSet!.weed).toEqual({ gr: 0.3, thc: 18, cbd: 0 }); const h = p.habits![0]!;
  expect(R.thcIn(h)).toBeCloseTo(108); expect(R.weedText(h)).toBe('je 0,3 g, THC 18 %, CBD 0 %, rund 108 mg THC'); expect(p.habits![1]!.thc).toBeUndefined(); expect(R.weedText({})).toBe(''); expect(H.cleanWeed({ gr: -1, thc: 200 })).toBeUndefined();
  const t = tables(S, St.toggleCat(p, 'gewohn'), [DAY], (c) => c === 'gewohn')[0]!.text.trim().split('\r\n').map((x) => x.split(';').length); expect(new Set(t).size).toBe(1);
});
it('fast reines CBD: kein Hinweis, keine Einordnung; ohne THC-Angabe oder gemischt schon', () => {
  const c = (d: number, w: H.Weed): H.Habit => ({ ...bier(ago(d)), ml: undefined, vol: undefined, group: 'can', name: 'Cannabis', ...w }); const run = (w: H.Weed, old: H.Weed = w) => ({ ...base(), habits: [c(34, old), ...[0, 1, 2, 3].map((d) => c(d, w))] }); const cbd = { thc: 0.2, cbd: 12 }; const hint = (p: D.Profile) => R.hintsOf(p, uses(p), DAY).map((x) => x.key);
  expect(hint(run(cbd))).toEqual([]); expect(R.rateOf(run(cbd), uses(run(cbd)), 'can', DAY)!.text).toMatch(/nicht abhängig/); for (const w of [{}, { cbd: 12 }, { thc: 15, cbd: 1 }, { thc: 0.2 }]) { expect(hint(run(w))).toEqual(['mehr:can']); expect(R.rateOf(run(w), uses(run(w)), 'can', DAY)!.text).toMatch(/größer das Risiko/); }
  const mix = { ...base(), habits: [c(0, cbd), c(1, { thc: 20 })] }; expect(R.rateOf(mix, uses(mix), 'can', DAY)!.text).toContain('An 1 von 7 Tagen');
});
describe('Größe erst im Fenster (Enrico 17.12. 16:50)', () => {
  it('Kacheln ohne Mengen, alte Kacheln aus A363 ziehen um, die letzte Größe ist voreingestellt', () => {
    for (const x of H.PRESETS) expect(x.name).not.toMatch(/\d/);
    const p = H.editSet(base(), { tiles: [{ id: 'bier', group: 'alk', name: 'Bier 0,33 l', ml: 330, vol: 5 }, { id: 'bier5', group: 'alk', name: 'Bier 0,5 l', ml: 500, vol: 5 }, { id: 'x', group: 'alk', name: 'Mein Glas', ml: 250, vol: 12 }] }); expect(H.tilesOf(p).map((x) => x.name)).toEqual(['Bier', 'Mein Glas']);
    const b = H.tilesOf(p)[0]!; expect(H.sizesOf(b)).toContain(500); expect(H.sizesOf(H.tilesOf(p)[1]!)).toEqual([]); expect(H.lastSize(p, b)).toMatchObject({ ml: 330, vol: 5 }); expect(H.lastSize({ habits: [{ ...bier(DAY), name: 'Bier 0,5 l', ml: 500 }] }, b).ml).toBe(500);
    expect(H.sizesOf({ id: '', group: 'alk', name: 'Bier 0,33 l' })).toContain(330); expect(H.presetOf({ id: '', group: 'alk', name: 'Bierschaum' })).toBeUndefined(); expect([R.sizeText(330), R.sizeText(20), R.sizeText(1000)]).toEqual(['0,33 l', '2 cl', '1 l']);
  });
});
