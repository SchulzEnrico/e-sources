import { describe, expect, it } from 'vitest';
import * as NS from './noteSources';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { LIB_TEXT, SOURCE_LINK_TEXT } from './terms';
import { EN } from './terms.en';
import * as No from './notes';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V298: Mehrfachauswahl in To-do-Liste, Kanban-Board und Eisenhower-Matrix – ein gemeinsamer Ablauf (useTaskPick) */
describe('V298 Mehrfachauswahl überall gleich', () => {
  it('useTaskPick in SheetViews, genutzt von To-do-Liste, Kanban und Matrix', async () => {
    const sv = await src('components/SheetViews.tsx');
    expect(sv).toContain('export function useTaskPick(');
    expect(sv.split('<TaskPickBar').length - 1).toBe(1);
    expect(sv).toContain('className="todo__pickmsg"');
    expect(sv).toContain("type: 'taskUncheckMany', before: r.before");
    expect(sv).toContain('tp.on(n) ? togglePick(n.id) : toggle(n)');
    for (const f of ['components/KanbanSheet.tsx', 'components/MatrixSheet.tsx']) {
      const s = await src(f);
      expect(s).toContain('useTaskPick({');
      expect(s).toContain("if (e.key === ' ' && tp.on(n)) return void (e.preventDefault(), tp.toggle(n.id));");
      expect(s).toContain("tp.on(n) ? tp.tick(n, t, 'kcard__done') : (");
      expect(s).toContain('tp.bar}');
      expect(s).toContain('${tp.mark(n)}');
      expect(s).toContain('!tp.msgHere && <NoticeLine');
      expect(s).toContain('tp.leave();');
      expect(s).not.toContain('<TaskPickBar');
    }
  });
  it('Leertaste wählt vor dem Anheben (Reihenfolge im Tasten-Handler)', async () => {
    for (const f of ['components/KanbanSheet.tsx', 'components/MatrixSheet.tsx']) {
      const s = await src(f);
      const pick = s.indexOf("if (e.key === ' ' && tp.on(n))");
      const lift = s.indexOf("if (e.key === ' ') {", pick);
      expect(pick).toBeGreaterThan(0);
      expect(lift).toBeGreaterThan(pick);
    }
  });
  it('Esc auf Zeile/Karte beendet die Auswahl – in allen drei Ansichten vor Leertaste', async () => {
    const sv = await src('components/SheetViews.tsx');
    expect(sv).toContain("if (e.key !== 'Escape' || !pick) return false;");
    for (const f of ['components/SheetViews.tsx', 'components/KanbanSheet.tsx', 'components/MatrixSheet.tsx']) {
      const s = await src(f);
      expect(s.indexOf('if (tp.esc(e)) return;'), f).toBeGreaterThan(0);
    }
  });
  it('Kanban: Auswahl in den Ansichten „Board“ und (seit V301) „Tabelle“', async () => {
    const s = await src('components/KanbanSheet.tsx');
    expect(s).toContain("{(kview === 'board' || kview === 'table') && tp.button}");
    expect(s).toContain("{(kview === 'board' || kview === 'table') && tp.bar}");
  });
  it('gewählte Karte sichtbar markiert', async () => {
    const css = await src('App.css');
    expect(css).toContain('.kcard.is-picked');
    expect(css).toContain('.kcard__done.tdk__pick');
  });
});

