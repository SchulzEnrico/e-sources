/** A509 (F-117): Case schlägt sich zu seiner Uhrzeit vor */
// @ts-ignore – @types/node ist nicht installiert
import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';
import { portalStore } from './a503.help';
import { WHEN_DEFAULT, daysText, parseWhen, runningKey, slotKey, startedAt, suggestCase } from './caseTime';
import type { CaseWhen, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { keepsBirthday, keepsDetails } from './webPage';

const { base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m); // 25.12.2026 = Freitag
const when = (from: string, to: string, days: number[]): CaseWhen => ({ from, to, days });
const mit = (...list: [string, CaseWhen | null][]): Workspace => {
  let w = run(bm(base(), 2), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'spaceAdd', id: 'job', name: 'Firma' }, { type: 'portalSet', edit: { k: 'new', id: 'a', name: 'Jobsuche' } });
  for (const [id, x] of list) w = run(w, { type: 'caseAdd', id, space: id === 'firma' ? 'job' : 'sp', name: id }, { type: 'caseSet', caseId: id, set: 'a', on: true }, { type: 'caseWhen', caseId: id, when: x });
  return w;
};

describe('A509 Zeitraum', () => {
  it('Beginn zählt mit, Ende nicht, nur an den gewählten Tagen', () => {
    const w = when('09:00', '12:00', [5]);
    expect(startedAt(w, at(25, 8, 59))).toBeNull(); expect(startedAt(w, at(25, 9))).toEqual(at(25, 9)); expect(startedAt(w, at(25, 11, 59))).toEqual(at(25, 9));
    expect(startedAt(w, at(25, 12))).toBeNull(); expect(startedAt(w, at(24, 10))).toBeNull();
  });
  it('über Mitternacht zählt der Tag des Beginns, auch über den Monatswechsel', () => {
    const w = when('22:00', '02:00', [5]);
    expect(startedAt(w, at(25, 23))).toEqual(at(25, 22)); expect(startedAt(w, at(26, 1, 30))).toEqual(at(25, 22)); expect(startedAt(w, at(26, 2))).toBeNull(); expect(startedAt(w, at(25, 1))).toBeNull();
    expect(startedAt(when('22:00', '02:00', [4]), new Date(2027, 0, 1, 1))).toEqual(at(31, 22));
  });
  it('gleiche Uhrzeiten gelten rund um die Uhr, ohne Tag nie', () => {
    expect(startedAt(when('08:00', '08:00', [5]), at(26, 7, 59))).toEqual(at(25, 8)); expect(startedAt(when('08:00', '08:00', [5]), at(25, 8))).toEqual(at(25, 8));
    expect(startedAt(when('00:00', '23:59', []), at(25, 12))).toBeNull();
  });
  it('Tage kurz', () => {
    const de = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']; const t = (d: number[]) => daysText(d, de, 'täglich');
    expect(t([5, 1, 2, 3, 4])).toBe('Mo–Fr'); expect(t([1, 3])).toBe('Mo, Mi'); expect(t([6, 0])).toBe('Sa, So'); expect(t([0, 1, 2, 3, 5, 6])).toBe('Mo–Mi, Fr–So'); expect(t([0, 1, 2, 3, 4, 5, 6])).toBe('täglich');
  });
});

