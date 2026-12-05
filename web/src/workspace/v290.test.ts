import { describe, expect, it } from 'vitest';
import * as NT from './noteTasks';
import { NOTE_DOCS_TEXT } from './terms';
import { EN } from './terms.en';
import * as Rp from './repeat';
import * as DC from './deskCalendar';
import { CLOCK_TEXT } from './terms';

/** V290 (F-273 Rückweg, Vorschlag Claude): übernommene Punkte verweisen in der Notiz auf ihre Aufgaben */
describe('V290 Punkte führen zu ihren Aufgaben', () => {
  const md = '- [ ] BAFA **anrufen**\n- [x] KfW lesen\n- [ ] Angebot mit [[Alt|q]] vergleichen\n- [ ] Termin machen\nText';
  const links: NT.PointLink[] = [
    { key: 'bafa anrufen', id: 't1', title: 'BAFA anrufen' },
    { key: 'angebot mit angebot müller vergleichen', id: 't2', title: 'Angebot mit Angebot Müller vergleichen' },
  ];
  const title = (id: string) => (id === 'q' ? 'Angebot Müller' : id === 't1' ? 'BAFA anrufen' : undefined);

  it('übernommener Punkt wird zum Verweis auf die Aufgabe, alter Wortlaut gemerkt', () => {
    const r = NT.linkPoints(md, links, title);
    expect(r.md).toContain('- [ ] [[BAFA anrufen|t1]]');
    expect(r.back).toEqual({ t1: 'BAFA **anrufen**' });
  });
  it('Punkt mit eigenem Verweis bleibt unberührt (nichts geht verloren), erledigte und andere auch', () => {
    const r = NT.linkPoints(md, links, title);
    expect(r.md).toContain('Angebot mit [[Alt|q]] vergleichen');
    expect(r.md).toContain('- [x] KfW lesen');
    expect(r.md).toContain('- [ ] Termin machen');
    expect(r.md).toContain('Text');
  });
  it('Rückgängig gibt genau den alten Wortlaut zurück', () => {
    const r = NT.linkPoints(md, links, title);
    expect(NT.unlinkPoints(r.md, r.back)).toContain('- [ ] BAFA **anrufen**');
  });
  it('verknüpfte Punkte zählen nicht mehr als offen – nur wenn das Ziel eine Aufgabe ist', () => {
    const r = NT.linkPoints(md, links, title);
    expect(NT.openPoints(r.md, title, (id) => id === 't1')).toEqual(['Angebot mit Angebot Müller vergleichen', 'Termin machen']);
    expect(NT.openPoints(r.md, title, () => false)).toContain('BAFA anrufen');
  });
  it('pointRef erkennt nur Punkte, die ganz aus einem Verweis bestehen', () => {
    expect(NT.pointRef(' [[A|x1]] ')).toBe('x1');
    expect(NT.pointRef('mit [[A|x1]]')).toBeUndefined();
  });
  it('gleicher Punkt zweimal: nur der erste wird verknüpft', () => {
    const r = NT.linkPoints('- [ ] A\n- [ ] a', [{ key: 'a', id: 'x', title: 'A' }]);
    expect(r.md.split('\n')).toEqual(['- [ ] [[A|x]]', '- [ ] a']);
  });
  it('auf Notiz und Entwurf: beides verknüpft, Rückgängig stellt beides zurück', () => {
    const ws = {
      notes: [
        { id: 'n', title: 'R', text: '- [ ] A', at: 1, trail: [], draft: { at: 1, fields: { text: '- [ ] A\n- [ ] B' } } },
        { id: 'x', title: 'A', text: '', at: 1, trail: [] },
      ],
      noteViews: [{ id: 'w', kind: 'todo', name: 'W', ids: ['x'] }],
    } as any;
    const l = NT.linkNotePoints(ws, 'n', [{ key: 'a', id: 'x', title: 'A' }]);
    const n = l.notes!.find((m: any) => m.id === 'n')!;
    expect(n.text).toBe('- [ ] [[A|x]]');
    expect(n.draft!.fields.text).toBe('- [ ] [[A|x]]\n- [ ] B');
    expect(NT.isTaskNote(l, 'x')).toBe(true);
    const b = NT.unlinkNotePoints(l, 'n', { x: 'A' });
    const m = b.notes!.find((q: any) => q.id === 'n')!;
    expect(m.text).toBe('- [ ] A');
    expect(m.draft!.fields.text).toBe('- [ ] A\n- [ ] B');
  });
  it('Anbindung: Aktionen, Fokus nie verloren, Texte de/en', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '');
    const c = String(fs.readFileSync(root + '/src/components/NoteTaskOut.tsx', 'utf8'));
    expect(c).toContain("type: 'notePointsLink'");
    expect(c).toContain("type: 'notePointsBack'");
    expect(c).toContain('btn.current ?? undoBtn.current ?? msgEl.current');
    expect(String(fs.readFileSync(root + '/src/workspace/useWorkspace.ts', 'utf8'))).toContain("case 'notePointsLink'");
    for (const T of [NOTE_DOCS_TEXT, (EN as any).NOTE_DOCS_TEXT]) {
      expect(typeof T.ptLinked).toBe('string');
      expect(typeof T.ptUnlinked).toBe('string');
      // keine „0 …“-Angaben: steht alles schon dort, sagt die Zeile das im Klartext
      expect(T.ptRow('X', 0, 2)).not.toMatch(/\b0\b/);
      expect(T.ptRow('X', 2, 1)).toMatch(/2/);
    }
  });
});

