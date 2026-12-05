import { describe, expect, it } from 'vitest';
import * as Dc from './docs';

/** V263: „Dokument entfernen“ löscht Inhalt und alle Fassungen aus dem Gerätespeicher – vorher blieben die Fassungen liegen. */
describe('V263 Gerätespeicher eines Dokuments', () => {
  it('ohne Fassungen nur der Inhalt', () => {
    expect(Dc.storedKeys({ id: 'd1' })).toEqual(['d1']);
  });
  it('mit Fassungen: Inhalt und jede Fassung unter versionKey', () => {
    const ver = [{ at: '2026-12-05T06:22:47.651Z' }, { at: '2026-12-05T07:00:00.000Z' }];
    expect(Dc.storedKeys({ id: 'd2', ver })).toEqual(['d2', 'd2~2026-12-05T06:22:47.651Z', 'd2~2026-12-05T07:00:00.000Z']);
  });
  it('die Schlüssel passen zu versionKey', () => {
    const ver = [{ at: 'x' }];
    expect(Dc.storedKeys({ id: 'a', ver })[1]).toBe(Dc.versionKey('a', 'x'));
  });
});
