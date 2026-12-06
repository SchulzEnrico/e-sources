import { describe, expect, it } from 'vitest';
import * as NB from './noteBulk';
import * as No from './notes';
import * as Pj from './projects';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';
import { LIB_TEXT } from './terms';
import { EN } from './terms.en';
import { PRUEFLISTE } from './pruefliste';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const ws0 = () => {
  let ws = defaultWorkspace();
  for (const id of ['n1', 'n2', 'n3']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
  const a = Pj.addProject(ws, 'Alpha')!;
  ws = a.ws;
  const b = Pj.addProject(ws, 'Beta')!;
  return { ws: b.ws, A: a.id, B: b.id };
};
const pj = (ws: any, id: string) => No.noteById(ws, id)?.project;

/** V301: „Projekt zuordnen“ für mehrere Notizen (Leiste „Mehrere …“) */
describe('V301 mehrere Notizen einem Projekt zuordnen', () => {
  it('ordnet zu, überspringt, was schon so steht; Rückgängig stellt den alten Stand her', () => {
    const { ws: w, A, B } = ws0();
    const ws = Pj.setNoteProject(Pj.setNoteProject(w, 'n2', A), 'n3', B);
    const r = NB.projectNotes(ws, ['n1', 'n2', 'n3', 'fehlt', 'n1'], A);
    expect(r.before.map((n) => n.id)).toEqual(['n1', 'n3']);
    expect([pj(r.ws, 'n1'), pj(r.ws, 'n2'), pj(r.ws, 'n3')]).toEqual([A, A, A]);
    const back = NB.restoreNotes(r.ws, r.before);
    expect([pj(back, 'n1'), pj(back, 'n2'), pj(back, 'n3')]).toEqual([undefined, A, B]);
  });
  it('leeres Projekt löst; unbekanntes Projekt ändert nichts', () => {
    const { ws: w, A } = ws0();
    const ws = Pj.setNoteProject(w, 'n1', A);
    const r = NB.projectNotes(ws, ['n1', 'n2'], undefined);
    expect(r.before.map((n) => n.id)).toEqual(['n1']);
    expect(pj(r.ws, 'n1')).toBeUndefined();
    expect(NB.projectNotes(ws, ['n2'], 'gibt-es-nicht')).toEqual({ ws, before: [] });
  });
  it('über den Reducer: noteProjectMany und notesBack', () => {
    const { ws, B } = ws0();
    const a = reducer(ws, { type: 'noteProjectMany', ids: ['n1', 'n3'], project: B });
    expect([pj(a, 'n1'), pj(a, 'n2'), pj(a, 'n3')]).toEqual([B, undefined, B]);
    const r = NB.projectNotes(ws, ['n1', 'n3'], B);
    const b = reducer(a, { type: 'notesBack', before: r.before });
    expect([pj(b, 'n1'), pj(b, 'n3')]).toEqual([undefined, undefined]);
  });
  it('Texte de/en: Meldung zuordnen und lösen, „schon so“', () => {
    expect(LIB_TEXT.projectedMany(2, 'Alpha', 1)).toBe('2 Notizen dem Projekt „Alpha“ zugeordnet · 1 stand schon so.');
    expect(LIB_TEXT.projectedMany(1, '', 0)).toBe('1 Notiz vom Projekt gelöst.');
    expect((EN as any).LIB_TEXT.projectedMany(1, '', 2)).toContain('removed from their project');
    expect(LIB_TEXT.pickModeHint).toContain('Projekt');
  });
  it('Oberfläche: Leiste hat das Feld „Projekt zuordnen“ mit „Kein Projekt“', async () => {
    const s = await src('components/NotePick.tsx');
    expect(s).toContain('LIB_TEXT.projTo');
    expect(s).toContain('LIB_TEXT.projNone');
    expect(s).toContain("type: 'noteProjectMany'");
  });
  it('Kanban-Tabelle: „Mehrere …“ wie im Board (Kästchen, Klick wählt, Esc, Fokus auf Zeilen)', async () => {
    const t = await src('components/KanbanViews.tsx');
    expect(t).toContain('pick?: TablePick');
    expect(t).toContain("tp.tick(n, t, 'ktab__tick')");
    expect(t).toContain('tp?.esc(e)');
    const k = await src('components/KanbanSheet.tsx');
    expect(k).toContain("(kview === 'board' || kview === 'table') && tp.bar");
    expect(k).toContain('<KanbanTable {...vp} pick={tp} />');
  });
  it('Bibliothek nach Projekt: Liste mit Anzahl (meiste zuerst), „ohne Projekt“, unbekannte Projekte zählen als ohne', () => {
    const { ws: w, A, B } = ws0();
    let ws = Pj.setNoteProject(Pj.setNoteProject(Pj.setNoteProject(w, 'n1', B), 'n2', B), 'n3', A);
    const notes = No.notesOf(ws);
    const l = Pj.projectsOfNotes(ws, notes);
    expect(l.map((x) => [x.project.name, x.count])).toEqual([['Beta', 2], ['Alpha', 1]]);
    expect(Pj.notesInProject(ws, notes, B).map((n) => n.id)).toEqual(['n1', 'n2']);
    ws = { ...ws, notes: (ws.notes ?? []).map((n: any) => (n.id === 'n3' ? { ...n, project: 'weg' } : n)) } as any;
    expect(Pj.notesInProject(ws, No.notesOf(ws), '-').map((n) => n.id)).toContain('n3');
    expect(LIB_TEXT.projFound('Beta', 2)).toBe('2 Notizen in „Beta“');
  });
  it('Oberfläche: Feld „Projekt“ in der Notiz-Bibliothek, Projekt in der Zeile', async () => {
    const s = await src('components/LibraryNotes.tsx');
    expect(s).toContain('libnotes__proj');
    expect(s).toContain('LIB_TEXT.projWithout');
    expect(s).toContain('libnotes__pname');
  });
  it('Prüfliste: Punkte 110–112 mit Schritten und „Erwartet“', () => {
    const neu = PRUEFLISTE.slice(109, 112);
    expect(neu.map((p) => p.nr)).toEqual([110, 111, 112]);
    for (const p of neu) expect(p.schritte.length >= 4 && p.erwartet.length > 40).toBe(true);
  });
});
