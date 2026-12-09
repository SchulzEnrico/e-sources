import { describe, expect, it } from 'vitest';
import { APP_VERSION } from './feedback';
import { EN } from './terms.en';
import { CRM_TEXT } from './terms';
import { fullUrl, realUrl, DEMO_KEY, PRAES_FROZEN } from './demoMode';

// V337 (F-280, Doc P-02 V336 Option D): Präsentationsfassung – abgespeckt (nur CRM-Sicht) und eingefroren
// unter /e-sources/praesentation/.

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '');
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

describe('Adressen', () => {
  it('?voll an und aus, andere Teile bleiben', () => {
    expect(fullUrl('https://x.io/e-sources/?demo=crm', true)).toBe('https://x.io/e-sources/?demo=crm&voll');
    expect(fullUrl('https://x.io/e-sources/?demo=crm&voll', false)).toBe('https://x.io/e-sources/?demo=crm');
  });
  it('aus der eingefrorenen Fassung führt „Zu meinen Daten“ in die laufende App', () => {
    expect(realUrl('https://x.io/e-sources/praesentation/')).toBe('https://x.io/e-sources/');
    expect(realUrl('https://x.io/e-sources/praesentation/index.html#a')).toBe('https://x.io/e-sources/');
    expect(realUrl('https://x.io/e-sources/?demo=crm')).toBe('https://x.io/e-sources/');
  });
  it('ohne VITE_PRAES ist nichts eingefroren, Demo-Speicher wie bisher', () => {
    expect(PRAES_FROZEN).toBe(false);
    expect(DEMO_KEY).toBe('esource.demo.crm.v1');
  });
});

describe('Präsentationsfassung', () => {
  it('Demo-Bereich startet abgespeckt, ?voll zeigt die ganze Anwendung', async () => {
    const m = await src('src/workspace/demoMode.ts');
    expect(m).toContain("export const PRAES_START = DEMO && !Q?.has('voll');");
    expect(m).toContain("PRAES_FROZEN ? 'esource.praes.crm.v1' : 'esource.demo.crm.v1'");
    const app = await src('src/App.tsx');
    expect(app).toContain('if (praes) return <Praesentation ws={ws} dispatch={dispatch} onFull={togglePraes} />;');
    expect(app).toContain("praes={DEMO ? { full: true, onToggle: togglePraes } : undefined}");
  });
  it('nur CRM-Sicht mit Demo-Leiste, Karte und eigener Statuszeile; Fokus kehrt zurück', async () => {
    const v = await src('src/components/Praesentation.tsx');
    expect(v).toContain('<DemoBar ws={ws} dispatch={dispatch} praes={{ full: false, onToggle: props.onFull }} />');
    expect(v).toContain('<CrmView ws={ws} dispatch={dispatch} say={say} onOpen={openCard} />');
    expect(v).toContain('onClose={closeCard}');
    expect(v).toContain('role="status"');
    const crm = await src('src/components/CrmView.tsx');
    expect(crm).toContain('data-praes-toggle');
    expect(crm).toContain('guestBtn.current?.focus()');
  });
  it('Schrift ca. 120 %, Kundenansicht nicht doppelt vergrößert', async () => {
    const css = await src('src/App.css');
    expect(css).toMatch(/\.praes__zoom \{ zoom: 1\.5; \}/); // V348: 120 % → 150 % (Beamer)
    expect(css).toMatch(/\.praes__zoom \.guest \{ zoom: calc\(1\.2 \/ 1\.5\); \}/);
  });
  it('Baulauf baut /praesentation/ (seit V338 aus der eigenen Kopie), ohne die Online-Demo zu gefährden', async () => {
    const wf = await src('../.github/workflows/pages.yml');
    expect(wf).toMatch(/continue-on-error: true\s+run: bash praesentation\.sh/);
    const sh = await src('praesentation.sh');
    expect(sh).toContain('VITE_PRAES=1 npx vite build');
  });
  it('Texte de und en', () => {
    const en = (EN as any).CRM_TEXT ?? EN;
    for (const k of ['praesTitle', 'praesRegion', 'praesSay', 'praesFull', 'praesFullTip', 'praesBack', 'praesBackTip']) {
      expect(typeof (CRM_TEXT as any)[k]).toBe('string');
    }
    expect(JSON.stringify(en)).toContain('Show the whole app');
  });
});

describe('V337 Prüfliste und Fassung', () => {
  it('Punkt 222', async () => {
    const Pl = await import('./pruefliste');
    expect(Pl.PRUEFLISTE.slice(221, 222).map((p) => p.nr)).toEqual([222]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(222);
  });
  it('APP_VERSION ≥ V337', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(337));
});
