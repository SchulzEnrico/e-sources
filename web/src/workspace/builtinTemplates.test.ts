/** F-253 Schritt 3 (V227): mitgelieferte Vorlagen „ICB 4.0 – Projektmanagement“ und „GPM Level D – Report 2020“, Textkapitel. */
import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Ol from './outline';
import * as Pj from './projects';
import * as G from './gpm';

const ICB_ELEMENTS = [
  '4.3.1', '4.3.2', '4.3.3', '4.3.4', '4.3.5',
  '4.4.1', '4.4.2', '4.4.3', '4.4.4', '4.4.5', '4.4.6', '4.4.7', '4.4.8', '4.4.9', '4.4.10',
  '4.5.1', '4.5.2', '4.5.3', '4.5.4', '4.5.5', '4.5.6', '4.5.7', '4.5.8', '4.5.9', '4.5.10', '4.5.11', '4.5.12', '4.5.13',
];

describe('F-253 Schritt 3: mitgelieferte Vorlagen', () => {
  it('drei mitgelieferte Vorlagen, alle nicht änderbar, Kopie geht', () => {
    const ws = W.defaultWorkspace();
    expect(Fk.templatesOf(ws).map((t) => t.id).slice(0, 3)).toEqual([Fk.GPM_D_ID, Fk.REPORT_2020_ID, Fk.ICB4_ID]);
    for (const id of Fk.BUILT_IN_IDS) {
      expect(Ol.isBuiltIn(id)).toBe(true);
      expect(Ol.editOutline(ws, id, { kind: 'rename', name: 'x' })).toBeNull();
    }
    const c = Ol.copyTemplate(ws, Fk.ICB4_ID, 'Mein ICB', 'tpl-i')!;
    expect(c.formTemplates!.find((t) => t.id === 'tpl-i')!.forms.length).toBe(Fk.ICB4.forms.length);
  });

  it('ICB 4.0: alle 28 Kompetenzelemente, in ICB-Reihenfolge, jedes Blatt genau einmal', () => {
    const codes = [...new Set(Fk.ICB4.forms.map((f) => f.icb).filter((x): x is string => !!x && /^4\.\d+\.\d+$/.test(x)))];
    expect(codes).toEqual(ICB_ELEMENTS);
    const ids = Fk.ICB4.forms.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    // jedes Blatt aus GPM Level D kommt vor
    for (const f of Fk.GPM_D.forms) expect(ids).toContain(f.id);
    // Kapitel = Element; Elementname als Untertitel bzw. Name des Textkapitels
    expect(Fk.ICB4.forms.find((f) => f.id === 'goals')).toMatchObject({ chapter: '4.5.2', sub: 'Anforderungen und Ziele' });
    expect(Fk.ICB4.forms.find((f) => f.id === 'charter')!.chapter).toBe('4.5.1');
  });

  it('ICB 4.0: Elemente ohne Blatt sind Textkapitel mit Gedankenstütze', () => {
    const texts = Fk.ICB4.forms.filter((f) => f.source === 'texts');
    expect(texts.map((f) => f.chapter)).toEqual(['4.3.1', '4.3.2', '4.3.4', '4.3.5', '4.4.2', '4.4.4', '4.4.5', '4.4.6', '4.4.7', '4.4.9', '4.4.10']);
    for (const f of texts) {
      expect(f.layout).toBe('fields');
      expect(f.guide!.length).toBeGreaterThanOrEqual(2);
      expect(f.icb).toBe(f.chapter);
    }
  });

  it('Report 2020: Nummern wie im Report (Befund 1), Ergänzungen als Unterkapitel', () => {
    const ch = (id: string) => Fk.REPORT_2020.forms.find((f) => f.id === id)!.chapter;
    expect(ch('ganttChart')).toBe('9.2');
    expect(ch('checks')).toBe('9.3');
    expect(ch('wpReports')).toBe('12.1');
    expect(ch('reports')).toBe('12.4');
    expect([ch('changes'), ch('close'), ch('lessons')]).toEqual(['12.5', '12.6', '12.7']);
    expect([ch('teamRoles'), ch('eisenhower'), ch('messages')]).toEqual(['13.1', '13.2', '14.1']);
    expect([ch('moderations'), ch('actions'), ch('annexes'), ch('abbrevs')]).toEqual(['15.1', '15.2', '17', '18.1']);
    const order = Fk.REPORT_2020.forms.map((f) => f.id);
    expect(order.indexOf('wpReports')).toBeLessThan(order.indexOf('reports'));
    expect(order.indexOf('lessons')).toBeLessThan(order.indexOf('teamRoles'));
    // V267 (R7): dazu 1.1, 9.1 und 16; V268: 11.1 Verrechnungssatz; V269 (R9): 5.2 und 5.3 aus denselben Risiken
    expect(order.length).toBe(Fk.GPM_D.forms.length + 6);
    expect(['risks', 'risks2', 'chances'].map(ch)).toEqual(['5.1', '5.2', '5.3']);
    // GPM Level D selbst bleibt unverändert
    expect(Fk.GPM_D.forms.find((f) => f.id === 'changes')!.chapter).toBe('13');
  });

  it('Textkapitel: Text speichern, lesen, leeren; übersteht Speichern und Laden', () => {
    const made = Pj.addProject(W.defaultWorkspace(), 'ICB-Test', {}, 1)!;
    let ws = made.ws;
    const pid = made.id;
    const f = Fk.ICB4.forms.find((x) => x.id === 'icb-4-4-5')!;
    expect(Fk.rowsOf(ws, pid, f)).toEqual([{ id: pid }]);
    ws = Fk.setCell(ws, pid, f, pid, 'text', 'Situativ führen.\n\nZweiter Absatz.');
    expect(Fk.cellValue(ws, pid, f, pid, 'text')).toBe('Situativ führen.\n\nZweiter Absatz.');
    const back = G.parseProjectGpm(JSON.parse(JSON.stringify(ws.projects!.find((p) => p.id === pid))));
    expect(back.texts).toEqual({ 'icb-4-4-5': 'Situativ führen.\n\nZweiter Absatz.' });
    ws = Fk.setCell(ws, pid, f, pid, 'text', '');
    expect(ws.projects!.find((p) => p.id === pid)!.texts).toBeUndefined();
    expect(G.sanitizeTexts({ 'bad key!': 'x', ok: '  ' })).toBeUndefined();
  });

  it('gespeicherte Vorlagen dürfen keine mitgelieferte Id tragen', () => {
    const got = Fk.parseFormTemplates([{ id: Fk.ICB4_ID, name: 'x', forms: [] }, { id: Fk.REPORT_2020_ID, name: 'y', forms: [] }]);
    expect(got).toEqual([]);
  });
});
