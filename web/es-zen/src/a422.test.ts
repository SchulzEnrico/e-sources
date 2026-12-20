import { describe, expect, it } from 'vitest';
import * as D from './model/data';
import * as Mi from './model/mind';
import * as S from './model/stats';
import { TOPICS, TOURS } from './model/guide';
import mindSrc from './ui/Mind.tsx?raw';
import reportSrc from './ui/ReportSheet.tsx?raw';

const base = (): D.Profile => D.cleanProfile({ id: 'x', name: 'Prüfung', entries: [], pages: [], books: [] })!;
const withTests = () => {
  let p = Mi.agreeMind(base());
  p = Mi.putMindTest(p, { id: 'a', kind: 'who5', day: '2026-12-01', a: [3, 3, 2, 2, 3] });
  p = Mi.putMindTest(p, { id: 'b', kind: 'who5', day: '2026-12-15', a: [4, 3, 3, 3, 4] });
  p = Mi.putMindTest(p, { id: 'c', kind: 'phq9', day: '2026-12-15', a: [1, 1, 0, 2, 0, 0, 1, 0, 0], extra: 1 });
  return p;
};

describe('A422 Fragebögen im Bericht (Doc A420b F8)', () => {
  it('nur mit Einwilligung wählbar und ab Werk nicht dabei', () => {
    expect(S.reportCats(base()).some((c) => c.id === 'mind')).toBe(false);
    const p = withTests();
    expect(S.reportCats(p).some((c) => c.id === 'mind')).toBe(true);
    expect(S.inReport(p, 'mind')).toBe(false);
    expect(S.inReport(S.toggleCat(p, 'mind'), 'mind')).toBe(true);
  });
  it('nie im Überblick und nie in den Tabellen', () => {
    const p = S.toggleCat(withTests(), 'mind');
    expect(S.catsFor(p).some((c) => c.id === 'mind')).toBe(false);
    expect(S.isOn(p, 'mind')).toBe(false);
    expect(S.sections({ foods: [] }, p, ['2026-12-15']).some((x) => x.id === 'mind')).toBe(false);
  });
  it('je Bogen Tag, Summe und Satz aus der Quelle – ohne einzelne Antworten', () => {
    const p = S.toggleCat(withTests(), 'mind'); const days = ['2026-12-14', '2026-12-15'];
    const x = S.sections({ foods: [] }, p, days, (c) => S.inReport(p, c), true).find((s) => s.id === 'mind')!;
    expect(x.rows).toHaveLength(1);
    const l = x.rows[0]!.lines;
    expect(l[0]).toBe('WHO-5 (Fragebogen zum Wohlbefinden): 17 von 25 Punkten (68 %)');
    expect(l.some((t) => t.startsWith('Satz aus der Quelle: „Der Rohwert'))).toBe(true);
    expect(l.some((t) => t.startsWith('PHQ-9 (Gesundheitsfragebogen für Patienten): 5 von 27 Punkten'))).toBe(true);
    expect(l.some((t) => t.includes(Mi.PHQ9_QUOTE.mild))).toBe(true);
    expect(l.some((t) => /^\d\. /.test(t))).toBe(false);
    expect(x.facts[0]).toContain('ES-zen ordnet nichts ein');
  });
  it('einzelne Antworten nur mit eigenem Haken', () => {
    const p = Mi.toggleMindAnswers(S.toggleCat(withTests(), 'mind'));
    expect(Mi.mindAnswersOn(p)).toBe(true);
    const l = Mi.mindRows(p, ['2026-12-15'], Mi.mindAnswersOn(p))[0]!.lines;
    expect(l).toContain('1. In den letzten zwei Wochen … … war ich froh und guter Laune: Meistens');
    expect(l).toContain('9. Gedanken, dass Sie lieber tot wären oder sich Leid zufügen möchten: Überhaupt nicht');
    expect(l.some((t) => t.endsWith('Etwas erschwert'))).toBe(true);
    expect(Mi.mindAnswersOn(Mi.toggleMindAnswers(p))).toBe(false);
  });
  it('gesperrt hinter der PIN wie die Workbooks', () => {
    expect(S.isLocked('mind')).toBe(true);
    expect(S.isLocked('momente')).toBe(true);
    expect(reportSrc).toContain('S.isLocked(id as S.CatId) && shut(p)');
    expect(reportSrc).toContain('Einzelne Antworten mitnehmen');
  });
  it('ohne Bogen im Zeitraum steht „nichts eingetragen“', () => {
    const p = S.toggleCat(withTests(), 'mind');
    const x = S.sections({ foods: [] }, p, ['2026-11-01'], (c) => S.inReport(p, c), true).find((s) => s.id === 'mind')!;
    expect(x.empty).toBe(true);
  });
});

