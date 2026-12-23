/** A482: Gast-Modus (F-285) – Speicher nur im Arbeitsspeicher, eigene Apps ebenfalls als Gast, nur ein Fenster. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUT, asGuest, floatTop, guestSafe, guestUrl, isolate, memoryStorage } from './guestMode';
import { MINUTES, leftMs, unsent } from './guest';
import { clampPos } from './launcher';
import { GUEST_TEXT } from './terms';
import { deviceLabel } from './transfer';
import { zenRect } from './zenWindow';

const read = (f: string): string => readFileSync(f, 'utf8');
const ONLINE = 'https://schulzenrico.github.io/e-sources/';

describe('A482 F-285: Speicher als Gast', () => {
  it('verhält sich wie localStorage', () => {
    const s = memoryStorage();
    s.setItem('a', '1');
    s.setItem('b', '2');
    expect([s.length, s.key(1), s.key(2), s.getItem('a'), s.getItem('x')]).toEqual([2, 'b', null, '1', null]);
    s.removeItem('a');
    expect(s.getItem('a')).toBeNull();
    s.clear();
    expect(s.length).toBe(0);
  });
  it('tauscht den Speicher und trennt alles, was Spuren hinterlässt oder andere Tabs erreicht', () => {
    const heard: string[] = [];
    const real = memoryStorage();
    real.setItem('esource.workspace.v8', 'Besitzer');
    const w: Record<string, unknown> & { addEventListener: (t: string, f: (e: Event) => void) => void } = {
      localStorage: real, sessionStorage: memoryStorage(), addEventListener: (t) => void heard.push(t),
    };
    for (const k of CUT) w[k] = () => undefined;
    isolate(w);
    expect((w.localStorage as Storage).getItem('esource.workspace.v8')).toBeNull();
    (w.localStorage as Storage).setItem('esource.gist.v1', 'Schlüssel');
    expect(real.getItem('esource.gist.v1')).toBeNull();
    for (const k of CUT) expect(w[k], k).toBeUndefined();
    expect(heard).toEqual(['storage']);
  });
  it('bricht ab, wenn der Browser den Tausch nicht zulässt', () => {
    const w = {};
    Object.defineProperty(w, 'localStorage', { value: memoryStorage(), configurable: false });
    expect(() => isolate(w)).toThrow();
  });
  it('steht in main.tsx vor allen anderen Importen und hat selbst keine', () => {
    expect(/^import .*$/m.exec(read('src/main.tsx'))?.[0]).toContain('./workspace/guestMode');
    expect(read('src/workspace/guestMode.ts')).not.toMatch(/^import /m);
  });
});

describe('A482 F-285: Adressen und Fenster', () => {
  it('die Adresse der Anmeldung trägt nichts anderes mit', () => {
    expect(guestUrl(`${ONLINE}?win=zwei&open=https://x.de#geheim`)).toBe(`${ONLINE}?gast`);
  });
  it('eigene Apps öffnen sich als Gast, fremde Seiten und das Portfolio bleiben', () => {
    expect(guestSafe(`${ONLINE}es-zen/`, true, ONLINE)).toBe(`${ONLINE}es-zen/?gast`);
    expect(guestSafe(`${ONLINE}?win=zwei`, true, ONLINE)).toBe(`${ONLINE}?win=zwei&gast`);
    for (const u of ['https://schulzenrico.github.io/', 'https://github.com/e-sources', 'mailto:x@example.org']) expect(guestSafe(u, true, ONLINE)).toBe(u);
    expect(guestSafe(`${ONLINE}es-zen/`, false, ONLINE)).toBe(`${ONLINE}es-zen/`);
  });
  it('schwebende Fenster bleiben unter der Gast-Leiste, sonst ändert sich nichts', () => {
    expect([floatTop(8, true), floatTop(8, false)]).toEqual([90, 8]);
    expect(clampPos(20, 2, 300, 300, 1400, 900)).toEqual({ x: 20, y: 8 });
    expect(zenRect({ x: 20, y: 2, w: 420, h: 700 }, 1400, 900).y).toBe(8);
  });
  it('ohne ?gast ist alles wie bisher', () => {
    expect(asGuest()).toBe(false);
    expect(deviceLabel('Macintosh', false)).toBe('Mac');
    expect([unsent(), leftMs()]).toEqual([false, Infinity]);
  });
  it('jeder eingebettete Rahmen einer eigenen App nimmt die sichere Adresse', () => {
    expect(read('src/components/ZenFloat.tsx')).toContain('src={guestSafe(ZEN_URL)}');
    expect(read('src/components/PanelFrame.tsx')).toContain('src={guestSafe(t.url)}');
  });
  it('Zeiten wie in ES-zen, lesbar benannt', () => {
    expect(MINUTES.map(GUEST_TEXT.minutes)).toEqual(['5 Minuten', '15 Minuten', '30 Minuten', '1 Stunde', '4 Stunden', 'Arbeitstag (10 Stunden)']);
  });
});

describe('A482 F-07: Ein Desk behält seine Größe auf einem Monitor, der breiter als der Hauptbildschirm ist', () => {
  it('die Größe wird nach dem Anlegen noch einmal gesetzt, vor „maximiert“', () => {
    const all = read('../desktop/e-sources/main.js');
    const s = all.slice(all.indexOf('function zeigeDesk('));
    const at = s.indexOf('f.setBounds({ x: l.x, y: l.y, width: l.width, height: l.height })');
    expect(at).toBeGreaterThan(s.indexOf('const f = new BrowserWindow'));
    expect(at).toBeLessThan(s.indexOf('if (l.voll) f.maximize()'));
  });
});
