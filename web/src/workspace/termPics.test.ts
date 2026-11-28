import { describe, it, expect } from 'vitest';
import { glossary, termKey } from './glossary';
import { PIC_ORDER, PIC_PARTS, picAlt, picFor, picLegend, picNumber, showMeSelector } from './termPics';
import { TERM_EXAMPLE } from './terms';
import { tourSteps } from './tour';

describe('F-157 (V175): Schema-Bilder und Beispiele zu Begriffen', () => {
  it('B2: Kernbegriffe haben ein Bild, das erklärte Teil ist hervorgehoben', () => {
    for (const t of ['Desk', 'Slot', 'Stack', 'Portal', 'Tab', 'Source', 'Pad', 'Sheet', 'Dock', 'Cockpit', 'Library', 'View', 'Adjust (Größe ändern)', 'Notizen-Modus', 'Projekt-Modus', 'Desk-Modus']) {
      const p = picFor(t);
      expect(p).not.toBeNull();
      expect(PIC_PARTS[p!.kind]).toContain(p!.hi);
      expect(picLegend(p!).filter((l) => l.hi).length).toBe(1);
    }
    expect(picFor('Kartenvorlage')).toBeNull();
  });
  it('B6: Legende mit Namen aus TERMS, Nummern ab 1; Alternativtext nennt alles und das Hervorgehobene', () => {
    const l = picLegend(picFor('Stack')!);
    expect(l.map((x) => x.name)).toEqual(['Desk', 'Slot', 'Stack', 'Portal', 'Tab', 'Source']);
    expect(l.map((x) => x.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(picLegend(picFor('Adjust')!).at(-1)!.name).toBe('Adjust');
    const a = picAlt(picFor('Stack')!);
    expect(a).toContain('Aufbau eines Desks');
    expect(a).toContain('Hervorgehoben: Stack');
  });
  it('B7: Abbildungsnummern in fester Reihenfolge', () => {
    expect(picNumber('chain')).toBe(1);
    expect(PIC_ORDER.map(picNumber)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('B4: jedes Beispiel gehört zu einem Begriff im Glossar und steht dort am Eintrag', () => {
    const g = glossary();
    const keys = new Set(g.map((e) => termKey(e.term)));
    for (const k of Object.keys(TERM_EXAMPLE)) expect(keys.has(k)).toBe(true);
    expect(g.find((e) => termKey(e.term) === 'stack')?.example).toContain('Stack');
  });
  it('B5: „Zeig es mir“ kennt das Ziel auf dem Desk', () => {
    expect(showMeSelector('Stack')).toBe('main .stack');
    expect(showMeSelector('Kartenvorlage')).toBeNull();
  });
  it('B3: Tour-Schritte zeigen das Bild; der Stack-Schritt bleibt ohne Stack, mittig mit Bild', () => {
    const all = tourSteps(() => true);
    expect(all.filter((s) => s.pic).map((s) => s.id)).toEqual(['desk', 'portal', 'stack', 'view']);
    const none = tourSteps((sel) => !sel.includes('.stack'));
    const st = none.find((s) => s.id === 'stack');
    expect(st?.target).toBeUndefined();
    expect(st?.pic).toBe('Stack');
    expect(tourSteps(() => false).some((s) => s.id === 'portal')).toBe(false);
  });
});
