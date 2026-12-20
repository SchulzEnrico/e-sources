/** A407 (F-282, Enrico 20.12. 06:44 „Man kann noch immer nicht den Namen oder die Wirkstoffmenge ändern und speichern“) */
import { describe, expect, it } from 'vitest';
import ui from '../ui/MedOnce.tsx?raw';
import * as D from './data';
import * as M from './meds';
import * as H from './habits';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return M.agreeMeds(H.agree(D.activeProfile(s0)!)); };

describe('A407 Name und Stärke einer Kachel', () => {
  it('nur Name oder nur Stärke ändern wird gespeichert', () => {
    let q = M.addOnceTile(base(), { id: 'm', group: 'erg', name: 'Magnesium', str: '400 mg', created: 1 });
    q = M.editOnceTile(q, 'm', { group: 'erg', name: 'Magnesium Citrat', str: '400 mg' }) as D.Profile;
    q = M.editOnceTile(q, 'm', { group: 'erg', name: 'Magnesium Citrat', str: '300 mg' }) as D.Profile;
    const t = M.tilesOfMeds(q)[0]!; expect([t.name, t.str]).toEqual(['Magnesium Citrat', '300 mg']); expect(M.onceOf(q)).toEqual([]);
  });
  it('unbekannte Kachel: nichts ändert sich (gleiches Objekt) – die Oberfläche meldet dann „nicht gefunden“ statt „geändert ✓“', () => {
    const q = base(); expect(M.editOnceTile(q, 'fehlt', { group: 'med', name: 'X' })).toBe(q);
    expect(ui).toContain('Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.'); expect(ui).toContain('hit = r !== y');
  });
  it('alte Kachel aus „Gewohnheiten“: Stärke wird vom Namen getrennt angeboten und einzeln geändert', () => {
    expect(H.fromOwnTile({ id: 'h1', group: 'benzo', name: 'Zopiclon 7,5 mg' } as never)).toEqual({ name: 'Zopiclon', str: '7,5 mg' });
    expect(ui).toContain('const sp = H.fromOwnTile(x as never)');
    const q0 = { ...base(), habitSet: { tiles: [{ id: 'h1', group: 'benzo', name: 'Zopiclon 7,5 mg' }] } } as unknown as D.Profile;
    const q = M.editOnceTile(q0, 'h1', { group: 'benzo', name: 'Zopiclon', str: '3,75 mg' }) as D.Profile;
    expect(M.tilesOfMeds(q).map((x) => [x.name, x.str])).toEqual([['Zopiclon', '3,75 mg']]);
  });
  it('Mittel aus dem Plan: Hinweis, dass Name und Stärke im Plan geändert werden (Verlauf bleibt)', () => {
    expect(ui).toContain('Name und Stärke eines Mittels aus dem Plan änderst du im Medikamenten-Plan, dort bleibt der Verlauf erhalten.');
  });
});

import * as R from './soll';
import * as E from './energy';
import app from '../App.tsx?raw';
import ov from '../ui/Overview.tsx?raw';
const grown = (o: Partial<D.Profile> = {}): D.Profile => ({ ...D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []))!, base: { birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg: 80 }] }, ...o } as D.Profile);
const DAY = '2026-12-20';
describe('A407 Fett-Ring (Enrico 20.12. „Ja, wie vorgeschlagen“)', () => {
  it('bis etwa 30 % des Energieziels des Tages, 9 kcal je g, als Grenze mit DGE-Quelle', () => {
    const p = grown(); const e = R.sollOf(p, 'kcal', DAY)!; expect(e).toBeTruthy();
    const f = R.sollOf(p, 'fett', DAY)!;
    expect(f.v).toBe(Math.round((e.v * 0.3) / 9)); expect(f.max).toBe(true); expect(f.from).toBe('standard'); expect(f.source?.name).toMatch(/DGE/);
    expect(R.stdOf(p, 'fett', DAY)?.say).toContain('bis rund');
  });
  it('ohne Energieziel, unter 18 und in der Ausnahmesituation kein Ring', () => {
    expect(R.sollOf(D.activeProfile(D.addProfile(D.EMPTY, 'X', { kenn: { color: 1 }, accent: '#64a970' }, []))!, 'fett', DAY)).toBeNull();
    expect(R.sollOf(grown({ base: { birthYear: 2012, height: 160, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg: 50 }] } }), 'fett', DAY)).toBeNull();
    const h = grown({ energy: { halt: DAY } } as Partial<D.Profile>); expect(E.inHalt(h, DAY)).toBe(true);
    expect(R.ringsOf({ foods: [] }, h, ['fett'], [DAY], DAY)).toEqual([]);
  });
  it('steht bei „Essen“ und im Überblick bei den Nährwerten; Zucker bekommt keinen Ring', () => {
    expect(app).toContain("essen: ['essen', 'eiweiss', 'kh', 'fett', 'ballast', 'salz']");
    expect(ov).toContain("naehr: ['kcal', 'eiweiss', 'kh', 'fett', 'ballast', 'salz']");
    expect(R.KINDS.map((k) => k.id)).toContain('fett'); expect(R.KINDS.map((k) => k.id)).not.toContain('zucker' as never);
  });
});

import * as Good from './good';
import medsUi from '../ui/MedOnce.tsx?raw';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const hue = (h: string) => { const [r, g, b] = rgb(h).map((x) => x / 255) as [number, number, number]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return -1; const d = mx - mn; const x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (x * 60 + 360) % 360; };
const isRed = (h: string) => { const x = hue(h); const [r, g, b] = rgb(h); return x >= 0 && (x <= 10 || x >= 340) && r - Math.max(g, b) > 60; };
describe('A407 Rot für abhängig machende Arten (Enrico 20.12. 06:57)', () => {
  it('Schlaf- und Beruhigungsmittel, Opioide, kombinierte Schmerzmittel: je ein eigener Rotton', () => {
    expect([...M.RED_GROUPS].sort()).toEqual([...Good.RISKY].sort());
    const reds = M.RED_GROUPS.map((g) => M.GROUP_COLORS[g]); expect(reds.every(isRed)).toBe(true); expect(new Set(reds).size).toBe(reds.length);
  });
  it('alle anderen Arten ohne Rot, nie Portfolio-Rot, alle Farben verschieden', () => {
    const rest = M.MED_GROUPS.map((g) => g.id).filter((g) => !M.RED_GROUPS.includes(g)); expect(rest.some((g) => isRed(M.GROUP_COLORS[g]))).toBe(false);
    expect(M.TILE_COLORS).not.toContain('#e4522c'); expect(new Set(M.TILE_COLORS).size).toBe(M.TILE_COLORS.length);
  });
  it('Rot nur auf Kachel, Punkt und Erklärung – Ringe und Einordnung kennen die Farben nicht', () => {
    expect(medsUi).toContain('M.groupColor'); expect(ov).not.toContain('GROUP_COLORS');
  });
});
