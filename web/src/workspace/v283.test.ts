import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as ND from './noteDoc';
import * as R from './noteRefs';
import type { Workspace } from './types';

/** V283 (F-268, Doc V282 „Notizen verknüpfen“ Option B, V1–V7): Verweise [[Titel|Kennung]] zwischen Notizen. */
function sample(): Workspace {
  let ws = W.defaultWorkspace();
  const mk = (id: string, title: string, text = '', changed = 1) => {
    const r = No.createNote(ws, { title }, { id, now: changed });
    ws = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === id ? { ...n, text, changed } : n)) };
  };
  mk('a', 'Marktanalyse', 'Siehe [[Wettbewerb|b]] und [[Angebot.pdf|d:doc1]].', 5);
  mk('b', 'Wettbewerb', '', 3);
  mk('c', 'Zusammenfassung', 'Grundlage: [[Alter Titel|b]]', 9);
  mk('e', 'Marketing', '', 2);
  ws = { ...ws, docs: [{ id: 'doc1', name: 'Angebot.pdf', kind: 'pdf', at: '2026-12-01T10:00:00Z' } as never] };
  return ws;
}

describe('V283 Verweise im Text (Option B)', () => {
  it('liest und schreibt [[Titel|Kennung]] als eigenen Baustein – Rohtext bleibt gleich', () => {
    const md = 'Vor [[Wettbewerb|b]] nach';
    const sp = ND.parseInline(md);
    expect(sp).toEqual([{ t: 'text', text: 'Vor ' }, { t: 'ref', text: 'Wettbewerb', id: 'b' }, { t: 'text', text: ' nach' }]);
    expect(ND.inlineMd(sp)).toBe(md);
    expect(ND.plainOf(sp)).toBe('Vor Wettbewerb nach');
  });
  it('getippte Klammern werden nie zum Verweis (geschützt)', () => {
    expect(ND.escInline('[[x|y]]')).toBe('\\[\\[x|y\\]\\]');
    expect(ND.parseInline(ND.escInline('[[x|y]]')).some((s) => s.t === 'ref')).toBe(false);
  });
  it('Titel ohne Zeichen, die den Verweis brechen', () => {
    expect(ND.refMd('A|B [C]', 'x')).toBe('[[A B C|x]]');
    expect(ND.refIds('[[a|1]] [[b|2]] [[a|1]]')).toEqual(['1', '2']);
  });
  it('Titel aus der ersten Zeile und Suche nutzen den Titel, nicht die Kennung', () => {
    expect(No.titleOf({ title: '', text: '[[Wettbewerb|b]] prüfen' })).toBe('Wettbewerb prüfen');
    expect(No.plainText('Siehe [[Wettbewerb|b]]')).toBe('Siehe Wettbewerb');
  });
});

describe('V283 Ziele, Rückverweise, Auswahl', () => {
  it('V3/V7: Verweis zeigt den aktuellen Titel; gelöscht = gone mit gespeichertem Titel', () => {
    const ws = sample();
    expect(R.refLook(ws, 'b', 'Alter Titel')).toEqual({ kind: 'note', title: 'Wettbewerb', gone: false });
    expect(R.refLook(ws, 'weg', 'Alt')).toEqual({ kind: 'note', title: 'Alt', gone: true });
    expect(R.refLook(ws, 'd:doc1', 'x')).toEqual({ kind: 'doc', title: 'Angebot.pdf', gone: false });
  });
  it('V4: „Erwähnt in“ aus allen Texten, zuletzt geänderte zuerst, ohne die Notiz selbst', () => {
    const ws = sample();
    expect(R.mentionsOf(ws, 'b').map((n) => n.id)).toEqual(['c', 'a']);
    expect(R.mentionsOf(ws, 'a')).toEqual([]);
  });
  it('V2/V6: Auswahl – Notizen und Dokumente getrennt, Anfang zuerst, ohne sich selbst', () => {
    const ws = sample();
    const all = R.refChoices(ws, '', 'a');
    expect(all.notes.map((x) => x.id)).toEqual(['c', 'b', 'e']);
    expect(all.docs.map((x) => x.id)).toEqual(['d:doc1']);
    const m = R.refChoices(ws, 'mar', 'c');
    expect(m.notes.map((x) => x.title)).toEqual(['Marktanalyse', 'Marketing']);
    expect(m.exact).toBe(false);
    expect(R.refChoices(ws, 'wettbewerb').exact).toBe(true);
  });
  it('V5: neue Notiz kommt ins gezeigte Sheet bzw. das der schreibenden Notiz', () => {
    let ws = sample();
    ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
    expect(R.sheetForNew(ws, 'a', 'td')).toBe('td');
    expect(R.sheetForNew(ws, 'a', 'fehlt')).toBeDefined();
  });
  it('Export: Verweise werden zum aktuellen Titel', () => {
    expect(R.refsAsTitles(sample(), 'Grundlage: [[Alter Titel|b]], [[X|weg]]')).toBe('Grundlage: Wettbewerb, X');
  });
});

describe('V283 Editor', () => {
  it('Chip ist per Tastatur erreichbar und öffnet mit Enter; Esc schließt nur die Auswahl', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const src = String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/components/NoteEditor.tsx', 'utf8'));
    expect(src).toMatch(/a\.tabIndex = 0/);
    expect(src).toMatch(/e\.key === 'Enter' \|\| e\.key === ' '\)\) \{\s*e\.preventDefault\(\);\s*return openRef\(chip\)/);
    expect(src).toMatch(/e\.key === 'Escape'\) \{\s*e\.preventDefault\(\);\s*e\.stopPropagation\(\);\s*setSay\(NOTE_TEXT\.refPickClosed\)/);
  });
  it('„[[“ vor der Schreibmarke öffnet die Auswahl', () => {
    const refQuery = R.refQuery;
    expect(refQuery('Text [[Mar')).toBe('Mar');
    expect(refQuery('Text [[')).toBe('');
    expect(refQuery('Text [[a]] b')).toBeNull();
    expect(refQuery('Text [')).toBeNull();
    // ein fertiger Verweis dazwischen trennt (Chip = \u0001)
    expect(refQuery('[[alt \u0001\u0001 weiter')).toBeNull();
  });
});
