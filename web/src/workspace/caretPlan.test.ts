import { describe, expect, it } from 'vitest';
import { CARET_GAP, caretScroll, visibleBand } from './caretPlan';

// V344 (Enrico 08.12.2026): „Was ich schreibe, sehe ich“ – überall, wo geschrieben werden kann.

describe('V344 sichtbarer Streifen ohne klebende Leisten', () => {
  const box = { top: 100, bottom: 500 };
  it('Leiste unten kürzt unten', () => expect(visibleBand(box, [{ top: 450, bottom: 500 }])).toEqual({ top: 100, bottom: 450 }));
  it('Leiste oben kürzt oben', () => expect(visibleBand(box, [{ top: 100, bottom: 130 }])).toEqual({ top: 130, bottom: 500 }));
  it('beide zugleich', () =>
    expect(visibleBand(box, [{ top: 100, bottom: 130 }, { top: 460, bottom: 504 }])).toEqual({ top: 130, bottom: 460 }));
  it('Leisten außerhalb zählen nicht', () =>
    expect(visibleBand(box, [{ top: 500, bottom: 560 }, { top: 20, bottom: 100 }])).toEqual(box));
  it('Leiste, die alles verdeckt, lässt den Bereich stehen', () =>
    expect(visibleBand(box, [{ top: 90, bottom: 510 }])).toEqual(box));
});

describe('V344 Schreibmarke bleibt sichtbar', () => {
  const band = { top: 100, bottom: 450 };
  it('hinter der unteren Leiste: Text läuft hoch, mit Abstand', () =>
    expect(caretScroll({ top: 452, bottom: 471 }, band)).toBe(471 + CARET_GAP - 450));
  it('knapp über dem Rand: läuft trotzdem um den Abstand hoch', () =>
    expect(caretScroll({ top: 425, bottom: 444 }, band)).toBe(444 + CARET_GAP - 450));
  it('mitten im Text: nichts rollt', () => expect(caretScroll({ top: 300, bottom: 319 }, band)).toBe(0));
  it('oben verschwunden: rollt zurück nach oben', () =>
    expect(caretScroll({ top: 80, bottom: 99 }, band)).toBe(80 - CARET_GAP - 100));
  it('sehr kleiner Bereich: Abstand schrumpft, Marke passt hinein', () =>
    expect(caretScroll({ top: 120, bottom: 140 }, { top: 100, bottom: 122 })).toBe(140 + 1 - 122));
});
