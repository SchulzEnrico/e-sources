import { describe, expect, it } from 'vitest';
import { escClosesLayer } from './escLayer';
import { cardParts, foldInCard } from './cardParts';

/** V273 (F-267): Esc schließt nur die innerste Ebene – der Behälter erst, wenn innen niemand das Esc genommen hat. */
describe('V273 Esc schließt nur die innerste Ebene', () => {
  it('Behälter schließt bei freiem Esc', () => {
    expect(escClosesLayer({ key: 'Escape', defaultPrevented: false, canClose: true })).toBe(true);
  });
  it('innen schon genommen (Auswahl, Menü, Wann?/Wo?) – Behälter bleibt', () => {
    expect(escClosesLayer({ key: 'Escape', defaultPrevented: true, canClose: true })).toBe(false);
  });
  it('offene Rückfrage gehört das Esc, nicht schließbar, andere Tasten', () => {
    expect(escClosesLayer({ key: 'Escape', defaultPrevented: false, canClose: true, asking: true })).toBe(false);
    expect(escClosesLayer({ key: 'Escape', defaultPrevented: false, canClose: false })).toBe(false);
    expect(escClosesLayer({ key: 'Enter', defaultPrevented: false, canClose: true })).toBe(false);
  });
});

/** V273 (F-267): Kartenfenster zeigt Board-Teile nur bei Kanban-Karten; Notiz darin immer mit Zeile „Details“. */
describe('V273 Kartenfenster', () => {
  it('Kanban-Karte: Tags, Titelbild, Checklisten', () => {
    expect(cardParts('kanban', {})).toEqual({ tags: true, cover: true, checklists: true });
  });
  it('Notizblock, To-do, Matrix: nur Text – Board-Teile weg', () => {
    for (const k of ['block', 'todo', 'eisenhower'] as const) expect(cardParts(k, {})).toEqual({ tags: false, cover: false, checklists: false });
    expect(cardParts(undefined, undefined)).toEqual({ tags: false, cover: false, checklists: false });
  });
  it('Vorhandenes verschwindet nicht', () => {
    expect(cardParts('block', { tags: ['Kunde'] }).tags).toBe(true);
    expect(cardParts('todo', { cover: { color: '#c33' } }).cover).toBe(true);
    expect(cardParts('todo', { tags: [] }).tags).toBe(false);
  });
  it('Notiz im Kartenfenster steht zugeklappt wie im schmalen Pad', () => {
    expect(foldInCard).toBe(true);
  });
});
