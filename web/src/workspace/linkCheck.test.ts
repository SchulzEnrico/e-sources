import { describe, expect, it } from 'vitest';
import { checkLinks, checkable, linkSummary, linkTargets } from './linkCheck';

/** V206 (F-38): Erreichbarkeit der Sources prüfen. */
describe('V206 Erreichbarkeit prüfen', () => {
  it('nur http(s), ohne Doppelte', () => {
    expect(checkable('https://de.wikipedia.org/wiki/Hamburg')).toBe(true);
    expect(checkable('about:blank')).toBe(false);
    expect(checkable('file:///Users/x.pdf')).toBe(false);
    expect(linkTargets(['https://a.de', ' https://a.de ', 'note:1', 'http://b.de/x'])).toEqual(['https://a.de', 'http://b.de/x']);
  });
  it('Ergebnis je Adresse, Fortschritt, höchstens n gleichzeitig', async () => {
    let busy = 0;
    let most = 0;
    const steps: string[] = [];
    const probe = async (url: string) => {
      busy++;
      most = Math.max(most, busy);
      await new Promise((r) => setTimeout(r, 5));
      busy--;
      return !url.includes('weg');
    };
    const r = await checkLinks(['https://a.de', 'https://weg.de', 'https://c.de', 'https://d.de', 'https://e.de', 'mailto:x@y.de'], {
      probe,
      parallel: 2,
      onProgress: (d, t) => steps.push(`${d}/${t}`),
    });
    expect(most).toBe(2);
    expect(r.get('https://weg.de')).toBe('down');
    expect(r.get('https://a.de')).toBe('ok');
    expect(r.get('mailto:x@y.de')).toBe('skip');
    expect(linkSummary(r)).toEqual({ ok: 4, down: 1, skip: 1 });
    expect(steps[0]).toBe('0/5');
    expect(steps[steps.length - 1]).toBe('5/5');
  });
  it('Zeitlimit zählt als nicht erreichbar, Fehler in der Abfrage auch', async () => {
    const slow = (_u: string, signal: AbortSignal) => new Promise<boolean>((res) => signal.addEventListener('abort', () => res(false)));
    const r = await checkLinks(['https://langsam.de'], { probe: slow, timeout: 10 });
    expect(r.get('https://langsam.de')).toBe('down');
    const bad = await checkLinks(['https://x.de'], { probe: async () => { throw new Error('x'); } });
    expect(bad.get('https://x.de')).toBe('down');
  });
  it('Abbrechen lässt den Rest ungeprüft', async () => {
    const ctl = new AbortController();
    const probe = async () => (ctl.abort(), true);
    const r = await checkLinks(['https://a.de', 'https://b.de', 'https://c.de'], { probe, parallel: 1, signal: ctl.signal });
    expect(linkSummary(r)).toEqual({ ok: 0, down: 0, skip: 3 });
  });
});
