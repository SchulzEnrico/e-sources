import { describe, expect, it } from 'vitest';
import { OVF_HOLD, ovfMayClose } from './escLayer';
import * as No from './notes';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';

/** V277 (Prüfliste 24/25): Der eigene Knopf „»“ hält seine Leiste nicht mehr offen – sonst blieb das Fenster über den Pads angehoben. */
describe('V277 Aufgeklappte Leiste schließt, wenn sie niemand braucht', () => {
  it('der Knopf „»“ zählt nicht als offenes Menü', () => {
    expect(OVF_HOLD.startsWith(':not(.ovf__knob)[aria-expanded="true"]')).toBe(true);
    expect(OVF_HOLD.includes('[data-menu-open]')).toBe(true);
    expect(OVF_HOLD.includes('.is-tour-target')).toBe(true);
  });
  it('Fokus woanders, nichts hält, keine Maus → zu', () => {
    expect(ovfMayClose({ focusInside: false, held: false, hover: false })).toBe(true);
  });
  it('Fokus drin, ein Menü daraus offen oder Maus darauf → bleibt', () => {
    expect(ovfMayClose({ focusInside: true, held: false, hover: false })).toBe(false);
    expect(ovfMayClose({ focusInside: false, held: true, hover: false })).toBe(false);
    expect(ovfMayClose({ focusInside: false, held: false, hover: true })).toBe(false);
  });
});

/** V277 (Prüfliste 24): Leere Entwürfe aus einer beendeten Sitzung stehen nicht ewig als „Ohne Titel“ in der Liste. */
describe('V277 Leere Entwürfe fallen beim Start weg', () => {
  const now = Date.now();
  const page = () => reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: 'https://example.org/', title: 'Beispiel', sid: 's1' });
  const aged = (ws: ReturnType<typeof page>, ms: number) => ({ ...ws, notes: No.notesOf(ws).map((n) => (n.id === 'n1' ? { ...n, created: now - ms } : n)) });
  it('leer und älter als die Schonfrist → weg, samt eigener Quelle', () => {
    const ws = aged(page(), No.STALE_DRAFT_MS + 1000);
    expect(No.staleEmptyDrafts(ws, now)).toEqual(['n1']);
    const out = reducer(ws, { type: 'noteDiscard', id: 'n1' });
    expect(No.noteById(out, 'n1')).toBe(undefined);
  });
  it('gerade erst angelegt (anderes Fenster) → bleibt', () => {
    expect(No.staleEmptyDrafts(aged(page(), 5000), now)).toEqual([]);
  });
  it('mit Text oder gespeichert → bleibt', () => {
    const typed = reducer(aged(page(), No.STALE_DRAFT_MS + 1000), { type: 'noteDraft', id: 'n1', patch: { text: 'Gedanke' } } as any);
    expect(No.staleEmptyDrafts(typed, now)).toEqual([]);
    let ws = No.createNote(defaultWorkspace(), { title: '' }, { id: 'n2' }).ws;
    ws = { ...ws, notes: No.notesOf(ws).map((n) => ({ ...n, created: now - 10 * No.STALE_DRAFT_MS })) };
    expect(No.staleEmptyDrafts(ws, now).includes('n2')).toBe(!!No.noteById(ws, 'n2')!.unsaved);
  });
});
