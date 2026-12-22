/** A465 (F-200, Doc A464 Weg B): Erweiterung zum Untersuchen fremder Seiten, Ändern in der Ansicht, Fokus nach „</>“ aus */
import { describe, expect, it } from 'vitest';
// @ts-expect-error – Bauskript ohne Typen
import { MANIFEST, abgelegt, bauen } from '../../scripts/erweiterung.mjs';
import { homeOf } from '../erweiterung/schutz';
import { isInspectView } from './inspect';
import { INSPECT_V, splitValue, unsafeAttr } from './inspectAgent';
import { cleanEv } from './inspectLink';
import { INSPECT_TEXT } from './terms';

const files = abgelegt() as Record<string, string>;
const src = import.meta.glob(['../erweiterung/*.ts', './inspectAgent.ts', './inspectLink.ts', '../components/{Inspector,PanelFrame}.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const cut = (s: string, a: string, b: string) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

describe('A465 Erweiterung „E-Sources Untersuchen“', () => {
  it('der Ordner zum Laden entspricht dem Quelltext (sonst: npm run erweiterung)', async () => {
    const neu = (await bauen()) as Record<string, string>;
    expect(neu).toEqual(files);
  });
  it('verlangt keine weiteren Rechte und keinen Hintergrunddienst', () => {
    for (const k of ['permissions', 'host_permissions', 'optional_permissions', 'background', 'web_accessible_resources', 'externally_connectable']) expect(MANIFEST).not.toHaveProperty(k);
  });
  it('nur direkt in E-Sources tätig', () => {
    expect(homeOf(['https://schulzenrico.github.io'])).toBe('https://schulzenrico.github.io');
    expect(homeOf(['http://localhost:2910'])).toBe('http://localhost:2910');
    for (const o of [[], ['https://boese.example'], ['https://schulzenrico.github.io.boese.example'], ['https://boese.example', 'https://schulzenrico.github.io']]) expect(homeOf(o)).toBeNull();
  });
  it('speichert nichts, geht nicht ins Netz, führt keinen Text als Code aus, antwortet nie an alle', () => {
    const all = Object.entries(files).filter(([k]) => k.endsWith('.js')).map(([, t]) => t).join('\n');
    expect(all).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|chrome\.|\beval\(|new Function|innerHTML|insertAdjacentHTML|document\.write/);
    expect(all).not.toMatch(/postMessage\([^)]*['"]\*['"]/);
    const leser = src['../erweiterung/leser.ts'];
    expect(leser).toContain('e.source !== window.parent || e.origin !== home');
    expect(leser).toContain('stopImmediatePropagation');
  });
});

describe('A465 Ändern in der Ansicht', () => {
  it('Programmcode kommt nicht in die Seite', () => {
    expect(unsafeAttr('a', 'onclick', 'x()')).toBe(true);
    expect(unsafeAttr('a', 'href', ' java\nscript:alert(1)')).toBe(true);
    expect(unsafeAttr('iframe', 'srcdoc', '<p>')).toBe(true);
    expect(unsafeAttr('iframe', 'src', 'data:text/html,x')).toBe(true);
    expect(unsafeAttr('script', 'src', 'https://x.example/a.js')).toBe(true);
    expect(unsafeAttr('a', 'href', 'https://x.example/')).toBe(false);
    expect(unsafeAttr('p', 'class', 'a b')).toBe(false);
  });
  it('Werte mit !important und Strichpunkt', () => {
    expect(splitValue(' red !important; ')).toEqual({ value: 'red', important: true });
    expect(splitValue('1px solid')).toEqual({ value: '1px solid', important: false });
  });
  it('jede Ablehnung hat einen Satz, die Ansicht „Ändern“ gibt es', () => {
    expect(Object.keys(INSPECT_TEXT.refused).sort()).toEqual(['code', 'gone', 'name', 'value']);
    expect(isInspectView('edit')).toBe(true);
    expect(INSPECT_TEXT.views.edit).toBe('Ändern');
  });
  it('Slot zu heißt: nicht mehr lesen', () => {
    const d = cut(src['./inspectAgent.ts'], 'const detach = ', '\n  };');
    for (const x of ['watch.disconnect()', 'pick(false)', 'emit = null', 'want = null']) expect(d).toContain(x);
    expect(cut(src['./inspectLink.ts'], 'export function linkExt', '\n}')).toContain("{ t: 'stop' }");
  });
});

describe('A465 Antworten aus der Seite werden geprüft', () => {
  it('Unbekanntes fällt weg, Falsches wird zurechtgeschnitten', () => {
    for (const x of [null, 'ready', {}, { t: 'x' }, { t: 'refused', why: 'constructor' }]) expect(cleanEv(x)).toBeNull();
    expect(cleanEv({ t: 'ready', v: INSPECT_V, root: 'n1', open: ['n1', 5] })).toEqual({ t: 'ready', v: INSPECT_V, root: 'n1', open: ['n1'] });
    expect(cleanEv({ t: 'rows', rows: [{ key: 'n1', label: { a: 1 }, depth: -4, hasKids: 'ja' }, null] })).toEqual({ t: 'rows', rows: [{ key: 'n1', label: '', depth: 1, hasKids: false }] });
    expect(cleanEv({ t: 'log', list: [{ level: 'error', text: 'a', at: 1 }, { level: 'boese', text: 'b' }] })).toEqual({ t: 'log', list: [{ level: 'error', text: 'a', at: 1 }] });
    const el = cleanEv({ t: 'el', el: { key: 'n2', cs: { color: 7 }, w: NaN } });
    expect(el).toMatchObject({ t: 'el', el: { key: 'n2', label: '', w: 0, chain: [], texts: [], attrs: [], hidden: false } });
  });
});

describe('A465 „</>“ ausschalten im schmalen Portal', () => {
  it('der Fokus geht auf „☰“, nicht ins Adressfeld', () => {
    expect(cut(src['../components/PanelFrame.tsx'], 'className="win__devbtn"', '</button>')).toContain(".ovf__knob') ?? null)");
  });
});
