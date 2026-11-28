import { describe, expect, it } from 'vitest';
import { ANCHOR_MAX_H, anchorFits, clearOf, placeBelow } from './flash';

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

describe('V165 F-214 Rest – Hintergrund-Meldung unter ihrem Ort', () => {
  const box = (left: number, top: number, w = 30, h = 28) => ({ left, right: left + w, top, bottom: top + h, width: w, height: h });
  it('rechtsbündig unter dem Knopf', () => {
    expect(placeBelow(box(1300, 10), 340, 1400, 900)).toEqual({ top: 44, left: 990 });
  });
  it('bleibt im Fenster', () => {
    expect(placeBelow(box(20, 10), 340, 1400, 900)?.left).toBe(8);
    expect(placeBelow(box(1390, 10, 30), 340, 1400, 900)?.left).toBe(1052);
  });
  it('ohne sichtbaren Ort kein Platz (Rückfall unten)', () => {
    expect(placeBelow(null, 340, 1400, 900)).toBeNull();
    expect(placeBelow(box(100, 10, 0, 0), 340, 1400, 900)).toBeNull();
    expect(placeBelow(box(100, -60), 340, 1400, 900)).toBeNull();
  });
});

describe('V166 Hinweis „Neue Version“ nicht über der Begrüßung', () => {
  const greet = { top: 64, left: 924, right: 1384, bottom: 244 };
  it('rückt unter die Begrüßung, wenn sie sich überdecken', () => {
    expect(clearOf({ top: 44, left: 1044 }, 340, 150, greet, 900)).toEqual({ top: 252, left: 1044 });
  });
  it('bleibt, wo er ist, ohne Begrüßung oder ohne Überdeckung', () => {
    expect(clearOf({ top: 44, left: 1044 }, 340, 150, null, 900)).toEqual({ top: 44, left: 1044 });
    expect(clearOf({ top: 44, left: 100 }, 340, 150, greet, 900)).toEqual({ top: 44, left: 100 });
  });
  it('bleibt, wenn darunter kein Platz mehr ist', () => {
    expect(clearOf({ top: 44, left: 1044 }, 340, 150, greet, 380)).toEqual({ top: 44, left: 1044 });
  });
});