describe('A509 Vorschlag', () => {
  const now = at(25, 10).getTime();
  it('nimmt den zuletzt begonnenen, nach der Antwort den nächsten', () => {
    const w = mit(['lang', when('08:00', '18:00', [5])], ['kurz', when('09:30', '11:00', [5])], ['ohne', null]);
    const k = w.scenarios.find((c) => c.id === 'kurz')!; const l = w.scenarios.find((c) => c.id === 'lang')!;
    expect(suggestCase(w, now, {})?.id).toBe('kurz'); const seen = { kurz: runningKey(k, now)! };
    expect(suggestCase(w, now, seen)?.id).toBe('lang'); expect(suggestCase(w, now, { ...seen, lang: runningKey(l, now)! })).toBeNull();
    expect(suggestCase(w, now + 7 * 864e5, seen)?.id).toBe('kurz');
  });
  it('geänderte Zeit fragt neu', () => {
    let w = mit(['c', when('09:00', '12:00', [5])]); const seen = { c: slotKey(w.scenarios[0]!.when!, at(25, 9)) };
    expect(suggestCase(w, now, seen)).toBeNull(); w = run(w, { type: 'caseWhen', caseId: 'c', when: when('09:00', '13:00', [5]) }); expect(suggestCase(w, now, seen)?.id).toBe('c');
  });
  it('ohne Portale nicht, auch nicht nach dem Löschen des Portals', () => {
    const w = mit(['c', when('09:00', '12:00', [5])]);
    expect(suggestCase(run(w, { type: 'caseSet', caseId: 'c', set: 'a', on: false }), now, {})).toBeNull(); expect(suggestCase(run(w, { type: 'portalSet', edit: { k: 'delete', id: 'a' } }), now, {})).toBeNull();
  });
  it('Feierabend: Cases aus Arbeits-Spaces ruhen', () => {
    const w = mit(['firma', when('09:00', '12:00', [5])], ['privat', when('08:00', '12:00', [5])]); expect(suggestCase(w, now, {})?.id).toBe('firma');
    expect(suggestCase(w, now, {}, { space: (id) => id === 'job' })?.id).toBe('privat');
  });
});

describe('A509 Speichern', () => {
  it('bleibt beim Neuladen, beim Umbenennen und im Abgleich', () => {
    const w = mit(['c', WHEN_DEFAULT]); expect(reread(w).scenarios[0]!.when).toEqual(WHEN_DEFAULT); expect(run(w, { type: 'caseEdit', id: 'c', name: 'Neu' }).scenarios[0]!.when).toEqual(WHEN_DEFAULT);
    const dort = run(w, { type: 'caseAdd', id: 'd', space: 'sp', name: 'Dazu' }); const both = merge(w, w, dort);
    expect(both.scenarios.find((c) => c.id === 'c')?.when).toEqual(WHEN_DEFAULT); expect(both.scenarios.some((c) => c.id === 'd')).toBe(true);
  });
  it('Falsches fällt weg, null nimmt die Zeit weg, Unbekanntes ändert nichts', () => {
    expect(parseWhen({ from: '25:00', to: '12:00', days: [1] })).toBeUndefined(); expect(parseWhen({ from: '09:00', to: '12:00' })).toBeUndefined(); expect(parseWhen({ from: '09:00', to: '12:00', days: [0, 9, 1, 1, 'x'] })).toEqual(when('09:00', '12:00', [1, 0]));
    const w = mit(['c', WHEN_DEFAULT]); expect(run(w, { type: 'caseWhen', caseId: 'c', when: null }).scenarios[0]).not.toHaveProperty('when');
    expect(run(w, { type: 'caseWhen', caseId: 'x', when: null })).toBe(w); expect(run(w, { type: 'caseWhen', caseId: 'c', when: when('9', '12:00', [1]) })).toBe(w);
  });
});

describe('A509 Geburtstag in „Meine Angaben“ (F-289)', () => {
  const { sauber, FELDER } = createRequire(import.meta.url)('../../../desktop/e-sources/angaben.js') as { sauber: (x: unknown) => Record<string, string> | null; FELDER: string[] };
  it('nur echte Tage als JJJJ-MM-TT, allein genügt er nicht für einen Satz', () => {
    expect(FELDER).toContain('geburtstag');
    for (const [ein, aus] of [['1975-08-07', '1975-08-07'], ['2000-02-29', '2000-02-29'], ['1999-02-29', ''], ['07.08.1975', ''], ['', ''], [5, '']]) expect(sauber({ vorname: 'E', geburtstag: ein })!.geburtstag).toBe(aus);
    expect(sauber({ geburtstag: '1975-08-07' })).toBeNull(); expect(sauber({ vorname: 'E' })!.geburtstag).toBe('');
  });
  it('das Feld gibt es erst ab Hülle 1.6.5', () => {
    const mit = (fassung: string) => vi.stubGlobal('window', { esApp: { fassung, beiNeuemTab: () => 0, angabenListe: async () => ({ saetze: [], nicht: [] }) } });
    mit('1.6.4'); expect(keepsBirthday()).toBe(false); mit('1.6.5'); expect(keepsBirthday()).toBe(keepsDetails()); vi.unstubAllGlobals();
  });
});
