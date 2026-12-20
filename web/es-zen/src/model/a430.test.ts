/** A430 (F-282): beim Prüfen von A429 gefunden – Zurück aus einem Fenster des Menüs setzte den Fokus auf das X des Menüs statt auf den Eintrag, aus dem man kam */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import sheets from '../ui/ProfileSheets.tsx?raw';

const menu = sheets.slice(sheets.indexOf('export function MenuSheet'));

describe('A430 Fokus beim Zurück ins Menü', () => {
  it('App merkt sich den Eintrag (menuAt) und gibt ihn dem Menü; der Knopf im Kopf öffnet das Menü ohne Merker', () => {
    expect(app).toMatch(/const menuAt = useRef\(''\)/);
    expect(app).toMatch(/onClick=\{\(\) => \{ menuAt\.current = ''; setOpen\(\{ kind: 'menu' \}\); \}\}/);
    expect(app).toMatch(/<MenuSheet [^>]*at=\{menuAt\.current\}[^>]*go=\{\(kind\) => \{ menuAt\.current = kind; setOpen\(/);
  });
  it('jeder Eintrag im Menü, der ein Fenster öffnet, trägt data-go und bekommt beim Zurück data-first (Fokus durch Sheet)', () => {
    const gos = [...menu.matchAll(/onClick=\{\(\) => props\.go\('(\w+)'\)\}/g)];
    expect(gos.length).toBeGreaterThanOrEqual(15);
    for (const g of gos) expect(menu).toContain(`{...at('${g[1]}')} onClick={() => props.go('${g[1]}')}`);
    expect(menu).toMatch(/props\.at === k \? \{ 'data-go': k, 'data-first': true \}/);
    expect(menu).toMatch(/scrollIntoView\(\{ block: 'nearest' \}\)/);
  });
});
