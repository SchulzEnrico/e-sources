/** F-253 Schritt 4 C (V229, Doc V225 R6 C): mitgelieferte Methoden-Vorlagen Scrum, Kanban, hybrid, phasenorientiert. */
import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Ol from './outline';

describe('F-253 Schritt 4 C: Methoden-Vorlagen', () => {
  it('vier Methoden nach den drei bisherigen, mitgeliefert und nicht änderbar; Kopie geht', () => {
    const ws = W.defaultWorkspace();
    expect(Fk.templatesOf(ws).map((t) => t.id).slice(3, 7)).toEqual(Object.values(Fk.METHOD_IDS));
    for (const t of Fk.METHODS) {
      expect(Ol.isBuiltIn(t.id)).toBe(true);
      expect(t.name.startsWith('Methode: ')).toBe(true);
    }
    const c = Ol.copyTemplate(ws, Fk.METHOD_IDS.kanban, 'Unser Kanban', 'k1')!;
    expect(c.formTemplates![0].forms.length).toBe(Fk.METHOD_KANBAN.forms.length);
  });
  it('jede Methode: Deckblatt vorn, Anlagen am Ende, jedes Blatt einmal, Ebenen ohne Sprung, Nummern automatisch', () => {
    for (const t of Fk.METHODS) {
      const ids = t.forms.map((f) => f.id);
      expect(ids[0]).toBe('cover');
      expect(ids.slice(-2)).toEqual(['annexes', 'abbrevs']);
      expect(new Set(ids).size).toBe(ids.length);
      let prev = 0;
      for (const f of t.forms.slice(1)) {
        expect((f.depth ?? 0) <= prev + 1).toBe(true);
        prev = f.depth ?? 0;
      }
      expect(t.auto).toBe(true);
      const nums = Fk.outlineNumbers(t);
      expect(nums.get(t.forms[1].id)).toBe('1');
      // jedes Textkapitel hat Leitfragen
      for (const f of t.forms.filter((x) => x.source === 'texts')) expect(f.guide?.length).toBeGreaterThan(0);
    }
  });
  it('Kennungen der Textkapitel kollidieren nicht mit Blättern oder anderen Vorlagen', () => {
    const sheetIds = new Set(Fk.GPM_D.forms.map((f) => f.id));
    const seen = new Map<string, string>();
    for (const t of [Fk.ICB4, ...Fk.METHODS]) for (const f of t.forms.filter((x) => x.source === 'texts')) {
      expect(sheetIds.has(f.id)).toBe(false);
      expect(seen.has(f.id)).toBe(false);
      seen.set(f.id, t.id);
    }
  });
  // V270 (R10): der alte Name ist die Beschriftung im Bericht („Tabelle n: Abnahmekriterien“), der Titel die Überschrift
  it('Scrum: umbenannte Blätter tragen den alten Namen als Beschriftung', () => {
    const dod = Fk.METHOD_SCRUM.forms.find((f) => f.id === 'accept')!;
    expect(dod.name).toBe('Definition of Done');
    expect(dod.sub).toBeUndefined();
    expect(dod.caption).toBe(Fk.GPM_D.forms.find((f) => f.id === 'accept')!.name);
  });
});
