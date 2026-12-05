import { describe, expect, it } from 'vitest';
import { escForLoose } from './escLayer';
import * as No from './notes';
import * as Pd from './pads';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';

/** V274 (F-267): Ebene, die auch ohne Fokus offen ist (knappe Leiste, Hinweis) – Fokus innen zuerst, sonst zuletzt. */
describe('V274 Esc bei losen Ebenen', () => {
  it('Fokus in der Ebene: sie nimmt Esc vor allen anderen', () => {
    expect(escForLoose({ key: 'Escape', phase: 'capture', focusInside: true, defaultPrevented: false })).toBe(true);
    expect(escForLoose({ key: 'Escape', phase: 'bubble', focusInside: true, defaultPrevented: false })).toBe(false);
  });
  it('Fokus woanders: erst ganz oben und nur, wenn niemand es genommen hat', () => {
    expect(escForLoose({ key: 'Escape', phase: 'capture', focusInside: false, defaultPrevented: false })).toBe(false);
    expect(escForLoose({ key: 'Escape', phase: 'bubble', focusInside: false, defaultPrevented: false })).toBe(true);
    expect(escForLoose({ key: 'Escape', phase: 'bubble', focusInside: false, defaultPrevented: true })).toBe(false);
  });
  it('andere Tasten nie', () => {
    expect(escForLoose({ key: 'Enter', phase: 'capture', focusInside: true, defaultPrevented: false })).toBe(false);
  });
});

/** V274 (F-267): „Neue Notiz zu dieser Seite“ ist wie jede neue Notiz von Hand ein Entwurf bis „Speichern“. */
describe('V274 Neue Notiz zu dieser Seite als Entwurf', () => {
  it('nie gespeichert, mit Verbindung zur Seite', () => {
    const ws = reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: 'https://example.org/', title: 'Beispiel', sid: 's1' });
    const n = No.noteById(ws, 'n1')!;
    expect(n.unsaved).toBe(true);
    expect(No.hasDraft(n)).toBe(true);
    expect(n.sources?.length).toBe(1);
  });
  it('leer – verschwindet beim Schließen still wie jeder leere Entwurf', () => {
    const ws = reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: 'https://example.org/', title: 'Beispiel', sid: 's1' });
    expect(No.isEmptyDraft(ws, No.noteById(ws, 'n1')!)).toBe(true);
  });
});

/** V274 (F-267): Öffnen mit Bereich zeigt nur in Pads, die dort sichtbar sind. */
describe('V274 Geöffnete Notiz ist sichtbar', () => {
  const setup = () => {
    let ws = defaultWorkspace();
    ws = No.createNote(ws, { title: 'Recherche' }, { id: 'n1' }).ws;
    ws = No.createView(ws, 'block', 'Block', { id: 'b1' }).ws;
    const pl = No.placeNote(ws, 'n1', { view: 'b1' });
    if (pl.ok) ws = pl.ws;
    const c = Pd.createPad(ws, '', ['b1'], { id: 'p1' });
    return { ws: Pd.setNotesOnly(c.ws, ['p1'], true), desk: '' };
  };
  it('Notiz nur in einem Notes-Pad: im Source Desk (float) kommt sie in ein sichtbares Pad', () => {
    const { ws, desk } = setup();
    const r = Pd.openNoteInPad(ws, desk, 'n1', { area: 'float' });
    expect(r.result).toBe('opened');
    if (r.result !== 'missing') {
      expect(r.pad).not.toBe('p1');
      expect(Pd.padsOf(r.ws).find((p) => p.id === r.pad)?.notes).toBeUndefined();
    }
  });
  it('ohne Bereich (Notes & Docs) bleibt es beim Zeigen im vorhandenen Pad', () => {
    const { ws, desk } = setup();
    const r = Pd.openNoteInPad(ws, desk, 'n1');
    expect(r.result).toBe('shown');
    if (r.result !== 'missing') expect(r.pad).toBe('p1');
  });
});
