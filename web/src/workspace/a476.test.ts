/** A476: Pillenform nur für echte Knöpfe – Flächen, Karten und Zeilen behalten ihre eigene Ecke (Bild „Pausiert“). */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css: string = readFileSync('src/App.css', 'utf8');
const rule = /main button:not\(\.pad \*([\s\S]*?)\) \{\s*border-radius: ([^;]+);/.exec(css);

describe('A476 runde Knöpfe auf dem Desk', () => {
  it('hohe Knöpfe werden nie oval', () => {
    expect(rule?.[2]).toBe('20px');
  });

  it('Flächen, Karten und Zeilen sind ausgenommen und haben im Code noch einen Knopf', () => {
    const names = [...(rule?.[1] ?? '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
    for (const must of ['win__paused', 'kcard__main', 'tdk__card', 'lc__card', 'bm-open', 'libnotes__open']) expect(names).toContain(must);
    const tsx = Object.values(import.meta.glob('../**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
    for (const n of names) expect(tsx, n).toMatch(new RegExp(`(?<![\\w-])${n}(?![\\w-])`));
  });
});

describe('A476 Kopfzeile von ES-zen wie die Leiste von E-Sources', () => {
  const zen: string = readFileSync('es-zen/src/zen.css', 'utf8');
  const form = /border-radius: 0 0 16px 16px;/;

  it('gleiche Form: oben bündig und eckig, unten 16 px rund, 8 px Abstand an den Seiten', () => {
    expect(/\n\.toolbar \{[^}]*\}/.exec(css)?.[0]).toMatch(form);
    expect(/\n\.pad__head--main \{ margin: 0;[^}]*\}/.exec(zen)?.[0]).toMatch(form);
    expect(zen).toMatch(/\.app \{ min-height: 100dvh; padding: 0 max\(8px/);
    expect(zen).not.toContain('data-stuck');
  });

  it('steht auf allen vier Seiten als <header> vor dem Pad', () => {
    const src: string = readFileSync('es-zen/src/App.tsx', 'utf8') + readFileSync('es-zen/src/ui/Guest.tsx', 'utf8');
    expect(src.match(/<header className="pad__head pad__head--main">/g)).toHaveLength(4);
    expect(src).not.toContain('<div className="pad__head pad__head--main">');
  });
});

describe('A476 Knopfleisten in den Fensterköpfen', () => {
  const frame: string = readFileSync('src/components/PanelFrame.tsx', 'utf8');
  const cut = (from: string, to: string) => frame.slice(frame.indexOf(from), frame.indexOf(to, frame.indexOf(from)));

  it('Blättern: Zurück, Vor, Neu laden, Startseite in dieser Reihenfolge; Library für sich', () => {
    const nav = cut('className="win__nav kbar"', '</div>');
    expect([...nav.matchAll(/<Icon name="(\w+)"/g)].map((m) => m[1])).toEqual(['arrowLeft', 'arrowRight', 'reload', 'home']);
    expect(nav).not.toContain('win__coll');
  });

  it('Ansicht: Zoom, Entwickler-Modus, Maximieren, Größe', () => {
    const view = cut('className="win__viewbar kbar"', 'win__title');
    const at = ['win__zoombtn', 'win__devbtn', 'win__max', 'SizeIcon'].map((x) => view.indexOf(x));
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('nur die Enden sind rund', () => {
    expect(css).toMatch(/\.kbar > button:not\(:first-child\)[^{]*\{ border-start-start-radius: 0 !important/);
    expect(css).toMatch(/\.kbar > button:not\(:last-child\)[^{]*\{ border-start-end-radius: 0 !important/);
  });

  it('offene Leiste behält ihre Kennung, wenn React das Fenster neu zeichnet', () => {
    expect(readFileSync('src/components/Overflow.tsx', 'utf8')).toContain('for (const [el, cls] of marked.current) el.classList.add(...cls);');
  });
});

describe('A476 Leisten in Kopfleiste, Pad und ES-zen, Symbole mittig', () => {
  const app: string = readFileSync('src/App.tsx', 'utf8');
  const pad: string = readFileSync('src/components/Pad.tsx', 'utf8');

  it('Glocke, Abgleich und Zahnrad in einer Leiste, das Z davor einzeln', () => {
    const at = ['{zenMenu(false)}', 'kbar tb-sysbar', '<NewsBell ', 'className={`tb-sync is-', '<Menu className="tb-gear"'].map((x) => app.indexOf(x));
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('Pad: Stage einzeln, danach „⋮“ und Vollbild', () => {
    const at = ['pad__close pad__stage', 'pad__menu pad__more', 'pad__close pad__full'].map((x) => pad.indexOf(x));
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('ES-zen: Suche, Hilfe, Feedback', () => {
    const zen: string = readFileSync('es-zen/src/App.tsx', 'utf8');
    const bar = zen.slice(zen.indexOf('aria-label="Suche, Hilfe, Feedback"'));
    expect(bar.indexOf('find-open')).toBeLessThan(bar.indexOf('<GuideButton'));
    expect(bar.indexOf('<GuideButton')).toBeLessThan(bar.indexOf('fb-open'));
  });

  it('Symbole werden über das Raster ausgeglichen', () => {
    expect(readFileSync('src/components/Icon.tsx', 'utf8')).toContain('`0 ${def.y ?? 0} ${vb} ${vb}`');
  });
});
