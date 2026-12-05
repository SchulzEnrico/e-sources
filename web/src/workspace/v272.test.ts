import { describe, expect, it } from 'vitest';
import * as Dc from './docs';
import { defaultWorkspace } from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import * as Pd from './pads';

/** V272 (F-267): Dokumente umbenennen – Endung bleibt, verbotene Zeichen und doppelte Namen werden gemeldet. */
describe('V272 Dokument umbenennen', () => {
  it('Endung bleibt, auch wenn sie mitgetippt wird', () => {
    expect(Dc.docNewName('Neues Dokument.docx', 'Bericht')).toEqual({ name: 'Bericht.docx' });
    expect(Dc.docNewName('Neues Dokument.docx', ' Bericht.DOCX ')).toEqual({ name: 'Bericht.docx' });
    expect(Dc.docNewName('Liste.xlsx', 'Liste 2026')).toEqual({ name: 'Liste 2026.xlsx' });
  });
  it('ohne Endung bleibt ohne Endung', () => {
    expect(Dc.docNewName('Notizen', 'Neu')).toEqual({ name: 'Neu' });
  });
  it('leer, verbotene Zeichen, schon vergeben', () => {
    expect(Dc.docNewName('a.docx', '   ')).toEqual({ err: 'empty' });
    expect(Dc.docNewName('a.docx', '.docx')).toEqual({ err: 'empty' });
    expect(Dc.docNewName('a.docx', 'b/c')).toEqual({ err: 'chars' });
    expect(Dc.docNewName('a.docx', 'b', ['B.docx'])).toEqual({ err: 'taken' });
    expect(Dc.docNewName('a.docx', 'a', ['a.docx'])).toEqual({ name: 'a.docx' });
  });
  it('renameDoc ändert nur den Namen; addDoc mit attachTo hängt an die Notiz', () => {
    let ws = defaultWorkspace();
    ws = { ...ws, notes: [{ id: 'n1', text: 'x', at: '2026-12-05T10:00:00Z' } as never] };
    const d = { id: 'd1', name: 'Neues Dokument.docx', kind: 'word', at: '2026-12-05T10:00:00Z' } as Dc.DocFile;
    ws = Dc.addDoc(ws, d, 'n1');
    expect((ws.notes ?? [])[0].attach?.[0]).toEqual({ kind: 'doc', ref: 'd1', name: 'Neues Dokument.docx' });
    ws = Dc.renameDoc(ws, 'd1', 'Bericht.docx');
    expect(Dc.docById(ws, 'd1')?.name).toBe('Bericht.docx');
    expect(Dc.docsOfNote(ws, (ws.notes ?? [])[0]).map((x) => x.name)).toEqual(['Bericht.docx']);
  });
});

/** V272 (F-267): Was ein Fälligkeitsdatum hat, ist eine Aufgabe – auch im Notizblock. */
describe('V272 Alle Aufgaben', () => {
  const T = '2026-12-07';
  const sample = () => {
    let ws = defaultWorkspace();
    const mk = (id: string, patch: Record<string, unknown>) => {
      const r = No.createNote(ws, { title: id }, { id, now: 1 });
      ws = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === id ? { ...n, ...patch } : n)) };
    };
    mk('a', { due: T });
    mk('b', { due: T, important: true });
    mk('c', { due: T, important: true, urgent: true });
    mk('d', { due: T, urgent: true });
    mk('k', { due: '2026-12-01' });
    ws = No.createView(ws, 'block', 'Notizblock', { id: 'bl' }).ws;
    ws = No.createView(ws, 'todo', 'Eingang', { id: 'td' }).ws;
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'bl' ? { ...v, ids: ['a', 'b', 'c', 'd', 'k'] } : v.id === 'td' ? { ...v, ids: ['k'] } : v)) };
    return ws;
  };
  it('fällige Notizen im Notizblock erscheinen, Aufgaben-Sheet bleibt Heimat', () => {
    const d = TD.dueTasks(sample(), T);
    expect(d.overdue.map((t) => [t.note.id, t.sheet.id])).toEqual([['k', 'td']]);
    expect(d.today.every((t) => t.sheet.id === 'bl')).toBe(true);
  });
  it('Kartenfenster im Task Desk nur, wenn kein Pad des Task Desk das Sheet zeigt', () => {
    let ws = sample();
    expect(TD.taskCardSheet(ws, '', 'k')?.id).toBe('td');
    expect(TD.taskCardSheet(ws, '', 'a')?.id).toBe('bl');
    const c = Pd.createPad(ws, '', ['bl'], { id: 'pN' });
    ws = Pd.setNotesOnly(c.ws, ['pN'], true);
    expect(TD.taskCardSheet(ws, '', 'a')?.id).toBe('bl');
    const t = Pd.createPad(ws, '', ['td'], { id: 'pT' });
    ws = { ...t.ws, pads: (t.ws.pads ?? []).map((p) => (p.id === 'pT' ? { ...p, tasks: true } : p)) };
    expect(TD.taskCardSheet(ws, '', 'k')).toBeUndefined();
    expect(TD.taskCardSheet(ws, '', 'ohne')).toBeUndefined();
  });
  it('am selben Tag: wichtig+dringend, wichtig, dringend, dann der Rest', () => {
    expect(TD.dueTasks(sample(), T).today.map((t) => t.note.id)).toEqual(['c', 'b', 'd', 'a']);
  });
});

/** V272 (F-267 Schritt 3): Zeile „Details“ der Notiz im schmalen Pad. */
describe('V272 Details-Zeile', () => {
  it('nur Gesetztes, feste Reihenfolge; leer = „keine Angaben“', async () => {
    const ND = await import('./noteDetails');
    let ws = defaultWorkspace();
    const r = No.createNote(ws, { title: 'x' }, { id: 'n', now: 1 });
    ws = r.ws;
    const n0 = No.noteById(ws, 'n')!;
    expect(ND.detailLine(ws, n0)).toBe('keine Angaben');
    const n1 = { ...n0, state: 'doing' as const, due: '2026-12-07', important: true, urgent: true, sources: [{ url: 'https://a.de' }, { url: 'https://b.de' }] } as typeof n0;
    expect(ND.detailLine(ws, n1)).toBe('in Arbeit · fällig 07.12. · wichtig · dringend · 2 Quellen');
    const d = { id: 'd1', name: 'a.docx', kind: 'word', at: '2026-12-05T10:00:00Z' } as Dc.DocFile;
    ws = Dc.addDoc(ws, d, 'n');
    expect(ND.detailBits(ws, No.noteById(ws, 'n')!)).toEqual(['1 Dokument']);
  });
});
