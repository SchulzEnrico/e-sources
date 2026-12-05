import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Sh from './sheets';
import * as Rp from './repeat';
import * as Nd from './noteDocx';
import { readZip, zipText } from './zipRead';
import type { Note, Workspace } from './types';

const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

// Sa 05.12.2026, 12:00 UTC
const NOW = Date.UTC(2026, 11, 5, 12);

function sample(init: Partial<Note> = {}): Workspace {
  return No.createNote(W.defaultWorkspace(), { title: 'Wochenbericht', text: '- [x] Zahlen\n- [ ] Text', due: '2026-12-05', repeat: 'week', ...init }, { id: 'r', now: 1 }).ws;
}
const get = (ws: Workspace) => No.noteById(ws, 'r')!;

/** V287 (F-271): wiederkehrende Aufgaben */
describe('V287 nächster Termin', () => {
  it('täglich, wöchentlich, an Arbeitstagen', () => {
    expect(Rp.nextDue('2026-12-05', 'day', '2026-12-05')).toBe('2026-12-06');
    expect(Rp.nextDue('2026-12-05', 'week', '2026-12-05')).toBe('2026-12-12');
    // Fr 04.12. → Mo 07.12.
    expect(Rp.nextDue('2026-12-04', 'workday', '2026-12-04')).toBe('2026-12-07');
  });
  it('monatlich hält den Tag, in kürzeren Monaten der letzte', () => {
    expect(Rp.nextDue('2027-01-31', 'month', '2027-01-31')).toBe('2027-02-28');
    expect(Rp.nextDue('2027-02-28', 'month', '2027-02-28')).toBe('2027-03-28');
    expect(Rp.nextDue('2028-02-29', 'year', '2028-02-29')).toBe('2029-02-28');
  });
  it('überfällig erledigt: verpasste Termine werden übersprungen', () => {
    expect(Rp.nextDue('2026-11-20', 'week', '2026-12-05')).toBe('2026-12-11');
  });
  it('früh erledigt: genau ein Schritt ab „fällig“', () => {
    expect(Rp.nextDue('2026-12-20', 'week', '2026-12-05')).toBe('2026-12-27');
  });
});

describe('V287 Erledigen einer wiederkehrenden Aufgabe', () => {
  it('bleibt offen, „fällig“ rückt weiter, Punkte wieder offen, Spur zählt das Erledigen', () => {
    const n = get(No.setState(sample({ notBefore: '2026-12-03' }), 'r', 'done', { now: NOW }));
    expect(n.state).toBe('open');
    expect(n.due).toBe('2026-12-12');
    expect(n.notBefore).toBe('2026-12-10');
    expect(n.text).toBe('- [ ] Zahlen\n- [ ] Text');
    expect(n.trail.at(-1)).toMatchObject({ what: 'state', detail: 'done' });
  });
  it('einmalige Erinnerung rückt mit, eigene Wiederholung bleibt', () => {
    const at = '2026-12-04T09:00:00.000Z';
    expect(get(No.setState(sample({ remind: { at } }), 'r', 'done', { now: NOW })).remind?.at).toBe('2026-12-11T09:00:00.000Z');
    expect(get(No.setState(sample({ remind: { at, repeat: 'day' } }), 'r', 'done', { now: NOW })).remind).toEqual({ at, repeat: 'day' });
  });
  it('ohne „fällig“ oder ohne Wiederholung: normal erledigt', () => {
    expect(get(No.setState(sample({ due: undefined }), 'r', 'done', { now: NOW })).state).toBe('done');
    expect(get(No.setState(sample({ repeat: undefined }), 'r', 'done', { now: NOW })).state).toBe('done');
  });
  it('Regel „Abnahme nötig“: erst in Prüfung, beim Bestätigen wiederholt', () => {
    let ws = No.createView(sample(), 'todo', 'Mit Abnahme', { id: 'rv' }).ws;
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'rv' ? { ...v, ids: ['r'], review: true } : v)) };
    ws = No.setState(ws, 'r', 'done', { now: NOW });
    expect(get(ws).state).toBe('review');
    ws = No.confirmReview(ws, 'r', { now: NOW });
    expect(get(ws)).toMatchObject({ state: 'open', due: '2026-12-12' });
  });
  it('Kanban: in „Erledigt“ gezogen → zurück in die erste offene Spalte', () => {
    let ws = No.createView(sample(), 'kanban', 'Board', { id: 'kb' }).ws;
    const v0 = No.viewById(ws, 'kb')!;
    const open = Sh.firstCol(v0, 'open')!;
    const done = Sh.firstCol(v0, 'done')!;
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'kb' ? { ...v, cols: (v.cols ?? []).map((c) => (c.id === open.id ? { ...c, ids: ['r'] } : c)) } : v)) };
    const r = Sh.moveCard(ws, 'kb', 'r', done.id, undefined, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(get(r.ws)).toMatchObject({ state: 'open', due: '2026-12-12' });
    expect(Sh.colOf(No.viewById(r.ws, 'kb')!, 'r')?.id).toBe(open.id);
  });
  it('Entwurf: Wiederholung wählen und „erledigt“ speichern', () => {
    let ws = sample({ repeat: undefined });
    ws = No.setDraft(ws, 'r', { repeat: 'month', state: 'done' });
    ws = No.saveDraft(ws, 'r', { now: NOW });
    expect(get(ws)).toMatchObject({ state: 'open', repeat: 'month', due: '2027-01-05' });
  });
  it('Laden: gültige Wiederholung bleibt, unbekannte fällt weg', () => {
    const base = { id: 'x', title: 'T', text: '', state: 'open', trail: [], created: 1, changed: 1, due: '2026-12-05' };
    const out = No.parseNotes([{ ...base, repeat: 'week' }, { ...base, id: 'y', repeat: 'hourly' }], new Set());
    expect(out.find((n) => n.id === 'x')?.repeat).toBe('week');
    expect(out.find((n) => n.id === 'y')?.repeat).toBeUndefined();
  });
});

