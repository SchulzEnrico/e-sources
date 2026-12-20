/** A426 (F-282): „Oft genutzt“ online geprüft – Nachbesserungen (Gewicht meldet „Eingetragen“, Fokus zurück auf die Kachel, Stecknadel auf Körper und Arbeit) */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import oftenUi from '../ui/Often.tsx?raw';
import weightUi from '../ui/WeightSheet.tsx?raw';
import bodyUi from '../ui/Body.tsx?raw';
import workUi from '../ui/Work.tsx?raw';
import medsUi from '../ui/Meds.tsx?raw';
import * as G from './guide';
import * as D from './data';
import * as O from './often';

const T0 = '2026-12-20';
const base = () => D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []))!;

describe('A426 Oft genutzt nachgebessert', () => {
  it('Gewicht aus „Oft genutzt“ führt mit „Eingetragen“ zurück (savedTo), nicht nur mit Schließen', () => {
    expect(weightUi).toMatch(/onSaved\?: \(\) => void/);
    expect(weightUi).toMatch(/props\.onSaved \?\? props\.onClose/);
    expect(app).toMatch(/<WeightSheet[^>]*onSaved=\{\(\) => savedTo\(''\)\}/);
  });
  it('Schließen ohne Eintrag: zurück in „Oft genutzt“, Fokus auf die Kachel (back)', () => {
    expect(app).toMatch(/setOpen\(\{ kind: 'often', back: oftenRet \}\)/);
    expect(app).toMatch(/back=\{open\.back\}/);
    expect(oftenUi).toMatch(/props\.back/);
  });
  it('Aus dem Tagesablauf geöffnet: Fokus nach dem Schließen zurück auf die Zeile', () => {
    expect(app).toMatch(/oftenFrom\.current = ev\.currentTarget/);
    expect(app).toMatch(/back\?\.isConnected \? back : document\.getElementById\('often-tab'\)/);
  });
  it('„Wieder zeigen“ nennt die Kachel; Überschrift im Fenster ist h3; Wortlaut „nimmt den Haken zurück“', () => {
    expect(oftenUi).toMatch(/aria-label=\{`„\$\{x\.name\}“ wieder zeigen`\}/);
    expect(medsUi).toMatch(/<h3>Medikamente<\/h3>/);
    expect(medsUi).not.toMatch(/hakt wieder ab/);
    const t = G.TOPICS.find((x) => x.id === 'md-take')!;
    expect(t.what).toMatch(/nimmt den Haken zurück/);
  });
  it('Stecknadel auch auf Körper- und Arbeits-Kacheln (gleiche Kennungen wie in „Oft genutzt“)', () => {
    expect(bodyUi).toMatch(/O\.isPinned\(p, `v:\$\{k\}`\)/);
    expect(workUi).toMatch(/O\.isPinned\(p, 'w:arbeit'\)/);
    expect(workUi).toMatch(/O\.isPinned\(p, 't:schlaf'\)/);
    const keys = O.itemsOf(base(), T0).map((x) => x.key);
    expect(keys).toContain('w:arbeit'); expect(keys).toContain('t:schlaf'); expect(keys).toContain('v:gewicht');
  });
});
