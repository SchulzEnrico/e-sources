/** A473: Seiten-Rahmen heißen über `aria-label`, nie über `title` – sonst liegt der Tooltip über Reitern und Leiste. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const files = import.meta.glob('../components/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('A473 Name der Seiten-Rahmen', () => {
  it('kein iframe mit title, jedes mit aria-label', () => {
    let n = 0;
    for (const [file, text] of Object.entries(files))
      for (const [tag] of text.matchAll(/<iframe\b[\s\S]*?\/>/g)) {
        n++;
        expect(tag, file).not.toMatch(/\stitle=/);
        expect(tag, file).toMatch(/\saria-label=/);
      }
    expect(n).toBeGreaterThanOrEqual(5);
    const kept = files['../components/KeptFrame.tsx'];
    expect(kept).not.toMatch(/frame\.title/);
    expect(kept).toContain("(k.page?.view ?? k.frame!).setAttribute('aria-label', p.title)");
  });
});

describe('A473 Schild der Markierung bleibt in der Seite', () => {
  it('kennt den Platz links und rechts und rückt danach', () => {
    const insp = files['../components/Inspector.tsx'];
    expect(insp).toContain("'--mark-l'");
    expect(insp).toContain("'--mark-r'");
    expect(readFileSync('src/App.css', 'utf8')).toMatch(/\.insp__marklbl \{[^}]*max-width: calc\(var\(--mark-l\) \+ var\(--mark-r\)\)[^}]*translateX\(/);
  });
});
