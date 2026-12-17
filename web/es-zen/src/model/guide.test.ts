import { describe, expect, it } from 'vitest';
import * as G from './guide';

const src = import.meta.glob<string>(['../ui/*.tsx', '../App.tsx'], { query: '?raw', import: 'default', eager: true });
const all = Object.values(src).join('\n');
/** kleiner Baum statt Browser: jedes Element kennt nur Klassen und Beschriftung */
interface N { c: string[]; l: string; up: N | null }
const node = (c: string, l = '', up: N | null = null): N => ({ c: c.split(' '), l, up });
const fits = (e: N, css: string) => css.split(',').some((s) => e.c.includes(s.trim()));
const spot: G.Spot<N> = {
  closest: (e, css) => { for (let x: N | null = e; x; x = x.up) if (fits(x, css)) return x; return null; },
  label: (e) => e.l, inside: (a, b) => { for (let x = a.up; x; x = x.up) if (x === b) return true; return false; },
};
const at = (e: N, place: string) => G.explain(e, place, spot, (x) => x.up)?.topic.id;

describe('A366 ES-zen: Hilfe, Rundgang, Erklären', () => {
  it('Kennungen einmalig, Gruppen, Fenster und Rundgänge bekannt', () => {
    expect(new Set(G.TOPICS.map((t) => t.id)).size).toBe(G.TOPICS.length);
    const g = G.GROUPS.map((x) => x.id);
    expect(G.TOPICS.filter((t) => !g.includes(t.g) || (t.in ?? []).some((p) => !G.PLACES[p])).map((t) => t.id)).toEqual([]);
    expect(Object.values(G.TOURS).flat().filter((id) => !G.topicOf(id)?.at)).toEqual([]);
    expect(g.filter((id) => !G.TOPICS.some((t) => t.g === id))).toEqual([]);
  });
  it('jedes Fenster der App hat einen Eintrag in der Hilfe', () => {
    const names = all.split('<Sheet ').slice(1).flatMap((s) => {
      const of = (k: string) => new RegExp(`^[^\\n]*?\\b${k}=(?:"([^"]+)"|\\{([^\\n]*?)\\}(?= |>))`).exec(s);
      const m = of('place') ?? of('title');
      return m?.[1] ? [m[1]] : [...(m?.[2] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]!).filter((n) => /^[A-ZÄÖÜ]/.test(n));
    });
    expect(names.length).toBeGreaterThan(30);
    const inner = ['Hilfe', 'Feedback zu ES-zen'];
    expect([...new Set(names)].filter((n) => !G.PLACES[n] && !inner.includes(n))).toEqual([]);
  });
  it('Genaues vor Allgemeinem, innerste Stelle zuerst, Beschriftung zählt', () => {
    const dial = node('.dial'); expect(at(dial, 'Menü')).toBe('mn-look'); expect(at(dial, 'Gewicht')).toBe('al-dial');
    const card = node('.card'); const chart = node('.chart', '', card); expect(at(chart, 'p:over')).toBe('ov-chart'); expect(at(card, 'p:over')).toBe('ov-card');
    expect(at(node('.btn', 'Als Datei sichern'), 'Menü')).toBe('mn-save'); expect(at(node('.btn', 'etwas Neues'), 'Menü')).toBeUndefined();
    const box = node('.grow', 'Notiz'); expect(at(node('button .grow__foot .btn', 'Einsprechen', box), 'Eintragen')).toBe('al-note');
  });
  it('Suche: ohne Umlaute, alle Wörter, Name zuerst', () => {
    expect(G.findTopics('')).toEqual([]); expect(G.findTopics('fragebogen')[0]!.name).toMatch(/^Frageb/);
    expect(G.findTopics('Kennwort').map((t) => t.id)).toContain('sy-pass'); expect(G.findTopics('gerate abgleich').length).toBeGreaterThan(0); expect(G.findTopics('xyzzy')).toEqual([]);
  });
  it('Schutzregeln (Doc A362): kein Rat zum Aufhören oder Wenigeressen, nichts nach Doppelminus', () => {
    const t = [...G.TOPICS.map((x) => `${x.what} ${x.how ?? ''}`), ...Object.values(G.PLACES).map((p) => p.about)].join('\n');
    expect(t).not.toMatch(/hör(e)? (sofort |einfach )?auf|iss weniger|trink weniger|setz\w* .* ab\b/i); expect(t).toContain('rät dabei nie, weniger zu essen'); expect(t).not.toMatch(/[–—]/);
  });
});
