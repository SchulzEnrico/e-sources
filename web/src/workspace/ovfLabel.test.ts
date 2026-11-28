import { describe, it, expect } from 'vitest';
import { shortLabel } from './ovfLabel';

describe('shortLabel (V172)', () => {
  it('nimmt den Namen ohne Zusätze', () => {
    expect(shortLabel('Hilfe: alle Funktionen und Begriffe mit Tastenkürzeln (?)')).toBe('Hilfe');
    expect(shortLabel('Feedback, 3 neu')).toBe('Feedback, 3 neu');
    expect(shortLabel('Notizen & Aufgaben – 2 im Eingang – Pad')).toBe('Notizen & Aufgaben');
    expect(shortLabel('Gleich verteilen (Alt/⌥+G): alle Portale')).toBe('Gleich verteilen');
    expect(shortLabel('Zurück zum Dashboard (Esc) · Dashboard')).toBe('Zurück zum Dashboard');
  });
  it('leer bleibt leer', () => {
    expect(shortLabel(null)).toBe('');
    expect(shortLabel('   ')).toBe('');
  });
});
