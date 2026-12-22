/** A474: Der Rahmen nimmt die Hintergrundfarbe eigener Seiten an, fremde bleiben weiß. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { paperOf, solid } from './framePaper';

const files = import.meta.glob('../components/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const page = (html: string, body: string) => {
  const documentElement = { bg: html };
  const b = { bg: body };
  return { documentElement, body: b, defaultView: { getComputedStyle: (e: { bg: string }) => ({ backgroundColor: e.bg }) } } as unknown as Document;
};

describe('A474 Fläche hinter der Seite', () => {
  it('nimmt nur deckende Farben, erst html, dann body', () => {
    expect(solid('rgb(12, 12, 15)')).toBe('rgb(12, 12, 15)');
    expect(solid('rgba(0, 0, 0, 0)')).toBeNull();
    expect(paperOf(page('rgba(0, 0, 0, 0)', 'rgb(12, 12, 15)'))).toBe('rgb(12, 12, 15)');
    expect(paperOf(page('rgb(1, 2, 3)', 'rgb(12, 12, 15)'))).toBe('rgb(1, 2, 3)');
    expect(paperOf(page('rgba(0, 0, 0, 0)', 'rgba(9, 9, 9, 0.5)'))).toBeNull();
  });
  it('beide Arten von Seiten-Rahmen lesen die Farbe beim Laden', () => {
    expect(files['../components/KeptFrame.tsx']).toContain('readPaper(frame)');
    expect(files['../components/KeptFrame.tsx']).toContain('keepPaper(k.frame)');
    expect(files['../components/PanelFrame.tsx']).toContain('readPaper(e.currentTarget)');
  });
});

describe('A474 Kopfleiste in hellen Retro-Designs', () => {
  it('dunkle Schrift in allen elf Designs mit heller Leiste', () => {
    const css = readFileSync('src/App.css', 'utf8');
    const block = css.slice(css.indexOf('/* A474 (Enrico'), css.indexOf('/* V234 (F-255, PJ6)'));
    for (const t of ['win2000', 'winxp', 'aero', 'system7', 'macos9', 'aqua', 'snowleopard', 'next', 'beos', 'amiga', 'atari']) expect(block).toContain(`[data-theme='${t}']`);
    expect(block).toMatch(/:hover:not\(:disabled\),[\s\S]*?\{\s*color: #14161a;/);
  });
});
