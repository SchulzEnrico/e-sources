/** A515 (F-158): Slot-Datei mit derselben Feldliste wie die Pad-Datei, „Rückgängig“ nach dem Laden */
import { describe, expect, it, vi } from 'vitest';
import { focusSoon } from './focusSoon';
import { fileKind, wrongFile } from './fileKind';
import { packNotes } from './noteFile';
import type { ScreenSetup } from './screen';
import * as SF from './slotFile';
import type { Note, NoteView, Workspace } from './types';
import { reducer } from './useWorkspace';
import { defaultWorkspace, viewOf } from './workspace';

const screenOf = (): ScreenSetup => ({ cls: 'superwide', orientation: 'landscape', lines: 2 });
const N = (id: string, o: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 2, ...o });
/** Portal mit Tabs auf Notiz, abgelegte Notiz, leeren Entwurf, Kanban und Seite – dazu alles, was nie in die Datei darf */
function mine(): Workspace {
  const w = defaultWorkspace();
  const p = { ...w.panels[0], name: 'Kundenportal', category: 'kat', tabs: [{ id: 't1', note: 'eins' }, { id: 't2', view: 'brett' }, { id: 't3', note: 'alt' }, { id: 't4', note: 'leer' }, { id: 't5', url: 'https://neu.example/', history: ['https://neu.example/'], pos: 0 }], activeTab: 't1' };
  return {
    ...w, panels: [p, ...w.panels.slice(1)], categories: [{ id: 'kat', name: 'Kunden' }],
    notes: [
      N('eins', { title: 'Angebot', text: '[[Zwei|zwei]] [[Tagebuch|geheim]]', category: 'kat', due: '2027-01-04', effort: { plan: 3, actual: 9 }, watch: ['BEOBACHTER'], assignee: 'PERSON', project: 'PROJEKT', votes: ['STIMME'], attach: [{ kind: 'audio', ref: 'TON' }], delegated: { to: 'KOLLEGE' }, timeLog: [{ id: 'ZEIT' }] as unknown as Note['timeLog'], cost: { plan: 777 }, trail: [{ at: 1, what: 'comment', id: 'k', text: 'KOMMENTAR' }] as Note['trail'] }),
      N('kind', { title: 'Unterpunkt', parent: 'eins' }), N('kindalt', { title: 'ABGELEGT', parent: 'eins', state: 'archived' }),
      N('zwei', { title: 'Zwei' }), N('alt', { title: 'Offen gezeigt', state: 'archived' }), N('leer', { title: '', unsaved: true }), N('geheim', { title: 'GEHEIM' }),
    ],
    noteViews: [{ id: 'brett', kind: 'kanban', name: 'Vertrieb', ids: [], watch: ['BEOBACHTER'], owner: { kind: 'person', id: 'PERSON' }, cols: [{ id: 'c1', name: 'Neu', ids: ['zwei'], state: 'open', wip: 3 }], archivedCols: [{ id: 'c2', name: 'ARCHIV', ids: ['geheim'] }] } as NoteView],
  };
}
const save = (w: Workspace) => SF.slotToFile(w, [w.panels[0].id], w.panels[0].id, 'Mac', new Date(0))!;
const load = (w: Workspace, f: unknown) => {
  const r = SF.readSlotFile(JSON.stringify(f));
  if (!r.ok) throw new Error(r.error);
  const i = SF.importSlot(w, screenOf(), r.file);
  if (!i.ok) throw new Error(i.reason);
  // Benannte Portale entstehen erst mit der nächsten Bedienung nach dem Laden
  const ws = reducer(w, { type: 'replace', ws: i.ws });
  return { ...i, ws: reducer(ws, { type: 'rename', id: ws.panels[0].id, name: 'Portal 9' }) };
};

