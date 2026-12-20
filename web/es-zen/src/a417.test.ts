/** A417 (F-282): weitere Reihen in einer Flucht; Fokus nach „Weitere Gruppe“ */
import { describe, expect, it } from 'vitest';
import soll from './ui/Soll.tsx?raw';
import train from './ui/Train.tsx?raw';
import guide from './ui/Guide.tsx?raw';
import sheet from './ui/Sheet.tsx?raw';

describe('A417 in einer Flucht', () => {
  it('„Springen zu“ in den ärztlichen Empfehlungen ist ein Raster (jumps)', () => {
    expect(soll).toContain('<nav className="chips jumps" aria-label="Springen zu">');
  });
  it('Timer und Rundgang behalten ihre Klassen, an denen die Raster hängen', () => {
    expect(train).toContain('className="ttimer__do"');
    expect(guide).toContain('className="gd__foot"');
  });
  it('Auswahl-Chips (Chips) tragen chips--even', () => {
    expect(sheet).toContain('<fieldset className="chips chips--even">');
  });
});

describe('A417 Weitere Gruppe', () => {
  it('nach „Hinzufügen“ geht der Fokus zurück ins Feld', () => {
    const fn = train.slice(train.indexOf('function AddGroup'), train.indexOf('const REPS'));
    expect(fn).toContain('box.current?.focus()');
    expect(fn).toContain('ref={box}');
  });
});
