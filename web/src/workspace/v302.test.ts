import { describe, expect, it } from 'vitest';
import * as DB from './docBulk';
import * as Dc from './docs';
import * as No from './notes';
import * as Pj from './projects';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';
import { NOTE_DOCS_TEXT, NOTES_TREE_TEXT } from './terms';
import { EN } from './terms.en';
import { PRUEFLISTE } from './pruefliste';
import * as LS from './listSort';
import { LIB_TEXT } from './terms';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const doc = (id: string, extra: Partial<Dc.DocFile> = {}): Dc.DocFile => ({ id, name: `${id}.docx`, kind: 'word', at: '2026-12-06T08:00:00.000Z', ...extra });
const ws0 = () => {
  let ws = defaultWorkspace();
  for (const id of ['n1', 'n2']) ws = createNote(ws, { title: id === 'n1' ? 'Angebot Alpha' : 'Recherche Beta' }, { id }).ws;
  const a = Pj.addProject(ws, 'Alpha')!;
  ws = a.ws;
  const b = Pj.addProject(ws, 'Beta')!;
  ws = b.ws;
  for (const d of [doc('d1'), doc('d2', { project: a.id, task: 'n1' }), doc('d3', { project: b.id })]) ws = Dc.addDoc(ws, d);
  return { ws, A: a.id, B: b.id };
};
const pj = (ws: any, id: string) => Dc.docById(ws, id)?.project;

