import { describe, expect, it } from 'vitest';
import * as NS from './noteSources';
import { createNote } from './notes';
import * as No from './notes';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';
import { LIB_TEXT } from './terms';
import { EN } from './terms.en';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

let k = 0;
const mk = () => `s${++k}`;
const ws0 = () => {
  let ws = defaultWorkspace();
  for (const id of ['n1', 'n2', 'n3']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
  ws = NS.linkSource(ws, 'n1', { url: 'https://bafa.de/foerderung', title: 'BAFA Förderung' }, mk).ws;
  ws = NS.linkSource(ws, 'n2', { url: 'https://example.org/a', title: 'Angebot A' }, mk).ws;
  const id = (host: string) => ws.bookmarks.find((b) => new URL(b.url).host === host)!.id;
  return { ws, b1: id('bafa.de'), b2: id('example.org') };
};
const links = (ws: any, id: string) => (No.noteById(ws, id)?.sources ?? []).map((l: any) => l.id);

/** V299: Mehrfachauswahl in der Notiz-Bibliothek – verknüpfen, lösen, zurück */
describe('V299 Notizen gemeinsam mit einer Source verknüpfen', () => {
  it('linkMany: verknüpft nur, wer die Source noch nicht hat; back merkt den alten Stand', () => {
    const { ws, b1 } = ws0();
    const r = NS.linkMany(ws, ['n1', 'n2', 'n3'], b1);
    expect(r.done).toBe(2);
    expect(Object.keys(r.back).sort()).toEqual(['n2', 'n3']);
    expect(links(r.ws, 'n1')).toEqual([b1]);
    expect(links(r.ws, 'n2').includes(b1)).toBe(true);
    expect(links(r.ws, 'n3')).toEqual([b1]);
    expect(NS.notesWithSource(r.ws, No.notesOf(r.ws), b1).length).toBe(3);
  });
  it('unbekannte Source = nichts', () => {
    const { ws } = ws0();
    const r = NS.linkMany(ws, ['n1'], 'weg');
    expect(r.done).toBe(0);
    expect(r.ws).toBe(ws);
  });
  it('unlinkMany: löst nur diese Source (auch alte Kopie ohne Id über die Adresse), Source bleibt', () => {
    const { ws: w, b1 } = ws0();
    const ws = { ...w, notes: (w.notes ?? []).map((n) => (n.id === 'n3' ? { ...n, sources: [{ url: 'https://bafa.de/foerderung', title: 'BAFA' }] as any } : n)) };
    const r = NS.unlinkMany(ws, ['n1', 'n2', 'n3'], b1);
    expect(r.done).toBe(2);
    expect(links(r.ws, 'n1')).toEqual([]);
    expect(links(r.ws, 'n2').length).toBe(1);
    expect(No.noteById(r.ws, 'n3')?.sources).toBeUndefined();
    expect(r.ws.bookmarks.some((b) => b.id === b1)).toBe(true);
  });
  it('sourcesBack stellt den alten Stand her – auch über den Reducer', () => {
    const { ws, b1 } = ws0();
    const a = reducer(ws, { type: 'noteLinkMany', ids: ['n2', 'n3'], source: b1 });
    expect(links(a, 'n3')).toEqual([b1]);
    const r = NS.linkMany(ws, ['n2', 'n3'], b1);
    const back = reducer(a, { type: 'noteSourcesBack', back: r.back });
    expect(links(back, 'n2')).toEqual(links(ws, 'n2'));
    expect(No.noteById(back, 'n3')?.sources).toBeUndefined();
    const u = reducer(a, { type: 'noteUnlinkMany', ids: ['n1', 'n2', 'n3'], source: b1 });
    expect(NS.notesWithSource(u, No.notesOf(u), b1)).toEqual([]);
  });
  it('Oberfläche: gleicher Aufbau wie bei Aufgaben (Knopf, Leiste, Meldung am Ort, Esc)', async () => {
    // V300: Leiste und Regeln liegen jetzt gemeinsam in NotePick.tsx (auch im Notizblock)
    const lib = (await src('components/LibraryNotes.tsx')) + (await src('components/NotePick.tsx'));
    expect(lib).toContain('libnotes__pickbtn');
    expect(lib).toContain('className="tdk__pickbar"');
    expect(lib).toContain('className="todo__pickmsg"');
    expect(lib).toContain("'.todo__pickmsg .note__undo'");
    expect(lib).toContain("role: 'checkbox' as const");
    expect(lib).toContain('if (escPick(e)) return;');
    expect(lib).toContain("many('noteUnlinkMany', o.srcNow)");
    expect((await src('components/Bookmarks.tsx')).includes('dispatch={props.dispatch}')).toBe(true);
    expect((await src('components/SourceCockpit.tsx')).includes('dispatch={p.dispatch}')).toBe(true);
    expect((await src('App.css')).includes('.libnotes__list li.is-picked .libnotes__open')).toBe(true);
  });
  it('Texte de/en', () => {
    expect(LIB_TEXT.linkedMany(2, 'BAFA', 1)).toBe('2 Notizen mit „BAFA“ verknüpft · 1 war schon verknüpft.');
    expect(LIB_TEXT.linkedMany(1, 'BAFA', 0)).toBe('1 Notiz mit „BAFA“ verknüpft.');
    expect(LIB_TEXT.unlinkedMany(3, 'BAFA')).toContain('3 Notizen von „BAFA“ gelöst');
    expect(LIB_TEXT.unlinkFrom('BAFA')).toBe('Von „BAFA“ lösen');
    const en: any = (EN as any).LIB_TEXT;
    for (const key of ['pickMode', 'pickModeHint', 'pickBar', 'pickDoneHint', 'linkTo', 'linkChoose', 'linkSet', 'linkHint', 'unlinkHint', 'manyNone']) expect(typeof en[key], key).toBe('string');
    for (const key of ['unlinkFrom', 'linkedMany', 'unlinkedMany']) expect(typeof en[key], key).toBe('function');
  });
});

describe('V299 Prüfliste', () => {
  it('Punkt 106 am Ende, keine Nummer doppelt', async () => {
    const P = await import('./pruefliste');
    const nrs = P.PRUEFLISTE.map((p) => p.nr);
    expect(nrs.slice(105, 106)).toEqual([106]);
    expect(new Set(nrs).size).toBe(nrs.length);
    expect(P.PRUEFLISTE[105].schritte.length).toBeGreaterThanOrEqual(3);
  });
});
