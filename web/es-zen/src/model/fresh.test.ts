import { describe, expect, it } from 'vitest';
import { isNewer, mainScript } from './fresh';

const page = (n: string) => `<head><link rel="modulepreload" href="/x.js"><script type="module" crossorigin src="/e-sources/es-zen/assets/index-${n}.js"></script></head>`;
describe('neue Fassung erkennen', () => {
  it('anderes Skript = neue Fassung', () => {
    expect(mainScript(page('AAA'))).toBe('/e-sources/es-zen/assets/index-AAA.js');
    expect(isNewer(mainScript(page('AAA')), mainScript(page('BBB')))).toBe(true);
    expect(isNewer(mainScript(page('AAA')), mainScript(page('AAA')))).toBe(false);
  });
  it('fremde Seite oder Fehlerseite zählt nicht', () => {
    expect(isNewer(mainScript(page('AAA')), mainScript('<h1>WLAN-Anmeldung</h1>'))).toBe(false);
    expect(isNewer(mainScript(page('AAA')), mainScript('<script type="module" src="/login.js"></script>'))).toBe(false);
  });
});
