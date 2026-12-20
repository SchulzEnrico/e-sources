import { describe, expect, it } from 'vitest';
import { cleanWirks, mergeStr, strOfWirks, wirkText, wirksFromStr } from './model/meds';
import { approxText } from './model/nutriTable';
import { searchPool, singulars } from './model/pool';
import onceSrc from './ui/MedOnce.tsx?raw';
import medsSrc from './ui/Meds.tsx?raw';

describe('A421 Stärke nur noch bei den Wirkstoffen', () => {
  it('leitet die Stärke aus den Wirkstoffen ab', () => {
    expect(strOfWirks([{ name: 'Paracetamol', menge: '500', unit: 'mg' }, { name: 'Coffein', menge: '50', unit: 'mg' }])).toBe('500 mg + 50 mg');
    expect(strOfWirks([{ name: 'Ethanol', menge: '40', unit: '%' }])).toBe('40 %');
    expect(strOfWirks([{ name: 'Arnica' }])).toBe('');
  });
  it('behält eine Stärke ohne Wirkstoffnamen (sonst blieb „Änderungen übernehmen“ aus)', () => {
    expect(cleanWirks([{ name: '', menge: '400', unit: 'mg' }])).toEqual([{ name: '', menge: '400', unit: 'mg' }]);
    expect(cleanWirks([{ name: '' }])).toBeUndefined();
    expect(wirkText([{ name: '', menge: '400', unit: 'mg' }])).toBe('400 mg');
  });
  it('liest alte Stärken nur, wenn sie eindeutig sind', () => {
    expect(wirksFromStr('7,5 mg')).toEqual([{ name: '', menge: '7,5', unit: 'mg' }]);
    expect(wirksFromStr('500 mg + 50 mg')).toHaveLength(2);
    expect(wirksFromStr('5 mg/ml')).toEqual([{ name: '', menge: '5', unit: 'mg/ml' }]);
    expect(wirksFromStr('1000 I.E.')[0]?.unit).toBe('I.E.');
    expect(wirksFromStr('500 mg Tabletten')).toEqual([]);
    expect(wirksFromStr('stark')).toEqual([]);
  });
  it('legt die alte Stärke in die erste Zeile ohne Stärke', () => {
    expect(mergeStr([{ name: 'Ibuprofen' }], '400 mg')).toEqual([{ name: 'Ibuprofen', menge: '400', unit: 'mg' }]);
    expect(mergeStr([], '400 mg')).toEqual([{ name: '', menge: '400', unit: 'mg' }]);
    const has = [{ name: 'A', menge: '1', unit: 'mg' }]; expect(mergeStr(has, '400 mg')).toBe(has);
    const l = [{ name: 'A' }]; expect(mergeStr(l, 'irgendwas')).toBe(l);
  });
  it('zeigt das Feld „Stärke“ oben nur noch für nicht lesbare alte Angaben', () => {
    // auch „Eigene Kachel anlegen“ und der Stift haben jetzt Wirkstoffzeilen statt des Felds
    expect(onceSrc).not.toContain('Stärke (wenn du magst)');
    expect(onceSrc.split('<WirkList potenz=').length - 1).toBe(3);
    expect(onceSrc).toContain('{loose && <label');
    expect(medsSrc).not.toContain('Stärke (freiwillig)');
    expect(medsSrc).toContain('{loose && <label');
  });
});

