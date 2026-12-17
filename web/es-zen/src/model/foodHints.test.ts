import { describe, expect, it } from 'vitest';
import * as D from './data';
import { foodNotes, foodWeek, naturalSugar } from './foodHints';
import { POOL } from './pool';
import { readTip, switchTip, tipsOf } from './tips';

const T = '2026-12-17'; const S = { foods: [] as D.Food[] };
const ref = (n: string) => POOL.find((i) => i.name === n)!; let k = 0;
const e = (n: string, grams: number, ago: number): D.Entry => ({ id: `e${k++}`, day: D.addDays(T, -ago), cat: ref(n).cat, name: n, ref: ref(n).id, unit: ref(n).base!, amount: grams, time: '12:00', created: k });
const base = (): D.Profile => D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#e4522c' }, [], { birthYear: 1980, weights: [] }))!;
const week = (make: (ago: number) => D.Entry[], days = 7): D.Profile => ({ ...base(), entries: Array.from({ length: days }, (_, i) => make(i + 1)).flat() });
const full = (ago: number) => [e('Vollkornbrot', 500, ago), e('Banane', 400, ago), e('Olivenöl', 60, ago)];
const sweet = (ago: number) => [...full(ago), e('Cola', 1000, ago)];
const titles = (p: D.Profile, day = T) => foodNotes(S, p, day, T).map((x) => x.id);

describe('Hinweise zu Zucker und gesättigten Fetten', () => {
  it('Obst, Gemüse und Milch zählen nicht als freier Zucker, Cola und Saft schon', () => {
    const n = (x: string) => naturalSugar(S, ref(x).id, x); expect([n('Banane'), n('Milch 3,5 %'), n('Cola'), n('Orangensaft'), n('Honig')]).toEqual([100, 5.2, 0, 0, 0]);
    const own = { foods: [{ id: 'x', name: 'Skyr Natur', cat: 'essen', base: 'g', created: 1 }, { id: 'y', name: 'Schokoriegel', cat: 'essen', base: 'g', created: 1 }] as D.Food[] }; expect([naturalSugar(own, 'x', ''), naturalSugar(own, 'y', '')]).toEqual([5.2, 0]);
    expect(foodWeek(S, week(full), T, T).zucker).toBeLessThan(5);
  });
  it('meldet sich erst über dem Richtwert und nennt nie Kalorien', () => {
    expect(titles(week(full))).toEqual([]); expect(titles(week(sweet))).toEqual(['zucker']); expect(titles(week((a) => [...full(a), e('Butter', 60, a)]))).toEqual(['gesf']);
    for (const x of foodNotes(S, week((a) => [...sweet(a), e('Butter', 80, a)]), T, T)) { expect(x.text).not.toMatch(/kcal|kalorie/i); expect(x.text).toContain('Iss deshalb nicht weniger'); expect(x.text).toContain('Geschätzt'); }
  });
  it('erst ab fünf von sieben Tagen; heute zählt noch nicht mit', () => {
    expect(titles(week(sweet, 4))).toEqual([]); expect(titles(week(sweet, 5))).toEqual(['zucker']); const p = { ...base(), entries: [0, 1, 2, 3, 4].flatMap(sweet) }; expect(titles(p)).toEqual([]);
  });
  it('schweigt bei wenig Essen, Untergewicht, unter 19 und ohne Nährwerte', () => {
    expect(titles(week((a) => [e('Brot', 60, a), e('Cola', 700, a)]))).toEqual([]); const p = week(sweet);
    expect(titles({ ...p, base: { ...p.base, height: 180, weights: [{ day: T, kg: 55 }] } })).toEqual([]); expect(titles({ ...p, base: { ...p.base, height: 180, weights: [{ day: T, kg: 75 }] } })).toEqual(['zucker']);
    expect(titles({ ...p, base: { ...p.base, birthYear: new Date().getFullYear() - 16 } })).toEqual([]); expect(titles({ ...p, numbers: false })).toEqual([]);
  });
  it('viel Energie, kleiner Anteil: kein Hinweis trotz mehr als 50 g', () => { expect(titles(week((a) => [...full(a), ...full(a), e('Cola', 600, a)]))).toEqual([]); });
  it('einzeln abschaltbar, nach „Gelesen“ vier Wochen Ruhe', () => {
    const p = week((a) => [...sweet(a), e('Butter', 80, a)]); const ids = (q: D.Profile, today = T) => tipsOf(S, q, [], today, today).map((x) => x.id); expect(ids(p)).toEqual(['zucker', 'gesf']);
    expect(ids(switchTip(p, 'zucker', false))).toEqual(['gesf']); expect(switchTip(switchTip(p, 'zucker', false), 'zucker', true).tips).toBeUndefined();
    expect(ids(readTip(p, 'gesf', T))).toEqual(['zucker']); expect(ids(readTip(p, 'gesf', D.addDays(T, -29)))).toEqual(['zucker', 'gesf']);
    expect(D.cleanProfile(JSON.parse(JSON.stringify(readTip(switchTip(p, 'zucker', false), 'gesf', T))))!.tips).toEqual({ off: ['zucker'], seen: { gesf: T } });
  });
});