const mk = (() => {
  let i = 0;
  return () => `s${++i}`;
})();
/** b1 = BAFA (3 Notizen, eine davon alte Kopie ohne Id), b2 = Angebot A (1 Notiz) */
const ws0 = () => {
  let ws = defaultWorkspace();
  for (const id of ['n1', 'n2', 'n3', 'n4']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
  ws = NS.linkSource(ws, 'n1', { url: 'https://bafa.de/foerderung', title: 'BAFA Förderung' }, mk).ws;
  ws = NS.linkSource(ws, 'n2', { url: 'https://bafa.de/foerderung', title: 'BAFA Förderung' }, mk).ws;
  ws = NS.linkSource(ws, 'n2', { url: 'https://example.org/a', title: 'Angebot A' }, mk).ws;
  // alte Kopie ohne Id – zählt über die Adresse
  ws = { ...ws, notes: (ws.notes ?? []).map((n) => (n.id === 'n3' ? { ...n, sources: [{ url: 'https://bafa.de/foerderung', title: 'BAFA' }] as any } : n)) };
  const id = (host: string) => ws.bookmarks.find((b) => new URL(b.url).host === host)!.id;
  return { ws, b1: id('bafa.de'), b2: id('example.org') };
};

/** V298: Notiz-Bibliothek nach Source filtern (Gegenstück zu V297) */
describe('V298 Notiz-Bibliothek nach Source', () => {
  it('sourcesOfNotes: Zahl je Source, meiste zuerst, ohne Sources ohne Notiz', () => {
    const { ws, b1, b2 } = ws0();
    const r = NS.sourcesOfNotes(ws, No.notesOf(ws));
    expect(r.map((x) => [x.source.id, x.count])).toEqual([
      [b1, 3],
      [b2, 1],
    ]);
  });
  it('nur innerhalb der gezeigten Notizen gezählt; gleiche Zahl → nach Titel', () => {
    const { ws, b1, b2 } = ws0();
    const some = No.notesOf(ws).filter((n) => n.id === 'n2');
    expect(NS.sourcesOfNotes(ws, some).map((x) => [x.source.id, x.count])).toEqual([
      [b2, 1],
      [b1, 1],
    ]);
  });
  it('notesWithSource: gleiche Regel wie notesOfSource (Id oder Adresse); unbekannt = keine', () => {
    const { ws, b1, b2 } = ws0();
    const notes = No.notesOf(ws);
    expect(NS.notesWithSource(ws, notes, b1).map((n) => n.id).sort()).toEqual(['n1', 'n2', 'n3']);
    expect(NS.notesWithSource(ws, notes, b2).map((n) => n.id)).toEqual(['n2']);
    expect(NS.notesWithSource(ws, notes, 'weg')).toEqual([]);
  });
  it('Portal-Library und Cockpit: Feld „Source“, Sprung von der Source, gleicher Aufbau', async () => {
    const lib = await src('components/LibraryNotes.tsx');
    expect(lib).toContain('className="libnotes__src"');
    expect(lib).toContain('NS.sourcesOfNotes(ws, notes)');
    expect(lib).toContain('LIB_TEXT.srcFound(');
    const chips = await src('components/SourceChips.tsx');
    expect(chips).toContain('onNotes(id)');
    expect(chips.indexOf('onNotes(id)')).toBeLessThan(chips.indexOf('className="srcnotes__new"'));
    const bm = await src('components/Bookmarks.tsx');
    expect(bm).toContain('onNotes={showSrcNotes}');
    expect(bm).toContain('src={libSrc} onSrc={setLibSrc}');
    const ck = await src('components/SourceCockpit.tsx');
    expect(ck).toContain("onNotes={(id) => (setSrc(id), setMode('notes'))}");
    expect(ck).toContain('src={src} onSrc={setSrc}');
    const css = await src('App.css');
    expect(css).toContain('.libnotes__src select');
  });
  it('Texte de/en', () => {
    expect(LIB_TEXT.srcFound('BAFA', 1)).toBe('1 Notiz zu „BAFA“');
    expect(LIB_TEXT.srcFound('BAFA', 3)).toBe('3 Notizen zu „BAFA“');
    expect(SOURCE_LINK_TEXT.notesFilter(1)).toContain('Die Notiz');
    expect(SOURCE_LINK_TEXT.notesFilter(4)).toContain('Alle 4 Notizen');
    const lib: any = (EN as any).LIB_TEXT;
    for (const k of ['srcPick', 'srcAll', 'srcPickHint']) expect(typeof lib[k], k).toBe('string');
    for (const k of ['srcOpt', 'srcFound']) expect(typeof lib[k], k).toBe('function');
    const sl: any = (EN as any).SOURCE_LINK_TEXT;
    expect(typeof sl.notesFilter).toBe('function');
    expect(typeof sl.notesFilterHint).toBe('string');
  });
});

describe('V298 Prüfliste', () => {
  it('Punkte 104–105 am Ende, keine Nummer doppelt', async () => {
    const P = await import('./pruefliste');
    const nrs = P.PRUEFLISTE.map((p) => p.nr);
    expect(nrs.slice(103, 105)).toEqual([104, 105]);
    expect(new Set(nrs).size).toBe(nrs.length);
    for (const p of P.PRUEFLISTE.slice(103, 105)) expect(p.schritte.length).toBeGreaterThanOrEqual(3);
  });
});
