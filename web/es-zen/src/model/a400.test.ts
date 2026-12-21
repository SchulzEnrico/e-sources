/** A400 (F-282): Seite „Training“ statt Fenster (Enrico 19.12. 18:32) */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import train from '../ui/Train.tsx?raw';
import * as G from './guide';

describe('A400 Seite „Training“ (Enrico 19.12. 18:32)', () => {
  it('„Training“ ist eine echte Seite im Seiten-Rad, kein Fenster', () => {
    expect(app).toMatch(/type Main = 'tag' \| 'train' \| 'books' \| 'over';/);
    expect(app).toContain("{main === 'train' && <TrainPage ");
    expect(app).not.toContain('trainTick');
    expect(app).toContain("{cat === 'bewegung' && <TrainAdd onOpen={() => goMain('train')} />}");
  });
  it('Tag-Auswahl wie auf „Eintragen“, damit „Training gestern“ geht', () => {
    expect(app).toContain('{DAYLY(main) && dayNav}');
    expect(app).toMatch(/const DAYLY = \(m: Main\) => m === 'tag' \|\| m === 'train';/);
    expect(app).toContain("if (m === 'tag' && !DAYLY(main)) setPicked(null);");
  });
  it('Liste und Tabelle direkt auf der Seite, Unteransichten als Fenster mit Rückweg zur Seite', () => {
    expect(train).toContain('export function TrainPage(');
    expect(train).toContain('<PlanGrid profile={p} plan={shown.id} onSession={props.onSession} />'); // A413: Tag antippen ändert das Training
    expect(train).not.toContain('function TrainTable(');
    expect(train).toMatch(/export type TrainView = \{ k: 'edit'; plan: string \} \| \{ k: 'today'; plan: string; session\?: T\.Session; [^}]*day\?: string \} \| \{ k: 'take' \} \|/);
    expect(train).toContain('onDone={(plan) => props.onPage(plan)}');
    // leere Pläne erst wegräumen, wenn kein Fenster offen ist – sonst verschwände ein frisch angelegter Plan sofort
    expect(train).toMatch(/if \(!props\.busy\) for \(const x of T\.emptyPlans\(p\)\)/);
  });
  it('Hilfe und Rundgang kennen die Seite', () => {
    expect(G.isPage('p:train')).toBe(true);
    expect(G.PLACES['p:train']?.name).toBe('Training');
    expect(G.TOURS['p:train']).toEqual(expect.arrayContaining(['tr-plan', 'tr-today', 'tr-table', 'tr-day', 'tb-table', 'tag-nav']));
    expect(G.PLACES['Trainingspläne']).toBeUndefined();
  });
});

