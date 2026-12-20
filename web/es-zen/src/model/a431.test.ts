/** A431 (F-282): beim Prüfen von A430 gefunden – „Wenn es zu viel wird“ und „Was mir guttut“ hatten immer einen Zurück-Pfeil ins Menü (auch aus Medikamente, Befinden, Überblick), und Zurück zwischen zwei Fenstern setzte den Fokus aufs X statt auf den Knopf, von dem man kam (Lehre 296/297) */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import sheet from '../ui/Sheet.tsx?raw';

describe('A431 Rückweg und Fokus zwischen Fenstern', () => {
  it('Sheet merkt den Knopf je Fenster (rememberFocus) und setzt beim Zurück den Fokus darauf; Schließen vergisst alles', () => {
    expect(sheet).toMatch(/export function rememberFocus\(\)/);
    expect(sheet).toMatch(/export function forgetFocus\(\)/);
    expect(sheet).toMatch(/backAt\.get\(place\)/);
    expect(sheet).toMatch(/t\.focus\(\{ preventScroll: true \}\); t\.scrollIntoView\(\{ block: 'nearest' \}\)/);
    expect(app).toMatch(/const close = \(\) => \{ forgetFocus\(\);/);
  });
  it('Unterfenster nehmen den Stand des Fensters mit (up) und den gemerkten Knopf (child)', () => {
    expect(app).toMatch(/const child = \(next: Open\) => \{ rememberFocus\(\); setOpen\(next && open \? \{ \.\.\.next, up: open \}/);
    expect(app).toContain("onGood={() => child({ kind: 'good', from: 'help' })}");
    expect(app).toContain("onMeds={() => child({ kind: 'arzt', from: 'good' })}");
    expect(app).toContain("onFriends={(start) => child({ kind: 'friends', from: 'get', start })}");
    expect(app).toContain("setOpen(open.up ?? { kind: 'good' })");
    expect(app).toContain("setOpen(open.up ?? { kind: 'getshare' })");
    for (const k of ['onEdit={() => { rememberFocus();', 'onSwap={() => { rememberFocus();', 'onShare={() => { rememberFocus();']) expect(app).toContain(k);
  });
  it('Hilfe und „Was mir guttut“ zeigen Zurück nur, wenn sie aus einem anderen Fenster kamen – nie ins nie geöffnete Menü', () => {
    expect(app).toMatch(/kind === 'arzt' \|\| kind === 'help' \|\| kind === 'good' \? \{ kind, from: 'menu' \}/);
    expect(app).toMatch(/<HelpSheet [^\n]*onBack=\{open\.from \? \(\) => setOpen\(open\.up \?\? \(open\.from === 'menu'/);
    expect(app).toMatch(/<GoodSheet [^\n]*onBack=\{open\.from \? \(\) => setOpen\(open\.up \?\?/);
    expect(app).not.toMatch(/<HelpSheet [^\n]*onBack=\{\(\) => setOpen\(\{ kind: 'menu' \}\)\}/);
    expect(app).toContain("setOpen({ kind: 'help', from: 'tests' })");
  });
});