/** V302: „Mehrere …“ in der Dokumente-Liste */
describe('V302 mehrere Dokumente', () => {
  it('Projekt zuordnen: überspringt, was schon so steht; Vorgang fällt beim Wechsel weg; Rückgängig', () => {
    const { ws, A } = ws0();
    const r = DB.projectDocs(ws, ['d1', 'd2', 'd3', 'fehlt'], A);
    expect(r.before.map((d) => d.id)).toEqual(['d1', 'd3']);
    expect([pj(r.ws, 'd1'), pj(r.ws, 'd2'), pj(r.ws, 'd3')]).toEqual([A, A, A]);
    expect(Dc.docById(r.ws, 'd2')?.task).toBe('n1');
    const back = DB.restoreDocs(r.ws, r.before);
    expect(back.docs).toEqual(ws.docs);
  });
  it('leeres Projekt löst (mit Vorgang); unbekanntes Projekt ändert nichts', () => {
    const { ws } = ws0();
    const r = DB.projectDocs(ws, ['d1', 'd2'], undefined);
    expect(r.before.map((d) => d.id)).toEqual(['d2']);
    expect(Dc.docById(r.ws, 'd2')).toEqual(doc('d2'));
    expect(DB.projectDocs(ws, ['d1'], 'gibt-es-nicht')).toEqual({ ws, before: [] });
  });
  it('an Notiz hängen: zählt neue, schon angehängte und gebundene nicht; Rückgängig über notesBack', () => {
    const { ws } = ws0();
    const r = DB.attachDocs(ws, ['d1', 'd2', 'd3', 'd1'], 'n1');
    expect(r.done).toBe(2);
    expect(Dc.docsOfNote(r.ws, No.noteById(r.ws, 'n1')!).map((d) => d.id).sort()).toEqual(['d1', 'd2', 'd3']);
    expect(DB.attachDocs(r.ws, ['d1', 'd3'], 'n1')).toEqual({ ws: r.ws, done: 0 });
    const a = reducer(ws, { type: 'docAttachMany', ids: ['d1', 'd3'], note: 'n1' });
    const b = reducer(a, { type: 'notesBack', before: [r.before!] });
    expect(No.noteById(b, 'n1')?.attach ?? []).toEqual(No.noteById(ws, 'n1')?.attach ?? []);
    expect(DB.attachDocs(ws, ['d1'], 'fehlt').done).toBe(0);
  });
  it('Reducer: docProjectMany und docsBack', () => {
    const { ws, B } = ws0();
    const a = reducer(ws, { type: 'docProjectMany', ids: ['d1', 'd2'], project: B });
    expect([pj(a, 'd1'), pj(a, 'd2'), pj(a, 'd3')]).toEqual([B, B, B]);
    const r = DB.projectDocs(ws, ['d1', 'd2'], B);
    expect(reducer(a, { type: 'docsBack', before: r.before }).docs).toEqual(ws.docs);
  });
  it('Filter: Projekte mit Anzahl, „ohne Projekt“ (auch unbekannte), Notiz-Ziele nach Titel', () => {
    const { ws, A, B } = ws0();
    const docs = Dc.docsOf(ws);
    expect(DB.projectsOfDocs(ws, docs).map((x) => x.project.id)).toEqual([A, B]);
    expect(DB.docsInProject(ws, docs, '-').map((d) => d.id)).toEqual(['d1']);
    expect(DB.docsInProject(ws, docs, A).map((d) => d.id)).toEqual(['d2']);
    expect(DB.noteTargets(ws, 'beta').map((n) => n.id)).toEqual(['n2']);
  });
  it('Texte de/en', () => {
    expect(NOTE_DOCS_TEXT.projectedMany(2, 'Alpha', 1)).toBe('2 Dokumente dem Projekt „Alpha“ zugeordnet · 1 stand schon so.');
    expect(NOTE_DOCS_TEXT.attachedMany(1, 'Notiz', 0)).toBe('1 Dokument hängt jetzt an „Notiz“.');
    expect((EN as any).NOTE_DOCS_TEXT.attachedMany(2, 'N', 1)).toBe('2 documents are now attached to “N” · 1 already were.');
    expect((EN as any).NOTE_DOCS_TEXT.pickMode).toBe('Several …');
  });
  it('Oberfläche: Dokumente-Liste mit Filter „Projekt“, „Mehrere …“ und Esc; Cockpit gibt dispatch weiter', async () => {
    const s = await src('components/NoteDocs.tsx');
    expect(s).toContain('dlist__pickbtn');
    expect(s).toContain("type: 'docProjectMany'");
    expect(s).toContain("type: 'docAttachMany'");
    expect(s).toContain('if (esc(e)) return;');
    expect(s).toContain('TX.projWithout');
    const c = await src('components/NotesCockpit.tsx');
    expect(c).toContain('<DocsList ws={ws} query={p.query} dispatch={p.dispatch} say={p.say} />');
  });
  it('Regel: neues Dokument an einer Notiz mit Projekt bekommt das Projekt der Notiz (eigenes bleibt)', () => {
    const { ws: w, A, B } = ws0();
    const ws = Pj.setNoteProject(w, 'n1', A);
    expect(pj(Dc.addDoc(ws, doc('d9'), 'n1'), 'd9')).toBe(A);
    expect(pj(Dc.addDoc(ws, doc('d9', { project: B }), 'n1'), 'd9')).toBe(B);
    expect(pj(Dc.addDoc(ws, doc('d9'), 'n2'), 'd9')).toBeUndefined();
    expect(pj(Dc.addDoc(ws, doc('d9')), 'd9')).toBeUndefined();
  });
  it('Sortieren: Notizen wie angelegt, zuletzt geändert, Titel, Zustand (stabil); Dokumente neueste, Name, Art', () => {
    const { ws: w0 } = ws0();
    let ws = createNote(w0, { title: 'älter Zeta' }, { id: 'n3' }).ws;
    ws = { ...ws, notes: (ws.notes ?? []).map((n: any) => ({ ...n, changed: { n1: 30, n2: 10, n3: 20 }[n.id as 'n1'] ?? n.changed, state: n.id === 'n2' ? 'doing' : n.id === 'n3' ? 'done' : 'open' })) } as any;
    const notes = No.notesOf(ws).filter((n) => ['n1', 'n2', 'n3'].includes(n.id));
    const ids = (by: LS.NoteSort) => LS.sortNotes(ws, notes, by).map((n) => n.id);
    expect(ids('created')).toEqual(['n1', 'n2', 'n3']);
    expect(ids('changed')).toEqual(['n1', 'n3', 'n2']);
    expect(ids('title')).toEqual(['n3', 'n1', 'n2']);
    expect(ids('state')).toEqual(['n2', 'n1', 'n3']);
    const docs = [doc('b', { name: 'b.pdf', kind: 'pdf', at: '2026-12-01' }), doc('a', { name: 'A.xlsx', kind: 'excel', at: '2026-12-03' }), doc('c', { name: 'c.docx', at: '2026-12-02' })];
    expect(LS.sortDocs(docs, 'saved').map((d) => d.id)).toEqual(['a', 'c', 'b']);
    expect(LS.sortDocs(docs, 'name').map((d) => d.id)).toEqual(['a', 'b', 'c']);
    expect(LS.sortDocs(docs, 'kind').map((d) => d.id)).toEqual(['a', 'b', 'c']);
    expect(LIB_TEXT.sortNotes.created).toBe('Wie angelegt');
    expect((EN as any).LIB_TEXT.sortDocs.name).toBe('Name A–Z');
  });
  it('Oberfläche: Rad „Sortieren“ in Bibliothek und Dokumente-Liste; Notizblock zeigt das Projekt nur, wo es unterscheidet', async () => {
    expect(await src('components/LibraryNotes.tsx')).toContain('<SortWheel kind="notes"');
    expect(await src('components/NoteDocs.tsx')).toContain('<SortWheel kind="docs"');
    const p = await src('components/Pad.tsx');
    expect(p).toContain('const projShown = new Set(projNames.values()).size > 1;');
    expect(p).toContain('nblock__proj');
  });
  it('Rückmeldung Enrico: fester Griff ⠿ in Pad-Kopf und Slot-Titel; Ziehen ohne Ziel meldet sich', async () => {
    const p = await src('components/Pad.tsx');
    expect(p).toContain('className="hold pad__hold"');
    expect(await src('components/PanelFrame.tsx')).toContain('className="hold win__hold"');
    const a = await src('App.tsx');
    expect(a).toContain('if (T.isLeaf(base) && !what) return noTarget(e, NOTES_TREE_TEXT.onlyOne);');
    expect(a).toContain('return noTarget(e, NOTES_TREE_TEXT.onlyOneSlot);');
    expect(NOTES_TREE_TEXT.onlyOne).toContain('nur ein Pad');
    expect((EN as any).NOTES_TREE_TEXT.onlyOneSlot).toContain('only one slot');
  });
  it('Prüfliste: neue Punkte 113–116 mit Schritten und „Erwartet“', () => {
    const neu = PRUEFLISTE.slice(112, 116);
    expect(neu.map((p) => p.nr)).toEqual([113, 114, 115, 116]);
    for (const p of neu) expect(p.schritte.length >= 4 && p.erwartet.length > 40).toBe(true);
  });
});
