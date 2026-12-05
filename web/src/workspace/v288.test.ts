import { describe, expect, it } from 'vitest';
import * as Nd from './noteDocx';
import { readZip, zipText } from './zipRead';
import { NT_TEXT } from './terms';
import { EN } from './terms.en';

const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

const TX = { sources: 'Quellen', image: (a: string) => `[Bild: ${a}]`, untitled: 'Ohne Titel' };
const style = (p: string) => /<w:pStyle w:val="(\w+)"\/>/.exec(p)?.[1];
const text = (p: string) => [...p.matchAll(/<w:t xml:space="preserve">([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');

/** V288 (F-272): ein ganzes Sheet als ein Dokument – je Notiz ein Kapitel */
describe('V288 Sheet → Word-Dokument mit Kapiteln', () => {
  const notes = [
    { id: 'a', title: 'Wärmepumpen', text: '# Wärmepumpen\nEinleitung\n## Kosten\n- Anschaffung', sources: [{ id: 's1', title: 'BAFA', url: 'https://www.bafa.de' }] },
    { id: 'leer', title: '', text: '   ' },
    { id: 'b', title: '', text: 'Förderung im Überblick\nsiehe [[Alt|a]]', sources: [{ id: 's2', title: 'BAFA doppelt', url: 'https://www.BAFA.de' }, { id: 's3', title: 'KfW', url: 'https://www.kfw.de' }] },
    { id: 'c', title: 'Unterpunkt', text: '## Detail\nmehr', parent: 'a' },
  ];
  const ch = Nd.chaptersOf(notes);
  it('Reihenfolge: Unter-Notiz direkt hinter ihrer Eltern-Notiz, eine Stufe tiefer', () => {
    expect(ch.map((c) => `${c.note.id}:${c.depth}`)).toEqual(['a:0', 'c:1', 'leer:0', 'b:0']);
  });
  it('Eltern außerhalb des Sheets oder Kreis: Notiz bleibt oben, keine fehlt', () => {
    const r = Nd.chaptersOf([
      { id: 'x', title: 'x', text: '', parent: 'fremd' },
      { id: 'p', title: 'p', text: '', parent: 'q' },
      { id: 'q', title: 'q', text: '', parent: 'p' },
    ]);
    expect(r.map((c) => c.note.id).sort()).toEqual(['p', 'q', 'x']);
  });
  const b = Nd.notesBody('Recherche Heizung', ch, TX, (id) => (id === 'a' ? 'Wärmepumpen' : undefined));
  const paras = b.xml.map((p) => ({ s: style(p), t: text(p) }));
  it('Name des Sheets genau einmal als Überschrift 1, je Notiz ein Kapitel (Überschrift 2)', () => {
    expect(paras.filter((p) => p.s === 'Heading1')).toEqual([{ s: 'Heading1', t: 'Recherche Heizung' }]);
    expect(paras.filter((p) => p.s === 'Heading2').map((p) => p.t)).toEqual(['Wärmepumpen', 'Förderung im Überblick', 'Quellen']);
  });
  it('Überschriften im Text rücken eine Stufe tiefer, Unter-Notiz noch eine', () => {
    expect(paras.find((p) => p.t === 'Kosten')?.s).toBe('Heading3');
    expect(paras.find((p) => p.t === 'Unterpunkt')?.s).toBe('Heading3');
    expect(paras.find((p) => p.t === 'Detail')?.s).toBe('Heading4');
  });
  it('Titel nicht doppelt, leere Notiz fällt weg, Verweis mit aktuellem Titel', () => {
    expect(paras.filter((p) => p.t === 'Wärmepumpen').length).toBe(1);
    expect(paras.some((p) => p.t === 'Ohne Titel')).toBe(false);
    expect(paras.some((p) => p.t.includes('siehe Wärmepumpen'))).toBe(true);
  });
  it('Quellen aller Notizen einmal am Ende, gleiche Adresse nur einmal', () => {
    const q = paras.findIndex((p) => p.t === 'Quellen');
    expect(q).toBe(paras.length - 3);
    expect(paras.slice(q + 1).map((p) => p.t)).toEqual(['•\tBAFA – https://www.bafa.de', '•\tKfW – https://www.kfw.de']);
  });
  it('Notiz ohne Titel und ohne Überschrift-Zeile: erste Zeile ist das Kapitel; nur Bild → „Ohne Titel“', () => {
    const x = Nd.notesBody('S', [{ note: { title: '', text: '![Skizze](es-img:1)' }, depth: 0 }], TX).xml.map((p) => ({ s: style(p), t: text(p) }));
    expect(x[1]).toEqual({ s: 'Heading2', t: 'Ohne Titel' });
    expect(x[2].t).toBe('[Bild: Skizze]');
  });
  it('einzelne Notiz unverändert: Titel als Überschrift 1', () => {
    const one = Nd.noteBody({ title: 'Nur Titel', text: '## Teil' }, TX).xml.map((p) => style(p));
    expect(one).toEqual(['Heading1', 'Heading2']);
  });
  it('Kanban: je Spalte ein Kapitel, Karten eine Stufe tiefer, leere Spalten fehlen', () => {
    const by = (id: string) => notes.find((n) => n.id === id);
    const chs = Nd.boardChapters([{ name: 'Offen', ids: ['a', 'c'] }, { name: 'Leer', ids: [] }, { name: 'Erledigt', ids: ['b', 'weg'] }], by);
    expect(chs.map((c) => ('section' in c ? `§${c.section}` : `${(c.note as any).id}:${c.depth}`))).toEqual(['§Offen', 'a:1', 'c:2', '§Erledigt', 'b:1']);
    const p = Nd.notesBody('Board', chs, TX).xml.map((x) => ({ s: style(x), t: text(x) }));
    expect(p.filter((x) => x.s === 'Heading2').map((x) => x.t)).toEqual(['Offen', 'Erledigt', 'Quellen']);
    expect(p.find((x) => x.t === 'Wärmepumpen')?.s).toBe('Heading3');
    expect(p.find((x) => x.t === 'Unterpunkt')?.s).toBe('Heading4');
  });
  it('App: Kanban nimmt nur die aktiven Spalten', async () => {
    expect(await read('App.tsx')).toContain("view.kind === 'kanban'\n            ? boardChapters(view.cols ?? []");
  });
  it('Paket mit Formatvorlage „heading 4“', async () => {
    const z = readZip(await Nd.notesDocx('Recherche', ch, TX));
    expect(await zipText(z, 'word/styles.xml')).toContain('<w:name w:val="heading 4"/>');
    expect(await zipText(z, 'word/document.xml')).toContain('Recherche');
  });
});

describe('V288 Anbindung', () => {
  it('⋮ des Pads: „Sheet als Text-Dokument“ schickt die Anfrage mit dem Sheet', async () => {
    const pad = await read('components/Pad.tsx');
    expect(pad).toContain("detail: { kind: 'sheet', sheet: sheet.id }");
    expect(pad).toContain('NT_TEXT.fromSheet}');
    expect(pad).toContain('NT_TEXT.fromSheetEmpty');
  });
  it('App legt das Dokument aus dem Sheet an; Name fällt sonst auf „Neues Dokument“ (nicht „Neue Tabelle“) zurück', async () => {
    const app = await read('App.tsx');
    expect(app).toContain('newBlankDoc(r.kind, document.activeElement, r.attachTo, r.sheet)');
    expect(app).toContain('await notesDocx(');
    expect(app).toContain("kind === 'excel' ? NT_TEXT.sheetName : NT_TEXT.textName");
  });
  it('Regel „Fokus zurück zum Auslöser“: jedes Dokumentfenster gibt ihn beim Schließen zurück, auch in eine zugeklappte Leiste', async () => {
    const app = await read('App.tsx');
    expect(app).toContain('onClose={closeDocDialog}');
    expect(app).toMatch(/const closeDocDialog = \(\) => \{[\s\S]{0,400}focusShown\(back/);
    expect((app.match(/<DocDialog/g) ?? []).length).toBe((app.match(/onClose=\{closeDocDialog\}/g) ?? []).length);
  });
  it('Texte deutsch und englisch', () => {
    for (const t of [NT_TEXT, (EN as any).NT_TEXT]) {
      expect(typeof t.fromSheet).toBe('string');
      expect(typeof t.fromSheetHint).toBe('string');
      expect(t.fromSheetCreated('X')).toContain('X');
      expect(typeof t.fromSheetEmpty).toBe('string');
    }
  });
  it('Zeichen ↻ wird nicht vorgelesen – nur das Wort (Pad, Zeichen, Alle Aufgaben)', async () => {
    for (const f of ['components/Pad.tsx', 'components/SheetViews.tsx', 'components/TaskDesk.tsx']) {
      const s = await read(f);
      expect(s).toContain('<span aria-hidden="true">↻</span>');
      expect(s.replace(/<span aria-hidden="true">↻<\/span>/g, '')).not.toContain('↻');
    }
  });
});