describe('A421 Potenzen bei Homöopathie', () => {
  it('schreibt den Buchstaben vor die Zahl', () => {
    expect(strOfWirks([{ name: 'Arnica', menge: '12', unit: 'D' }])).toBe('D12');
    expect(wirkText([{ name: 'Belladonna', menge: '30', unit: 'C' }])).toBe('Belladonna C30');
    expect(strOfWirks([{ name: 'Calendula', unit: 'Ø' }])).toBe('Urtinktur');
  });
  it('Urtinktur braucht keine Zahl', () => {
    expect(cleanWirks([{ name: 'Calendula', unit: 'Ø' }])).toEqual([{ name: 'Calendula', unit: 'Ø' }]);
  });
  it('liest alte Angaben wie „D12“, „LM 06“, „Ø“', () => {
    expect(wirksFromStr('D12')).toEqual([{ name: '', menge: '12', unit: 'D' }]);
    expect(wirksFromStr('LM 06')).toEqual([{ name: '', menge: '6', unit: 'LM' }]);
    expect(wirksFromStr('c 200')).toEqual([{ name: '', menge: '200', unit: 'C' }]);
    expect(wirksFromStr('Ø')).toEqual([{ name: '', unit: 'Ø' }]);
  });
});

describe('A421 Suche und „≈“', () => {
  const items = ['Salzstangen', 'Salzkartoffeln', 'Speisesalz/Siedesalz/Tafelsalz', 'Weizen Mehl, Type 1050', 'Weizen Mehl, Type 405', 'Rotwein', 'Wein'].map((name) => ({ name, group: 'x' }));
  it('findet die Art vor Wörtern, die nur damit beginnen', () => {
    expect(searchPool(items, 'Salz')[0]!.name).toBe('Speisesalz/Siedesalz/Tafelsalz');
    expect(searchPool(items, 'Wein')[0]!.name).toBe('Wein');
  });
  it('„Milch 3,5 %“ vor „Buttermilch“, Einzahl mitsuchen', () => {
    const m = ['Buttermilch', 'Hafermilch', 'Milch 3,5 %'].map((name) => ({ name, group: 'x' }));
    expect(searchPool(m, 'Milch')[0]!.name).toBe('Milch 3,5 %');
    expect(singulars('Eier')).toContain('Ei'); expect(singulars('Zwiebeln')).toContain('Zwiebel'); expect(singulars('Eier')[0]).toBe('Eier');
  });
  it('sortiert Zahlen als Zahlen', () => {
    expect(searchPool(items, 'Weizenmehl').map((i) => i.name)).toEqual(['Weizen Mehl, Type 405', 'Weizen Mehl, Type 1050']);
  });
  it('setzt „≈“ nicht vor „< 0,5 g“ und „0 g“', () => {
    expect(approxText('≈ ', '< 0,5 g')).toBe('< 0,5 g'); expect(approxText('≈ ', '0 g')).toBe('0 g'); expect(approxText('≈ ', '16 g')).toBe('≈ 16 g'); expect(approxText('', '16 g')).toBe('16 g');
  });
});

