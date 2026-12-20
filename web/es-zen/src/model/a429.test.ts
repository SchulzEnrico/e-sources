/** A429 (F-282): beim Prüfen von A428 gefunden – Schlaf unter „Befinden“ hatte kein Kachel-Menü, unter „Arbeit und Erholung“ schon */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import { TOPICS } from './guide';

describe('A429 Schlaf unter „Befinden“', () => {
  it('öffnet dasselbe Kachel-Menü (FixedMenu, t:schlaf) wie unter „Arbeit und Erholung“, mit eigener Zeile darunter', () => {
    expect(app).toMatch(/onMenu=\{t === SLEEP_TILE \? \(\) => setOpen\(\{ kind: 'fixmenu', key: 't:schlaf', sub: 'Kachel Befinden' \}\)/);
    expect(app).not.toMatch(/t === SLEEP_TILE \? undefined/);
    expect(app).toMatch(/sub=\{open\.sub \?\? \(open\.key\.startsWith\('v:'\)/);
  });
  it('die Hilfe nennt beide Stellen', () => {
    expect(TOPICS.find((g) => g.id === 'ka-pin')!.how).toMatch(/unter „Befinden“ und unter „Arbeit und Erholung“/);
  });
});

describe('A429 „Ärztliche Empfehlungen“ – Zurück nur dorthin, woher es kam', () => {
  it('aus dem Menü und aus „Was mir guttut“ mit Zurück, sonst ohne (Esc/X führen zurück auf die Seite)', () => {
    expect(app).toMatch(/\{ kind: 'arzt'; from\?: 'menu' \| 'good' \}/);
    expect(app).toMatch(/kind === 'friends' \|\| kind === 'arzt' \? \{ kind, from: 'menu' \}/);
    expect(app).toMatch(/onBack=\{open\.from === 'menu' \? \(\) => setOpen\(\{ kind: 'menu' \}\) : open\.from === 'good' \? \(\) => setOpen\(\{ kind: 'good' \}\) : undefined\}/);
    expect(app).toMatch(/onMeds=\{\(\) => setOpen\(\{ kind: 'arzt', from: 'good' \}\)\}/);
  });
});
