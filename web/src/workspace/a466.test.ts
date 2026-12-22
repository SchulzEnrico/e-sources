/** A466 (F-200): beim Online-Prüfen von A465 gefunden – Markierung am falschen Element, Schild außerhalb, Fokus im Adressfeld */
import { describe, expect, it } from 'vitest';
import { markLabelAt, nodeMore } from './inspect';
import { cleanEv } from './inspectLink';
import { INSPECT_TEXT } from './terms';

const src = Object.values(import.meta.glob('../components/Inspector.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
const cut = (s: string, a: string, b: string) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

const el = (tag: string, attrs: Record<string, string>, text = '') => nodeMore(tag, (n) => attrs[n] ?? null, text);

describe('A466 Untersuchen-Slot', () => {
  it('jede Zeile im Baum sagt, woran man das Element erkennt (Enrico 13:04)', () => {
    expect(el('META', { name: 'description', content: 'Eine  Seite' })).toBe('description: Eine Seite');
    expect(el('meta', { property: 'og:title', content: 'T' })).toBe('og:title: T');
    expect(el('meta', { charset: 'utf-8' })).toBe('utf-8');
    expect(el('script', { src: 'https://x.example/js/app.js?v=1' })).toBe('app.js');
    expect(el('link', { rel: 'icon', href: '/a/b.ico' })).toBe('icon: b.ico');
    expect(el('button', {}, ' Download\n SVG ')).toBe('Download SVG');
    expect(el('button', { 'aria-label': 'Zu' })).toBe('Zu');
    expect(el('p', {}, 'x'.repeat(200)).length).toBeLessThanOrEqual(60);
  });
  it('Eingaben in Feldern stehen nie im Baum', () => {
    expect(el('input', { type: 'password', name: 'pw', value: 'geheim' })).toBe('password: pw');
  });
  it('Antworten mit und ohne die neue Angabe gelten (ältere Erweiterung)', () => {
    const r = { key: 'n1', label: 'meta', depth: 1, hasKids: false };
    expect(cleanEv({ t: 'rows', rows: [r] })).toEqual({ t: 'rows', rows: [r] });
    expect(cleanEv({ t: 'rows', rows: [{ ...r, more: 'x' }] })).toEqual({ t: 'rows', rows: [{ ...r, more: 'x' }] });
  });
  it('das Schild der Markierung bleibt im Portal', () => {
    expect(markLabelAt(100, 0)).toBe('above');
    expect(markLabelAt(0, 300)).toBe('below');
    expect(markLabelAt(0, 0)).toBe('in');
  });
  it('nach einem Wechsel der Ansicht ist das gewählte Element markiert', () => {
    expect(cut(src, '// A466: Mit dem Baum verschwindet', '[props.view]')).toContain('setHover(null);');
    expect(src).toContain('!e.currentTarget.contains(e.relatedTarget) && setHover(null)');
  });
  it('„Erneut versuchen“ bleibt stehen und meldet sich am Ort', () => {
    expect(cut(src, 'const retryNow = ', '\n  };')).toContain('again.current = true;');
    expect(src).toContain('if (manual) tell(T.tryFailed);');
    expect(INSPECT_TEXT.trying).toBeTruthy();
    expect(INSPECT_TEXT.tryFailed).toBeTruthy();
  });
  it('bevor der Inhalt wechselt, geht der Fokus auf das Rad „Ansicht“', () => {
    expect(cut(src, 'if (!manual) {', '}')).toContain('toWheel();');
    expect(src.indexOf('toWheel();\n      setNote')).toBeLessThan(src.indexOf("setState('ready')"));
  });
  it('Treffer, „Ändern …“ und „Setzen“ geben den Fokus weiter', () => {
    expect(cut(src, 'const takeHit = ', '\n  };')).toContain('.focus(');
    expect(cut(src, 'const toEdit = ', '\n  };')).toContain('focusQuiet(');
    expect(src).toContain('first.current?.focus();');
  });
});
