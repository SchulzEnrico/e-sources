/** A462: beim Online-Prüfen von A461 gefunden – „☰“ mit Enter geöffnet, Fokus stand auf „Pad schließen“ */
import { describe, expect, it } from 'vitest';
import { ovfFirst } from './escLayer';
const src = import.meta.glob(['../components/Overflow.tsx', '../components/Pad.tsx', '../components/PanelFrame.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const ovf = src['../components/Overflow.tsx'];
const closes = (x: string) => x === 'zu';

describe('A462 Erstes Ziel in der aufgeklappten Leiste', () => {
  it('ist das erste Element, das vorher verborgen war', () => {
    expect(ovfFirst(['zu', 'Reiter', 'Deckkraft', 'Optionen'], new Set(['zu', 'Reiter']), closes)).toBe('Deckkraft');
  });
  it('schließt nie – auch nicht, wenn nichts oder nur „schließen“ verborgen war', () => {
    expect(ovfFirst(['zu', 'Reiter'], new Set(['zu', 'Reiter']), closes)).toBe('Reiter');
    expect(ovfFirst(['zu', 'Reiter'], new Set(['Reiter']), closes)).toBe('Reiter');
    expect(ovfFirst(['zu'], new Set<string>(), closes)).toBeNull();
  });
  it('bleibt in Reiter-Listen der erste Reiter', () => {
    expect(ovfFirst(['A', 'B'], new Set(['A']), closes, true)).toBe('A');
  });
  it('die Schließen-Knöpfe tragen die Klassen, an denen die Leiste sie erkennt', () => {
    expect(ovf).toContain("const CLOSES = '.pad__close[data-ovf-keep], .win__close';");
    expect(src['../components/Pad.tsx']).toContain('data-ovf-keep="" className="pad__close" onClick={closePad}');
    expect(src['../components/PanelFrame.tsx']).toContain("closeLocked ? 'win__close is-off' : 'win__close'");
  });
  it('gehaltenes Enter öffnet nur: Wiederholungen werden bis zum Loslassen geschluckt', () => {
    const at = ovf.indexOf('function holdOff()');
    expect(ovf.slice(at, at + 500)).toContain('if (e.repeat) (e.preventDefault(), e.stopPropagation());');
    expect(ovf).toContain('holdOff();');
  });
});