import * as D from './data';
import * as M from './meds';
import * as R from './habitRate';
import * as H from './habits';
const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return { s: s0, p: D.activeProfile(s0)! }; };
const once = (o: Partial<M.Once>): M.Once => ({ id: 'o1', day: '2026-12-19', time: '22:00', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', created: Date.now(), ...o });

describe('A400 Medikamente: einmal genommen (Doc A399 MB3, MB7)', () => {
  it('ohne Einwilligung wird nichts gespeichert, mit Einwilligung schon', () => {
    const { p } = base();
    expect(M.putOnce(p, once({})).meds?.once).toBeUndefined();
    const q = M.putOnce(M.agreeMeds(p), once({}));
    expect(M.onceOn(q, '2026-12-19').map((x) => M.onceTitle(x))).toEqual(['Zopiclon 7,5 mg']);
    expect(M.onceOn(M.dropOnce(q, 'o1'), '2026-12-19')).toEqual([]);
  });
  it('Seite ist an, seit MB10 fertig ist (A401)', () => { expect(M.MEDS_PAGE).toBe(true); });
  it('MB7: Warnung beim Mischen liest beide Stellen – Gewohnheiten und Medikamenten-Bereich', () => {
    const { s, p } = base();
    let q = M.putOnce(M.agreeMeds(H.agree(p)), once({}));
    q = H.putHabit(q, { id: 'h1', day: '2026-12-19', time: '20:00', group: 'alk', name: 'Bier', n: 1, ml: 330, vol: 5, created: Date.now() });
    const l = R.mixUses(s, q);
    expect(l.map((x) => x.group).sort()).toEqual(['alk', 'benzo']);
    expect(R.mixOf(l, '2026-12-19')?.names).toEqual(['Alkohol', 'Schlaf- und Beruhigungsmittel']);
    // Nahrungsergänzung und Homöopathisches zählen nicht für die Warnung
    expect(R.mixUses(s, M.putOnce(M.agreeMeds(p), once({ id: 'o2', group: 'erg', name: 'Magnesium' }))).some((x) => x.id === 'o2')).toBe(false);
  });
  it('MB7: Schlafmittel vom Vortag unter Gewohnheiten und Opioid im Medikamenten-Bereich', () => {
    const { s, p } = base();
    let q = M.agreeMeds(H.agree(p));
    q = H.putHabit(q, { id: 'h2', day: '2026-12-18', time: '23:00', group: 'benzo', name: 'Zopiclon', created: Date.now() });
    q = M.putOnce(q, once({ id: 'o3', day: '2026-12-19', group: 'opi', name: 'Tilidin' }));
    expect(R.mixOf(R.mixUses(s, q), '2026-12-19')?.names).toEqual(['Schlaf- und Beruhigungsmittel', 'Opioide']);
  });
  it('„Zuletzt genommen“ nimmt beide Stellen, ✕ blendet aus, ein neuerer Eintrag bringt es zurück', () => {
    const { p } = base();
    let q = M.agreeMeds(H.agree(p));
    q = H.putHabit(q, { id: 'h3', day: '2026-12-10', time: '22:00', group: 'benzo', name: 'Zopiclon 7,5mg', created: 1 });
    q = M.putOnce(q, once({ id: 'o4', day: '2026-12-18', name: 'Lorazepam', str: '1 mg', dose: '1 Tablette' }));
    expect(M.onceRecentOf(q, 'benzo').map((r) => M.onceTitle(r))).toEqual(['Lorazepam 1 mg', 'Zopiclon 7,5mg']);
    q = M.hideOnceRecent(q, 'benzo', 'Lorazepam 1 mg');
    expect(M.onceRecentOf(q, 'benzo').map((r) => M.onceTitle(r))).toEqual(['Zopiclon 7,5mg']);
    expect(M.onceOf(q)).toHaveLength(1); // Eintrag bleibt
    expect(M.onceRecentOf(M.showOnceRecent(q, 'benzo', 'Lorazepam 1 mg'), 'benzo')[0]).toEqual({ name: 'Lorazepam', str: '1 mg', dose: '1 Tablette' });
    q = M.putOnce(q, once({ id: 'o5', day: '2026-12-19', name: 'Lorazepam', str: '1 mg', created: Date.now() + 5 }));
    expect(M.onceRecentOf(q, 'benzo')[0]?.name).toBe('Lorazepam');
  });
  it('Abgleich, Prüfen und Zurücknehmen kennen den neuen Teil', () => {
    const a = M.cleanMeds({ ok: { at: 5, v: M.MED_CONSENT }, once: [once({ id: 'a', created: 10 }), { id: 'x', day: '2026-12-19', group: 'alk', name: 'Bier', created: 10 }], hidden: { 'benzo|a': 20 } })!;
    expect(a.once?.map((x) => x.id)).toEqual(['a']); // nur Arten des Medikamenten-Bereichs
    const b = M.cleanMeds({ ok: { at: 5, v: M.MED_CONSENT }, once: [once({ id: 'b', created: 11 })], hidden: { 'benzo|a': 30, 'benzo|b': 1 } })!;
    const m = M.mergeMeds(a, b);
    expect(m.once?.map((x) => x.id)).toEqual(['a', 'b']); expect(m.hidden).toEqual({ 'benzo|a': 30, 'benzo|b': 1 });
    const { p } = base();
    expect(M.wipeMeds(M.putOnce(M.agreeMeds(p), once({})), true).meds?.once).toBeUndefined();
  });
});
