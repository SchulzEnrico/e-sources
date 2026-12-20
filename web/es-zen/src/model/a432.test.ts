/** A432 (F-282): beim Prüfen von A431 gefunden – nach „Ja, Medikamente einrichten“ auf der Seite „Eintragen“ lag der Fokus auf `body`
 * (das Ziel `section.medset > h3` gibt es nur im Fenster), und „Eingerichtet“ verschwand mit der Einwilligung (Lehre 281/294/298) */
import { describe, expect, it } from 'vitest';
import meds from '../ui/Meds.tsx?raw';
import once from '../ui/MedOnce.tsx?raw';

describe('A432 Fokus und Meldung nach der Einwilligung Medikamente auf „Eintragen“', () => {
  it('MedsPart nimmt ein Ziel je Ort (focusTo) und meldet das Ja nach außen (onAgreed)', () => {
    expect(meds).toMatch(/focusTo\?: string; onAgreed\?: \(\) => void/);
    expect(meds).toMatch(/props\.onAgreed\?\.\(\); focusSoon\(props\.focusTo \?\? 'section\.medset > h3'\)/);
    expect(meds).toMatch(/export function useNote\(\)/);
  });
  it('MedTiles setzt den Fokus auf „Etwas genommen“ und zeigt „Eingerichtet“ am Ort', () => {
    expect(once).toMatch(/focusTo='\.adds\[aria-label="Medikamente"\] \[data-fb="Etwas genommen"\]' onAgreed=\{\(\) => say\('Eingerichtet'\)\}/);
    expect(once).toMatch(/\{said && <p className="took" role="status">/);
    // der Hook steht vor dem frühen return (Reihenfolge der Hooks bleibt gleich)
    expect(once.indexOf('const [said, say] = useNote()')).toBeLessThan(once.indexOf('if (!M.medsOk(p)) return <MedsPart'));
    expect(once).toMatch(/data-fb="Etwas genommen"/);
  });
});

describe('A432 Schlaf-Kachel an beiden Stellen mit demselben Ortsnamen fürs Feedback', () => {
  it('TileButton nimmt fb, die Schlaf-Kachel unter „Befinden“ heißt wie unter „Arbeit und Erholung“', async () => {
    const tm = (await import('../ui/TileMenu.tsx?raw')).default; const app = (await import('../App.tsx?raw')).default; const work = (await import('../ui/Work.tsx?raw')).default;
    expect(tm).toMatch(/data-fb=\{props\.fb \?\? 'Kachel'\}/);
    expect(app).toMatch(/\{\.\.\.\(t === SLEEP_TILE \? \{ fb: 'Kachel Schlaf' \} : \{\}\)\}/);
    expect(work).toMatch(/data-fb="Kachel Schlaf"/);
  });
});
