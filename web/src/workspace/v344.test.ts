import { describe, expect, it } from 'vitest';
import { APP_VERSION } from './feedback';
import * as P from './pruefliste';

// V344 (Enrico 08.12.2026 08:57): Beim Schreiben läuft der Text überall mit (Rechnung: caretPlan.test.ts).

describe('V344 Prüfliste und Fassung', () => {
  it('Punkt 226', () => {
    expect(P.PRUEFLISTE.slice(225, 226).map((p) => p.nr)).toEqual([226]);
    expect(P.PRUEFLISTE.length).toBe(226);
  });
  it('APP_VERSION ab V344', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(344));
});
