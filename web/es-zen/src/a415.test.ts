import { describe, expect, it } from 'vitest';
import { readNameList, readPlanAny, readPlanText } from './model/planRead';
import { type Plan, sessionOrder, shownEx } from './model/training';
import { PAGE_LATCH, pageLatched } from './ui/Wheel';
import * as M from './model/meds';
import trainSrc from './ui/Train.tsx?raw';
import onceSrc from './ui/MedOnce.tsx?raw';

const T0 = '2026-12-20';
const plan: Plan = { id: 'p', name: 'Startplan', created: 1, ex: [
  { id: 'a', name: 'Kniebeuge', count: 'wdh', group: 'Kraft' }, { id: 'b', name: 'Liegestütz', count: 'wdh', group: 'Kraft' },
  { id: 'c', name: 'Klimmzug', count: 'wdh', group: 'Kraft' }, { id: 'd', name: 'Plank', count: 'sek', group: 'Rumpf' }, { id: 'x', name: 'Alt', count: 'wdh', off: true },
] } as Plan;

describe('A415 R1 – Reihenfolge eines gespeicherten Trainings', () => {
  it('Übungen mit Werten in gespeicherter Reihenfolge, ohne Werte am Platz', () => {
    const s = { done: [{ ex: 'c', name: 'Klimmzug', count: 'wdh' as const, group: 'Kraft', v: [5] }, { ex: 'a', name: 'Kniebeuge', count: 'wdh' as const, group: 'Kraft', v: [10] }] };
    const o = sessionOrder(plan, s);
    expect(shownEx(o).map((e) => e.id)).toEqual(['c', 'b', 'a', 'd']);
    expect(o.ex.some((e) => e.id === 'x' && e.off)).toBe(true);
  });
  it('gleiche Reihenfolge wie der Plan ändert nichts, leer ändert nichts', () => {
    expect(sessionOrder(plan, { done: [] })).toBe(plan);
    const s = { done: [{ ex: 'a', name: 'K', count: 'wdh' as const, group: 'Kraft', v: [1] }, { ex: 'd', name: 'P', count: 'sek' as const, group: 'Rumpf', v: [30] }] };
    expect(shownEx(sessionOrder(plan, s)).map((e) => e.id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('Gruppe von damals (Plank lief unter Kraft)', () => {
    const s = { done: [{ ex: 'd', name: 'Plank', count: 'sek' as const, group: 'Kraft', v: [30] }, { ex: 'c', name: 'Klimmzug', count: 'wdh' as const, group: 'Kraft', v: [5] }] };
    const o = shownEx(sessionOrder(plan, s));
    expect(o.find((e) => e.id === 'd')!.group).toBe('Kraft');
    expect(o.map((e) => e.id)).toEqual(['a', 'b', 'd', 'c']);
  });
  it('Training öffnet mit sessionOrder und nennt den Unterschied zur Tabelle', () => {
    expect(trainSrc).toContain('T.sessionOrder(plan, s)');
    expect(trainSrc).toContain('Die Tabelle zeigt die des Plans.');
  });
});

describe('A415 R2 – Namensliste', () => {
  it('Liste ohne Werte wird zu Übungen ohne Tage, erste Zeile als möglicher Name', () => {
    const d = readPlanAny('Kniebeuge\nLiegestütz\nPlank', T0);
    expect(d.ex.map((e) => e.name)).toEqual(['Kniebeuge', 'Liegestütz', 'Plank']);
    expect(d.days).toEqual([]); expect(d.head).toBe(true); expect(d.headName).toBe(false);
    expect(d.ex[2]!.count).toBe('sek');
  });
  it('Aufzählungszeichen, Gruppen mit Doppelpunkt, Doppelte', () => {
    const d = readNameList('Mein Trainingsplan\nKraft:\n- Kniebeuge\n• Liegestütz\n2. kniebeuge\nRumpf:\n* Unterarmstütz halten');
    expect(d.ex.map((e) => [e.name, e.group ?? ''])).toEqual([['Mein Trainingsplan', ''], ['Kniebeuge', 'Kraft'], ['Liegestütz', 'Kraft'], ['Unterarmstütz halten', 'Rumpf']]);
    expect(d.headName).toBe(true);
  });
  it('Gruppe als erste Zeile ist kein Planname', () => {
    const d = readNameList('Kraft:\nKniebeuge\nLiegestütz');
    expect(d.head).toBeUndefined();
  });
  it('Blatt mit Werten bleibt wie bisher', () => {
    const d = readPlanText('Übung 5.12. 6.12.\nKniebeuge 10 25\nLiegestütz 5 10', T0);
    expect(d.head).toBeUndefined(); expect(d.days.length).toBe(2);
  });
  it('Vorschau mit Haken „Erste Zeile ist der Name des Plans“', () => {
    expect(trainSrc).toContain('Erste Zeile ist der Name des Plans');
  });
});

describe('A415 R3 – Scrollen der Seite läuft weiter', () => {
  it('innerhalb der Pause gehört das Scrollen der Seite', () => {
    expect(pageLatched(1000, 1000 - PAGE_LATCH + 1)).toBe(true);
    expect(pageLatched(1000, 1000 - PAGE_LATCH)).toBe(false);
  });
});

describe('A415 – Hersteller bei Plan-Mitteln', () => {
  const p = M.agreeMeds({ meds: { list: [{ id: 'm', name: 'Zinkorot', strength: '25mg', dose: '1', group: 'erg', from: '2026-12-01', times: [], created: 1 }] } } as unknown as Parameters<typeof M.editPlanMed>[0]);
  it('Hersteller ist Korrektur, kein neuer Stand', () => {
    const r = M.editPlanMed(p, 'm', { group: 'erg' as M.MedGroup, name: 'Zinkorot', str: '25mg', dose: '1', herst: 'Wörwag' }, T0);
    const m = M.medOf(r, 'm')!;
    expect(m.herst).toBe('Wörwag'); expect(m.from).toBe('2026-12-01');
    expect(M.editPlanMed(r, 'm', { group: 'erg' as M.MedGroup, name: 'Zinkorot', str: '25mg', dose: '1', herst: 'Wörwag' }, T0)).toBe(r);
    expect(M.medOf(M.editPlanMed(r, 'm', { group: 'erg' as M.MedGroup, name: 'Zinkorot', str: '25mg', dose: '1', herst: '' }, T0), 'm')!.herst).toBeUndefined();
  });
  it('Feld im Fenster auch für Plan-Mittel', () => {
    expect(onceSrc).toContain('(forTile || forPlan) && <label className="field">Hersteller');
  });
});