describe('V287 Regel: Schalter im Menü zeigen ihren Zustand nur mit dem echten Häkchen', () => {
  it('kein Häkchen-Symbol (check/tick) an einem Schalter-Eintrag', async () => {
    const files = ['components/Pad.tsx', 'components/SheetViews.tsx', 'components/KanbanSheet.tsx', 'components/NoteTab.tsx', 'App.tsx'];
    for (const f of files) {
      const src = await read(f);
      const bad = src.match(/<Item\s+icon="(?:check|tick)"[^>]*\bchecked=/g) ?? [];
      expect(`${f}: ${bad.length}`).toBe(`${f}: 0`);
    }
  });
});

/** V287 (F-272): Text-Dokument aus einer Notiz */
describe('V287 Notiz → Word-Dokument', () => {
  const TX: Nd.NoteDocxText = { sources: 'Quellen', image: (a) => `[Bild: ${a}]` };
  const n = {
    title: 'Wärmepumpen',
    text: '# Wärmepumpen\nGrundlage: **wichtig** und *kursiv*, siehe [Studie](https://example.org/s) und [[Alter Titel|n2]].\n## Kosten\n- Anschaffung\n1. erstens\n1. zweitens\n- [x] Angebot\n- [ ] Förderung\n> Zitat\n![Skizze](es-img:abc)',
    sources: [{ id: 's1', title: 'BAFA', url: 'https://www.bafa.de' }],
  };
  it('Titel nicht doppelt, Überschriften, Listen, Aufgaben, Zitat, Bild-Hinweis, Quellen', () => {
    const b = Nd.noteBody(n, TX, (id) => (id === 'n2' ? 'Neuer Titel' : undefined));
    const xml = b.xml.join('\n');
    expect(xml.match(/Heading1/g)?.length).toBe(1);
    expect(xml).toContain('<w:pStyle w:val="Heading2"/>');
    expect(xml).toContain('<w:b/></w:rPr><w:t xml:space="preserve">wichtig');
    expect(xml).toContain('<w:i/></w:rPr><w:t xml:space="preserve">kursiv');
    expect(xml).toContain('Neuer Titel');
    expect(xml).not.toContain('Alter Titel');
    expect(xml).toContain('1.\t');
    expect(xml).toContain('2.\t');
    expect(xml).toContain('☑︎\t');
    expect(xml).toContain('☐\t');
    expect(xml).toContain('<w:pStyle w:val="Quote"/>');
    expect(xml).toContain('[Bild: Skizze]');
    expect(xml).toContain('Quellen');
    expect(b.links).toEqual(['https://example.org/s', 'https://www.bafa.de']);
  });
  it('ohne Überschrift im Text: Titel als Überschrift 1', () => {
    const xml = Nd.noteBody({ title: 'Nur Titel', text: 'Text' }, TX).xml.join('');
    expect(xml.indexOf('Heading1')).toBeLessThan(xml.indexOf('Text</w:t>'));
  });
  it('gültiges Paket mit anklickbaren Links', async () => {
    const z = readZip(await Nd.noteDocx(n, TX));
    expect(await zipText(z, 'word/document.xml')).toContain('<w:hyperlink r:id="rIdL1">');
    expect(await zipText(z, 'word/_rels/document.xml.rels')).toContain('Target="https://example.org/s" TargetMode="External"');
    expect(await zipText(z, 'word/styles.xml')).toContain('<w:name w:val="heading 1"/>');
  });
  it('ohne eigenen Titel: die erste Zeile wird Überschrift 1 (nicht doppelt)', () => {
    const xml = Nd.noteBody({ title: '', text: '**Prüfnotiz**\nweiter' }, TX).xml;
    expect(xml[0]).toContain('Heading1');
    expect(xml[0]).toContain('Prüfnotiz');
    expect(xml.join('').match(/Prüfnotiz/g)?.length).toBe(1);
  });
  it('Zeichen im Text werden geschützt', () => {
    expect(Nd.noteBody({ title: 'A & B', text: '<x>' }, TX).xml.join('')).toContain('A &amp; B');
  });
});
