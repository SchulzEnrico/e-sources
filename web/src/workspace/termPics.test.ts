import { describe, it, expect } from 'vitest';
import { glossary, termKey } from './glossary';
import { PIC_ORDER, PIC_PARTS, picAlt, picFor, picLegend, picNumber, showMeSelector, showMeTagPos } from './termPics';
import { TERM_EXAMPLE } from './terms';
import { TOURS, tourSteps } from './tour';

describe('F-157 (V175): Schema-Bilder und Beispiele zu Begriffen', () => {
  it('B2: Kernbegriffe haben ein Bild, das erklärte Teil ist hervorgehoben', () => {
    for (const t of ['Desk', 'Slot', 'Stack', 'Portal', 'Tab', 'Source', 'Pad', 'Sheet', 'Dock', 'Cockpit', 'Library', 'View', 'Adjust (Größe ändern)', 'Notes & Docs Desk', 'Project Desk', 'Source Desk']) {
      const p = picFor(t);
      expect(p).not.toBeNull();
      expect(PIC_PARTS[p!.kind]).toContain(p!.hi);
      expect(picLegend(p!).filter((l) => l.hi).length).toBe(1);
    }
    expect(picFor('Kartenvorlage')).toBeNull();
  });
  it('B6: Legende mit Namen aus TERMS, Nummern ab 1; Alternativtext nennt alles und das Hervorgehobene', () => {
    const l = picLegend(picFor('Stack')!);
    expect(l.map((x) => x.name)).toEqual(['Desk', 'Slot', 'Stack', 'Portal', 'Tab', 'Source']);
    expect(l.map((x) => x.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(picLegend(picFor('Adjust')!).at(-1)!.name).toBe('Adjust');
    const a = picAlt(picFor('Stack')!);
    expect(a).toContain('Aufbau eines Desks');
    expect(a).toContain('Hervorgehoben: Stack');
  });
  it('B7: Abbildungsnummern in fester Reihenfolge', () => {
    expect(picNumber('chain')).toBe(1);
    expect(PIC_ORDER.map(picNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it('B4: jedes Beispiel gehört zu einem Begriff im Glossar und steht dort am Eintrag', () => {
    const g = glossary();
    const keys = new Set(g.map((e) => termKey(e.term)));
    for (const k of Object.keys(TERM_EXAMPLE)) expect(keys.has(k)).toBe(true);
    expect(g.find((e) => termKey(e.term) === 'stack')?.example).toContain('Stack');
  });
  it('V176: Bilder 7–9 – Main Stage/Launcher, Sheets, Space/Case/Layout mit Namen aus TERMS', () => {
    expect(picLegend(picFor('Main Stage')!).map((l) => l.name)).toEqual(['Main Stage', 'Launcher', 'Neuer Browser-Tab']);
    expect(picLegend(picFor('Eisenhower-Matrix')!).map((l) => l.name)).toEqual(['Kanban-Board', 'To-do-Liste', 'Eisenhower-Matrix']);
    expect(picLegend(picFor('Case')!).map((l) => l.name)).toEqual(['Space', 'Case', 'Layout']);
    for (const t of ['Launcher', 'Kanban-Board', 'To-do-Liste', 'Space', 'Layout']) expect(picFor(t)).not.toBeNull();
    expect(picAlt(picFor('Layout')!)).toContain('Hervorgehoben: Layout');
  });
  it('B4 (V176): jeder Begriff im Glossar hat ein Beispiel', () => {
    const ohne = glossary().filter((e) => !e.example).map((e) => e.term);
    expect(ohne).toEqual([]);
  });
  it('B5: „Zeig es mir“ kennt das Ziel auf dem Desk', () => {
    expect(showMeSelector('Stack')).toBe('main .stack');
    expect(showMeSelector('Kartenvorlage')).toBeNull();
  });
  it('B2 (V177): Projekt-Begriffe PSP, Gantt, Netzplan mit Bild 10–12; Meilenstein aus PSP_TEXT', () => {
    const want: [string, string, string][] = [['PSP', 'psp', 'psp'], ['PSP-Code', 'psp', 'pspCode'], ['Sammelvorgang', 'psp', 'summaryTask'], ['Vorgang', 'psp', 'projectTask'], ['Gantt', 'gantt', 'gantt'], ['Kritischer Pfad', 'gantt', 'criticalPath'], ['Netzplan', 'net', 'networkPlan'], ['Puffer', 'net', 'totalFloat']];
    for (const [t, kind, hi] of want) {
      const p = picFor(t);
      expect(p).toEqual({ kind, hi });
      expect(picLegend(p!).filter((l) => l.hi).length).toBe(1);
      expect(glossary().some((g) => termKey(g.term) === termKey(t))).toBe(true);
    }
    expect(picLegend(picFor('Gantt')!).map((l) => l.name)).toEqual(['Gantt', 'Kritischer Pfad', 'Puffer', 'Meilenstein']);
    expect(picNumber('net')).toBe(12);
  });
  it('B3 (V177): Projekt-Tour zeigt PSP, Gantt und Netzplan im Bild', () => {
    const pj = tourSteps(() => true, TOURS.projects);
    expect(pj.filter((s) => s.pic).map((s) => s.pic)).toEqual(['PSP', 'Gantt', 'Netzplan']);
  });
  it('B5 (V177): auch Sheets und Cockpit – jedes Ziel gehört zu einem Begriff mit Bild', () => {
    expect(showMeSelector('Kanban-Board')).toBe('.pad .sheet--kanban');
    expect(showMeSelector('To-do-Liste')).toBe('.pad .sheet--todo');
    expect(showMeSelector('Eisenhower-Matrix')).toBe('.sheet--matrix');
    expect(showMeSelector('Sheet')).toBe('.pad .pad__tab');
    expect(showMeSelector('Cockpit')).toBe('#overview');
    for (const t of ['Kanban-Board', 'To-do-Liste', 'Eisenhower-Matrix', 'Sheet', 'Cockpit']) expect(picFor(t)).not.toBeNull();
  });
  it('B3: Tour-Schritte zeigen das Bild; der Stack-Schritt bleibt ohne Stack, mittig mit Bild', () => {
    const all = tourSteps(() => true, TOURS.basics);
    expect(all.filter((s) => s.pic).map((s) => s.id)).toEqual(['desk', 'portal', 'stack', 'stage', 'view']);
    const none = tourSteps((sel) => !sel.includes('.stack'), TOURS.basics);
    const st = none.find((s) => s.id === 'stack');
    expect(st?.target).toBeUndefined();
    expect(st?.pic).toBe('Stack');
    expect(tourSteps(() => false, TOURS.basics).some((s) => s.id === 'portal')).toBe(false);
  });
});

describe('V180 (F-157 B5): Ort der Meldung „Hier: …“', () => {
  it('kleines Teil: darunter; ganzer Desk unter der Kopfleiste: innen unten mittig, nicht auf der Kopfleiste', () => {
    const view = showMeTagPos(178, 6, 50, 40, 1400, 900);
    expect(view.inside).toBe(false);
    expect(view.top).toBe(52);
    const desk = showMeTagPos(2, 46, 1396, 852, 1400, 900);
    expect(desk.inside).toBe(true);
    expect(desk.top).toBe(852);
    expect(desk.left).toBe(564);
    const unten = showMeTagPos(300, 800, 200, 80, 1400, 900);
    expect(unten.top).toBe(762);
  });
});

