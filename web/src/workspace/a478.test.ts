/** A478 (Enrico 23.12. 07:03): Bei offener Bildschirmtastatur bleiben Feld und Eintragen-Knopf sichtbar. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keyboardView } from './keyboard';

const read = (f: string): string => readFileSync(f, 'utf8');

describe('A478 Bildschirmtastatur', () => {
  it('erkennt die Tastatur und nennt den sichtbaren Bereich', () => {
    expect(keyboardView(874, { height: 474, offsetTop: 0, scale: 1 }, true)).toEqual({ top: 0, height: 474, hidden: 400 });
    expect(keyboardView(874, { height: 474, offsetTop: 120.4, scale: 1 }, true)).toEqual({ top: 120, height: 474, hidden: 280 });
  });

  it('Adressleiste, Vergrößern mit zwei Fingern und kleine Fenster am Rechner zählen nicht', () => {
    expect(keyboardView(874, { height: 790, offsetTop: 0, scale: 1 }, true)).toBeNull();
    expect(keyboardView(874, { height: 437, offsetTop: 0, scale: 2 }, true)).toBeNull();
    expect(keyboardView(874, { height: 474, offsetTop: 0, scale: 1 }, false)).toBeNull();
  });

  it('läuft in beiden Apps, und beide legen ihre Fenster in den sichtbaren Bereich', () => {
    for (const f of ['src/main.tsx', 'es-zen/src/main.tsx']) expect(read(f), f).toMatch(/^watchKeyboard\(\);/m);
    expect(read('es-zen/src/zen.css')).toMatch(/:root\[data-kb\] \.sheet\[open\] \{[^}]*inset: var\(--vv-top\) 0 auto;[^}]*height: var\(--vv-h\);/);
    expect(read('src/App.css')).toMatch(/:root\[data-kb\] dialog\[open\]:modal \{[^}]*top: var\(--vv-top\) !important;[^}]*max-height: var\(--vv-h\) !important;/);
  });

  it('jedes Eintragsfenster mit Fußleiste nutzt die gemeinsame, nur dann entfällt der mitlaufende Knopf', () => {
    expect(read('es-zen/src/ui/Sheet.tsx')).toContain('className="sheet__foot"');
    expect(read('src/workspace/keyboard.ts')).toContain(".querySelector('.sheet__foot')");
  });
});
