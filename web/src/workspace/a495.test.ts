/** A495 (F-289): beim Prüfen von „Meine Angaben“ am Mac gefunden */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { splitName } from '../components/MyDetails';

describe('A495 „Meine Angaben“', () => {
  it('ein einzelnes Wort im Profil ist der Vorname', () => {
    expect(splitName(['Enrico'])).toEqual({ vorname: 'Enrico', nachname: '' });
    expect(splitName(['Erika', 'Maria', 'Muster'])).toEqual({ vorname: 'Erika Maria', nachname: 'Muster' });
    expect(splitName([])).toEqual({ vorname: '', nachname: '' });
  });
  it('wartet der Schlüsselbund, sagt das Fenster es, und ein zweiter Klick legt nichts doppelt an', () => {
    const src = readFileSync('src/components/MyDetails.tsx', 'utf8');
    expect(src.indexOf('if (busy.current) return;')).toBeLessThan(src.indexOf('void work()'));
    expect(src.indexOf('if (busy.current) return;')).toBeGreaterThan(0);
    expect(src).toContain('setMsg(onWindows() ? T.waitingWin : T.waiting)');
    expect(src).not.toMatch(/done\(WP\./);
  });
});