describe('A422 Kurve auf Antippen (F4)', () => {
  it('erst ab zwei Bögen derselben Art, Achse 0 bis Höchstwert', () => {
    const p = withTests();
    expect(Mi.mindCurve(p, 'phq9')).toBeNull();
    const c = Mi.mindCurve(p, 'who5')!;
    expect(c.points.map((x) => x.v)).toEqual([13, 17]);
    expect(c.range).toEqual([0, 25]);
    expect(c.points[1]!.text).toBe('15.12.2026: 17 von 25 Punkten (68 %)');
    expect(c.lines).toBeUndefined();
    expect(c.hint).toContain('ohne Grenzlinien');
  });
  it('Knopf je Bogen, zeigt die Kurve erst nach Antippen', () => {
    expect(mindSrc).toContain('const [curve, setCurve] = useState<Mi.MindId | null>(null)');
    expect(mindSrc).toContain('aria-expanded={curve === f.id}');
  });
});

describe('A422 Hilfe zu den Fragebögen', () => {
  it('Themen für alle neuen Stellen, im Rundgang der Workbooks', () => {
    for (const id of ['wo-mind', 'mi-start', 'mi-list', 'mi-curve', 'mi-nudge', 'mi-wipe', 'mi-ask', 'mi-go', 're-mind']) expect(TOPICS.some((t) => t.id === id)).toBe(true);
    expect(TOURS['p:books']).toContain('wo-mind');
    for (const t of TOPICS.filter((x) => x.id.startsWith('mi-'))) expect(`${t.what} ${t.how ?? ''}`).not.toMatch(/–/);
  });
});

describe('A422 Suche „Salz“ im BLS', () => {
  it('Klammerzusätze zählen nicht, das kürzere Grundwort zuerst', async () => {
    const { searchPool } = await import('./model/pool');
    const items = ['Auberginen gedünstet (mit Fett und Salz)', 'Nitritpökelsalz jodiert', 'Speisesalz/Siedesalz/Tafelsalz', 'Salzbrezeln/Salzstangen (Laugendauergebäck)', 'Butter gesalzen'].map((name) => ({ name, group: 'x' }));
    expect(searchPool(items, 'Salz').map((x) => x.name).slice(0, 2)).toEqual(['Speisesalz/Siedesalz/Tafelsalz', 'Nitritpökelsalz jodiert']);
  });
});

describe('A422 „Mehl“ meint Haushaltsmehl', () => {
  it('Weizen Mehl, Type 405 zuerst, sonst unverändert', async () => {
    const { searchPool } = await import('./model/pool');
    const items = ['Braunhirse Mehl', 'Buchweizen Mehl', 'Weizen Mehl, Type 1050', 'Weizen Mehl, Type 405'].map((name) => ({ name, group: 'x' }));
    expect(searchPool(items, 'Mehl')[0]!.name).toBe('Weizen Mehl, Type 405');
    expect(searchPool(items, 'Buchweizen')[0]!.name).toBe('Buchweizen Mehl');
  });
});
