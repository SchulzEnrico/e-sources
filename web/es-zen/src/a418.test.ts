/** A418 (F-282): weitere Chip-Reihen in einer Flucht – je Stelle mit eigener Klasse, nie global .chips (Lehre 265) */
import { describe, expect, it } from 'vitest';
import start from './ui/ProfileSheets.tsx?raw';
import train from './ui/Train.tsx?raw';
import habits from './ui/Habits.tsx?raw';
import meds from './ui/Meds.tsx?raw';
import body from './ui/Body.tsx?raw';

describe('A418 Chip-Reihen', () => {
  it('„Kacheln zum Start“ trägt chips--start', () => {
    expect(start).toContain('className="chips chips--start"');
  });
  it('Gruppen, Bänder und „Aus anderen Plänen“ behalten ihre Klassen, an denen das Raster hängt', () => {
    expect(train).toContain('className="chips ex__used"');
    expect(train).toContain('className="chips ex__others"');
  });
  it('„Zuletzt genommen“ und Größen behalten ihre Klassen', () => {
    expect(habits).toContain('className="chips habit__recent"');
    expect(habits).toContain('className="chips chips--size"');
  });
  it('Körperwerte bei Bewegung bleiben ohne Raster-Klasse; Wochentage seit A423 mit eigenem 7er-Raster', () => {
    expect(meds).toContain('<fieldset className="chips chips--week"><legend>Wochentage</legend>');
    expect(body).toContain('className="chips movevit"');
  });
});
