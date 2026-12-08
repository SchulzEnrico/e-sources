import { describe, expect, it } from 'vitest';
import { APP_VERSION } from './feedback';
import { PRAES_FROZEN, DEMO_KEY } from './demoMode';

// V338 (F-280, Doc P-03 V337 Option B): Die Präsentation ist eine eigene Kopie in web/praesentation/ (Stand V337) –
// kein Einfrieren per Commit-Kennung mehr (praesentation.ref, git worktree, fetch-depth 0 ausgebaut).

async function fs(): Promise<any> {
  const fsName = 'node:fs';
  return import(/* @vite-ignore */ fsName);
}
function root(): string {
  const proc: any = (globalThis as any).process;
  return String(proc.cwd()).replace(/\/src\/?.*$/, '');
}
async function src(name: string): Promise<string> {
  return String((await fs()).readFileSync(root() + '/' + name, 'utf8'));
}
async function exists(name: string): Promise<boolean> {
  return (await fs()).existsSync(root() + '/' + name);
}
async function walk(dir: string): Promise<string[]> {
  const f = await fs();
  const out: string[] = [];
  for (const e of f.readdirSync(root() + '/' + dir, { withFileTypes: true })) {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

describe('Präsentation als eigene Kopie', () => {
  it('Ordner mit index.html, src und eigenem Einstieg', async () => {
    expect(await exists('praesentation/index.html')).toBe(true);
    expect(await exists('praesentation/src/main.tsx')).toBe(true);
    expect(await exists('praesentation/src/components/Praesentation.tsx')).toBe(true);
    expect(await exists('praesentation/LIESMICH.md')).toBe(true);
  });
  it('keine Testdateien in der Kopie – vitest läuft dort nicht mit', async () => {
    const files = await walk('praesentation/src');
    expect(files.length).toBeGreaterThan(300);
    expect(files.filter((f) => /\.test\.tsx?$/.test(f))).toEqual([]);
  });
  it('startet immer als Präsentation, eigener Speicher, eigene Adresse', async () => {
    const cfg = await src('praesentation/vite.config.ts');
    // zusammengesetzt, damit das Ersatz-Übersetzen (tp.js) den Text nicht verändert
    expect(cfg).toContain("'import.meta" + ".env.VITE_PRAES': JSON.stringify('1')");
    expect(cfg).toContain("'/e-sources/praesentation/'");
    expect(cfg).toContain("outDir: '../dist/praesentation'");
    expect(cfg).toContain("publicDir: '../public'");
    const dm = await src('praesentation/src/workspace/demoMode.ts');
    expect(dm).toContain("PRAES_FROZEN ? 'esource.praes.crm.v1' : 'esource.demo.crm.v1'");
  });
  it('Pfade zu Paketen gehen eine Ebene höher als in der App (web/node_modules)', async () => {
    const pf = await src('praesentation/src/components/ProjectForms.tsx');
    expect(pf).toContain("from '../../../node_modules/pagedjs/dist/paged.polyfill.js?url'");
    const files = (await walk('praesentation/src')).filter((f) => /\.tsx?$/.test(f));
    for (const f of files) {
      const t = await src(f);
      // aus praesentation/src/<ordner>/ führen genau drei Ebenen nach web/node_modules
      expect(t.includes("'../../node_modules/")).toBe(false);
    }
  });
  it('die App selbst bleibt ohne Schalter (Demo-Speicher wie bisher)', () => {
    expect(PRAES_FROZEN).toBe(false);
    expect(DEMO_KEY).toBe('esource.demo.crm.v1');
  });
  it('Baulauf baut den Ordner – Einfrieren per Kennung ist ausgebaut', async () => {
    const wf = await src('../.github/workflows/pages.yml');
    expect(wf).not.toContain('fetch-depth: 0');
    expect(wf).toContain('name: Präsentation (eigene Kopie)');
    expect(wf).toMatch(/continue-on-error: true\s+run: bash praesentation\.sh/);
    const sh = await src('praesentation.sh');
    expect(sh).toContain('VITE_PRAES=1 npx vite build praesentation');
    expect(sh).toContain('test -f dist/praesentation/index.html');
    expect(sh).not.toContain('worktree');
    expect(await exists('praesentation.ref')).toBe(false);
  });
  it('die App-Typprüfung und die Tests schauen nicht in die Kopie', async () => {
    const ts = JSON.parse(await src('tsconfig.json'));
    expect(ts.include).toEqual(['src', 'vite.config.ts']);
  });
});

describe('V338 Prüfliste und Fassung', () => {
  it('Punkt 223, Punkt 222 ohne „einfrieren“', async () => {
    const Pl = await import('./pruefliste');
    expect(Pl.PRUEFLISTE.slice(221, 223).map((p) => p.nr)).toEqual([222, 223]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(223);
    expect(JSON.stringify(Pl.PRUEFLISTE[221])).not.toContain('einfriert');
    expect(Pl.PRUEF_ALT[222].length).toBe(1);
  });
  it('APP_VERSION ≥ V338', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(338));
});
