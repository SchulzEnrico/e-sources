import { describe, expect, it } from 'vitest';
import * as Nd from './noteDocx';
import * as No from './notes';
import { NOTE_DOCS_TEXT, NT_TEXT } from './terms';
import * as NT from './noteTasks';
import * as Sh from './sheets';
import { EN } from './terms.en';

const TX = { sources: 'Quellen', image: (a: string) => `[Bild: ${a}]`, untitled: 'Ohne Titel' };
const style = (p: string) => /<w:pStyle w:val="(\w+)"\/>/.exec(p)?.[1];
const text = (p: string) => [...p.matchAll(/<w:t xml:space="preserve">([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');

type T = { id: string; title: string; text: string; parent?: string; state: string };
const done = (n: T) => n.state === 'done' || n.state === 'archived';

/** V289 (F-272, Vorschlag Claude): Aufgaben-Sheets als Dokument mit Haken, wahlweise nur offene */
describe('V289 To-do-Sheet als Dokument mit ☐/☑︎', () => {
  const tasks: T[] = [
    { id: 'a', title: 'Angebot schreiben', text: 'bis Freitag', state: 'open' },
    { id: 'b', title: 'Rechnung prüfen', text: '', state: 'done' },
    { id: 'b1', title: 'Beleg suchen', text: '', state: 'open', parent: 'b' },
    { id: 'c', title: '', text: 'Kunden anrufen\nNummer im CRM', state: 'doing' },
  ];
  const ch = Nd.chaptersOf(tasks);

  it('jede Aufgabe bekommt ihren Haken vor dem Titel – ☐ offen, ☑︎ erledigt', () => {
    const b = Nd.notesBody('Woche', Nd.taskChapters<T>(ch, done), TX);
    const heads = b.xml.filter((p) => /Heading[234]/.test(style(p) ?? '')).map(text);
    expect(heads).toEqual([`${Nd.CHECK_OPEN} Angebot schreiben`, `${Nd.CHECK_DONE} Rechnung prüfen`, `${Nd.CHECK_OPEN} Beleg suchen`, `${Nd.CHECK_OPEN} Kunden anrufen`]);
  });

  it('erste Zeile als Titel (ohne eigenen Titel) trägt den Haken genau einmal', () => {
    const b = Nd.notesBody('Woche', Nd.taskChapters<T>(ch, done), TX);
    expect(b.xml.map(text).filter((t) => t.includes('Kunden anrufen'))).toEqual([`${Nd.CHECK_OPEN} Kunden anrufen`]);
  });

  it('nur offene: erledigte Aufgabe fällt samt Unter-Aufgaben weg', () => {
    const open = Nd.taskChapters<T>(ch, done, true);
    expect(open.map((c) => ('note' in c ? (c.note as T).id : c.section))).toEqual(['a', 'c']);
  });

  it('Kanban: Spalte, die durch „nur offene“ leer wird, fehlt ganz', () => {
    const by = (id: string) => tasks.find((t) => t.id === id);
    const board = Nd.boardChapters([{ name: 'Offen', ids: ['a'] }, { name: 'Erledigt', ids: ['b'] }, { name: 'In Arbeit', ids: ['c'] }], by);
    const open = Nd.taskChapters<T>(board, done, true);
    expect(open.map((c) => ('note' in c ? (c.note as T).id : c.section))).toEqual(['Offen', 'a', 'In Arbeit', 'c']);
    const all = Nd.taskChapters<T>(board, done);
    expect(all.filter((c) => 'section' in c).length).toBe(3);
  });

  it('Notizblock ohne Haken bleibt unverändert (done fehlt)', () => {
    const b = Nd.notesBody('Recherche', ch.map((c) => ({ note: c.note, depth: c.depth })), TX);
    expect(b.xml.map(text).some((t) => t.startsWith(Nd.CHECK_OPEN) || t.startsWith(Nd.CHECK_DONE))).toBe(false);
  });

  it('Haken ☑︎ steht mit U+FE0E (Text-, nicht Emoji-Darstellung)', () => {
    expect(Nd.CHECK_DONE).toBe('☑︎');
  });

  it('activeIdsIn: Kanban nur aktive Spalten, Liste wie idsIn', () => {
    const k = { id: 'k', kind: 'kanban', name: 'B', ids: [], cols: [{ id: 'c1', name: 'x', ids: [] }], archivedCols: [{ id: 'c2', name: 'y', ids: ['z'] }] } as any;
    expect(No.idsIn(k)).toEqual(['z']);
    expect(No.activeIdsIn(k)).toEqual([]);
    const t = { id: 't', kind: 'todo', name: 'T', ids: ['1', '2'] } as any;
    expect(No.activeIdsIn(t)).toEqual(['1', '2']);
  });

  it('Texte de/en vorhanden', () => {
    for (const T of [NT_TEXT, (EN as any).NT_TEXT]) {
      expect(typeof T.fromSheetOpen).toBe('string');
      expect(T.fromSheetOpenCreated('X')).toContain('X');
      expect(T.fromTasksHint).toContain('☐');
    }
  });
});

/** V289 (F-273, Vorschlag Claude): offene Punkte ☐ einer Notiz als Aufgaben */
describe('V289 Punkte als Aufgaben', () => {
  const ws = {
    notes: [
      { id: 'n', title: 'Recherche Förderung', text: '- [ ] BAFA **anrufen**\n- [x] KfW lesen\n- [ ] Angebot mit [[Alt|q]] vergleichen\n- [ ] bafa anrufen\n- [ ]   \nText', at: 1 },
      { id: 'q', title: 'Angebot Müller', text: '', at: 1 },
      { id: 't1', title: 'BAFA anrufen', text: '', at: 1 },
    ],
    noteViews: [
      { id: 'z', kind: 'todo', name: 'Zuhause', ids: [] },
      { id: 'w', kind: 'todo', name: 'Woche', ids: ['t1', 'n'] },
      { id: 'b', kind: 'block', name: 'Notizblock', ids: ['n'] },
      { id: 'k', kind: 'kanban', name: 'Board', ids: [], cols: [{ id: 'c', name: 'Offen', ids: [] }] },
    ],
  } as any;
  const title = (id: string) => ws.notes.find((n: any) => n.id === id)?.title;

  it('nur offene Punkte, ohne Formatierung, Verweis mit aktuellem Titel, ohne leere und doppelte', () => {
    expect(NT.openPoints(ws.notes[0].text, title)).toEqual(['BAFA anrufen', 'Angebot mit Angebot Müller vergleichen']);
  });
  it('Ziele: nur Aufgaben-Sheets, das Sheet mit der Notiz zuerst, Suche grenzt ein', () => {
    expect(NT.taskTargets(ws, 'n').map((v) => v.id)).toEqual(['w', 'k', 'z']);
    expect(NT.taskTargets(ws, 'n', 'zu').map((v) => v.id)).toEqual(['z']);
  });
  it('schon vorhandene Aufgabe (gleicher Titel) wird übersprungen', () => {
    const v = ws.noteViews[1];
    expect(NT.splitPoints(ws, v, ['BAFA anrufen', 'Neu'])).toEqual({ add: ['Neu'], skip: ['BAFA anrufen'], skipIds: ['t1'] });
  });
  it('addTask mit bodyMd: Verweis bleibt ein Verweis (nicht maskiert), ohne bodyMd maskiert wie bisher', () => {
    const md = Sh.addTask(ws, 'z', 'X', { id: 'x1', body: 'Aus der Notiz [[Recherche|n]]', bodyMd: true })!.ws;
    expect(md.notes!.find((n: any) => n.id === 'x1')!.text).toContain('[[Recherche|n]]');
    const plain = Sh.addTask(ws, 'z', 'Y', { id: 'y1', body: '[[a|b]]' })!.ws;
    expect(plain.notes!.find((n: any) => n.id === 'y1')!.text).toContain('\\[\\[');
  });
  it('Text der Aufgabe verweist zurück auf die Notiz', () => {
    expect(NT.pointBody('Aus der Notiz', 'Recherche | Förderung', 'n')).toBe('Aus der Notiz [[Recherche Förderung|n]]');
  });
  it('Anbindung: Knopf in den Details der Notiz, Texte de/en', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '');
    expect(String(fs.readFileSync(root + '/src/components/NoteTab.tsx', 'utf8'))).toContain('det(<NoteTaskOut');
    expect(String(fs.readFileSync(root + '/src/components/NoteTaskOut.tsx', 'utf8'))).toContain('bodyMd: true');
    for (const T of [NOTE_DOCS_TEXT, (EN as any).NOTE_DOCS_TEXT]) {
      expect(T.ptAdd(2)).toMatch(/2/);
      expect(T.ptDone(1, 'X', 1)).toContain('X');
    }
  });
});
