/** A395 (F-282, Doc A395 G1–G10): Stufe 3 – Ausrichtung, Tempo, Zielgewicht, Eiweiß, Schutzregeln */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as E from './energy';
import * as G from './guide';
import { eiweissStd } from './soll';
import { setArzt } from './soll';
import energyUi from '../ui/Energy.tsx?raw';

const T = D.dayKey(new Date());
const base = (kg = 80, o: Partial<D.Base> = {}): D.Base => ({ birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [{ day: D.addDays(T, -1), kg }], ...o } as D.Base);
const prof = (e: E.EnergySet = {}, b = base()): D.Profile => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.editProfile(s0, s0.active!, (p) => ({ ...p, base: b, energy: E.cleanEnergy(e) })).profiles[0]!; };
const need = (p: D.Profile) => E.needOf(p, T) as E.Need;

describe('A395 Ausrichtung verschiebt den Bedarf', () => {
  it('halten = Bedarf', () => { const p = prof(); expect(E.goalOf(p, T)!.v).toBe(need(p).total); expect(E.goalOf(p, T)!.aim).toBeUndefined(); });
  it('abnehmen sanft −250, mittel −500', () => {
    expect(E.goalOf(prof({ aim: 'ab' }), T)!.v).toBe(need(prof()).total - 250);
    expect(E.goalOf(prof({ aim: 'ab', pace: 'mittel' }), T)!.v).toBe(need(prof()).total - 500);
  });
  it('zunehmen +300/+500, Muskeln +300 ohne Tempo', () => {
    expect(E.goalOf(prof({ aim: 'zu' }), T)!.v).toBe(need(prof()).total + 300);
    expect(E.goalOf(prof({ aim: 'zu', pace: 'mittel' }), T)!.v).toBe(need(prof()).total + 500);
    expect(E.goalOf(prof({ aim: 'muskel', pace: 'mittel' }), T)!.v).toBe(need(prof()).total + 300);
    expect(E.cleanEnergy({ aim: 'muskel', pace: 'mittel' })!.pace).toBeUndefined();
  });
  it('nie unter dem Grundumsatz', () => {
    const p = prof({ aim: 'ab', pace: 'mittel' }, base(50, { height: 160, activity: 'ruhend' } as Partial<D.Base>));
    const n = need(p); const g = E.goalOf(p, T)!;
    expect(g.v).toBeGreaterThanOrEqual(n.bmr);
  });
  it('eigenes Ziel geht vor', () => { const p = prof({ aim: 'ab', own: 3000 }); expect(E.goalOf(p, T)).toMatchObject({ v: 3000, from: 'eigen' }); });
});

describe('A395 Schutzregeln (Z6, G10)', () => {
  it('unter 18 und schwanger: keine Ausrichtung', () => {
    expect(E.aimsFor(prof({}, base(70, { birthYear: Number(T.slice(0, 4)) - 16 })), T)).toEqual([]);
    expect(E.aimsFor(prof({ pregnant: true }), T)).toEqual([]);
  });
  it('BMI unter 18,5: nur halten und zunehmen, abnehmen rechnet wie halten', () => {
    const p = prof({ aim: 'ab' }, base(55));
    expect(E.aimsFor(p, T)).toEqual(['halten', 'zu']);
    expect(E.aimOf(p, T)).toBe('halten');
    expect(E.goalOf(p, T)).toBeNull(); // kein Standard bei Untergewicht
    const z = prof({ aim: 'zu' }, base(55)); expect(E.goalOf(z, T)!.v).toBe(need(z).total + 300);
  });
  it('Ausnahmesituation: nur halten', () => { const p = prof({ aim: 'ab', halt: T }); expect(E.aimsFor(p, T)).toEqual(['halten']); expect(E.aimOf(p, T)).toBe('halten'); });
  it('Zielgewicht nie unter BMI 18,5', () => {
    expect(E.minKg(180)).toBe(60);
    expect(E.kgProblem(prof(), T, 'ab', 59.5)).toMatch(/BMI 18,5/);
    expect(E.kgProblem(prof(), T, 'ab', 75)).toBeNull();
    expect(E.kgProblem(prof(), T, 'ab', 85)).toMatch(/unter deinem Gewicht/);
    expect(E.kgProblem(prof(), T, 'zu', 75)).toMatch(/über deinem Gewicht/);
  });
  it('Zielgewicht ohne Ausrichtung wird nicht gespeichert', () => { expect(E.cleanEnergy({ kg: 70 })).toBeUndefined(); });
  it('am Ziel: rechnet wie halten', () => {
    const p = prof({ aim: 'ab', kg: 80 }); expect(E.reachedOf(p, T)).toBe(true); expect(E.aimOf(p, T)).toBe('halten'); expect(E.goalOf(p, T)!.v).toBe(need(p).total);
    const q = prof({ aim: 'ab', kg: 75 }); expect(E.reachedOf(q, T)).toBe(false);
  });
  it('ärztliches Zielgewicht geht vor', () => {
    const p = setArzt(prof({ aim: 'ab', kg: 75 }), 'gewicht', { v: 78, day: T } as never);
    expect(E.targetKg(p)).toEqual({ kg: 78, arzt: true });
  });
  it('Tempo zu schnell: Hinweis bei mehr als 0,5 kg je Woche über vier Wochen', () => {
    const fast = prof({}, base(80, { weights: [{ day: D.addDays(T, -30), kg: 84 }, { day: T, kg: 80 }] } as Partial<D.Base>));
    const slow = prof({}, base(80, { weights: [{ day: D.addDays(T, -30), kg: 81.5 }, { day: T, kg: 80 }] } as Partial<D.Base>));
    expect(E.paceWarn(fast, T)).toBe(true); expect(E.paceWarn(slow, T)).toBe(false);
    expect(E.PACE_TEXT).toContain('Praxis');
  });
});

describe('A395 Eiweiß', () => {
  it('Muskeln 1,4 g/kg (ISSN), abnehmen 1,0 g/kg, sonst DGE 0,8', () => {
    expect(eiweissStd(prof({ aim: 'muskel' }))!.v).toBe(112);
    expect(eiweissStd(prof({ aim: 'muskel' }))!.source.url).toContain('28642676');
    expect(eiweissStd(prof({ aim: 'ab' }))!.v).toBe(80);
    expect(eiweissStd(prof())!.v).toBe(64);
  });
});

describe('A395 Oberfläche', () => {
  it('kein „noch … kg“, kein Datum, kein Lob', () => {
    const t = energyUi.slice(energyUi.indexOf('export function Align'));
    expect(t).not.toMatch(/noch \$\{|noch \d|geschafft|super|toll|bis zum \d/i);
    expect(E.REACHED_TEXT).not.toMatch(/!|super|toll|geschafft/i);
  });
  it('Hilfe kennt Ausrichtung, Tempo, Zielgewicht', () => {
    for (const id of ['en-aim', 'en-pace', 'en-kg']) expect(G.TOPICS.find((x) => x.id === id)).toBeTruthy();
  });
});

import { reportHead } from './report';
describe('A395 Bericht', () => {
  it('nennt nur die Stellung, ohne Zahl und Zielgewicht', () => {
    const f = reportHead(prof({ aim: 'ab', kg: 75 }), [T], () => true).facts;
    expect(f).toContain('Ausrichtung: abnehmen (sanft)'); expect(f).not.toMatch(/75|Zielgewicht|kcal/);
    expect(reportHead(prof(), [T], () => true).facts).not.toContain('Ausrichtung');
    expect(reportHead(prof({ aim: 'ab', halt: T }), [T], () => true).facts).not.toContain('Ausrichtung');
  });
});