describe('A515 Slot als Datei', () => {
  it('nimmt gezeigte Notizen und Sheets mit, aber nichts über Personen, Verlauf, Zeiten, Projekte oder Abgelegtes', () => {
    const f = save(mine()); const text = JSON.stringify(f);
    expect(f.version).toBe(2); expect(f.notes!.map((n) => n.title)).toEqual(['Angebot', 'Unterpunkt', 'Zwei', 'Offen gezeigt']);
    expect(f.notes![0]).toMatchObject({ text: '[[Zwei|n3]] Tagebuch', due: '2027-01-04', effort: { plan: 3 }, trail: [] });
    expect(f.noteViews).toMatchObject([{ id: 's1', name: 'Vertrieb', cols: [{ name: 'Neu', wip: 3, ids: ['n3'] }] }]);
    expect(f.panels[0].tabs.map((t) => [t.note, t.view, t.url])).toEqual([['n1', undefined, undefined], [undefined, 's1', undefined], ['n4', undefined, undefined], [undefined, undefined, undefined], [undefined, undefined, 'https://neu.example/']]);
    for (const no of ['BEOBACHTER', 'PERSON', 'PROJEKT', 'STIMME', 'TON', 'KOLLEGE', 'ZEIT', '777', 'KOMMENTAR', 'ABGELEGT', 'GEHEIM', 'geheim', 'ARCHIV', '"eins"', '"brett"', 'unsaved']) expect(text, no).not.toContain(no);
  });
  it('lädt als neuen Slot, Tabs zeigen auf die neuen Notizen', () => {
    const w = mine(); const r = load(w, save(w)); const p = r.ws.panels.find((x) => x.id === r.front)!;
    const n = r.ws.notes!.find((x) => x.id === p.tabs[0].note)!; const v = r.ws.noteViews!.find((x) => x.id === p.tabs[1].view)!;
    expect([n.title, v.name]).toEqual(['Angebot', 'Vertrieb']); expect(n.id).not.toBe('eins');
    expect(n.text).toBe(`[[Zwei|${v.cols![0].ids[0]}]] Tagebuch`); expect(r.ws.notes).toHaveLength(11);
    expect(viewOf(r.ws, screenOf()).arrangement!.areas[r.area].panels).toEqual([r.front]);
  });
  it('ältere Dateien mit Kommentaren und Zeiten werden weiter ganz gelesen', () => {
    const f = save(mine()); const r = SF.readSlotFile(JSON.stringify({ ...f, notes: f.notes!.map((n) => ({ ...n, watch: ['Tom'] })) }));
    expect(r.ok && r.file.notes![0].watch).toEqual(['Tom']);
  });
  it('„Rückgängig“ nimmt Portale, Notizen, Sheets und neue benannte Portale weg, Späteres bleibt', () => {
    const w = { ...defaultWorkspace(), notes: [N('meine')] }; const r = load(w, save(mine()));
    expect(r.ws.portalSets!.map((s) => s.name)).toContain('Kundenportal');
    const later = { ...r.ws, notes: [...r.ws.notes!, N('danach')] }; const back = reducer(later, { type: 'slotUnload', undo: r.undo });
    expect(back.panels.map((p) => p.id)).toEqual(w.panels.map((p) => p.id)); expect(back.notes!.map((n) => n.id)).toEqual(['meine', 'danach']);
    expect(back.noteViews!.map((v) => v.name)).toEqual(['Eingang']); expect(back.portalSets ?? []).toEqual([]); expect(viewOf(back, screenOf()).slots).toHaveLength(viewOf(w, screenOf()).slots.length);
  });
  it('ein schon vorhandenes benanntes Portal behält seine Seiten und verliert nur die aus der Datei', () => {
    const w = { ...defaultWorkspace(), portalSets: [{ id: 'S', name: 'Kundenportal', sources: [], seen: ['https://alt.example/'] }] }; const r = load(w, save(mine()));
    expect(r.ws.portalSets![0].seen).toEqual(['https://alt.example/', 'https://neu.example/']);
    expect(reducer(r.ws, { type: 'slotUnload', undo: r.undo }).portalSets).toEqual(w.portalSets);
  });
  it('dieselbe Liste für Pad und Slot: abgelegt nur, was für sich offen ist', () => {
    const w = mine(); expect(packNotes(w, [], ['alt', 'geheim']).notes.map((n) => n.title)).toEqual(['Offen gezeigt', 'GEHEIM']); expect(packNotes(w, w.noteViews!).notes.map((n) => n.title)).toEqual(['Zwei']);
  });
  it('andere Dateien von E-Sources: sagt, was es ist und wo es hingehört', () => {
    const j = (format: string, o = {}) => JSON.stringify({ format, ...o });
    expect(['e-sources-slot', 'e-sources-pad', 'e-sources-board-vorlage', 'e-sources-vorlage', 'e-sources-feedback', 'e-sources-arbeitsflaeche', 'fremd'].map((f) => fileKind(j(f)))).toEqual(['slot', 'pad', 'board', 'outline', 'feedback', 'desks', null]);
    expect([fileKind(j('e-sources-notizen-layout')), fileKind(j('e-sources-notizen-layout', { realm: 'tasks' }))]).toEqual(['noteLayout', 'taskLayout']);
    expect(wrongFile(j('e-sources-pad'), 'slot')).toContain('Pad laden'); expect(wrongFile(j('e-sources-slot'), 'slot')).toBeNull(); expect([wrongFile('{'), wrongFile('null'), wrongFile('[]')]).toEqual([null, null, null]);
  });
  it('Fokus wartet, bis das Element da ist, und gibt sonst auf', () => {
    let n = 0; vi.stubGlobal('requestAnimationFrame', (f: () => void) => (f(), 0));
    const focus = vi.fn(); focusSoon(() => (++n === 3 ? ({ focus } as unknown as HTMLElement) : null)); expect([n, focus.mock.calls.length]).toEqual([3, 1]);
    n = 0; focusSoon(() => (n++, null), 5); expect(n).toBe(5); vi.unstubAllGlobals();
  });
});
