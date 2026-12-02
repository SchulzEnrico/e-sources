import { describe, expect, it } from 'vitest';

// V259 (Lesbarkeitsprüfung Task Desk): Der Tabellenkopf im Kanban nutzte var(--panel-bg, rgba(20, 20, 24, 0.95)) –
// --panel-bg gab es nirgends, also war der Kopf auch auf Hell dunkel, mit dunkler Schrift (1,0 : 1, Spaltennamen
// unsichtbar). Allgemeine Regel: Jede genutzte CSS-Variable ist definiert (im Stylesheet oder vom Code gesetzt) –
// sonst entscheidet eine fest eingebaute Ersatzfarbe, die kein Design kennt.

/** Namen der Variablen, die per var() genutzt, aber nirgends definiert werden. */
export function undefinierte(css: string, code: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const def = new Set([...ohne.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  for (const m of code.matchAll(/['"`](--[\w-]+)['"`]/g)) def.add(m[1]);
  const out = new Set<string>();
  for (const m of ohne.matchAll(/var\(\s*(--[\w-]+)/g)) if (!def.has(m[1])) out.add(m[1]);
  return [...out].sort();
}

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const kontrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
  return (y + 0.05) / (x + 0.05);
};

async function quellen(): Promise<{ css: string; code: string }> {
  const fsName = 'node:fs';
  const pathName = 'node:path';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const path: any = await import(/* @vite-ignore */ pathName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  let code = '';
  const walk = (d: string) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(f) && !/\.test\./.test(f)) code += fs.readFileSync(p, 'utf8');
    }
  };
  walk(root);
  return { css: String(fs.readFileSync(root + '/App.css', 'utf8')), code };
}

/** Wert einer Variablen im ersten Block, der mit `kopf` beginnt. */
function wert(css: string, kopf: string, name: string): string {
  const i = css.indexOf(kopf + ' {');
  const block = css.slice(i, css.indexOf('}', i));
  return (new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block) ?? [])[1] ?? '';
}

describe('V259: jede genutzte CSS-Variable ist definiert', () => {
  it('erkennt undefinierte Variablen, auch mit Ersatzwert', () => {
    expect(undefinierte('.a { background: var(--panel-bg, #111); }', '')).toEqual(['--panel-bg']);
    expect(undefinierte(':root { --panel: #fff; } .a { background: var(--panel); }', '')).toEqual([]);
    expect(undefinierte('.a { translate: var(--x) 0; }', "el.style.setProperty('--x', '4px')")).toEqual([]);
    expect(undefinierte('/* var(--alt) */ .a { color: red; }', '')).toEqual([]);
  });

  it('App.css nutzt keine undefinierte Variable', async () => {
    const { css, code } = await quellen();
    expect(undefinierte(css, code)).toEqual([]);
  });

  it('--ok ist hell und dunkel als Schrift lesbar (≥ 4,5 : 1 auf Hintergrund und Fläche)', async () => {
    const { css } = await quellen();
    for (const kopf of [':root', ":root[data-theme='light']"]) {
      const ok = wert(css, kopf, '--ok');
      expect(ok).toMatch(/^#/);
      for (const f of ['--bg', '--panel']) {
        const fl = wert(css, kopf, f);
        if (fl) expect(kontrast(ok, fl)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
