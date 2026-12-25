/** A514 (F-206, Doc V82 N9): ein Pad als Datei speichern und laden */
import { describe, expect, it } from 'vitest';
import * as PF from './padFile';
import { createPad, padById, padTitle } from './pads';
import { importNotes, mapRefs } from './notes';
import type { Note, NoteView, Workspace } from './types';
import { reducer } from './useWorkspace';
import { portalStore } from './a503.help';

const N = (id: string, o: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 2, ...o });
/** Pad mit Kanban und Notizblock, dazu alles, was nie in die Datei darf */
function mine(): Workspace {
  const base: Workspace = {
    ...portalStore.base(), pads: [], deskNotes: {}, categories: [{ id: 'kat', name: 'Kunden' }, { id: 'fremd', name: 'Privat' }],
    notes: [
      N('eins', { title: 'Angebot', text: 'siehe [[Zwei|zwei]] und [[Tagebuch|geheim]]', category: 'kat', tags: ['A'], due: '2027-01-04', dueTime: '09:00', repeat: 'week', effort: { plan: 3, actual: 9 }, watch: ['BEOBACHTER'], assignee: 'PERSON', project: 'PROJEKT', votes: ['STIMME'], attach: [{ kind: 'audio', ref: 'TON' }], delegated: { to: 'KOLLEGE' }, sources: [{ id: 'QUELLE', title: 'QUELLE', url: 'https://q.example/' }], timeLog: [{ id: 'ZEIT' }] as unknown as Note['timeLog'], cost: { plan: 777 }, cover: { color: 'red', img: 'BILD' } as Note['cover'], trail: [{ at: 1, what: 'comment', id: 'k', text: 'KOMMENTAR' }] as Note['trail'] }),
      N('zwei', { title: 'Zwei', after: [{ id: 'eins', rel: 'EA', wait: true }, { id: 'geheim', rel: 'EA' }] as Note['after'], draft: { fields: { title: 'Zwei neu' }, at: 1 } }),
      N('kind', { title: 'Unterpunkt', parent: 'eins' }),
      N('alt', { title: 'ABGELEGT', state: 'archived' }),
      N('leer', { title: '', unsaved: true }),
      N('geheim', { title: 'GEHEIM' }),
    ],
    noteViews: [
      { id: 'brett', kind: 'kanban', name: 'Vertrieb', ids: [], review: true, watch: ['BEOBACHTER'], owner: { kind: 'person', id: 'PERSON' }, cols: [{ id: 'c1', name: 'Neu', ids: ['eins', 'alt'], state: 'open', wip: 3, watch: ['BEOBACHTER'] }, { id: 'c2', name: 'Fertig', ids: ['zwei'], state: 'done' }], archivedCols: [{ id: 'c3', name: 'ARCHIV', ids: ['geheim'] }] } as NoteView,
      { id: 'block', kind: 'block', name: 'Ideen', ids: ['leer'] },
    ],
  };
  return createPad(base, '', ['brett', 'block'], { id: 'P' }).ws;
}
const at = (o: Partial<PF.PadLoadAt> = {}): PF.PadLoadAt => ({ desk: '', id: 'NEU', area: 'float', place: { x: 0.5, y: 0, w: 0.5, h: 1 }, ...o });
const read = (f: unknown) => PF.readPadFile(typeof f === 'string' ? f : JSON.stringify(f));
const load = (w: Workspace, f: PF.PadFile, o: Partial<PF.PadLoadAt> = {}) => {
  const r = read(f);
  if (!r.ok) throw new Error(r.error);
  return reducer(w, { type: 'padLoad', file: r.file, at: at(o) });
};
const viewsIn = (w: Workspace, pad = 'NEU') => padById(w, pad)!.sheets.map((s) => w.noteViews!.find((v) => v.id === s)!);