import * as Mi from './model/mind';
import { POOL } from './model/pool';
import mergeSrc from './model/merge.ts?raw';
describe('A421 Fragebögen (Doc A420b)', () => {
  it('Wortlaut und Stufen wie in den Quellen', () => {
    expect(Mi.formOf('phq9').items).toHaveLength(9); expect(Mi.formOf('gad7').items).toHaveLength(7); expect(Mi.formOf('who5').items).toHaveLength(5);
    expect(Mi.formOf('kurz').items.map((i) => i.q)).toEqual([...Mi.PHQ9_Q.slice(0, 2), ...Mi.GAD7_Q.slice(0, 2)]);
    expect(Mi.formOf('kurz').items[2]!.scale.a[0]![0]).toBe('Nie'); expect(Mi.formOf('kurz').items[0]!.scale.a[0]![0]).toBe('Überhaupt nicht');
    for (const f of Mi.FORMS) expect(f.src.length).toBeGreaterThan(0);
  });
  it('wertet aus wie in den Quellen', () => {
    expect(Mi.resultOf('phq9', [1, 1, 1, 1, 0, 0, 0, 0, 0])!.quote).toBe(Mi.PHQ9_QUOTE.low);
    expect(Mi.resultOf('phq9', [3, 3, 3, 3, 0, 0, 0, 0, 0])!.band).toBe('10 bis 14');
    expect(Mi.resultOf('phq9', [1, 1, 1])).toBeNull();
    const k = Mi.resultOf('kurz', [2, 1, 0, 1])!; expect(k.next).toEqual(['phq9']); expect(k.parts!.map((x) => x.sum)).toEqual([3, 1]);
    expect(Mi.resultOf('who5', [2, 2, 2, 2, 2])!.next).toEqual(['phq9']); expect(Mi.resultOf('who5', [3, 3, 3, 3, 3])!.percent).toBe(60);
  });
  it('Frage 9 löst die Hilfe aus', () => {
    expect(Mi.q9Alarm('phq9', [0, 0, 0, 0, 0, 0, 0, 0, 1])).toBe(true); expect(Mi.q9Alarm('phq9', [3, 3, 3, 3, 3, 3, 3, 3, 0])).toBe(false); expect(Mi.q9Alarm('gad7', [0, 0, 0, 0, 0, 0, 0, 0, 1])).toBe(false);
  });
  it('speichert nur mit Einwilligung, Zurücknehmen wirkt überall', () => {
    const p0 = { id: 'x' } as { mind?: Mi.MindArea };
    expect(Mi.putMindTest(p0, { id: 't', kind: 'who5', day: '2026-12-20', a: [3, 3, 3, 3, 3] }).mind).toBeUndefined();
    const p1 = Mi.putMindTest(Mi.agreeMind(p0), { id: 't', kind: 'who5', day: '2026-12-20', a: [3, 3, 3, 3, 3], created: 1 });
    expect(Mi.testsOfMind(p1)).toHaveLength(1);
    const w = Mi.wipeMind(p1); expect(Mi.mergeMind(p1.mind!, w.mind!).tests).toBeUndefined();
    expect(mergeSrc).toContain("key === 's/mind'");
  });
  it('Gelöschtes bleibt beim Abgleich gelöscht', () => {
    const a = Mi.putMindTest(Mi.agreeMind({} as { mind?: Mi.MindArea }), { id: 't', kind: 'gad7', day: '2026-12-20', a: [1, 1, 1, 1, 1, 1, 1], created: 5 });
    const b = Mi.dropMindTest(a, 't'); expect(Mi.testsOfMind({ mind: Mi.mergeMind(b.mind!, a.mind!) })).toHaveLength(0);
  });
  it('Anstoß: alle Wörter sind Befinden-Kacheln, ab 7 von 14 Tagen, höchstens alle 14 Tage, ab Werk aus', () => {
    const mood = new Set(POOL.filter((x) => x.cat === 'befinden').map((x) => x.name));
    for (const w of Mi.NUDGE_WORDS) expect(mood.has(w)).toBe(true);
    const entries = Array.from({ length: 8 }, (_, i) => ({ day: `2026-12-${String(13 + i).padStart(2, '0')}`, cat: 'befinden', name: 'niedergeschlagen' }));
    const p = { entries, ...Mi.agreeMind({} as { mind?: Mi.MindArea }) };
    expect(Mi.nudgeOf(p, '2026-12-20')).toBeNull();
    const on = { ...p, ...Mi.setNudge(p, true) }; const n = Mi.nudgeOf(on, '2026-12-20')!; expect(n.days).toBe(8);
    expect(Mi.nudgeText(n)).toBe('Du hast an 8 der letzten 14 Tage „niedergeschlagen“ eingetragen. Magst du den WHO-5 ausfüllen?');
    expect(Mi.nudgeOf({ ...on, ...Mi.markAsked(on, '2026-12-15') }, '2026-12-20')).toBeNull();
    expect(Mi.nudgeOf({ ...on, entries: entries.slice(0, 6) }, '2026-12-20')).toBeNull();
  });
  it('nie in den Ordner', async () => {
    const src = (await import('./model/folderData.ts?raw')).default; expect(src).toContain('mind: _mi');
  });
});
