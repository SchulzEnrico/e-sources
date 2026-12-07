import { describe, expect, it } from 'vitest';
import * as ND from './noteDoc';
import { noteBody } from './noteDocx';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

// V332 (Enrico 11:52 „Mir fehlt in den Listen der Notizen eine Abstufbarkeit (Unterlisten 1.1 usw)“):
// Listenpunkte und Aufgaben haben Ebenen (0–5), nummerierte Listen zählen als Gliederung 1. / 1.1 / 1.1.1.

const md = ['# Schulungsinhalte', '1. Relationship Marketing', '    1. Ziele', '    2. Kundenbindung', '        1. Treue', '2. Grundlagen des CRM', '    - Punkt', '        1. unter Punkt'].join('\n');

describe('V332 Ebenen lesen und schreiben', () => {
  it('Einrückung vorn wird Ebene (4 Leerzeichen, Tab oder 2 Leerzeichen)', () => {
    const b = ND.parseDoc(md);
    expect(b.map((x) => x.ind ?? 0)).toEqual([0, 0, 1, 1, 2, 0, 1, 2]);
    expect(ND.parseLine('\t- a').ind).toBe(1);
    expect(ND.parseLine('  - a').ind).toBe(1);
    expect(ND.parseLine('    - [x] erledigt')).toEqual({ k: 'task', text: 'erledigt', done: true, ind: 1 });
    expect(ND.parseLine(' '.repeat(40) + '- tief').ind).toBe(ND.IND_MAX);
    expect(ND.parseLine('- oben').ind).toBeUndefined();
  });
  it('hin und zurück ohne Verlust; je Ebene neu gezählt', () => {
    expect(ND.serializeDoc(ND.parseDoc(md))).toBe(md);
    const b: ND.Block[] = [
      { k: 'ol', text: 'a' },
      { k: 'ol', text: 'b', ind: 1 },
      { k: 'ol', text: 'c', ind: 1 },
      { k: 'ol', text: 'd' },
    ];
    expect(ND.serializeDoc(b)).toBe('1. a\n    1. b\n    2. c\n2. d');
  });
  it('Text-Absätze bekommen nie eine Ebene', () => {
    expect(ND.parseLine('    eingerückter Text')).toEqual({ k: 'p', text: '    eingerückter Text' });
  });
});

describe('V332 Nummern als Gliederung', () => {
  it('1. / 1.1 / 1.2 / 1.2.1 / 2.; unter einem Punkt • zählt neu', () => {
    expect(ND.listNums(ND.parseDoc(md)).map((x) => x?.label)).toEqual([undefined, '1', '1.1', '1.2', '1.2.1', '2', undefined, '1']);
  });
  it('andere Zeile beendet die Zählung', () => {
    const b = ND.parseDoc('1. a\nText\n1. b');
    expect(ND.listNums(b).map((x) => x?.label)).toEqual(['1', undefined, '1']);
  });
});

describe('V332 Ein- und Ausrücken', () => {
  const base = (): ND.Block[] => [
    { k: 'li', text: 'a' },
    { k: 'li', text: 'b' },
    { k: 'li', text: 'b1', ind: 1 },
    { k: 'li', text: 'c' },
  ];
  it('erster Punkt bleibt oben; tiefer nur eine Ebene unter den Punkt darüber', () => {
    expect(ND.shiftList(base(), 0, 0, 1)).toBeNull();
    expect(ND.shiftList(base(), 2, 2, 1)).toBeNull();
    const r = ND.shiftList(base(), 1, 1, 1)!;
    expect(r.map((x) => x.ind ?? 0)).toEqual([0, 1, 2, 0]); // Unterpunkt wandert mit
  });
  it('Ausrücken nimmt Unterpunkte mit; oben geht nichts mehr', () => {
    const r = ND.shiftList(ND.shiftList(base(), 1, 1, 1)!, 1, 1, -1)!;
    expect(r.map((x) => x.ind ?? 0)).toEqual([0, 0, 1, 0]);
    expect(r[1].ind).toBeUndefined();
    expect(ND.shiftList(base(), 3, 3, -1)).toBeNull();
  });
  it('Markierung über mehrere Punkte; Text-Zeilen bleiben unberührt', () => {
    const b: ND.Block[] = [{ k: 'ol', text: 'a' }, { k: 'ol', text: 'b' }, { k: 'ol', text: 'c' }, { k: 'p', text: 'x' }];
    expect(ND.shiftList(b, 1, 3, 1)!.map((x) => x.ind ?? 0)).toEqual([0, 1, 1, 0]);
    expect(ND.shiftList([{ k: 'p', text: 'x' }], 0, 0, 1)).toBeNull();
    expect(b[1].ind).toBeUndefined(); // Eingabe bleibt unverändert
  });
});

describe('V332 Word-Export', () => {
  it('Ebenen eingerückt, Nummern wie im Editor', () => {
    const xml = noteBody({ title: 'T', text: '1. a\n    1. b\n    - c' } as never, { sources: 'Quellen', image: (t: string) => t } as never).xml.join('');
    expect(xml).toContain('>1.1\t<');
    expect(xml).toContain('w:left="720"');
    expect(xml).toContain('◦');
  });
});

describe('V332 Prüfliste und Fassung', () => {
  it('Punkte 215 Unterlisten, 216 Abgleich', () => {
    expect(Pl.PRUEFLISTE.slice(214, 216).map((p) => p.nr)).toEqual([215, 216]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(216);
  });
  it('APP_VERSION ab V332', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(332));
});

// V332 (Datenverlust 07.12., 4. Mal): Was es nur auf diesem Gerät gibt, geht beim Abgleich nie still verloren.
import { onlyHere } from './gist';
describe('V332 Abgleich – nur hier vorhanden', () => {
  const ws = (notes: string[], views: string[] = []) => ({ notes: notes.map((id) => ({ id, title: id === 'n3' ? '' : `T ${id}`, text: '# Kundenbindung\nmehr' })), noteViews: views.map((id) => ({ id, name: `Sheet ${id}` })) }) as never;
  it('zählt Notizen und Sheets, die dort fehlen – schon eine einzige', () => {
    expect(onlyHere(ws(['n1', 'n2']), ws(['n1', 'n2']))).toEqual({ notes: 0, sheets: 0, names: [] });
    const o = onlyHere(ws(['n1', 'n2', 'n3'], ['kam']), ws(['n1'], []));
    expect(o.notes).toBe(2);
    expect(o.sheets).toBe(1);
    expect(o.names).toEqual(['Sheet kam', 'T n2', 'Kundenbindung']);
  });
  it('was nur dort steht, zählt nicht (dort Neues darf kommen)', () => {
    expect(onlyHere(ws(['n1']), ws(['n1', 'n9'], ['x']))).toEqual({ notes: 0, sheets: 0, names: [] });
  });
});
