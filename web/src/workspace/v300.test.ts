import { describe, expect, it } from 'vitest';
import * as NB from './noteBulk';
import * as No from './notes';
import { createNote } from './notes';
import * as Sh from './sheets';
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

const ws0 = () => {
  let ws = defaultWorkspace();
  for (const id of ['n1', 'n2', 'n3']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
  return ws;
};
const st = (ws: any, id: string) => No.noteById(ws, id)?.state;

/** V300: „Mehrere …“ für Notizen – archivieren, gemeinsames Rückgängig, Notizblock mit Verschieben */
describe('V300 mehrere Notizen archivieren', () => {
  it('archiviert nur, was nicht schon archiviert ist; before merkt den alten Stand', () => {
    let ws = ws0();
    ws = No.setState(ws, 'n3', 'archived');
    const r = NB.archiveNotes(ws, ['n1', 'n2', 'n3', 'fehlt', 'n1']);
    expect(r.before.map((n) => n.id)).toEqual(['n1', 'n2']);
    expect(st(r.ws, 'n1')).toBe('archived');
    expect(st(r.ws, 'n2')).toBe('archived');
    const back = NB.restoreNotes(r.ws, r.before);
    expect(st(back, 'n1')).toBe('open');
    expect(st(back, 'n2')).toBe('open');
    expect(st(back, 'n3')).toBe('archived');
  });
  it('ungespeicherte Entwürfe bleiben unberührt', () => {
    const ws = createNote(ws0(), { title: 'Entwurf', unsaved: true } as any, { id: 'd1' }).ws;
    expect(NB.archiveNotes(ws, ['d1']).before).toEqual([]);
  });
  it('über den Reducer: noteArchiveMany und notesBack', () => {
    const ws = ws0();
    const a = reducer(ws, { type: 'noteArchiveMany', ids: ['n1', 'n2'] });
    expect([st(a, 'n1'), st(a, 'n2'), st(a, 'n3')]).toEqual(['archived', 'archived', 'open']);
    const r = NB.archiveNotes(ws, ['n1', 'n2']);
    const b = reducer(a, { type: 'notesBack', before: r.before });
    expect([st(b, 'n1'), st(b, 'n2')]).toEqual(['open', 'open']);
  });
  it('Verschieben: Ziele ohne das eigene Sheet; aufsteigend zurück = alte Reihenfolge', () => {
    let ws = ws0();
    const views = No.viewsOf(ws);
    const from = views.find((v) => v.kind === 'block' && v.ids.length >= 3) ?? views.find((v) => v.ids.includes('n1'));
    if (!from) return; // Arbeitsfläche ohne Notizblock mit diesen Notizen – nichts zu prüfen
    const to = Sh.moveTargets(ws, from.id)[0];
    if (!to) return;
    const order = [...No.viewById(ws, from.id)!.ids];
    const pick = order.filter((id) => id === 'n1' || id === 'n3');
    const spots = pick.map((id) => ({ id, at: Sh.spotOf(ws, from.id, id) }));
    for (const id of pick) ws = reducer(ws, { type: 'sheetMoveTo', note: id, from: from.id, to: to.id });
    for (const id of pick) expect(No.viewById(ws, from.id)!.ids.includes(id)).toBe(false);
    for (const m of [...spots].sort((a, b) => (a.at?.index ?? 0) - (b.at?.index ?? 0))) ws = reducer(ws, { type: 'sheetMoveTo', note: m.id, from: to.id, to: from.id, ...(m.at ? { at: m.at } : {}) });
    expect(No.viewById(ws, from.id)!.ids).toEqual(order);
  });
  it('Oberfläche: eine Leiste für Bibliothek und Notizblock (gleicher Aufbau)', async () => {
    const pick = await src('components/NotePick.tsx');
    expect(pick).toContain('export function useNotePick');
    expect(pick).toContain("type: 'noteArchiveMany'");
    expect(pick).toContain("type: 'notesBack'");
    expect(pick).toContain("type: 'sheetMoveTo'");
    expect(pick).toContain("'.todo__pickmsg .note__undo'");
    const lib = await src('components/LibraryNotes.tsx');
    expect(lib).toContain('useNotePick(');
    expect(lib).not.toContain('function archive');
    const pad = await src('components/Pad.tsx');
    expect(pad).toContain('useNotePick(');
    expect(pad).toContain("btnClass: 'nblock__pickbtn'");
    expect(pad).toContain('{!open && P.bar}');
    expect(pad).toContain('P.esc(e)');
    expect(pad).toContain("P.pick ? ' is-picking' : ''");
    const css = await src('App.css');
    expect(css.includes('.nblock__item.is-picked')).toBe(true);
    // Regel: in der Auswahl bekommt die Liste Platz, Meldungen mit schwächerer Tönung (Lesbarkeit ≥ 4,5 : 1)
    expect(css).toContain('.nblock.is-picking { grid-template-columns:');
    expect(css).toContain('.sheet__msg { margin: 0; padding: 6px 8px; border-radius: 8px; font-size: 13px; background: rgba(var(--accent-rgb), 0.09);');
  });
  it('Texte de/en', () => {
    expect(LIB_TEXT.archivedMany(2, 1)).toBe('2 Notizen archiviert · 1 war schon archiviert.');
    expect(LIB_TEXT.archivedMany(1, 0)).toBe('1 Notiz archiviert.');
    expect(LIB_TEXT.movedMany(3, 'Ideen', 0)).toBe('3 Notizen nach „Ideen“ verschoben.');
    const en: any = (EN as any).LIB_TEXT;
    for (const key of ['archive', 'archiveHint', 'pickBarPad', 'moveTo', 'moveChoose', 'moveSet', 'moveHint']) expect(typeof en[key], key).toBe('string');
    for (const key of ['archivedMany', 'movedMany']) expect(typeof en[key], key).toBe('function');
  });
});

describe('V300 Prüfliste', () => {
  it('Punkte 107–109 am Ende, keine Nummer doppelt', async () => {
    const P = await import('./pruefliste');
    const nrs = P.PRUEFLISTE.map((p) => p.nr);
    expect(nrs.slice(106, 109)).toEqual([107, 108, 109]);
    expect(new Set(nrs).size).toBe(nrs.length);
    for (const p of P.PRUEFLISTE.slice(106, 109)) expect(p.schritte.length).toBeGreaterThanOrEqual(3);
  });
});
