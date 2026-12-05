import { describe, expect, it } from 'vitest';
import * as Pd from './pads';
import * as No from './notes';
import { defaultWorkspace } from './workspace';
import { looksLikeAddress } from './websearch';

/** V271: Neues erscheint dort, wo man gerade ist – im Source Desk ein frei schwebendes Pad statt eines Notes-Pads. */
describe('V271 Pads im richtigen Bereich', () => {
  const base = () => {
    let ws = defaultWorkspace();
    const v1 = No.createView(ws, 'block', 'Notes-Block', { id: 'v1' });
    ws = v1.ws;
    const c1 = Pd.createPad(ws, '', ['v1'], { id: 'pNotes' });
    ws = Pd.setNotesOnly(c1.ws, ['pNotes'], true);
    return ws;
  };
  it('topPadIn: „float“ übergeht Pads des Notes & Docs Desk', () => {
    const ws = base();
    expect(Pd.topPad(ws, '')?.id).toBe('pNotes');
    expect(Pd.topPadIn(ws, '', 'float')).toBeUndefined();
    expect(Pd.topPadIn(ws, '', 'notes')?.id).toBe('pNotes');
    expect(Pd.topPadIn(ws, '')?.id).toBe('pNotes');
  });
  it('openNoteInPad mit „float“ legt ein eigenes schwebendes Pad an', () => {
    const made = No.createNote(base(), {}, { id: 'n1' });
    const r = Pd.openNoteInPad(made.ws, '', 'n1', { area: 'float' });
    expect(r.result).toBe('opened');
    const at = r.result === 'missing' ? '' : r.pad;
    expect(at).not.toBe('pNotes');
    const pad = Pd.padsOf(r.ws).find((p) => p.id === at);
    expect(!!pad && Pd.inArea(pad, 'float')).toBe(true);
  });
  it('ohne Bereich wie bisher: oberstes Pad', () => {
    const made = No.createNote(base(), {}, { id: 'n1' });
    const r = Pd.openNoteInPad(made.ws, '', 'n1');
    expect(r.result === 'missing' ? '' : r.pad).toBe('pNotes');
  });
  it('Adresszeile im leeren Tab: Adresse vs. Suchbegriff', () => {
    expect(looksLikeAddress('de.wikipedia.org/wiki/Hamburg')).toBe(true);
    expect(looksLikeAddress('Key Account Manager Aufgaben')).toBe(false);
  });
});

/** V271: Erinnerung an eine Sicherung ohne Abgleich. */
describe('V271 Sicherung fällig', async () => {
  const { backupDue } = await import('./backupDue');
  const D = 24 * 60 * 60 * 1000;
  it('erst nach 3 Tagen mit ungesicherten Änderungen, nie mit Abgleich', () => {
    const now = 100 * D;
    expect(backupDue({ changedAt: now - D, syncedAt: now - 10 * D }, now, false)).toBe(10);
    expect(backupDue({ changedAt: now - D, syncedAt: now - 2 * D }, now, false)).toBeNull();
    expect(backupDue({ changedAt: now - 10 * D, syncedAt: now - 5 * D }, now, false)).toBeNull();
    expect(backupDue({ changedAt: now - D, syncedAt: now - 10 * D }, now, true)).toBeNull();
    expect(backupDue({ changedAt: now - 4 * D, syncedAt: 0 }, now, false)).toBe(4);
  });
});