describe('A514 Pad als Datei', () => {
  it('nimmt Sheets und sichtbare Notizen mit, aber nichts über Personen, Verlauf, Projekte, Sources oder Abgelegtes', () => {
    const f = PF.padToFile(mine(), 'P', new Date(0))!; const text = JSON.stringify(f);
    expect(f.sheets.map((s) => [s.kind, s.name])).toEqual([['kanban', 'Vertrieb'], ['block', 'Ideen']]);
    expect(f.notes.map((n) => n.title)).toEqual(['Angebot', 'Zwei neu', 'Unterpunkt']);
    expect(f.notes[0]).toMatchObject({ text: 'siehe [[Zwei|n2]] und Tagebuch', tags: ['A'], due: '2027-01-04', dueTime: '09:00', repeat: 'week', effort: { plan: 3 }, cover: { color: 'red' }, trail: [] });
    expect(f.categories).toEqual([{ id: 'kat', name: 'Kunden' }]);
    for (const no of ['BEOBACHTER', 'PERSON', 'PROJEKT', 'STIMME', 'TON', 'KOLLEGE', 'QUELLE', 'ZEIT', '777', 'BILD', 'KOMMENTAR', 'ABGELEGT', 'GEHEIM', 'geheim', 'ARCHIV', 'Privat', '"eins"', '"brett"', 'unsaved']) expect(text, no).not.toContain(no);
  });
  it('lädt als neues Pad mit neuen Ids; Vorhandenes bleibt, Namen bekommen eine Nummer', () => {
    const w = mine(); const n = load(w, PF.padToFile(w, 'P')!);
    expect(n.notes!.slice(0, 6).map((x) => x.text)).toEqual(w.notes!.map((x) => x.text)); expect(padById(n, 'P')).toEqual(padById(w, 'P'));
    const [k, b] = viewsIn(n); expect([k.name, b.name]).toEqual(['Vertrieb 2', 'Ideen 2']); expect(padTitle(n, padById(n, 'NEU')!)).toBe('Vertrieb 2');
    expect(k.cols!.map((c) => [c.name, c.state, c.wip, c.ids.length])).toEqual([['Neu', 'open', 3, 1], ['Fertig', 'done', undefined, 1]]);
    const neu = n.notes!.slice(6); const by = (t: string) => neu.find((x) => x.title === t)!;
    expect(neu).toHaveLength(3); expect(k.cols![0].ids).toEqual([by('Angebot').id]);
    expect(by('Angebot').text).toBe(`siehe [[Zwei|${by('Zwei neu').id}]] und Tagebuch`); expect(by('Unterpunkt').parent).toBe(by('Angebot').id);
    expect(by('Zwei neu').after).toMatchObject([{ id: by('Angebot').id, rel: 'EA', wait: true }]); expect(by('Angebot').category).toBe('kat');
    const all = [...n.notes!.map((x) => x.id), ...n.noteViews!.flatMap((v) => [v.id, ...(v.cols ?? []).map((c) => c.id)])]; expect(new Set(all).size).toBe(all.length);
  });
  it('auf einem fremden Gerät: fehlende Kategorie wird angelegt, das sichtbare Sheet bleibt vorn', () => {
    const w = mine(); const f = PF.padToFile({ ...w, pads: w.pads!.map((p) => ({ ...p, active: 'block' })) }, 'P')!;
    const n = load({ ...portalStore.base(), categories: [], notes: [], noteViews: [], pads: [] }, f);
    expect(n.categories.map((c) => c.name)).toEqual(['Kunden']); expect(n.notes![0].category).toBe(n.categories[0].id); expect(padTitle(n, padById(n, 'NEU')!)).toBe('Ideen');
  });
  it('gehört zum Bereich, in dem geladen wird', () => {
    const w = mine(); const f = PF.padToFile(w, 'P')!;
    expect(padById(load(w, f, { area: 'notes' }), 'NEU')!.notes).toBe(true); expect(padById(load(w, f, { area: 'tasks' }), 'NEU')!.tasks).toBe(true);
    const p = padById(load(w, f), 'NEU')!; expect([p.notes, p.tasks]).toEqual([undefined, undefined]);
  });
  it('„Rückgängig“ nimmt Pad, Sheets und Notizen wieder weg, sonst nichts', () => {
    const w = mine(); const n = reducer(load(w, PF.padToFile(w, 'P')!), { type: 'padUnload', id: 'NEU' });
    expect(n.notes!.map((x) => x.id)).toEqual(w.notes!.map((x) => x.id)); expect(n.noteViews!.map((x) => x.id)).toEqual(w.noteViews!.map((x) => x.id)); expect(n.pads!.map((x) => x.id)).toEqual(['P']);
  });
  it('fremde Felder aus einer veränderten Datei kommen nicht herein', () => {
    const f = PF.padToFile(mine(), 'P')!; const r = read({ ...f, notes: f.notes.map((n) => ({ ...n, project: 'x', assignee: 'y', watch: ['z'], unsaved: true })), sheets: f.sheets.map((s) => ({ ...s, owner: { kind: 'person', id: 'y' }, plan: {} })) });
    expect(r.ok && r.file.notes.some((n) => n.project || n.assignee || n.watch || n.unsaved)).toBe(false); expect(r.ok && r.file.sheets.some((s) => s.owner || s.plan)).toBe(false);
  });
  it('falsche und kaputte Dateien, Pad ohne Sheets, Dateiname', () => {
    const f = PF.padToFile(mine(), 'P')!;
    expect(read('{')).toEqual({ ok: false, error: 'json' }); expect(read({ format: 'e-sources-slot' })).toEqual({ ok: false, error: 'format' }); expect(read({ ...f, version: 2 })).toEqual({ ok: false, error: 'newer' });
    expect(read({ ...f, sheets: [{ kind: 'fremd', id: 'a' }, 7] })).toEqual({ ok: false, error: 'empty' }); expect(read({ ...f, notes: 'x', categories: 4 }).ok).toBe(true);
    expect(PF.padToFile({ ...mine(), noteViews: [] }, 'P')).toBeNull(); expect(PF.isPadFile(JSON.stringify(f))).toBe(true); expect(PF.isPadFile('[]')).toBe(false);
    expect(PF.padFileName('Büro & Größe')).toBe('e-sources-pad-buero-groesse.json'); expect(PF.padFileName('…')).toBe('e-sources-pad.json');
  });
  it('Verweise zwischen mitgebrachten Notizen zeigen auch bei Slot-Dateien auf die neuen Notizen', () => {
    let i = 0; const r = importNotes(portalStore.base(), [N('a', { text: '[[B|b]] [[C|c]]' }), N('b')], [], new Map(), () => `x${i++}`);
    expect(r.ws.notes!.at(-2)!.text).toBe('[[B|x1]] [[C|c]]'); expect(mapRefs('[[B|b]] [x](y) [[ohne]]', () => null)).toBe('B [x](y) [[ohne]]');
  });
});
