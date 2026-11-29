import { describe, expect, it } from 'vitest';
import * as Dc from './docs';
import * as W from './workspace';
import type { Note, Workspace } from './types';

/** V192 (F-148 D1-Reste, Doc V188 W2/W8/W13): Dokumente an Notizen hängen, lösen, Liste im Cockpit „Notizen“. */
describe('V192 Dokumente an Notizen (F-148 D1)', () => {
  const note = (id: string, attach?: Note['attach']): Note => ({ id, title: id, text: '', state: 'open', trail: [], ...(attach ? { attach } : {}) }) as unknown as Note;
  const base = (): Workspace => ({
    ...W.defaultWorkspace(),
    docs: [
      { id: 'd1', name: 'Angebot.docx', kind: 'word', at: '2026-11-28T10:00:00Z', tags: ['Vertrieb'] },
      { id: 'd2', name: 'Kalkulation.xlsx', kind: 'excel', at: '2026-11-29T10:00:00Z', task: 'n2' },
      { id: 'd3', name: 'Plan.pdf', kind: 'pdf', at: '2026-11-27T10:00:00Z' },
    ],
    notes: [note('n1', [{ kind: 'doc', ref: 'd1', name: 'Angebot.docx' }]), note('n2')],
  });

  it('Anhängen einmal je Dokument, Lösen lässt das Dokument liegen', () => {
    const n = note('n', []);
    const a = Dc.attachDocRef(n, { id: 'd3', name: 'Plan.pdf' });
    expect(a).toEqual([{ kind: 'doc', ref: 'd3', name: 'Plan.pdf' }]);
    expect(Dc.attachDocRef({ attach: a }, { id: 'd3', name: 'Plan.pdf' })).toBe(a);
    expect(Dc.detachDocRef({ attach: a }, 'd3')).toEqual([]);
  });

  it('Auswahl „+ Dokument …“ ohne die schon angehängten, neueste zuerst, Suche auch in Schlagworten', () => {
    const ws = base();
    expect(Dc.docsToAttach(ws, ws.notes![0]).map((d) => d.id)).toEqual(['d2', 'd3']);
    expect(Dc.docsToAttach(ws, ws.notes![1]).map((d) => d.id)).toEqual(['d1', 'd3']);
    expect(Dc.docsToAttach(ws, ws.notes![1], 'vertrieb').map((d) => d.id)).toEqual(['d1']);
  });

  it('Fest am Vorgang vs. Verweis; Notizen je Dokument', () => {
    const ws = base();
    expect(Dc.docBound(ws.docs![1], 'n2')).toBe(true);
    expect(Dc.docBound(ws.docs![0], 'n1')).toBe(false);
    expect(Dc.notesWithDoc(ws, 'd1').map((n) => n.id)).toEqual(['n1']);
    expect(Dc.notesWithDoc(ws, 'd2').map((n) => n.id)).toEqual(['n2']);
    expect(Dc.notesWithDoc(ws, 'd3')).toEqual([]);
  });

  it('Liste im Cockpit: neueste zuerst, Filter auf Name, Schlagwort und Art', () => {
    const ws = base();
    expect(Dc.docsList(ws).map((d) => d.id)).toEqual(['d2', 'd1', 'd3']);
    expect(Dc.docsList(ws, 'excel', (k) => (k === 'excel' ? 'Excel' : k)).map((d) => d.id)).toEqual(['d2']);
    expect(Dc.docsList(ws, 'vertrieb').map((d) => d.id)).toEqual(['d1']);
  });
});
