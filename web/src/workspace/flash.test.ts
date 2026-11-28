import { describe, expect, it } from 'vitest';
import { ANCHOR_MAX_H, anchorFits } from './flash';

const r = (top: number, height: number, width = 80) => ({ top, bottom: top + height, height, width });

describe('V163 F-214 Meldungen am Ort – Bedienelement als Ort', () => {
  it('nimmt einen sichtbaren Knopf', () => {
    expect(anchorFits(r(20, 28), 'BUTTON', 900)).toBe(true);
  });
  it('nicht den Seiten-Rahmen eines Portals und nicht die ganze Seite', () => {
    expect(anchorFits(r(20, 28), 'iframe', 900)).toBe(false);
    expect(anchorFits(r(0, 28), 'BODY', 900)).toBe(false);
  });
  it('keine großen Flächen – die Meldung stünde weit weg', () => {
    expect(anchorFits(r(20, ANCHOR_MAX_H), 'DIV', 900)).toBe(false);
    expect(anchorFits(r(20, ANCHOR_MAX_H - 1), 'DIV', 900)).toBe(true);
  });
  it('nichts Unsichtbares oder außerhalb des Fensters', () => {
    expect(anchorFits(r(20, 0), 'BUTTON', 900)).toBe(false);
    expect(anchorFits(r(20, 28, 0), 'BUTTON', 900)).toBe(false);
    expect(anchorFits(r(-40, 28), 'BUTTON', 900)).toBe(false);
    expect(anchorFits(r(900, 28), 'BUTTON', 900)).toBe(false);
  });
});
