/** A532 (Enrico 26.12.2026, 10:05): „Eine Löschen-Auswahl sollte immer Rot sein. Global (auch bei ES-zen)“ */
import { describe, expect, it } from 'vitest';
import * as DE from './terms';

const own = { ...import.meta.glob('../components/*.tsx', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }) } as Record<string, string>;
const zen = import.meta.glob('../../es-zen/src/ui/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const says = (t: unknown): boolean => typeof t === 'string' && t.length < 45 && /löschen/i.test(t) && !/gelöscht|rückgängig/i.test(t);

/** Knöpfe mit einem Löschen-Text (fest oder aus terms.ts), die weder Papierkorb noch `data-del` tragen */
function plain(src: string): string[] {
  const alias = new Map<string, string>();
  for (const m of src.matchAll(/([A-Z][A-Z_0-9]+) as ([A-Za-z]+)\b/g)) alias.set(m[2]!, m[1]!);
  for (const m of src.matchAll(/const ([A-Za-z]+) = ([A-Z][A-Z_0-9]+);/g)) alias.set(m[1]!, m[2]!);
  const out: string[] = [];
  for (const m of src.matchAll(/<button\b((?:(?!<button\b)[\s\S])*?)<\/button>/g)) {
    const all = m[0]; const text = all.slice(all.lastIndexOf('>', all.length - 10) + 1, -9).trim();
    if (/data-del\b|name="trash"|'trash'/.test(all)) continue;
    const terms = [...text.matchAll(/\b([A-Za-z_]+)\.([A-Za-z]+)\b/g)].map((t) => (DE as unknown as Record<string, Record<string, unknown>>)[alias.get(t[1]!) ?? t[1]!]?.[t[2]!]);
    if (terms.some(says) || says(text.replace(/\{[^}]*\}/g, ''))) out.push(text);
  }
  return out;
}

const all = (list: Record<string, string>) => Object.entries(list).flatMap(([f, src]) => plain(src).map((t) => `${f.split('/').at(-1)}: ${t}`));
describe('A532 Löschen ist immer rot', () => {
  it('E-Sources', () => { expect(Object.keys(own).length).toBeGreaterThan(100); expect(all(own)).toEqual([]); });
  it('ES-zen', () => { expect(Object.keys(zen).length).toBeGreaterThan(20); expect(all(zen)).toEqual([]); });
});
