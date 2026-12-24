/** A493 (F-288, F-80): auffällige Frage „Anmeldung speichern?“ und Schutz vor dem Absturz, wenn eine Seite sich selbst schließt. Ablauf: desktop/pruefen/schliessen.mjs */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string): string => readFileSync(f, 'utf8');
const css = read('src/App.css');

describe('A493 Leiste „Anmeldung speichern?“', () => {
  const regel = /\.pwbar \{ --ask: (#\w{6}); --ask-ink: (#\w{6});[^}]*\}/.exec(css);
  it('trägt eine feste Signalfarbe, nicht den Akzent (der ist oft silbergrau)', () => {
    expect(regel).not.toBeNull();
    expect(regel![0]).toContain('background: var(--ask)');
    expect(regel![0]).not.toContain('--accent');
  });
  it('Schrift darauf mindestens 7 : 1, auch umgekehrt auf „Speichern“', () => {
    const hell = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
    const [a, b] = [hell(regel![1]), hell(regel![2])];
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThan(7);
  });
  it('leuchtet nur, wenn Bewegung erlaubt ist', () => {
    const ab = css.indexOf('.pwbar { animation');
    expect(css.lastIndexOf('@media (prefers-reduced-motion: no-preference)', ab)).toBeGreaterThan(ab - 120);
  });
});

describe('A493 Seite schließt sich selbst (Electron 56288)', () => {
  it('window.close() tut in fremden Seiten nichts', () => expect(read('../desktop/e-sources/anmeldung.js')).toMatch(/executeInMainWorld\(\{ func: \(\) => \{ window\.close = /));
  it('kommt eine Seite daran vorbei, nimmt E-Sources sie sofort weg', () => expect(read('src/workspace/webPage.ts')).toMatch(/addEventListener\('close', \(\) => \{\s*view\.remove\(\);/));
});
