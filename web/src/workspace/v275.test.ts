import { describe, expect, it } from 'vitest';
import { UNDO_FALLBACK, cardSel, guardTiers, undoOrder } from './focusPlan';

/** V275 (F-267): „Rückgängig“ in jeder Meldung am Ort führt den Fokus – Karte zuerst, dann wer ihn vorher hatte. */
describe('V275 Fokus nach Rückgängig', () => {
  it('Karten-Ziel trifft Kanban/Eisenhower (data-card) und To-do (data-row)', () => {
    expect(cardSel('n1')).toBe('[data-card="n1"], [data-row="n1"]');
  });
  it('Reihenfolge: genanntes Ziel, vorheriger Fokus, nächste Karte, erstes Bedienbare', () => {
    const back = {} as Element;
    const o = undoOrder({ focus: cardSel('n1'), back });
    expect(o.length).toBe(2 + UNDO_FALLBACK.length);
    expect(o[0]).toEqual({ kind: 'sel', sel: cardSel('n1') });
    expect(o[1].kind).toBe('el');
    expect(o[2]).toEqual({ kind: 'sel', sel: '[data-card], [data-row]' });
  });
  it('ohne Angaben bleiben nur die allgemeinen Ziele', () => {
    expect(undoOrder({}).map((s) => (s.kind === 'sel' ? s.sel : '')) ).toEqual(UNDO_FALLBACK);
  });
});

/** V275 (F-267): Fokus-Wache für Knöpfe, die sich sperren oder verschwinden – überall gleich. */
describe('V275 Fokus-Wache', () => {
  it('Knopf sperrt sich am Ort (Speichern, Hinzufügen): weiterschreiben – Textfeld zuerst', () => {
    const t = guardTiers(false);
    expect(t[0].startsWith('textarea')).toBe(true);
    expect(t[1]).toBe('[data-card], [data-row]');
  });
  it('Knopf verschwindet mit seinem Eintrag (Löschen): nächste Karte zuerst', () => {
    const t = guardTiers(true);
    expect(t[0]).toBe('[data-card], [data-row]');
    expect(t[1].startsWith('textarea')).toBe(true);
  });
  it('zuletzt immer irgendein bedienbares Element', () => {
    expect(guardTiers(true)[2].includes('button:not([disabled])')).toBe(true);
    expect(guardTiers(false)[2].includes('button:not([disabled])')).toBe(true);
  });
});