/** V290 (F-271, Vorschlag Claude): spätere Termine einer Routine im Kalender der Uhr */
describe('V290 Wiederholungen im Kalender', () => {
  it('dueSeries: Schritte ab „fällig“ ohne den Termin selbst, nur im Zeitraum', () => {
    expect(Rp.dueSeries('2026-12-05', 'week', '2026-12-01', '2026-12-31')).toEqual(['2026-12-12', '2026-12-19', '2026-12-26']);
    expect(Rp.dueSeries('2026-12-04', 'workday', '2026-12-05', '2026-12-09')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
    expect(Rp.dueSeries('2026-01-31', 'month', '2026-02-01', '2026-04-30')).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
    expect(Rp.dueSeries('2026-12-05', 'day', '2027-01-01', '2026-12-31')).toEqual([]);
    expect(Rp.dueSeries('2026-12-05', 'day', '2026-12-01', '2027-12-31', 10).length).toBe(10);
  });
  const ws = {
    notes: [
      { id: 'r', title: 'Wochenbericht', text: '', due: '2026-12-07', repeat: 'week', state: 'open', at: 1, trail: [] },
      { id: 'o', title: 'Einmal', text: '', due: '2026-12-08', state: 'open', at: 1, trail: [] },
      { id: 'd', title: 'Erledigt', text: '', due: '2026-12-01', repeat: 'day', state: 'done', at: 1, trail: [] },
    ],
  } as any;
  it('Kalender: Termin selbst normal, spätere als Wiederholung derselben Notiz', () => {
    const m = DC.calendarItems(ws, '2026-12-01', '2026-12-31', { kinds: new Set(['task']) });
    expect(m.get('2026-12-07')!.map((x) => [x.note, !!x.again])).toEqual([['r', false]]);
    expect(m.get('2026-12-14')!.map((x) => [x.note, !!x.again])).toEqual([['r', true]]);
    expect(m.get('2026-12-28')!.some((x) => x.note === 'r' && x.again)).toBe(true);
    // einmalige Aufgabe nur an ihrem Tag, erledigte Routine ohne Wiederholungen
    expect([...m.values()].flat().filter((x) => x.note === 'o').length).toBe(1);
    expect([...m.values()].flat().filter((x) => x.note === 'd' && x.again).length).toBe(0);
  });
  it('Anzeige: Wort mit ↻ (nur Wort gelesen), zurückgenommen ohne opacity, Texte de/en', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '');
    const c = String(fs.readFileSync(root + '/src/components/DeskClock.tsx', 'utf8'));
    expect(c).toContain('clk-item--again');
    expect(c).toContain('<span aria-hidden="true">↻</span> {T.again}');
    const css = String(fs.readFileSync(root + '/src/App.css', 'utf8'));
    const rule = css.split('\n').filter((l) => l.startsWith('.clk-item--again')).join('\n');
    expect(rule).toContain('--faded');
    expect(rule).not.toContain('opacity');
    for (const T of [CLOCK_TEXT, (EN as any).CLOCK_TEXT]) {
      expect(typeof T.again).toBe('string');
      expect(typeof T.againHint).toBe('string');
    }
  });
});
