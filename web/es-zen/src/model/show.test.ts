import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as D from './data';
import * as H from './habits';
import * as S from './stats';
import { Show } from '../ui/Show';

vi.spyOn(console, 'error').mockImplementation(() => undefined); // React meldet nur, dass `useLayoutEffect` ohne Browser nichts tut
const T = '2026-12-17';
const entry = (id: string, o: Partial<D.Entry>): D.Entry => ({ id, day: T, cat: 'essen', name: 'Brot', unit: 'sch', amount: 2, time: '08:00', created: 1, ...o });
const base = D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#e4522c' }))!;
const p: D.Profile = {
  ...base, base: { birthYear: 1980, height: 180, weights: [{ day: '2026-12-15', kg: 80 }, { day: T, kg: 79.5 }] }, notes: { [T]: 'Geheime Notiz' },
  entries: [entry('a', {}), entry('b', { day: '2026-12-16', note: 'Nur für mich' }), ...Array.from({ length: 10 }, (_, i) => entry(`f${i}`, { cat: 'befinden', name: `Gefühl ${i}`, unit: 'stufe', amount: 3 }))],
  vitals: [{ id: 'v', day: T, time: '07:00', kind: 'rr', v: 185, v2: 115, when: 'in Ruhe', created: 1 }], aims: { essen: 3 },
  habitSet: { ok: { at: 1, v: H.CONSENT } }, habits: [{ id: 'h', day: T, time: '20:00', group: 'alk', name: 'Bier', n: 2, ml: 500, vol: 5, created: 1 }],
};
const html = (q: D.Profile, days: string[]) => renderToStaticMarkup(createElement(Show, { state: { ...D.EMPTY, profiles: [q] }, profile: q, days, want: (c) => S.isOn(q, c), onClose: () => undefined }));
const week = S.daysOf({ span: 'w' }, T);

describe('A370 ES-zen: Ansicht beim Arzttermin (E6)', () => {
  it('zeigt Kopf, Werte und Tag für Tag, einziger Knopf ist das X', () => {
    const h = html(p, week);
    for (const t of ['Bericht Probe', '11.12.2026 bis 17.12.2026', 'Geburtsjahr 1980', 'Größe 180 cm', '79,5 kg', 'Tag für Tag', '185 zu 115 mmHg', 'Gefühl 9']) expect(h).toContain(t);
    expect(h.match(/<button/g)).toHaveLength(1); expect(h).toMatch(/<button[^>]*aria-label="Schließen"/); expect(h).not.toMatch(/<(input|select|textarea|summary|a) /);
  });
  it('Notizen, Workbooks und Gewohnheiten nur, wenn sie angetippt sind', () => {
    const h = html(p, week); expect(h).not.toMatch(/Geheime Notiz|Nur für mich|Bier|Alkohol/);
    const all = html(S.toggleCat(S.toggleCat(p, 'notizen'), 'gewohn'), week); for (const t of ['Geheime Notiz', 'Nur für mich', 'Bier']) expect(all).toContain(t);
    expect(html(S.toggleCat(p, 'gewicht'), week)).not.toContain('79,5 kg');
  });
  it('keine Hinweise, Einordnungen oder Ziele, auch bei hohen Werten', () => {
    expect(html(S.toggleCat(p, 'gewohn'), week)).not.toMatch(/Sehr hoch|weicht|üblich|Quelle: <|ärztlich|dein Ziel|geschafft|Weniger ist/);
  });
  it('ein Tag: Summen und Zeilen, keine Grafik', () => {
    const h = html(p, [T]); expect(h).toContain('Tagesbericht Probe'); expect(h).toContain('17. Dezember 2026'); expect(h).not.toContain('role="slider"'); expect(h).not.toContain('Tag für Tag'); expect(h).toContain('08:00  Brot, 2 Scheiben');
  });
});
