/** A492 (F-288): Frage „Speichern?“ auf Seiten mit gekapselten Feldern (Enrico 24.12. 10:26, GMX). Ablauf: desktop/pruefen/passwoerter.mjs */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string): string => readFileSync(f, 'utf8');

describe('A492 Anmeldung erkennen', () => {
  const seite = read('../desktop/e-sources/anmeldung.js');
  const main = read('../desktop/e-sources/main.js');
  it('sucht Felder nur über eingaben(), das auch in Bausteine sieht', () => {
    expect(seite).toContain('el.shadowRoot');
    expect(seite).not.toMatch(/querySelectorAll\('input/);
  });
  it('wartet nicht unbegrenzt auf eine Seite, die nie fertig lädt', () => expect(main).toMatch(/i < 4 && wc\.isLoadingMainFrame\(\)/));
  it('Schlüsselbund gesperrt: wird gesagt, ohne Passwort im Speicher', () => {
    expect(main).toContain("art: 'gesperrt'");
    expect(main).toContain("was === 'ja' && d.pw");
  });
  it('die Spur kennt nur Schritt, Uhrzeit und Seite', () => {
    const rufe = [...main.matchAll(/spur\(([^)]*)\)/g)].map((m) => m[1]);
    expect(rufe.length).toBeGreaterThan(6);
    for (const r of rufe) expect(r, r).not.toMatch(/\.name|neu\.pw|, d\./);
  });
});
