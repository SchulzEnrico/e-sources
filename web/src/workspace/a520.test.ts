/** A520 (F-153, NF-03): Cockpit ohne Maus – Knöpfe sichtbar, Rad „Nur dieses Portal | Ganzer Slot“ beim Verschieben */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import src from '../components/Overview.tsx?raw';
import { RADAR_TEXT } from './terms';

const css = readFileSync('src/App.css', 'utf8');

describe('A520 Cockpit mit dem Finger', () => {
  it('Knöpfe, die erst beim Darüberfahren erscheinen, sind ohne Maus immer sichtbar', () => {
    const block = css.slice(css.indexOf('/* A520: Ohne Maus'), css.indexOf('/* A520: schmale Liste'));
    expect(block).toContain('@media (hover: none), (pointer: coarse)');
    expect(block).toMatch(/\.overview__tool \{ opacity: 1; min-width: 44px; min-height: 44px;/);
    for (const c of ['.fmedia__add', '.paper__logoTools', '.cover__picTools']) expect(block).toContain(c);
  });
  it('das Rad wechselt zwischen Portal und Slot, Tauschen gibt es nur beim ganzen Slot', () => {
    expect(RADAR_TEXT.moveOne).toBe('Nur dieses Portal');
    expect(RADAR_TEXT.moveWhole).toBe('Ganzer Slot');
    expect(src).toContain('const swaps = moving.whole ? canSwap : [];');
    expect(src).toContain('onWhole={both ? (whole) => setMoving({ id: moving.id, whole }) : undefined}');
  });
  it('Pfeiltasten am Rad drehen das Rad und springen nicht in die Liste, Esc schließt weiter', () => {
    expect(src).toContain("if (e.key !== 'Escape' && (e.target as HTMLElement).closest('.mwheel')) return;");
  });
});

describe('A520 Windows-App als Download (F-80)', () => {
  const page = readFileSync('public/windows/index.html', 'utf8');
  const flow = readFileSync('../.github/workflows/pages.yml', 'utf8');
  it('die Seite lädt nichts von fremden Servern und führt kein Skript aus', () => {
    expect(page).toContain("default-src 'none'");
    expect(page).not.toMatch(/<script|<iframe|src="https?:/);
    expect([...page.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1])).toEqual(['https://github.com/SchulzEnrico/e-sources/releases/latest/download/E-Sources-Windows.zip']);
  });
  it('nur der letzte Schritt darf veröffentlichen, und er führt keinen Code aus dem Repo aus', () => {
    expect(flow.match(/contents: write/g)).toHaveLength(1);
    const last = flow.slice(flow.indexOf('  windows-freigeben:'));
    expect(last).toContain('contents: write');
    expect(last).not.toMatch(/actions\/checkout|npm |node |--clobber/);
    expect(flow).toContain('npm ci --ignore-scripts');
  });
});
