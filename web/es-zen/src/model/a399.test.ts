/** A399 (F-282, Regel A398 „Wiederkehrendes nie zweimal tippen“): Übungen aus anderen Plänen, Gruppen, Bänder, eigene Kachel mit Stärke */
import { describe, expect, it } from 'vitest';
import * as H from './habits';
import * as T from './training';
import trainUi from '../ui/Train.tsx?raw';
import habitUi from '../ui/Habits.tsx?raw';
import guideSrc from './guide.ts?raw';

const ex = (name: string, o: Partial<T.Exercise> = {}): T.Exercise => ({ id: `x-${name}`, name, count: 'wdh', ...o });
const plan = (id: string, ex: T.Exercise[], changed: number): T.Plan => ({ id, name: id, ex, created: 1, changed });
const P = (...plans: T.Plan[]) => ({ train: { plans } }) as Parameters<typeof T.plansOf>[0];

describe('A399: Übungen aus anderen Plänen', () => {
  const p = P(plan('a', [ex('Kniebeuge'), ex('Plank', { count: 'sek', group: 'Rumpf' })], 1), plan('b', [ex('kniebeuge '), ex('Liegestütz', { sets: 3, kg: true, band: 'rotes Band' }), ex('Alt', { off: true })], 5), plan('c', [ex('Ruderzug')], 9));
  it('nur, was im Plan fehlt, neueste Pläne zuerst, jeder Name einmal, nie Ausgeblendetes', () => {
    expect(T.otherEx(p, 'a').map((e) => e.name)).toEqual(['Ruderzug', 'Liegestütz']);
  });
  it('copyEx übernimmt alle Felder mit neuer Kennung', () => {
    const e = T.otherEx(p, 'a').find((x) => x.name === 'Liegestütz')!; const c = T.copyEx(e);
    expect(c.id).not.toBe(e.id); expect(c).toMatchObject({ name: 'Liegestütz', count: 'wdh', sets: 3, kg: true, band: 'rotes Band' });
    expect(T.copyEx({ ...e, off: true }).off).toBeUndefined();
  });
  it('usedOf: dieser Plan zuerst, jede Schreibweise einmal', () => {
    expect(T.usedOf(p, 'a', 'group')).toEqual(['Rumpf']);
    expect(T.usedOf(p, 'a', 'band')).toEqual(['rotes Band']);
    expect(T.usedOf(P(plan('a', [ex('A', { group: 'Dehnen' })], 1), plan('b', [ex('B', { group: 'dehnen' }), ex('C', { group: 'Kraft' })], 2)), 'a', 'group')).toEqual(['Dehnen', 'Kraft']);
  });
  it('Fenster „Plan ändern“ zeigt die Knöpfe', () => {
    expect(trainUi).toContain('ex__others'); expect(trainUi).toContain('T.otherEx('); expect(trainUi).toContain("T.usedOf(p, plan.id, 'group', 12)"); // A416: mit Entwurf (withOpen)
  });
});

describe('A399: Eigene Kachel mit Name und Stärke', () => {
  const h = (name: string, o: Partial<H.Habit> = {}): H.Habit => ({ id: name, day: '2026-12-18', time: '22:00', group: 'benzo' as H.GroupId, name, created: 1, ...o });
  it('untiledOf nennt Eingetragenes ohne eigene Kachel', () => {
    const p = { habits: [h('Zopiclon', { str: '7,5 mg' }), h('Lorazepam 1 mg', { time: '21:00' })], habitSet: { tiles: [{ id: 'k1', group: 'benzo' as H.GroupId, name: 'Lorazepam 1 mg' }] } };
    expect(H.untiledOf(p, 'benzo' as H.GroupId)).toEqual(['Zopiclon 7,5 mg']);
  });
  it('fromOwnTile trennt Name und Stärke, nie bei fertigen Kacheln', () => {
    expect(H.fromOwnTile({ id: 'k1', group: 'benzo' as H.GroupId, name: 'Zopiclon 7,5 mg' })).toEqual({ name: 'Zopiclon', str: '7,5 mg' });
    expect(H.fromOwnTile(H.PRESETS[0]!)).toEqual({ name: '' });
  });
  it('Fenster nutzen die Funktionen, Hilfe kennt die Stellen', () => {
    // A422 (Enrico 17:12): „Schon eingetragen“ beim Anlegen entfällt – untiledOf bleibt im Modell, das Fenster bietet es nicht mehr an
    expect(habitUi).not.toContain('H.untiledOf('); expect(habitUi).toContain('H.fromOwnTile(tile)');
    const ids = guideSrc; for (const id of ['pe-others', 'pe-used']) expect(ids).toContain(id); expect(ids).not.toContain('ge-ownrecent');
  });
});

describe('A399: Einzelne aus „Zuletzt genommen“ entfernen (Enrico 19.12. 18:30)', () => {
  const h = (name: string, created: number, o: Partial<H.Habit> = {}): H.Habit => ({ id: name + created, day: '2026-12-18', time: '22:00', group: 'benzo' as H.GroupId, name, created, ...o });
  const base = { id: 'p', name: 'P', habitSet: { ok: { at: 1, v: H.CONSENT } }, habits: [h('Zopiclon 7,5mg Tabletten', 10), h('Zopiclon', 20, { str: '7,5 mg' })] } as unknown as Parameters<typeof H.hideRecent>[0];
  it('entfernt nur den Knopf, die Einträge bleiben; Rückgängig bringt ihn zurück', () => {
    expect(H.recentOf(base, 'benzo' as H.GroupId).map(H.habitTitle)).toEqual(['Zopiclon 7,5 mg', 'Zopiclon 7,5mg Tabletten']);
    const p = H.hideRecent(base, 'benzo' as H.GroupId, 'Zopiclon 7,5mg Tabletten');
    expect(H.recentOf(p, 'benzo' as H.GroupId).map(H.habitTitle)).toEqual(['Zopiclon 7,5 mg']); expect(p.habits).toHaveLength(2);
    expect(H.recentOf(H.showRecent(p, 'benzo' as H.GroupId, 'Zopiclon 7,5mg Tabletten'), 'benzo' as H.GroupId)).toHaveLength(2);
  });
  it('ein neuerer Eintrag mit demselben Namen bringt ihn zurück; Abgleich vereinigt', () => {
    const p = H.hideRecent(base, 'benzo' as H.GroupId, 'Zopiclon 7,5 mg');
    const again = { ...p, habits: [...p.habits!, h('Zopiclon', Date.now() + 1000, { str: '7,5 mg' })] };
    expect(H.recentOf(again, 'benzo' as H.GroupId).map(H.habitTitle)[0]).toBe('Zopiclon 7,5 mg');
    const m = H.mergeSet({ ...p.habitSet!, hidden: { 'benzo|a': 5 } }, { ...p.habitSet!, hidden: { 'benzo|a': 9, 'benzo|b': 3 } });
    expect(m.hidden).toMatchObject({ 'benzo|a': 9, 'benzo|b': 3 }); expect(H.cleanSet({ ok: { at: 1, v: 1 }, hidden: { bad: 1, 'x|y': -1 } })?.hidden).toBeUndefined();
  });
  it('ohne Einwilligung wird nichts gemerkt; das Fenster hat das ✕', () => {
    const p = { ...base, habitSet: undefined } as typeof base; expect(H.hideRecent(p, 'benzo' as H.GroupId, 'x')).toBe(p);
    expect(habitUi).toContain('recent__drop'); expect(habitUi).toContain('H.hideRecent(');
  });
});
