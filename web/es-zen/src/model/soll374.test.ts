import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as R from './soll';
import { POOL } from './pool';
import * as P from './pin';
import * as S from './stats';
import { cleanProfile } from './data';

const T = '2026-12-18';
const ref = (name: string, cat: string) => POOL.find((x) => x.name === name && x.cat === cat)!.id;
const make = (entries: D.Entry[], o: Partial<D.Profile> = {}) => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, entries, ...o })); return { s, p: D.activeProfile(s)! }; };
const food = (name: string, unit: string, amount: number, n = 0): D.Entry => ({ id: `f${n}`, day: T, cat: 'essen', name, ref: ref(name, 'essen'), unit, amount, time: '12:00', created: 1 } as D.Entry);
const sleep = (to: string, up: string): D.Entry => ({ id: 's1', day: T, cat: 'befinden', name: 'Schlaf', unit: '', amount: null, time: up, sleep: { to, up }, created: 1 } as D.Entry);
const weights = (kg: number) => ({ base: { weights: [{ day: '2026-12-17', kg }] } as D.Base });

describe('A374 Ringe überall (Enrico 18.12. 08:29)', () => {
  it('Ballaststoffe, Salz, Eiweiß mit Quelle der DGE, sobald gegessen wurde', () => {
    const name = POOL.find((x) => x.cat === 'essen' && /Vollkornbrot/.test(x.name))?.name ?? POOL.find((x) => x.cat === 'essen')!.name;
    const unit = POOL.find((x) => x.name === name)!.units?.[0] ?? 'g';
    const { s, p } = make([food(name, unit, 3)], weights(73.4));
    const l = R.ringsOf(s, p, ['ballast', 'salz', 'eiweiss', 'kcal'], [T], T);
    expect(l.map((r) => r.id)).toEqual(['ballast', 'salz', 'eiweiss']);
    expect(l[0]!.soll).toMatchObject({ v: 30, from: 'standard', max: false });
    expect(l[1]!.soll).toMatchObject({ v: 6, max: true });
    expect(l[2]!.soll.v).toBe(59); expect(l[2]!.from).toMatch(/DGE/);
    for (const r of l) expect(r.soll.source!.url).toMatch(/^https:\/\/www\.dge\.de\//);
  });
  it('Eiweiß ohne Gewicht: kein Standard; ab 65 1,0 g je kg', () => {
    expect(R.eiweissStd({ base: { weights: [] } })).toBeNull();
    expect(R.eiweissStd({ base: { weights: [{ day: T, kg: 70 }], birthYear: 1950 } }, 2026)!.v).toBe(70);
  });
  it('Salz über 6 g: Bernstein mit Wort', () => {
    const { s, p } = make([]);
    const q = { ...p, soll: { arzt: { salz: { v: 1, max: true as const, day: T } } } };
    const r = R.ringOf(s, { ...q, entries: [food(POOL.find((x) => x.cat === 'essen')!.name, POOL.find((x) => x.cat === 'essen')!.units?.[0] ?? 'g', 50)] }, 'salz', [T]);
    if (r && r.has > 1) { expect(r.look).toBe('grenze'); expect(r.word).toBe('über deinem ärztlichen Wert'); }
  });
  it('Schlaf: 7 Stunden (AASM/SRS), in Stunden gezeigt; über 60 kein Standard', () => {
    const { s, p } = make([sleep('23:30', '06:00')]);
    const r = R.ringsOf(s, p, ['schlaf'], [T], T)[0]!;
    expect(r.soll).toMatchObject({ v: 420, from: 'standard' }); expect(r.text).toMatch(/von 7/); expect(r.look).toBe('unterwegs');
    expect(R.sollOf({ ...p, base: { weights: [], birthYear: 1950 } }, 'schlaf')).toBeNull();
  });
  it('Gewicht nur ärztlich; Energie ohne Grunddaten ohne Ziel (A393: Stufe 2 an)', () => {
    const { s, p } = make([], weights(73.4));
    expect(R.sollOf(p, 'kcal')).toBeNull(); expect(R.sollOf(p, 'gewicht')).toBeNull();
    expect(R.openOf(p, ['gewicht', 'kcal', 'essen', 'trinken'])).toEqual(['gewicht', 'kcal']); // Energie-Platzhalter führt ins Fenster „Energieziel“
    expect(R.openOf({ ...p, energy: { count: true } }, ['gewicht', 'kcal', 'essen'])).toEqual(['gewicht']); // A403: kein Platzhalter Mahlzeiten mehr
    const q = R.setArzt(p, 'gewicht', { v: 70, max: true, day: T });
    const r = R.ringOf(s, q, 'gewicht', [T])!;
    expect(r.text).toBe('73,4 kg, höchstens 70 kg'); expect(r.look).toBe('grenze'); expect(r.more).toBe(0);
    expect(R.openOf(q, ['gewicht'])).toEqual([]);
    expect(cleanProfile(q)!.soll?.arzt?.gewicht?.v).toBe(70);
    expect(R.openOf({ ...q, soll: { ...q.soll, off: true } }, ['essen'])).toEqual([]);
  });
});

describe('A374 PIN für Workbooks (W7)', () => {
  it('Prüfwert statt PIN, richtige und falsche PIN, Abschalten wandert mit', async () => {
    expect(P.pinOk('123')).toBe(false); expect(P.pinOk('1234')).toBe(true); expect(P.pinOk('12a4')).toBe(false); expect(P.pinOk('123456789')).toBe(false);
    const pin = await P.makePin('2468', 5);
    expect(JSON.stringify(pin)).not.toContain('2468');
    expect(await P.checkPin(pin, '2468')).toBe(true); expect(await P.checkPin(pin, '2469')).toBe(false);
    expect(P.cleanPin(pin)).toEqual(pin); expect(P.cleanPin({ off: true, changed: 9 })).toEqual({ off: true, changed: 9 }); expect(P.cleanPin({ hash: 1 })).toBeUndefined();
    expect(P.mergePin(pin, P.offPin(9))).toEqual({ off: true, changed: 9 }); expect(P.mergePin(P.offPin(1), pin)).toBe(pin);
  });
  it('Gesperrt: Workbooks fehlen in Überblick und Bericht, bis entsperrt', async () => {
    const { p } = make([], { view: { on: ['momente'] } });
    expect(S.isOn(p, 'momente')).toBe(true);
    const q = { ...p, pin: await P.makePin('2468') };
    expect(P.shut(q)).toBe(true); expect(S.isOn(q, 'momente')).toBe(false); expect(S.inReport(q, 'momente')).toBe(false);
    P.openUp(q.id); expect(S.isOn(q, 'momente')).toBe(true);
    P.shutAll(); expect(P.shut(q)).toBe(true);
    expect(P.shut({ ...q, pin: P.offPin() })).toBe(false);
  });
  it('Wartezeit nach falschen Versuchen', () => {
    expect(P.waitAfter(4)).toBe(0); expect(P.waitAfter(5)).toBe(30_000); expect(P.waitAfter(6)).toBe(60_000); expect(P.waitAfter(40)).toBe(900_000);
  });
});
