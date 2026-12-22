/** A452 (Enrico 22.12.2026, 05:39 „kein Z App Symbol“): E-Sources und ES-zen lassen sich nebeneinander als App installieren */
import { describe, expect, it } from 'vitest';
import { sendBase } from './send';
import { windowUrl } from './windows';
import { isSelfUrl } from './workspace';

const read = (g: Record<string, unknown>) => JSON.parse(Object.values(g)[0] as string) as { id: string; start_url: string; scope: string };
const own = read(import.meta.glob('../../public/site.webmanifest', { query: '?raw', import: 'default', eager: true }));
const zen = read(import.meta.glob('../../es-zen/public/site.webmanifest', { query: '?raw', import: 'default', eager: true }));
const ROOT = 'https://schulzenrico.github.io/e-sources/';
const abs = (m: { start_url: string; scope: string }, at: string) => ({ start: new URL(m.start_url, at).href, scope: new URL(m.scope, at).href });

describe('A452 Zwei Apps unter einer Adresse', () => {
  it('der Bereich von E-Sources umfasst ES-zen und die Präsentation nicht, sonst bietet Chrome ES-zen nicht zum Installieren an', () => {
    const a = abs(own, ROOT); const z = abs(zen, `${ROOT}es-zen/`);
    expect(z.start.startsWith(a.scope)).toBe(false); expect(`${ROOT}praesentation/`.startsWith(a.scope)).toBe(false);
    expect(a.start.startsWith(a.scope)).toBe(true); expect(z.start.startsWith(z.scope)).toBe(true);
  });
  it('die Kennung bleibt die bisherige Startadresse: installierte Apps bleiben dieselbe App', () => {
    expect(new URL(own.id, new URL(ROOT).origin).href).toBe(ROOT);
  });
  it('mit „index.html“ in der Adresse bleiben weitere Fenster im Bereich, „Senden“ und der Schutz vor sich selbst gehen weiter', () => {
    const at = abs(own, ROOT).start; expect(windowUrl(at, 'w2').startsWith(at)).toBe(true); expect(sendBase(`${at}?x=1#y`, null)).toBe(at);
    expect(isSelfUrl(at, ROOT)).toBe(true);
  });
});
