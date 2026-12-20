/** A428 (F-282): beim Prüfen von A427 gefunden – Schlaf gehört zu „Arbeit und Erholung“, Fokus nach einer Einwilligung nie auf body */
import { describe, expect, it } from 'vitest';
import medsUi from '../ui/Meds.tsx?raw';
import habitsUi from '../ui/Habits.tsx?raw';
import mindUi from '../ui/Mind.tsx?raw';
import focusUi from '../ui/focusSoon.ts?raw';
import * as D from './data';
import * as O from './often';

const T0 = '2026-12-20';
const base = () => D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []))!;

describe('A428 Schlaf in „Oft genutzt“', () => {
  it('Schlaf steht im Bereich „Arbeit und Erholung“ wie seine Kachel, nicht unter Befinden', () => {
    const s = O.itemsOf(base(), T0).find((x) => x.key === 't:schlaf')!;
    expect(s.area).toBe('arbeit');
    expect(O.AREA_NAME[s.area]).toBe('Arbeit und Erholung');
  });
});

describe('A428 Fokus nach einer Einwilligung', () => {
  it('focusSoon sucht ein Ziel der neuen Ansicht und fällt nur von body auf die Fensterüberschrift zurück', () => {
    expect(focusUi).toMatch(/export function focusSoon\(sel: string\)/);
    expect(focusUi).toMatch(/document\.activeElement !== document\.body\) return/);
  });
  it('Medikamente, Gewohnheiten und Fragebögen setzen den Fokus nach dem Ja', () => {
    expect(medsUi).toMatch(/edit\(p\.id, M\.agreeMeds\); say\('Eingerichtet'\); props\.onAgreed\?\.\(\); focusSoon\(props\.focusTo \?\? 'section\.medset > h3'\)/); // A432: Ziel je Ort
    expect(habitsUi).toMatch(/edit\(p\.id, H\.agree\); focusSoon\(/);
    expect(mindUi).toMatch(/edit\(p\.id, Mi\.agreeMind\); focusSoon\('dialog\[open\] h3\[data-mind-start\]'\)/);
    expect(mindUi).toMatch(/<h3 className=\{done \? undefined : 'first'\} data-mind-start>Zum Einstieg<\/h3>/);
  });
});
