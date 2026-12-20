/** A405 (F-282, Enrico 19.12. 20:28 „Bei den Medikamenten sollen es eine Farbe je Art sein“): Farbe je Art, Erklärung unter den Kacheln, „Wofür“-Meldung am Ort */
import { describe, expect, it } from 'vitest';
import * as M from './meds';
import ui from '../ui/MedOnce.tsx?raw';
import { topicOf } from './guide';

describe('A405 Farbe je Art', () => {
  it('jede Art hat genau eine eigene Farbe, unbekannte Art fällt auf „Anderes Medikament“', () => {
    expect(Object.keys(M.GROUP_COLORS).sort()).toEqual(M.MED_GROUPS.map((g) => g.id).sort());
    expect(M.groupColor('homoe')).toBe(M.GROUP_COLORS.homoe); expect(M.groupColor(undefined)).toBe(M.GROUP_COLORS.med); expect(M.groupColor('gibtsnicht')).toBe(M.GROUP_COLORS.med);
  });
  it('unter den Kacheln steht „Farbe = Art“ nur für vorhandene Arten, die Kachel selbst ohne Art', () => {
    expect(ui).toContain('Farbe = Art:'); expect(ui).toContain('M.MED_GROUPS.filter((g) => props.groups.includes(g.id))');
    expect(ui).toContain('<span className="tile__name">{twin ? tileTitle(x) : x.name}</span>'); // A421: Stärke nur bei gleichem Namen
  });
});

describe('A405 „Wofür“ speichern', () => {
  it('Meldung an der Kachel in der Liste, Fokus zurück auf den Stift', () => {
    expect(ui).toContain('<span role="status" className="order__said">{at?.id === x.id ? at.text : \'\'}</span>');
    expect(ui).toContain('[data-pen="${x.id}"]');
  });
  it('Hilfe erklärt die Farben je Art', () => {
    const t = topicOf('me-fuer')!; expect(t.what).toContain('Jede Art hat eine eigene Farbe'); expect(t.at).toContain('.medkey');
  });
});
